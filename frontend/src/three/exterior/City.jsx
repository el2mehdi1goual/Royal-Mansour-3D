import { useLayoutEffect, useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import * as THREE from 'three'
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js'
import city from '../../data/city.json'
import { wallGeometry, capGeometry, ribbon } from './geom'
import { usePBR, canvasTexture, rng } from '../pbr'

// Quartier réel autour de l'hôtel : bâtiments et rues OpenStreetMap (© OpenStreetMap contributors, ODbL).
// Hauteurs des bâtiments estimées (OSM ne les renseigne presque jamais ici).

const FLOOR_H = 3.2
const BAY = 3.4
const AVENUE = 'Avenue des Forces Armées Royales'
const _o = new THREE.Object3D()

const signedArea = (pts) => pts.reduce((s, p, i) => { const q = pts[(i + 1) % pts.length]; return s + p[0] * q[1] - q[0] * p[1] }, 0)

// Façade moderniste blanche : baies, balcons filants, fenêtres éclairées au crépuscule.
function useFacadeTextures() {
  return useMemo(() => {
    const W = 1024, H = 1024, cols = 8, rows = 8
    const r = rng(42)
    const lit = []
    const diffuse = canvasTexture(W, H, (g) => {
      g.fillStyle = '#e8e4dc'
      g.fillRect(0, 0, W, H)
      const cw = W / cols, rh = H / rows
      for (let y = 0; y < rows; y++) {
        // balcon filant : dalle claire + ombre portée
        g.fillStyle = '#f6f3ee'
        g.fillRect(0, y * rh + rh * 0.86, W, rh * 0.07)
        g.fillStyle = 'rgba(60,55,70,0.35)'
        g.fillRect(0, y * rh + rh * 0.93, W, rh * 0.05)
        for (let x = 0; x < cols; x++) {
          const on = r() < 0.3
          lit.push(on)
          const ww = cw * (0.32 + (x % 3 === 0 ? 0.2 : 0))
          g.fillStyle = on ? '#4a3a2a' : '#3a3f4e'
          g.fillRect(x * cw + (cw - ww) / 2, y * rh + rh * 0.3, ww, rh * 0.48)
          g.fillStyle = 'rgba(0,0,0,0.18)'
          g.fillRect(x * cw + (cw - ww) / 2, y * rh + rh * 0.3, ww, rh * 0.05)
        }
      }
    }, { repeat: [1, 1] })
    let k = 0
    const emissive = canvasTexture(W, H, (g) => {
      g.fillStyle = '#000'
      g.fillRect(0, 0, W, H)
      const cw = W / cols, rh = H / rows
      for (let y = 0; y < rows; y++) for (let x = 0; x < cols; x++) {
        if (!lit[k++]) continue
        const warm = 150 + Math.floor(r() * 90)
        g.fillStyle = `rgb(255,${warm},${Math.floor(warm * 0.45)})`
        const ww = cw * (0.32 + (x % 3 === 0 ? 0.2 : 0))
        g.fillRect(x * cw + (cw - ww) / 2 + 2, y * rh + rh * 0.32, ww - 4, rh * 0.44)
      }
    }, { repeat: [1, 1] })
    for (const t of [diffuse, emissive]) t.wrapS = t.wrapT = THREE.RepeatWrapping
    return { diffuse, emissive }
  }, [])
}

function Buildings() {
  const { diffuse, emissive } = useFacadeTextures()
  const { walls, roofs } = useMemo(() => {
    const wallGeos = [], roofGeos = []
    const tints = ['#ffffff', '#f4efe6', '#ebe6de', '#f7f3ea', '#e2ddd5']
    for (const b of city.buildings) {
      let pts = b.pts
      if (signedArea(pts) > 0) pts = [...pts].reverse()
      // couloir de vue de la photo (sud de l'avenue, face à l'hôtel) : immeubles écrêtés à 3 niveaux
      const inView = pts.some(([x, z]) => z > 28 && z < 260 && Math.abs(x - 8 - (z - 28) * 0.07) < 30 + (z - 28) * 0.18)
      const h = (inView ? Math.min(b.levels, 2) : b.levels) * FLOOR_H
      const w = wallGeometry(pts, 0, h, 1, (b.id % 97) * 1.7)
      const uv = w.attributes.uv
      for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) / (8 * BAY), uv.getY(i) / (8 * FLOOR_H))
      const tint = new THREE.Color(tints[b.id % tints.length])
      const col = new Float32Array(w.attributes.position.count * 3)
      for (let i = 0; i < col.length; i += 3) { col[i] = tint.r; col[i + 1] = tint.g; col[i + 2] = tint.b }
      w.setAttribute('color', new THREE.BufferAttribute(col, 3))
      wallGeos.push(w)
      const roof = capGeometry(pts, h)
      roof.deleteAttribute('uv')
      roofGeos.push(roof)
    }
    return { walls: mergeGeometries(wallGeos), roofs: mergeGeometries(roofGeos) }
  }, [])
  return (
    <group raycast={() => null}>
      <mesh geometry={walls} raycast={() => null} receiveShadow>
        <meshStandardMaterial map={diffuse} emissiveMap={emissive} emissive="#ffffff" emissiveIntensity={0.75} vertexColors roughness={0.85} side={THREE.DoubleSide} />
      </mesh>
      <mesh geometry={roofs} raycast={() => null}>
        <meshStandardMaterial color="#8f8a86" roughness={0.95} side={THREE.DoubleSide} />
      </mesh>
    </group>
  )
}

const ASPHALT = new Set(['trunk', 'primary', 'primary_link', 'secondary', 'tertiary', 'unclassified', 'residential', 'living_street', 'service'])

function Streets() {
  const asphalt = usePBR('asphalt', [1, 1])
  const walk = usePBR('sidewalk', [1, 1], { rough: false })
  const plaza = usePBR('plaza', [10, 7], { rough: false })
  const dash = useMemo(() => canvasTexture(64, 256, (g) => {
    g.clearRect(0, 0, 64, 256)
    g.fillStyle = '#f2f0ea'
    g.fillRect(0, 0, 64, 128)
  }, { repeat: [1, 1] }), [])
  const crossing = useMemo(() => canvasTexture(2048, 560, (g, w, h) => {
    g.clearRect(0, 0, w, h)
    g.strokeStyle = 'rgba(250,248,242,0.95)'
    g.lineWidth = 5
    for (let x = -h; x < w + h; x += 150) {
      g.beginPath(); g.moveTo(x, 0); g.lineTo(x + h * 0.9, h); g.stroke()
      g.beginPath(); g.moveTo(x + h * 0.9, 0); g.lineTo(x, h); g.stroke()
    }
    g.lineWidth = 7
    g.strokeRect(6, 6, w - 12, h - 12)
  }), [])
  const { road, red, side, ped, lines } = useMemo(() => {
    const road = [], red = [], side = [], ped = [], lines = []
    const nearHotel = (r) => r.pts.some(([x, z]) => Math.hypot(x - 8, z + 14) < 130)
    for (const r of city.roads) {
      if (ASPHALT.has(r.type)) {
        ;(nearHotel(r) ? red : road).push(ribbon(r.pts, r.w, 0.06, 8))
        if (r.w >= 6) side.push(ribbon(r.pts, r.w + 7, 0.045, 3))
        if (r.type === 'primary' || r.type === 'secondary' || r.type === 'trunk') {
          lines.push(ribbon(r.pts, 0.16, 0.075, 6))
          if (r.w >= 9) for (const d of [-r.w / 2 + 0.5, r.w / 2 - 0.5]) lines.push(ribbon(offsetLine(r.pts, d), 0.14, 0.075, 6))
        }
      } else {
        ped.push(ribbon(r.pts, r.type === 'tram' ? 7 : r.w + 1, r.type === 'tram' ? 0.055 : 0.05, 3))
      }
    }
    const m = (a) => mergeGeometries(a.filter(Boolean))
    return { road: m(road), red: m(red), side: m(side), ped: m(ped), lines: m(lines) }
  }, [])
  const s = city.site
  return (
    <group raycast={() => null}>
      <mesh rotation-x={-Math.PI / 2} position={[0, 0, 0]} raycast={() => null} receiveShadow>
        <planeGeometry args={[1600, 1600]} />
        <meshStandardMaterial color="#6c675f" roughness={1} />
      </mesh>
      <mesh geometry={side} raycast={() => null} receiveShadow>
        <meshStandardMaterial {...walk} color="#c9c2b6" roughness={0.9} polygonOffset polygonOffsetFactor={-1} />
      </mesh>
      <mesh geometry={ped} raycast={() => null} receiveShadow>
        <meshStandardMaterial {...walk} color="#d6cec0" roughness={0.9} polygonOffset polygonOffsetFactor={-1} />
      </mesh>
      <mesh geometry={road} raycast={() => null} receiveShadow>
        <meshStandardMaterial {...asphalt} color="#5d5a5c" roughness={0.75} metalness={0.05} polygonOffset polygonOffsetFactor={-2} />
      </mesh>
      <mesh geometry={red} raycast={() => null} receiveShadow>
        <meshStandardMaterial {...asphalt} color="#a5473a" roughness={0.8} polygonOffset polygonOffsetFactor={-2} />
      </mesh>
      {/* grand carrefour rouge à lignes blanches devant l'hôtel */}
      <mesh rotation-x={-Math.PI / 2} position={[10, 0.085, 27]} raycast={() => null}>
        <planeGeometry args={[110, 30]} />
        <meshStandardMaterial map={crossing} transparent alphaTest={0.3} roughness={0.6} polygonOffset polygonOffsetFactor={-4} />
      </mesh>
      <mesh geometry={lines} raycast={() => null}>
        <meshStandardMaterial map={dash} transparent alphaTest={0.3} color="#ffffff" roughness={0.6} polygonOffset polygonOffsetFactor={-3} />
      </mesh>
      {/* parvis de l'hôtel */}
      <mesh rotation-x={-Math.PI / 2} position={[(s.x0 + s.x1) / 2, 0.07, (s.z0 + s.z1) / 2 - 1]} raycast={() => null} receiveShadow>
        <planeGeometry args={[s.x1 - s.x0, s.z1 - s.z0 - 2]} />
        <meshStandardMaterial {...plaza} color="#e6dccb" roughness={0.22} metalness={0.05} />
      </mesh>
    </group>
  )
}

function offsetLine(pts, d) {
  return pts.map((p, i) => {
    const prev = pts[Math.max(0, i - 1)], next = pts[Math.min(pts.length - 1, i + 1)]
    let dx = next[0] - prev[0], dz = next[1] - prev[1]
    const l = Math.hypot(dx, dz) || 1
    return [p[0] - (dz / l) * d, p[1] + (dx / l) * d]
  })
}

// Points régulièrement espacés le long d'une polyligne.
function sample(pts, step, offset = 0) {
  const out = []
  let carry = step / 2
  for (let i = 1; i < pts.length; i++) {
    const a = pts[i - 1], b = pts[i]
    const len = Math.hypot(b[0] - a[0], b[1] - a[1])
    const dx = (b[0] - a[0]) / len, dz = (b[1] - a[1]) / len
    for (let t = carry; t < len; t += step) out.push({ x: a[0] + dx * t - dz * offset, z: a[1] + dz * t + dx * offset, dir: [dx, dz] })
    carry = (carry - len) % step
    if (carry < 0) carry += step
  }
  return out
}

const avenueWays = city.roads.filter((r) => r.name?.startsWith(AVENUE) && r.type === 'primary')

// ───────────── Dattiers (Phoenix) procéduraux, instanciés — d'après les photos des abords ─────────────
function frondGeometry() {
  const g = new THREE.PlaneGeometry(0.9, 3.6, 1, 10)
  g.translate(0, 1.8, 0)
  const p = g.attributes.position
  for (let i = 0; i < p.count; i++) {
    const y = p.getY(i)
    const t = y / 3.6
    p.setZ(i, -t * t * 0.9 + Math.abs(p.getX(i)) * 0.45) // légère retombée + nervure en V
    p.setX(i, p.getX(i) * (1 - t * 0.85))
  }
  g.computeVertexNormals()
  g.rotateX(-Math.PI / 2)
  return g
}

function usePalmTextures() {
  return useMemo(() => {
    const leaf = canvasTexture(128, 512, (g, w, h) => {
      g.clearRect(0, 0, w, h)
      g.strokeStyle = '#3f5a2a'
      g.lineWidth = 6
      g.beginPath(); g.moveTo(w / 2, h); g.lineTo(w / 2, 0); g.stroke()
      for (let y = 10; y < h; y += 9) {
        const len = (w / 2) * Math.sin((Math.PI * (h - y)) / h) * 0.95 + 6
        for (const s of [-1, 1]) {
          g.strokeStyle = y % 18 ? '#4f6f33' : '#5d7d3c'
          g.lineWidth = 4
          g.beginPath(); g.moveTo(w / 2, y + 6); g.lineTo(w / 2 + s * len, y - 10); g.stroke()
        }
      }
    })
    // écailles en losanges (bases des palmes coupées)
    const bark = canvasTexture(128, 256, (g, w, h) => {
      g.fillStyle = '#4a3b2c'
      g.fillRect(0, 0, w, h)
      const s = 32
      for (let y = 0; y < h + s; y += s / 2) for (let x = ((y / (s / 2)) % 2) * (s / 2); x < w + s; x += s) {
        const grd = g.createLinearGradient(x, y - s / 2, x, y + s / 2)
        grd.addColorStop(0, '#8a7258'); grd.addColorStop(1, '#3d3024')
        g.fillStyle = grd
        g.beginPath(); g.moveTo(x, y - s / 2); g.lineTo(x + s / 2, y); g.lineTo(x, y + s / 2); g.lineTo(x - s / 2, y); g.closePath(); g.fill()
      }
    }, { repeat: [2, 8] })
    return { leaf, bark }
  }, [])
}

export function Palms({ spots }) {
  const trunkRef = useRef(), frondRef = useRef(), strawRef = useRef()
  const { leaf, bark } = usePalmTextures()
  const frond = useMemo(frondGeometry, [])
  const FR = 26
  useLayoutEffect(() => {
    const r = rng(7)
    spots.forEach((s, i) => {
      const H = 6.5 + r() * 4
      const lean = (r() - 0.5) * 0.06
      _o.position.set(s.x, H / 2, s.z)
      _o.rotation.set(lean, r() * 6.28, lean * 0.6)
      _o.scale.set(1, H, 1)
      _o.updateMatrix()
      trunkRef.current.setMatrixAt(i, _o.matrix)
      const top = new THREE.Vector3(0, H / 2, 0).applyEuler(new THREE.Euler(lean, 0, lean * 0.6)).add(new THREE.Vector3(s.x, H / 2, s.z))
      // collerette de paille sous la couronne (palmiers récemment transplantés)
      _o.position.copy(top).add(new THREE.Vector3(0, -0.5, 0))
      _o.rotation.set(lean, 0, lean * 0.6)
      _o.scale.set(1, 1, 1)
      _o.updateMatrix()
      strawRef.current.setMatrixAt(i, _o.matrix)
      for (let k = 0; k < FR; k++) {
        _o.position.copy(top)
        _o.rotation.set(0, (k / FR) * Math.PI * 2 + r() * 0.3, 0, 'YXZ')
        _o.rotateX(-(0.05 + r() * 0.45) - (k % 2 ? 0.35 : 0))
        const sc = 0.85 + r() * 0.3
        _o.scale.set(sc, sc, sc)
        _o.updateMatrix()
        frondRef.current.setMatrixAt(i * FR + k, _o.matrix)
      }
    })
    trunkRef.current.instanceMatrix.needsUpdate = true
    frondRef.current.instanceMatrix.needsUpdate = true
    strawRef.current.instanceMatrix.needsUpdate = true
  }, [spots])
  return (
    <group raycast={() => null}>
      <instancedMesh ref={trunkRef} args={[null, null, spots.length]} castShadow raycast={() => null}>
        <cylinderGeometry args={[0.36, 0.44, 1, 14, 1]} />
        <meshStandardMaterial map={bark} roughness={0.95} />
      </instancedMesh>
      <instancedMesh ref={strawRef} args={[null, null, spots.length]} castShadow raycast={() => null}>
        <cylinderGeometry args={[0.55, 0.42, 1.2, 16, 1]} />
        <meshStandardMaterial color="#c4a36a" roughness={1} />
      </instancedMesh>
      <instancedMesh ref={frondRef} args={[null, null, spots.length * FR]} geometry={frond} castShadow raycast={() => null}>
        <meshStandardMaterial map={leaf} alphaTest={0.35} side={THREE.DoubleSide} color="#a9b98a" roughness={0.8} />
      </instancedMesh>
    </group>
  )
}

// ───────────── Lampadaires + halos au sol ─────────────
function StreetLights({ spots }) {
  const poleRef = useRef(), headRef = useRef(), poolRef = useRef()
  const pool = useMemo(() => canvasTexture(128, 128, (g, w) => {
    const grd = g.createRadialGradient(w / 2, w / 2, 0, w / 2, w / 2, w / 2)
    grd.addColorStop(0, 'rgba(255,190,120,0.55)')
    grd.addColorStop(1, 'rgba(255,190,120,0)')
    g.fillStyle = grd
    g.fillRect(0, 0, w, w)
  }), [])
  useLayoutEffect(() => {
    spots.forEach((s, i) => {
      const rot = Math.atan2(s.toRoad[0], s.toRoad[1])
      _o.position.set(s.x, 4.5, s.z); _o.rotation.set(0, rot, 0); _o.scale.set(1, 9, 1); _o.updateMatrix()
      poleRef.current.setMatrixAt(i, _o.matrix)
      _o.position.set(s.x + s.toRoad[0] * 1.3, 8.85, s.z + s.toRoad[1] * 1.3); _o.scale.set(0.35, 0.16, 1.3); _o.updateMatrix()
      headRef.current.setMatrixAt(i, _o.matrix)
      _o.position.set(s.x + s.toRoad[0] * 2, 0.09, s.z + s.toRoad[1] * 2); _o.rotation.set(-Math.PI / 2, 0, 0); _o.scale.set(14, 14, 1); _o.updateMatrix()
      poolRef.current.setMatrixAt(i, _o.matrix)
    })
    for (const r of [poleRef, headRef, poolRef]) r.current.instanceMatrix.needsUpdate = true
  }, [spots])
  return (
    <group raycast={() => null}>
      <instancedMesh ref={poleRef} args={[null, null, spots.length]} raycast={() => null}>
        <cylinderGeometry args={[0.07, 0.1, 1, 8]} />
        <meshStandardMaterial color="#3b3d42" metalness={0.7} roughness={0.4} />
      </instancedMesh>
      <instancedMesh ref={headRef} args={[null, null, spots.length]} raycast={() => null}>
        <boxGeometry />
        <meshBasicMaterial color={new THREE.Color(3, 2.2, 1.4)} toneMapped={false} />
      </instancedMesh>
      <instancedMesh ref={poolRef} args={[null, null, spots.length]} raycast={() => null}>
        <planeGeometry />
        <meshBasicMaterial map={pool} transparent depthWrite={false} blending={THREE.AdditiveBlending} />
      </instancedMesh>
    </group>
  )
}

// ───────────── Traînées de phares (pose longue de la photo) ─────────────
// Chaque voiture laisse une longue traînée continue, brillante à l'avant et qui s'éteint vers l'arrière.
const TRAIL = 34
const trailGeo = (() => {
  const g = new THREE.BoxGeometry(1, 1, 1)
  // tête de la traînée vers +z (lookAt oriente +z vers la direction de marche)
  g.translate(0, 0, -0.5)
  return g
})()
const trailMats = new Map()
function trailMaterial(color) {
  const key = color.getHexString()
  if (!trailMats.has(key)) {
    trailMats.set(key, new THREE.ShaderMaterial({
      uniforms: { uColor: { value: color } },
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      vertexShader: `varying float vK;
        void main(){ vK = position.z + 1.0; gl_Position = projectionMatrix * modelViewMatrix * instanceMatrix * vec4(position, 1.0); }`,
      fragmentShader: `uniform vec3 uColor; varying float vK;
        void main(){ gl_FragColor = vec4(uColor * pow(clamp(vK, 0.0, 1.0), 1.6), 1.0); }`,
    }))
  }
  return trailMats.get(key)
}
function Traffic() {
  const lanes = useMemo(() => avenueWays.flatMap((w, wi) => [-1.8, 1.8].map((off) => {
    const pts = offsetLine(w.pts, off).map(([x, z]) => new THREE.Vector3(x, 0.75, z))
    return { curve: new THREE.CatmullRomCurve3(pts), color: wi % 2 ? new THREE.Color(4, 0.35, 0.25) : new THREE.Color(4, 3.4, 2.4) }
  })), [])
  const PER = 14
  const refs = useRef([])
  const state = useMemo(() => lanes.map(() => Array.from({ length: PER }, (_, i) => ({ t: i / PER + Math.random() * 0.02, v: 0.012 + Math.random() * 0.01 }))), [lanes])
  const tmp = useMemo(() => ({ p: new THREE.Vector3(), q: new THREE.Vector3() }), [])
  useFrame((_, dt) => {
    lanes.forEach((lane, li) => {
      const mesh = refs.current[li]
      if (!mesh) return
      state[li].forEach((c, i) => {
        c.t = (c.t + c.v * dt) % 1
        lane.curve.getPointAt(c.t, tmp.p)
        lane.curve.getPointAt(Math.min(1, c.t + 0.004), tmp.q)
        _o.position.copy(tmp.p)
        _o.lookAt(tmp.q)
        _o.scale.set(0.12, 0.08, TRAIL)
        _o.updateMatrix()
        mesh.setMatrixAt(i, _o.matrix)
      })
      mesh.instanceMatrix.needsUpdate = true
    })
  })
  return lanes.map((lane, li) => (
    <instancedMesh key={li} ref={(m) => (refs.current[li] = m)} args={[null, null, PER]} raycast={() => null} frustumCulled={false}>
      <primitive object={trailGeo} attach="geometry" />
      <primitive object={trailMaterial(lane.color)} attach="material" />
    </instancedMesh>
  ))
}

export default function City({ plazaPalms }) {
  const { palms, lights } = useMemo(() => {
    const palms = [...plazaPalms]
    const lights = []
    avenueWays.forEach((w, wi) => {
      const side = wi % 2 ? 1 : -1
      for (const s of sample(w.pts, 14, side * (w.w / 2 + 2.2))) if (Math.abs(s.x) < 160) palms.push({ x: s.x, z: s.z })
      for (const s of sample(w.pts, 28, side * (w.w / 2 + 1))) {
        if (Math.abs(s.x) < 260) lights.push({ x: s.x, z: s.z, toRoad: [s.dir[1] * side, -s.dir[0] * side] })
      }
    })
    // pas de palmier dans l'emprise de l'hôtel
    const s = city.site
    return { palms: palms.filter((p) => plazaPalms.includes(p) || !(p.x > s.x0 && p.x < s.x1 && p.z > s.z0 && p.z < s.z1 - 2)), lights }
  }, [plazaPalms])
  return (
    <group>
      <Buildings />
      <Streets />
      <Palms spots={palms} />
      <StreetLights spots={lights} />
      <Traffic />
    </group>
  )
}
