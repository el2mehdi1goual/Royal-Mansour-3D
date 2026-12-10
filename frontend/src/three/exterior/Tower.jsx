import { useEffect, useLayoutEffect, useMemo, useRef } from 'react'
import * as THREE from 'three'
import { useFrame } from '@react-three/fiber'
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js'
import { LEVELS, TOWER, TOWER_HEIGHT, towerPolygon, floors } from '../../data/hotel'
import { edges, wallGeometry, capGeometry, extrudePolygon, offsetPolygon } from './geom'
import { emissiveInstanceMaterial } from './geom'
import { createInteriorWindowMaterial, windowVariant, paneGeometry } from './interiorWindow'
import { patchStone } from './stoneMaterial'
import { usePBR, rng } from '../pbr'

// Tour du Royal Mansour Casablanca reconstituée d'après la photo de référence :
// fût en pierre claire à fenêtres en creux, bandeaux fins à chaque étage, plan à pans coupés,
// 3 derniers niveaux vitrés sous un auvent plat débordant éclairé, socle vitré en retrait.

const POLY = towerPolygon()
const STONE = '#ebe6dc'
const WIN = { w: 1.4, h: 1.75, sill: 0.8, bay: 2.85 }
const LOG = { w: 2.3, h: 2.55, sill: 0.12, depth: 1.35 }
const T = 0.42 // épaisseur du mur : embrasures réelles
const _o = new THREE.Object3D()

// Calepinage de façade relevé sur les photos : fenêtres percées sur les grandes faces,
// loggias superposées dans les pans coupés des angles.
function facadeLayout(poly) {
  return edges(poly).map((e) => {
    if (e.len < 9) {
      const k = 2, step = e.len / k
      return { e, openings: Array.from({ length: k }, (_, i) => ({ t: (i + 0.5) * step, ...LOG, kind: 'loggia' })) }
    }
    const k = Math.max(1, Math.floor(e.len / WIN.bay)), step = e.len / k
    return { e, openings: Array.from({ length: k }, (_, i) => ({ t: (i + 0.5) * step, ...WIN, kind: 'window' })) }
  })
}
const LAYOUT = facadeLayout(POLY)
const SLOTS = LAYOUT.flatMap(({ e, openings }) => openings.map((o) => ({
  ...o, x: e.a[0] + e.dir[0] * o.t, z: e.a[1] + e.dir[1] * o.t, rotY: Math.atan2(e.normal[0], e.normal[1]), n: e.normal,
})))
const WINDOWS = SLOTS.filter((s) => s.kind === 'window')
const LOGGIAS = SLOTS.filter((s) => s.kind === 'loggia')

// Mur d'un niveau percé de ses ouvertures, extrudé sur l'épaisseur T (embrasures visibles).
function perforatedLevel(y, h) {
  const parts = []
  const X = new THREE.Vector3(), Y = new THREE.Vector3(0, 1, 0), Z = new THREE.Vector3(), M = new THREE.Matrix4()
  for (const { e, openings } of LAYOUT) {
    const s = new THREE.Shape()
    s.moveTo(0, 0); s.lineTo(e.len, 0); s.lineTo(e.len, h); s.lineTo(0, h); s.closePath()
    for (const o of openings) {
      const hole = new THREE.Path()
      const x0 = o.t - o.w / 2, x1 = o.t + o.w / 2, y0 = o.sill, y1 = o.sill + o.h
      hole.moveTo(x0, y0); hole.lineTo(x0, y1); hole.lineTo(x1, y1); hole.lineTo(x1, y0); hole.closePath()
      s.holes.push(hole)
    }
    const g = new THREE.ExtrudeGeometry(s, { depth: T, bevelEnabled: false })
    g.translate(0, 0, -T)
    const uv = g.attributes.uv
    for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) / 3, uv.getY(i) / 3 + y / 3)
    X.set(e.dir[0], 0, e.dir[1]); Z.set(e.normal[0], 0, e.normal[1])
    M.makeBasis(X, Y, Z).setPosition(e.a[0], y, e.a[1])
    g.applyMatrix4(M)
    g.clearGroups()
    parts.push(g)
  }
  return mergeGeometries(parts)
}

// Intérieur d'une loggia (sol, plafond, joues), ouvert côté façade, normales vers l'intérieur.
function loggiaShell() {
  const { w, h, depth } = LOG
  const planes = [
    [[w, depth], [0, 0, -depth / 2], [-Math.PI / 2, 0]],
    [[w, depth], [0, h, -depth / 2], [Math.PI / 2, 0]],
    [[depth, h], [-w / 2, h / 2, -depth / 2], [0, Math.PI / 2]],
    [[depth, h], [w / 2, h / 2, -depth / 2], [0, -Math.PI / 2]],
  ]
  return mergeGeometries(planes.map(([size, pos, rot]) => {
    const g = new THREE.PlaneGeometry(...size)
    g.rotateX(rot[0]); g.rotateY(rot[1]); g.translate(...pos)
    return g
  }))
}
const LOGGIA_GEO = loggiaShell()

function setInst(mesh, i, x, y, z, rotY, sx = 1, sy = 1, sz = 1, fwd = 0) {
  _o.position.set(x, y, z)
  _o.rotation.set(0, rotY, 0)
  if (fwd) _o.translateZ(fwd)
  _o.scale.set(sx, sy, sz)
  _o.updateMatrix()
  mesh.setMatrixAt(i, _o.matrix)
}

// Matériau pierre d'un niveau : créé par R3F (comme avant), puis patché avant sa compilation.
const patchStoneRef = (m) => { if (m && !m.userData.stoneUniforms) patchStone(m, { towerHeight: TOWER_HEIGHT }) }

function StoneLevel({ level, stone, hidden, cut, onMaterials }) {
  const { y, h, n } = level
  const glassRef = useRef(), sillRef = useRef(), logRef = useRef(), logGlassRef = useRef(), railRef = useRef()
  const wall = useMemo(() => perforatedLevel(y, h), [y, h])
  const band = useMemo(() => wallGeometry(offsetPolygon(POLY, 0.08), y, y + 0.14, 3), [y])
  const parapet = useMemo(() => wallGeometry(POLY, y, y + 1.1, 3), [y])
  // vitres à pièce intérieure ; un matériau par niveau pour pouvoir allumer les étages un à un
  const winMat = useMemo(() => createInteriorWindowMaterial({ pane: [WIN.w, WIN.h] }), [])
  const logMat = useMemo(() => createInteriorWindowMaterial({ pane: [LOG.w, LOG.h], depth: 3.5 }), [])
  const winGeo = useMemo(() => paneGeometry(WIN.w, WIN.h, WINDOWS.length), [])
  const logGeo = useMemo(() => paneGeometry(LOG.w, LOG.h, LOGGIAS.length), [])
  useEffect(() => { onMaterials?.(n, [winMat, logMat]) }, [n, winMat, logMat, onMaterials])

  useLayoutEffect(() => {
    if (!glassRef.current) return
    const r = rng(n * 7919 + 13)
    WINDOWS.forEach((s, i) => {
      setInst(glassRef.current, i, s.x, y + s.sill + s.h / 2, s.z, s.rotY, 1, 1, 1, -T + 0.1)
      const v = windowVariant(r)
      glassRef.current.setColorAt(i, v.tint)
      winGeo.attributes.aRoom.setXY(i, v.curtain, v.lamp ? 1 : 0)
      setInst(sillRef.current, i, s.x, y + s.sill - 0.05, s.z, s.rotY, s.w + 0.3, 0.1, 0.22, 0.06)
    })
    LOGGIAS.forEach((s, i) => {
      setInst(logRef.current, i, s.x, y + s.sill, s.z, s.rotY)
      setInst(logGlassRef.current, i, s.x, y + s.sill + s.h / 2, s.z, s.rotY, 1, 1, 1, -s.depth)
      const v = windowVariant(r)
      logGlassRef.current.setColorAt(i, v.tint)
      logGeo.attributes.aRoom.setXY(i, v.curtain, v.lamp ? 1 : 0)
      setInst(railRef.current, i, s.x, y + s.sill + 1.0, s.z, s.rotY, s.w, 0.05, 0.05, -T / 2)
    })
    for (const ref of [glassRef, sillRef, logRef, logGlassRef, railRef]) if (ref.current) ref.current.instanceMatrix.needsUpdate = true
    winGeo.attributes.aRoom.needsUpdate = true
    logGeo.attributes.aRoom.needsUpdate = true
    glassRef.current.instanceColor.needsUpdate = true
    logGlassRef.current.instanceColor.needsUpdate = true
  }, [n, y, hidden, cut, winGeo, logGeo])

  if (hidden) return null
  if (cut) {
    return (
      <mesh geometry={parapet} castShadow receiveShadow><meshStandardMaterial ref={patchStoneRef} color={STONE} {...stone} roughness={0.85} /></mesh>
    )
  }
  return (
    <group>
      <mesh geometry={wall} userData={{ level: n }} receiveShadow castShadow><meshStandardMaterial ref={patchStoneRef} color={STONE} {...stone} roughness={0.85} /></mesh>
      <mesh geometry={band} raycast={() => null}>
        <meshStandardMaterial color="#f6f2ea" roughness={0.6} />
      </mesh>
      <instancedMesh ref={glassRef} args={[winGeo, winMat, WINDOWS.length]} raycast={() => null} />
      <instancedMesh ref={sillRef} args={[null, null, WINDOWS.length]} raycast={() => null} castShadow>
        <boxGeometry />
        <meshStandardMaterial color="#f3eee5" roughness={0.7} />
      </instancedMesh>
      <instancedMesh ref={logRef} args={[null, null, LOGGIAS.length]} geometry={LOGGIA_GEO} raycast={() => null} receiveShadow>
        <meshStandardMaterial color="#d9d2c6" roughness={0.9} />
      </instancedMesh>
      <instancedMesh ref={logGlassRef} args={[logGeo, logMat, LOGGIAS.length]} raycast={() => null} />
      <instancedMesh ref={railRef} args={[null, null, LOGGIAS.length]} raycast={() => null}>
        <boxGeometry />
        <meshStandardMaterial color="#2c2a28" metalness={0.7} roughness={0.4} />
      </instancedMesh>
    </group>
  )
}

// Niveaux vitrés du sommet (21–23) : mur-rideau, meneaux bronze, intérieur chaud visible.
function GlassLevel({ level, hidden, cut }) {
  const { y, h, n } = level
  const inner = useMemo(() => offsetPolygon(POLY, -0.25), [])
  const glass = useMemo(() => wallGeometry(inner, y + 0.4, y + h, 3), [inner, y, h])
  const spandrel = useMemo(() => wallGeometry(offsetPolygon(POLY, 0.02), y, y + 0.4, 3), [y])
  const ceiling = useMemo(() => capGeometry(offsetPolygon(POLY, -1), y + h - 0.05), [y, h])
  const floor = useMemo(() => capGeometry(inner, y + 0.02), [inner, y])
  const mullRef = useRef()
  const mullions = useMemo(() => {
    const out = []
    for (const e of edges(inner)) {
      const k = Math.max(1, Math.round(e.len / 1.6))
      for (let i = 0; i <= k; i++) out.push({ x: e.a[0] + e.dir[0] * (e.len * i) / k, z: e.a[1] + e.dir[1] * (e.len * i) / k, rot: Math.atan2(e.normal[0], e.normal[1]) })
    }
    return out
  }, [inner])
  useLayoutEffect(() => {
    if (!mullRef.current) return
    mullions.forEach((m, i) => {
      _o.position.set(m.x, y + h / 2, m.z)
      _o.rotation.set(0, m.rot, 0)
      _o.scale.set(0.09, h, 0.16)
      _o.updateMatrix()
      mullRef.current.setMatrixAt(i, _o.matrix)
    })
    mullRef.current.instanceMatrix.needsUpdate = true
  }, [mullions, y, h, hidden, cut])
  if (hidden) return null
  const glow = (0.55 + ((n * 37) % 10) / 25) * 1.25
  return (
    <group>
      <mesh geometry={spandrel} userData={{ level: n }}>
        <meshStandardMaterial color="#2a2621" metalness={0.6} roughness={0.35} />
      </mesh>
      {!cut && (
        <>
          <mesh geometry={glass} userData={{ level: n }}>
            <meshPhysicalMaterial color="#1b2430" metalness={0.2} roughness={0.03} transparent opacity={0.78} envMapIntensity={2} emissive="#ffc98a" emissiveIntensity={0.55} side={THREE.DoubleSide} depthWrite={false} />
          </mesh>
          <instancedMesh ref={mullRef} args={[null, null, mullions.length]} raycast={() => null}>
            <boxGeometry />
            <meshStandardMaterial color="#3a3026" metalness={0.8} roughness={0.35} />
          </instancedMesh>
          <mesh geometry={ceiling} raycast={() => null}>
            <meshBasicMaterial color={new THREE.Color(1.0 * glow, 0.72 * glow, 0.42 * glow)} side={THREE.DoubleSide} toneMapped={false} />
          </mesh>
        </>
      )}
      <mesh geometry={floor} raycast={() => null} receiveShadow>
        <meshStandardMaterial color="#3d2f24" roughness={0.6} />
      </mesh>
    </group>
  )
}

// Socle (photos « Entrée marbre », « Arcade trottoir ») : rez-de-chaussée en retrait sous un avant-toit
// profond, parement en marbre doré veiné, colonnes rondes en marbre, vitrines à cadre bronze,
// marquise vitrée suspendue par câbles sur poutres noires, appliques laiton, lanternes cylindriques.
function Podium() {
  const { h } = LEVELS[0]
  const onyx = usePBR('marble', [1, 1])
  const inset = useMemo(() => offsetPolygon(POLY, -3.2), [])
  const wall = useMemo(() => wallGeometry(inset, 0, h, 2.2), [inset, h])
  const soffit = useMemo(() => capGeometry(POLY, h - 0.01), [h])
  const floor = useMemo(() => capGeometry(offsetPolygon(POLY, 1.5), 0.09, 1.2), [])
  const front = TOWER.D / 2 + TOWER.bulge
  // vitrines : une travée sur deux, sauf devant l'entrée
  const bays = useMemo(() => {
    const out = []
    for (const e of edges(inset)) {
      const k = Math.max(1, Math.round(e.len / 3.4))
      for (let i = 0; i < k; i++) {
        const t = (e.len * (i + 0.5)) / k
        const x = e.a[0] + e.dir[0] * t, z = e.a[1] + e.dir[1] * t
        if (Math.abs(x) < 4.5 && z > 0) continue
        if (i % 2 === 0) out.push({ x, z, rot: Math.atan2(e.normal[0], e.normal[1]), w: Math.min(2.6, e.len / k - 0.6) })
      }
    }
    return out
  }, [inset])
  const cols = useMemo(() => {
    const out = []
    for (const e of edges(offsetPolygon(POLY, -0.9))) {
      const k = Math.max(1, Math.round(e.len / 7))
      for (let i = 0; i <= k; i++) {
        if (i === k && e.len < 9) continue
        out.push([e.a[0] + e.dir[0] * (e.len * i) / k, e.a[1] + e.dir[1] * (e.len * i) / k])
      }
    }
    return out
  }, [])
  const lightsRef = useRef(), bayRef = useRef(), frameRef = useRef(), colRef = useRef()
  const lights = useMemo(() => {
    const out = []
    for (const e of edges(offsetPolygon(POLY, -1.8))) {
      const k = Math.max(1, Math.round(e.len / 2.4))
      for (let i = 0; i < k; i++) out.push([e.a[0] + e.dir[0] * (e.len * (i + 0.5)) / k, e.a[1] + e.dir[1] * (e.len * (i + 0.5)) / k])
    }
    return out
  }, [])
  const glassMat = useMemo(() => emissiveInstanceMaterial({ color: '#0e1512', metalness: 0.8, roughness: 0.08 }), [])
  useLayoutEffect(() => {
    lights.forEach(([x, z], i) => {
      _o.position.set(x, h - 0.03, z); _o.rotation.set(Math.PI / 2, 0, 0); _o.scale.set(1, 1, 1); _o.updateMatrix()
      lightsRef.current.setMatrixAt(i, _o.matrix)
    })
    const warm = new THREE.Color(0.95, 0.62, 0.32)
    bays.forEach((b, i) => {
      setInst(bayRef.current, i, b.x, 2.4, b.z, b.rot, b.w, 4.2, 1, 0.03)
      bayRef.current.setColorAt(i, warm)
      setInst(frameRef.current, i, b.x, 2.4, b.z, b.rot, b.w + 0.24, 4.44, 0.08, 0.02)
    })
    cols.forEach(([x, z], i) => setInst(colRef.current, i, x, h / 2, z, 0))
    for (const r of [lightsRef, bayRef, frameRef, colRef]) r.current.instanceMatrix.needsUpdate = true
    bayRef.current.instanceColor.needsUpdate = true
  }, [lights, bays, cols, h])
  const onyxMat = useMemo(() => ({ ...onyx, color: '#e2cda3', roughness: 0.22 }), [onyx])
  return (
    <group userData={{ level: 0 }}>
      <mesh geometry={wall} userData={{ level: 0 }} receiveShadow>
        <meshStandardMaterial {...onyxMat} />
      </mesh>
      <mesh geometry={soffit} raycast={() => null}>
        <meshStandardMaterial color="#efe9df" side={THREE.DoubleSide} roughness={0.9} />
      </mesh>
      {/* trottoir couvert en marbre poli */}
      <mesh geometry={floor} raycast={() => null} receiveShadow>
        <meshStandardMaterial {...onyx} color="#e8dcc6" roughness={0.12} />
      </mesh>
      <instancedMesh ref={lightsRef} args={[null, null, lights.length]} raycast={() => null}>
        <circleGeometry args={[0.1, 12]} />
        <meshBasicMaterial color={new THREE.Color(3, 2.3, 1.5)} toneMapped={false} side={THREE.DoubleSide} />
      </instancedMesh>
      <instancedMesh ref={frameRef} args={[null, null, bays.length]} raycast={() => null}>
        <boxGeometry />
        <meshStandardMaterial color="#3a2f22" metalness={0.8} roughness={0.35} />
      </instancedMesh>
      <instancedMesh ref={bayRef} args={[null, null, bays.length]} material={glassMat} raycast={() => null}>
        <planeGeometry />
      </instancedMesh>
      <instancedMesh ref={colRef} args={[null, null, cols.length]} castShadow raycast={() => null}>
        <cylinderGeometry args={[0.42, 0.42, h, 28]} />
        <meshStandardMaterial {...onyxMat} />
      </instancedMesh>
      {/* entrée : deux colonnes, portes bronze éclairées, marquise vitrée suspendue */}
      <group position={[0, 0, front - 3.2]}>
        <mesh position={[0, 2.1, 0.03]}>
          <planeGeometry args={[4.2, 4.2]} />
          <meshBasicMaterial color={new THREE.Color(1.5, 1.0, 0.55)} toneMapped={false} />
        </mesh>
        {[-2.6, 2.6].map((x) => (
          <group key={x}>
            <mesh position={[x, h / 2, 0.6]} castShadow><cylinderGeometry args={[0.38, 0.38, h, 28]} /><meshStandardMaterial {...onyxMat} /></mesh>
            {/* applique laiton en cascade */}
            <mesh position={[x * 1.55, 3.1, 0.12]}><cylinderGeometry args={[0.07, 0.04, 0.9, 12]} /><meshStandardMaterial color="#c9a15a" metalness={1} roughness={0.25} emissive="#ffb35a" emissiveIntensity={0.6} /></mesh>
            {/* plaque sombre */}
            <mesh position={[x * 1.95, 2.0, 0.03]}><planeGeometry args={[0.7, 0.7]} /><meshStandardMaterial color="#1c1a18" metalness={0.4} roughness={0.4} /></mesh>
          </group>
        ))}
        <group position={[0, 4.1, 2.4]}>
          {[-2.4, -1.2, 0, 1.2, 2.4].map((x) => (
            <mesh key={x} position={[x * 1.35, 0, 0]} rotation-x={-0.06} castShadow><boxGeometry args={[0.12, 0.3, 4.8]} /><meshStandardMaterial color="#1d1d1f" metalness={0.6} roughness={0.4} /></mesh>
          ))}
          <mesh position={[0, 0.18, 0]} rotation-x={-0.06}><boxGeometry args={[7.2, 0.04, 4.8]} /><meshPhysicalMaterial color="#cfe0e4" transparent opacity={0.3} roughness={0.05} metalness={0.2} depthWrite={false} /></mesh>
          {[-2.4, 2.4].map((x) => (
            <mesh key={x} position={[x * 1.35, 1.3, -1.2]} rotation-x={0.9}><cylinderGeometry args={[0.012, 0.012, 3.3, 6]} /><meshStandardMaterial color="#888" metalness={1} roughness={0.3} /></mesh>
          ))}
        </group>
      </group>
      {/* éclairage chaud sous l'avant-toit (le socle brille au crépuscule sur la photo) */}
      {edges(offsetPolygon(POLY, -1.6)).filter((e, i) => i % 2 === 0).map((e, i) => (
        <pointLight key={i} position={[(e.a[0] + e.b[0]) / 2, h - 0.6, (e.a[1] + e.b[1]) / 2]} intensity={70} distance={16} decay={1.8} color="#ffc88a" />
      ))}
      {/* lanternes cylindriques sous l'avant-toit, côté avenue */}
      {[-14, -8, 8, 14].map((x) => (
        <group key={x} position={[x, h - 1.4, front - 1.7]}>
          <mesh><cylinderGeometry args={[0.32, 0.32, 1.1, 24, 1, true]} /><meshStandardMaterial color="#5a4630" metalness={0.8} roughness={0.4} wireframe /></mesh>
          <mesh><cylinderGeometry args={[0.24, 0.24, 0.8, 24]} /><meshBasicMaterial color={new THREE.Color(2.2, 1.8, 1.3)} toneMapped={false} /></mesh>
        </group>
      ))}
    </group>
  )
}

// Auvent plat débordant + édicule en toiture (élément rouge éclairé visible sur la photo).
function Crown() {
  const top = TOWER_HEIGHT
  const roofPoly = useMemo(() => offsetPolygon(POLY, 2.8), [])
  const slab = useMemo(() => extrudePolygon(roofPoly, top + 0.25, 0.85), [roofPoly, top])
  const edgeGlow = useMemo(() => wallGeometry(offsetPolygon(roofPoly, -0.15), top + 0.18, top + 0.3, 2), [roofPoly, top])
  const under = useMemo(() => capGeometry(offsetPolygon(roofPoly, -0.05), top + 0.24), [roofPoly, top])
  // rangée de spots encastrés sous le bord de l'auvent (photo)
  const spots = useMemo(() => {
    const out = []
    for (const e of edges(offsetPolygon(roofPoly, -0.6))) {
      const k = Math.max(1, Math.round(e.len / 2.2))
      for (let i = 0; i < k; i++) out.push([e.a[0] + e.dir[0] * (e.len * (i + 0.5)) / k, e.a[1] + e.dir[1] * (e.len * (i + 0.5)) / k])
    }
    return out
  }, [roofPoly])
  const spotRef = useRef()
  useLayoutEffect(() => {
    spots.forEach(([x, z], i) => {
      _o.position.set(x, top + 0.23, z); _o.rotation.set(Math.PI / 2, 0, 0); _o.scale.set(1, 1, 1); _o.updateMatrix()
      spotRef.current.setMatrixAt(i, _o.matrix)
    })
    spotRef.current.instanceMatrix.needsUpdate = true
  }, [spots, top])
  return (
    <group raycast={() => null}>
      <mesh geometry={slab} castShadow>
        <meshStandardMaterial color="#f2eee6" roughness={0.6} />
      </mesh>
      <mesh geometry={under}>
        <meshStandardMaterial color="#f6efe2" emissive="#ffcf8f" emissiveIntensity={0.35} side={THREE.DoubleSide} />
      </mesh>
      <instancedMesh ref={spotRef} args={[null, null, spots.length]} raycast={() => null}>
        <circleGeometry args={[0.12, 12]} />
        <meshBasicMaterial color={new THREE.Color(3, 2.4, 1.6)} toneMapped={false} side={THREE.DoubleSide} />
      </instancedMesh>
      <mesh geometry={edgeGlow}>
        <meshBasicMaterial color={new THREE.Color(2.2, 1.7, 1.1)} toneMapped={false} side={THREE.DoubleSide} />
      </mesh>
      <group position={[0, top + 1.1, -2]}>
        <mesh position={[0, 1.4, 0]} castShadow>
          <boxGeometry args={[12, 2.8, 7]} />
          <meshStandardMaterial color="#d9d3c8" roughness={0.7} />
        </mesh>
        <mesh position={[0, 1.4, 3.52]}>
          <planeGeometry args={[4.2, 2.2]} />
          <meshBasicMaterial color={new THREE.Color(2.2, 0.25, 0.18)} toneMapped={false} />
        </mesh>
      </group>
    </group>
  )
}

// Survol d'un étage : un fin bandeau de lumière dorée au niveau de la dalle + un halo très léger,
// qui apparaissent en fondu (≈150 ms). Étages publics : version froide et plus discrète.
function Highlight({ n, kind }) {
  const { y, h } = LEVELS[n]
  const pub = kind === 'public'
  const band = useMemo(() => wallGeometry(offsetPolygon(POLY, 0.14), y - 0.05, y + 0.32, 3), [y])
  const halo = useMemo(() => wallGeometry(offsetPolygon(POLY, 0.5), y, y + h, 3), [y, h])
  const bandMat = useMemo(() => new THREE.MeshBasicMaterial({ color: pub ? new THREE.Color(1.2, 1.3, 1.6) : new THREE.Color(3, 2.2, 1.0), transparent: true, opacity: 0, toneMapped: false, side: THREE.DoubleSide, depthWrite: false }), [pub])
  const haloMat = useMemo(() => new THREE.MeshBasicMaterial({ color: pub ? '#b8c4e0' : '#ffcf7a', transparent: true, opacity: 0, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, depthWrite: false }), [pub])
  const target = pub ? [0.8, 0.12] : [1, 0.24]
  useFrame((_, dt) => {
    const k = Math.min(1, dt / 0.15)
    bandMat.opacity += (target[0] - bandMat.opacity) * k
    haloMat.opacity += (target[1] - haloMat.opacity) * k
  })
  return (
    <group raycast={() => null}>
      <mesh geometry={band} material={bandMat} raycast={() => null} renderOrder={5} />
      <mesh geometry={halo} material={haloMat} raycast={() => null} renderOrder={5} />
    </group>
  )
}

export default function Tower({ hovered, selected, onHover, onSelect, onMaterials }) {
  const stone = usePBR('facade', [1, 1], { rough: false })
  const handlers = {
    onPointerMove: (e) => {
      e.stopPropagation()
      const n = e.object.userData.level ?? e.object.parent?.userData.level
      if (n != null && n !== hovered) onHover(n)
    },
    onPointerOut: () => onHover(null),
    onClick: (e) => {
      e.stopPropagation()
      const n = e.object.userData.level ?? e.object.parent?.userData.level
      if (n != null) onSelect(n, e.nativeEvent?.pointerType)
    },
  }
  const cut = selected
  return (
    <group {...handlers}>
      <Podium />
      {LEVELS.slice(1).map((l) =>
        l.glazed
          ? <GlassLevel key={l.n} level={l} hidden={cut != null && l.n > cut} cut={cut === l.n} />
          : <StoneLevel key={l.n} level={l} stone={stone} hidden={cut != null && l.n > cut} cut={cut === l.n} onMaterials={onMaterials} />,
      )}
      {cut == null && <Crown />}
      {hovered != null && hovered !== cut && (cut == null || hovered < cut) && <Highlight key={hovered} n={hovered} kind={floors[hovered].kind} />}
    </group>
  )
}
