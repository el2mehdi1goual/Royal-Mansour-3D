import { useLayoutEffect, useMemo, useRef } from 'react'
import { RoundedBox } from '@react-three/drei'
import * as THREE from 'three'
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js'
import { useMats } from './furniture'

// Mobilier relevé sur les photos du dossier « Photos_Royal_Mansour_Casablanca ».
// Chaque pièce indique la photo où elle apparaît.
const HALF = Math.PI / 2
const _o = new THREE.Object3D()

function Glow({ position, intensity = 2.5, distance = 4, color = '#ffc98a' }) {
  return <pointLight position={position} intensity={intensity} distance={distance} decay={2} color={color} />
}

const lathe = (pts, seg = 48) => new THREE.LatheGeometry(pts.map(([x, y]) => new THREE.Vector2(x, y)), seg)

// Guéridon : plateau en bois verni à fil rayonnant + bague laiton, pied conique en acajou laqué
// (Deluxe, Premier, Junior Deluxe, Junior Premier, Corner).
export function PedestalTable({ radius = 0.45, height = 0.62, top, ...props }) {
  const m = useMats()
  const base = useMemo(() => lathe([[0.001, 0], [radius * 0.62, 0], [radius * 0.55, height * 0.25], [radius * 0.3, height * 0.85], [radius * 0.32, height - 0.05], [0.001, height - 0.05]]), [radius, height])
  return (
    <group {...props}>
      <mesh geometry={base} material={m.mahogany} castShadow receiveShadow />
      <mesh position={[0, height - 0.06, 0]} material={m.brass}><cylinderGeometry args={[radius * 0.34, radius * 0.34, 0.05, 32]} /></mesh>
      <mesh position={[0, height, 0]} material={top ?? m.veneerTop} castShadow receiveShadow><cylinderGeometry args={[radius, radius * 0.97, 0.05, 64]} /></mesh>
    </group>
  )
}

// Chevet tambour laqué cerclé de laiton, plateau marbre (Premier, Junior).
export function DrumNightstand({ ...props }) {
  const m = useMats()
  return (
    <group {...props}>
      <mesh position={[0, 0.3, 0]} material={m.mahogany} castShadow><cylinderGeometry args={[0.3, 0.3, 0.46, 48]} /></mesh>
      {[0.12, 0.42].map((y) => <mesh key={y} position={[0, y, 0]} material={m.brass}><torusGeometry args={[0.302, 0.008, 6, 48]} /></mesh>)}
      <mesh position={[0, 0.555, 0]} rotation-x={HALF} material={m.brass}><torusGeometry args={[0.31, 0.01, 6, 48]} /></mesh>
      <mesh position={[0, 0.56, 0]} material={m.marble}><cylinderGeometry args={[0.31, 0.31, 0.03, 48]} /></mesh>
      {[0, 2.1, 4.2].map((a) => <mesh key={a} position={[Math.cos(a) * 0.24, 0.035, Math.sin(a) * 0.24]} material={m.brass}><cylinderGeometry args={[0.012, 0.012, 0.07, 8]} /></mesh>)}
    </group>
  )
}

// Minibar galbé en acajou laqué, bandes laiton, plateau marbre et étagère haute (toutes les chambres).
export function Minibar({ width = 2.2, ...props }) {
  const m = useMats()
  const body = useMemo(() => {
    const s = new THREE.Shape()
    const w = width / 2, d = 0.28
    s.moveTo(-w + d, -d); s.lineTo(w - d, -d); s.absarc(w - d, 0, d, -HALF, HALF, false); s.lineTo(-w + d, d); s.absarc(-w + d, 0, d, HALF, HALF * 3, false)
    const g = new THREE.ExtrudeGeometry(s, { depth: 0.82, bevelEnabled: false, curveSegments: 24 })
    g.rotateX(-HALF)
    return { g, s }
  }, [width])
  const top = useMemo(() => { const g = new THREE.ExtrudeGeometry(body.s, { depth: 0.04, bevelEnabled: false, curveSegments: 24 }); g.rotateX(-HALF); return g }, [body])
  return (
    <group {...props}>
      <mesh geometry={body.g} material={m.mahogany} castShadow receiveShadow position={[0, 0.06, 0]} />
      {[0.3, 0.6].map((y) => <mesh key={y} geometry={top} material={m.brass} position={[0, y, 0]} scale={[1.005, 0.25, 1.01]} />)}
      <mesh geometry={top} material={m.marble} position={[0, 0.88, 0]} scale={[1.02, 1, 1.04]} />
      <group position={[width * 0.22, 0.92, 0]}>
        {[[-0.3, -0.2], [0.3, -0.2], [-0.3, 0.2], [0.3, 0.2]].map(([x, z], i) => <mesh key={i} position={[x, 0.18, z]} material={m.brass}><cylinderGeometry args={[0.012, 0.012, 0.36, 8]} /></mesh>)}
        <mesh position={[0, 0.37, 0]} material={m.marble}><boxGeometry args={[0.7, 0.03, 0.46]} /></mesh>
      </group>
    </group>
  )
}

// Applique « cloche » dorée à bras (Premier, Junior Deluxe, Junior Premier).
export function BellLamp(props) {
  const m = useMats()
  const bell = useMemo(() => lathe([[0.001, 0.2], [0.04, 0.2], [0.05, 0.16], [0.09, 0.1], [0.12, 0.02], [0.13, 0], [0.12, 0], [0.08, 0.08], [0.001, 0.12]]), [])
  return (
    <group {...props}>
      <mesh position={[0, 0, -0.18]} material={m.brass}><boxGeometry args={[0.06, 0.12, 0.02]} /></mesh>
      <mesh position={[0, 0.02, -0.09]} rotation-x={HALF} material={m.brass}><cylinderGeometry args={[0.008, 0.008, 0.2, 6]} /></mesh>
      <mesh geometry={bell} material={m.brass} position={[0, -0.18, 0]} castShadow />
      <mesh position={[0, -0.17, 0]} rotation-x={HALF}><circleGeometry args={[0.1, 24]} /><meshBasicMaterial color={new THREE.Color(4, 3, 1.8)} toneMapped={false} side={THREE.DoubleSide} /></mesh>
      <Glow position={[0, -0.3, 0.1]} intensity={1.6} distance={2.5} />
    </group>
  )
}

// Miroir rond à couronne bois et laiton décalée (Premier, Corner, Junior Premier).
export function RingMirror({ radius = 0.55, ...props }) {
  const m = useMats()
  return (
    <group {...props}>
      <mesh material={m.walnut} castShadow><torusGeometry args={[radius + 0.08, 0.09, 16, 64]} /></mesh>
      <mesh position={[0.06, 0.04, 0.05]} material={m.brass}><torusGeometry args={[radius + 0.02, 0.025, 12, 64, Math.PI * 1.3]} /></mesh>
      <mesh position={[0, 0, 0.01]}><circleGeometry args={[radius, 64]} /><meshStandardMaterial color="#cfd6db" metalness={1} roughness={0.03} /></mesh>
    </group>
  )
}

// Miroir soleil à cadre bois sculpté (Vintage).
export function SunMirror({ radius = 0.7, ...props }) {
  const m = useMats()
  const teeth = useMemo(() => mergeGeometries(Array.from({ length: 36 }, (_, i) => {
    const g = new THREE.BoxGeometry(0.06, 0.16, 0.06)
    g.translate(0, radius + 0.1, 0)
    g.rotateZ((i / 36) * Math.PI * 2)
    return g
  })), [radius])
  return (
    <group {...props}>
      <mesh material={m.walnut} castShadow><torusGeometry args={[radius + 0.05, 0.08, 12, 64]} /></mesh>
      <mesh geometry={teeth} material={m.walnut} castShadow />
      <mesh position={[0, 0, 0.02]}><circleGeometry args={[radius, 64]} /><meshStandardMaterial color="#d8c8b4" metalness={1} roughness={0.05} /></mesh>
    </group>
  )
}

// Fauteuil cabriolet à coque enveloppante, pieds fuselés sombres (Junior Deluxe, Junior Premier, Corner).
export function TubChair({ color, leather = true, ...props }) {
  const m = useMats()
  const mat = useMemo(() => (leather ? m.ivoryLeather : m.vel(color ?? '#e9dcc4')), [m, color, leather])
  const shell = useMemo(() => {
    const s = new THREE.Shape()
    s.absarc(0, 0, 0.42, -0.35, Math.PI + 0.35, false)
    s.absarc(0, 0, 0.32, Math.PI + 0.35, -0.35, true)
    const g = new THREE.ExtrudeGeometry(s, { depth: 0.46, bevelEnabled: true, bevelSize: 0.04, bevelThickness: 0.04, bevelSegments: 4, curveSegments: 32 })
    g.rotateX(-HALF)
    return g
  }, [])
  return (
    <group {...props}>
      <mesh geometry={shell} material={mat} position={[0, 0.3, 0.05]} rotation-y={Math.PI} castShadow />
      <RoundedBox args={[0.68, 0.14, 0.62]} radius={0.06} smoothness={4} position={[0, 0.38, 0.04]} material={mat} castShadow />
      {[[-0.26, 0.24], [0.26, 0.24], [-0.24, -0.2], [0.24, -0.2]].map(([x, z], i) => (
        <mesh key={i} position={[x, 0.15, z]} rotation={[z > 0 ? 0.15 : -0.15, 0, 0]} material={m.blackSteel}><cylinderGeometry args={[0.018, 0.012, 0.32, 8]} /></mesh>
      ))}
    </group>
  )
}

// Chaise de bureau en velours taupe, dossier évidé, pieds fuselés à sabots laiton (Deluxe, Premier).
export function VelvetDeskChair({ color = '#8c7b6b', ...props }) {
  const m = useMats()
  const mat = useMemo(() => m.vel(color), [m, color])
  return (
    <group {...props}>
      <RoundedBox args={[0.5, 0.1, 0.48]} radius={0.045} smoothness={4} position={[0, 0.47, 0]} material={mat} castShadow />
      <mesh position={[0, 0.78, -0.2]} rotation-x={-0.12} material={mat} castShadow><cylinderGeometry args={[0.27, 0.27, 0.36, 32, 1, true, -1.1, 2.2]} /></mesh>
      {[[-0.2, 0.2], [0.2, 0.2], [-0.2, -0.2], [0.2, -0.2]].map(([x, z], i) => (
        <group key={i} position={[x, 0, z]} rotation={[z > 0 ? 0.1 : -0.1, 0, x > 0 ? -0.06 : 0.06]}>
          <mesh position={[0, 0.24, 0]} material={m.rosewood}><cylinderGeometry args={[0.02, 0.012, 0.44, 8]} /></mesh>
          <mesh position={[0, 0.03, 0]} material={m.brass}><cylinderGeometry args={[0.013, 0.012, 0.06, 8]} /></mesh>
        </group>
      ))}
    </group>
  )
}

// Canapé capitonné en côtes verticales, droit ou d'angle (Signature : rouille ; Privilège : marine).
export function ChannelSofa({ width = 2.6, depth = 1.0, color = '#a8452a', corner = 0, cushions = [], ...props }) {
  const m = useMats()
  const mat = useMemo(() => m.vel(color, '#ffd0b0'), [m, color])
  const cush = useMemo(() => cushions.map((c) => m.vel(c)), [m, cushions])
  const ribs = Math.round(width / 0.22)
  const Run = ({ w, ...p }) => (
    <group {...p}>
      <RoundedBox args={[w, 0.4, depth]} radius={0.08} smoothness={4} position={[0, 0.22, 0]} material={mat} castShadow receiveShadow />
      {Array.from({ length: Math.round(w / 0.22) }, (_, i) => (
        <RoundedBox key={i} args={[w / Math.round(w / 0.22) - 0.01, 0.5, 0.2]} radius={0.08} smoothness={3} position={[-w / 2 + (i + 0.5) * (w / Math.round(w / 0.22)), 0.62, -depth / 2 + 0.1]} material={mat} castShadow />
      ))}
    </group>
  )
  return (
    <group {...props}>
      <Run w={width} />
      {corner > 0 && <Run w={corner} position={[width / 2 - depth / 2, 0, corner / 2 - depth / 2]} rotation-y={-HALF} />}
      {cush.map((c, i) => <RoundedBox key={i} args={[0.5, 0.44, 0.15]} radius={0.07} smoothness={4} position={[-width / 2 + 0.5 + i * 0.6, 0.66, -depth / 2 + 0.3]} rotation-x={-0.25} material={c} castShadow />)}
    </group>
  )
}

// Paravent ajouré en noyer à boucles arrondies (Signature, Privilège).
export function LatticeScreen({ width = 2.4, height = 2.7, ...props }) {
  const m = useMats()
  const geo = useMemo(() => {
    const parts = []
    const loop = (cx, cy, w, h) => {
      const s = new THREE.Shape()
      const r = Math.min(w, h) * 0.3
      s.moveTo(cx - w / 2 + r, cy - h / 2); s.lineTo(cx + w / 2 - r, cy - h / 2); s.quadraticCurveTo(cx + w / 2, cy - h / 2, cx + w / 2, cy - h / 2 + r)
      s.lineTo(cx + w / 2, cy + h / 2 - r); s.quadraticCurveTo(cx + w / 2, cy + h / 2, cx + w / 2 - r, cy + h / 2)
      s.lineTo(cx - w / 2 + r, cy + h / 2); s.quadraticCurveTo(cx - w / 2, cy + h / 2, cx - w / 2, cy + h / 2 - r)
      s.lineTo(cx - w / 2, cy - h / 2 + r); s.quadraticCurveTo(cx - w / 2, cy - h / 2, cx - w / 2 + r, cy - h / 2)
      const t = 0.035
      const hole = new THREE.Path()
      const iw = w - t * 2, ih = h - t * 2, ir = Math.max(0.01, r - t)
      hole.moveTo(cx - iw / 2 + ir, cy - ih / 2); hole.lineTo(cx + iw / 2 - ir, cy - ih / 2); hole.quadraticCurveTo(cx + iw / 2, cy - ih / 2, cx + iw / 2, cy - ih / 2 + ir)
      hole.lineTo(cx + iw / 2, cy + ih / 2 - ir); hole.quadraticCurveTo(cx + iw / 2, cy + ih / 2, cx + iw / 2 - ir, cy + ih / 2)
      hole.lineTo(cx - iw / 2 + ir, cy + ih / 2); hole.quadraticCurveTo(cx - iw / 2, cy + ih / 2, cx - iw / 2, cy + ih / 2 - ir)
      hole.lineTo(cx - iw / 2, cy - ih / 2 + ir); hole.quadraticCurveTo(cx - iw / 2, cy - ih / 2, cx - iw / 2 + ir, cy - ih / 2)
      s.holes.push(hole)
      parts.push(new THREE.ExtrudeGeometry(s, { depth: 0.05, bevelEnabled: true, bevelSize: 0.008, bevelThickness: 0.008, bevelSegments: 2, curveSegments: 6 }))
    }
    const cols = Math.round(width / 0.4), cw = width / cols
    for (let c = 0; c < cols; c++) for (let y = 0.15, k = 0; y < height - 0.3; k++) {
      const h = (k + c) % 3 === 0 ? 0.62 : 0.38
      loop(-width / 2 + (c + 0.5) * cw + ((k % 2) * cw) / 4 - cw / 8, y + h / 2, cw * (k % 3 === 1 ? 0.7 : 0.92), h)
      y += h + 0.03
    }
    const frame = new THREE.BoxGeometry(width + 0.08, 0.06, 0.07); frame.translate(0, height, 0.025); parts.push(frame)
    const frame2 = new THREE.BoxGeometry(width + 0.08, 0.06, 0.07); frame2.translate(0, 0.03, 0.025); parts.push(frame2)
    for (const s of [-1, 1]) { const f = new THREE.BoxGeometry(0.06, height, 0.07); f.translate((s * (width + 0.02)) / 2, height / 2, 0.025); parts.push(f) }
    return mergeGeometries(parts.map((p) => p.toNonIndexed ? (p.index ? p.toNonIndexed() : p) : p).map((p) => { p.clearGroups(); if (!p.attributes.uv) return p; return p }))
  }, [width, height])
  return <mesh geometry={geo} material={m.walnut} castShadow {...props} />
}

// Lustre « couronne » en laiton : tiges recourbées autour d'un fût cannelé (Signature, Privilège).
export function CrownChandelier({ ceiling = 3.1, ...props }) {
  const m = useMats()
  const arms = useMemo(() => {
    const parts = []
    for (let i = 0; i < 16; i++) {
      const a = (i / 16) * Math.PI * 2
      const c = new THREE.CatmullRomCurve3([new THREE.Vector3(0, 0, 0), new THREE.Vector3(0.18, -0.35, 0), new THREE.Vector3(0.5, -0.45, 0), new THREE.Vector3(0.62, -0.15, 0)])
      const g = new THREE.TubeGeometry(c, 16, 0.018, 6)
      g.rotateY(a)
      parts.push(g)
    }
    return mergeGeometries(parts)
  }, [])
  return (
    <group position={[0, ceiling, 0]} {...props}>
      <mesh position={[0, -0.25, 0]} material={m.brass}><cylinderGeometry args={[0.012, 0.012, 0.5, 6]} /></mesh>
      <mesh position={[0, -0.75, 0]} material={m.brass} castShadow><cylinderGeometry args={[0.12, 0.08, 0.55, 16, 1, true]} /></mesh>
      <mesh geometry={arms} material={m.brass} position={[0, -0.75, 0]} castShadow />
      <Glow position={[0, -1.1, 0]} intensity={4} distance={6} />
    </group>
  )
}

// Lustre en cascade de tiges laiton et perles de verre (suites d'exception, Royale, Princière).
export function BeadCascade({ radius = 2, drop = 2.8, count = 260, ceiling = 5.4, ...props }) {
  const rods = useRef(), beads = useRef()
  useLayoutEffect(() => {
    let s = 7
    const r = () => ((s = (s * 16807) % 2147483647) / 2147483647)
    for (let i = 0; i < count; i++) {
      const a = r() * Math.PI * 2, d = Math.sqrt(r()) * radius, L = 0.6 + r() * drop
      _o.position.set(Math.cos(a) * d, ceiling - L / 2, Math.sin(a) * d); _o.rotation.set(0, 0, 0); _o.scale.set(1, L, 1); _o.updateMatrix()
      rods.current.setMatrixAt(i, _o.matrix)
      _o.position.set(Math.cos(a) * d, ceiling - L, Math.sin(a) * d); _o.scale.set(1, 1, 1); _o.updateMatrix()
      beads.current.setMatrixAt(i, _o.matrix)
    }
    rods.current.instanceMatrix.needsUpdate = true
    beads.current.instanceMatrix.needsUpdate = true
  }, [radius, drop, count, ceiling])
  return (
    <group {...props}>
      <instancedMesh ref={rods} args={[null, null, count]}><cylinderGeometry args={[0.006, 0.006, 1, 5]} /><meshStandardMaterial color="#c9a15a" metalness={1} roughness={0.25} /></instancedMesh>
      <instancedMesh ref={beads} args={[null, null, count]}><sphereGeometry args={[0.05, 12, 8]} /><meshPhysicalMaterial color="#fff6e8" roughness={0.05} transmission={0.6} thickness={0.1} emissive="#ffcf8a" emissiveIntensity={0.35} /></instancedMesh>
      <Glow position={[0, ceiling - drop * 0.6, 0]} intensity={8} distance={10} />
    </group>
  )
}

// Lustre à branches en laiton et abat-jour noirs (salle à manger Executive).
export function BranchChandelier({ ceiling = 3, ...props }) {
  const m = useMats()
  return (
    <group position={[0, ceiling, 0]} {...props}>
      <mesh position={[0, -0.45, 0]} material={m.brass}><cylinderGeometry args={[0.03, 0.03, 0.9, 10]} /></mesh>
      {Array.from({ length: 8 }, (_, i) => {
        const a = (i / 8) * Math.PI * 2, rr = i % 2 ? 0.55 : 0.8
        return (
          <group key={i} rotation-y={a}>
            <mesh position={[rr / 2, -0.9 + (i % 2) * 0.12, 0]} rotation-z={HALF} material={m.brass}><cylinderGeometry args={[0.012, 0.012, rr, 6]} /></mesh>
            <mesh position={[rr, -0.92 + (i % 2) * 0.12, 0]} material={m.glossBlack}><cylinderGeometry args={[0.1, 0.1, 0.07, 20]} /></mesh>
          </group>
        )
      })}
      <Glow position={[0, -1.1, 0]} intensity={4} distance={5} />
    </group>
  )
}

// Lampadaire à globes de verre (Signature, Privilège) et lampadaire « demi-sphère » noir et laiton (Junior Premier, Privilège).
export function GlobeFloorLamp(props) {
  const m = useMats()
  const globes = [[0.18, 1.5, 0], [-0.12, 1.3, 0.08], [0.15, 1.05, -0.1], [-0.1, 0.8, 0], [0.05, 1.7, 0.05]]
  return (
    <group {...props}>
      <mesh position={[0, 0.02, 0]} material={m.blackSteel}><cylinderGeometry args={[0.16, 0.18, 0.03, 24]} /></mesh>
      <mesh position={[0, 0.85, 0]} material={m.blackSteel}><cylinderGeometry args={[0.012, 0.012, 1.7, 6]} /></mesh>
      {globes.map((p, i) => (
        <group key={i}>
          <mesh position={[p[0] / 2, p[1], p[2] / 2]} rotation-z={HALF} material={m.brass}><cylinderGeometry args={[0.008, 0.008, Math.abs(p[0]) + 0.02, 6]} /></mesh>
          <mesh position={p}><sphereGeometry args={[0.08, 20, 14]} /><meshBasicMaterial color={new THREE.Color(2.6, 2.2, 1.7)} toneMapped={false} /></mesh>
        </group>
      ))}
      <Glow position={[0, 1.3, 0.2]} intensity={2.5} distance={4} />
    </group>
  )
}

export function DomeFloorLamp(props) {
  const m = useMats()
  return (
    <group {...props}>
      <mesh position={[0, 0.015, 0]} material={m.brass}><cylinderGeometry args={[0.2, 0.2, 0.03, 32]} /></mesh>
      <mesh position={[0, 0.75, 0]} material={m.brass}><cylinderGeometry args={[0.012, 0.012, 1.5, 8]} /></mesh>
      <mesh position={[0, 1.42, 0]} material={m.brass}><torusGeometry args={[0.24, 0.01, 6, 32]} /></mesh>
      <mesh position={[0, 1.42, 0]} rotation-x={-0.6} material={m.glossBlack}><sphereGeometry args={[0.22, 24, 12, 0, Math.PI * 2, 0, HALF]} /></mesh>
      <Glow position={[0, 1.3, 0.15]} intensity={2} distance={3.5} />
    </group>
  )
}

// Colonne ronde habillée de bois et cerclée de laiton (Signature) ou de bronze (Exception).
export function Column({ height = 3.1, radius = 0.35, bronze = false, ...props }) {
  const m = useMats()
  return (
    <group {...props}>
      <mesh position={[0, height / 2, 0]} material={bronze ? m.bronze : m.walnut} castShadow receiveShadow><cylinderGeometry args={[radius, radius, height, 40]} /></mesh>
      {[height * 0.32, height * 0.62].map((y) => <mesh key={y} position={[0, y, 0]} material={m.brass}><cylinderGeometry args={[radius + 0.006, radius + 0.006, 0.03, 40]} /></mesh>)}
    </group>
  )
}

// Table basse rectangulaire : plateau marbre, ceinture acajou et laiton (Junior Deluxe, Junior Premier).
export function MarbleBlockTable({ size = [1.0, 0.42, 0.7], ...props }) {
  const m = useMats()
  const [w, h, d] = size
  return (
    <group {...props}>
      <RoundedBox args={[w, h - 0.05, d]} radius={0.03} position={[0, (h - 0.05) / 2, 0]} material={m.mahogany} castShadow />
      <mesh position={[0, h - 0.025, 0]} material={m.marble} castShadow><boxGeometry args={[w + 0.02, 0.05, d + 0.02]} /></mesh>
      <mesh position={[0, h - 0.06, 0]} material={m.brass}><boxGeometry args={[w + 0.03, 0.02, d + 0.03]} /></mesh>
    </group>
  )
}

// ─── Suite Vintage ───
export function RibbedSideboard({ width = 2.4, ...props }) {
  const m = useMats()
  const ribs = Math.round(width / 0.05)
  return (
    <group {...props}>
      <RoundedBox args={[width, 0.75, 0.5]} radius={0.02} position={[0, 0.55, 0]} material={m.walnut} castShadow />
      {Array.from({ length: ribs }, (_, i) => <mesh key={i} position={[-width / 2 + (i + 0.5) * (width / ribs), 0.55, 0.255]} material={m.walnut}><cylinderGeometry args={[0.018, 0.018, 0.7, 6]} /></mesh>)}
      {[-0.375, -0.125, 0.125, 0.375].map((k) => <mesh key={k} position={[k * width, 0.78, 0.29]} rotation-x={HALF} material={m.brass}><torusGeometry args={[0.035, 0.008, 6, 20]} /></mesh>)}
      {[-1, 1].map((s) => <mesh key={s} position={[s * (width / 2 - 0.15), 0.09, 0]} material={m.walnut}><boxGeometry args={[0.06, 0.18, 0.4]} /></mesh>)}
    </group>
  )
}

export function HexTable({ height = 0.42, dark = false, ...props }) {
  const m = useMats()
  return (
    <group {...props}>
      <mesh position={[0, height, 0]} material={dark ? m.glossBlack : m.veneerTop} castShadow><cylinderGeometry args={[0.32, 0.32, 0.03, 6]} /></mesh>
      {[0, 2.09, 4.19].map((a) => (
        <group key={a} rotation-y={a}>
          <mesh position={[0.18, height / 2, 0.06]} rotation={[0, 0, 0.32]} material={m.blackSteel}><cylinderGeometry args={[0.008, 0.008, height + 0.02, 6]} /></mesh>
          <mesh position={[0.18, height / 2, -0.06]} rotation={[0, 0, -0.32]} material={m.blackSteel}><cylinderGeometry args={[0.008, 0.008, height + 0.02, 6]} /></mesh>
        </group>
      ))}
    </group>
  )
}

// Chaise longue en cuir tressé sur piètement bois courbé (Vintage).
export function WovenLounger(props) {
  const m = useMats()
  const path = useMemo(() => new THREE.CatmullRomCurve3([new THREE.Vector3(0, 0.05, 0.75), new THREE.Vector3(0, 0.3, 0.5), new THREE.Vector3(0, 0.35, 0), new THREE.Vector3(0, 0.55, -0.4), new THREE.Vector3(0, 0.95, -0.7)]), [])
  const seat = useMemo(() => {
    const pts = path.getPoints(30)
    const g = new THREE.BufferGeometry()
    const pos = [], idx = []
    pts.forEach((p, i) => { pos.push(-0.3, p.y, p.z, 0.3, p.y, p.z); if (i) { const k = (i - 1) * 2; idx.push(k, k + 1, k + 2, k + 1, k + 3, k + 2) } })
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals()
    return g
  }, [path])
  const rail = useMemo(() => new THREE.TubeGeometry(new THREE.CatmullRomCurve3([new THREE.Vector3(0, 0, 0.6), new THREE.Vector3(0, 0.32, 0.45), new THREE.Vector3(0, 0.3, -0.1), new THREE.Vector3(0, 0, -0.35)]), 24, 0.03, 8), [])
  return (
    <group {...props}>
      <mesh geometry={seat} castShadow><meshStandardMaterial color="#8a4a26" roughness={0.55} side={THREE.DoubleSide} /></mesh>
      {[-0.32, 0.32].map((x) => <mesh key={x} geometry={rail} position={[x, 0, 0]} material={m.honeyWood} castShadow />)}
    </group>
  )
}

// ─── Suites d'exception ───
// Escalier hélicoïdal à limon blanc et garde-corps en bois laqué (Prestige Duplex, Princière).
export function SpiralStair({ height = 5.4, radius = 1.6, turns = 0.85, ...props }) {
  const m = useMats()
  const steps = Math.round(height / 0.18)
  const geo = useMemo(() => {
    const parts = []
    for (let i = 0; i < steps; i++) {
      const a = (i / steps) * turns * Math.PI * 2
      const g = new THREE.BoxGeometry(radius - 0.25, 0.05, 0.34)
      g.translate((radius - 0.25) / 2 + 0.25, 0, 0)
      g.rotateY(-a)
      g.translate(0, (i + 1) * (height / steps), 0)
      parts.push(g)
    }
    return mergeGeometries(parts)
  }, [steps, radius, height, turns])
  const stringer = useMemo(() => {
    const pts = Array.from({ length: 60 }, (_, i) => { const t = i / 59, a = t * turns * Math.PI * 2; return new THREE.Vector3(Math.cos(a) * radius, t * height + 0.1, Math.sin(a) * radius) })
    return new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 120, 0.12, 8)
  }, [radius, height, turns])
  const rail = useMemo(() => {
    const pts = Array.from({ length: 60 }, (_, i) => { const t = i / 59, a = t * turns * Math.PI * 2; return new THREE.Vector3(Math.cos(a) * radius, t * height + 1.0, Math.sin(a) * radius) })
    return new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 120, 0.035, 8)
  }, [radius, height, turns])
  return (
    <group {...props}>
      <mesh geometry={geo} material={m.walnut} castShadow receiveShadow />
      <mesh geometry={stringer} castShadow><meshStandardMaterial color="#f1ece4" roughness={0.6} /></mesh>
      <mesh geometry={rail} material={m.glossBlack} castShadow />
    </group>
  )
}

// Fauteuil « nounours » en peau lainée (Princière).
export function TeddyChair(props) {
  const m = useMats()
  const mat = useMemo(() => new THREE.MeshPhysicalMaterial({ color: '#e8e0d4', roughness: 1, sheen: 1, sheenRoughness: 0.9, sheenColor: new THREE.Color('#ffffff') }), [])
  return (
    <group {...props}>
      <mesh position={[0, 0.48, 0]} scale={[1, 0.85, 0.95]} material={mat} castShadow><sphereGeometry args={[0.48, 32, 24]} /></mesh>
      <mesh position={[0, 0.62, 0.18]} scale={[0.8, 0.4, 0.7]}><sphereGeometry args={[0.4, 24, 16]} /><meshStandardMaterial color="#d6cdc0" roughness={1} /></mesh>
      {[[-0.25, 0.22], [0.25, 0.22], [-0.22, -0.22], [0.22, -0.22]].map(([x, z], i) => <mesh key={i} position={[x, 0.06, z]} material={m.walnut}><cylinderGeometry args={[0.03, 0.02, 0.14, 8]} /></mesh>)}
    </group>
  )
}

// Murs en bois cannelé (lames verticales) — suites d'exception.
export function FlutedWall({ width = 4, height = 5.4, ...props }) {
  const m = useMats()
  const n = Math.round(width / 0.09)
  const ref = useRef()
  useLayoutEffect(() => {
    for (let i = 0; i < n; i++) { _o.position.set(-width / 2 + (i + 0.5) * (width / n), height / 2, 0); _o.rotation.set(0, 0, 0); _o.scale.set(1, height, 1); _o.updateMatrix(); ref.current.setMatrixAt(i, _o.matrix) }
    ref.current.instanceMatrix.needsUpdate = true
  }, [n, width, height])
  return (
    <group {...props}>
      <instancedMesh ref={ref} args={[null, null, n]} material={m.rosewood} castShadow receiveShadow><cylinderGeometry args={[0.04, 0.04, 1, 10, 1, false, 0, Math.PI]} /></instancedMesh>
    </group>
  )
}

// Piano à queue noir laqué (Prestige Duplex).
export function GrandPiano(props) {
  const m = useMats()
  const body = useMemo(() => {
    const s = new THREE.Shape()
    s.moveTo(0, 0); s.lineTo(1.5, 0); s.lineTo(1.5, 0.4); s.bezierCurveTo(1.5, 1.2, 0.9, 1.1, 0.7, 1.6); s.bezierCurveTo(0.55, 2.0, 0.2, 2.1, 0, 2.0); s.closePath()
    const g = new THREE.ExtrudeGeometry(s, { depth: 0.32, bevelEnabled: true, bevelSize: 0.02, bevelThickness: 0.02, bevelSegments: 3, curveSegments: 24 })
    g.rotateX(-HALF)
    g.translate(-0.75, 0.62, 0)
    return g
  }, [])
  return (
    <group {...props}>
      <mesh geometry={body} material={m.glossBlack} castShadow />
      <mesh position={[0, 0.82, 0.05]} material={m.glossBlack} castShadow><boxGeometry args={[1.5, 0.1, 0.3]} /></mesh>
      <mesh position={[0, 0.79, 0.18]}><boxGeometry args={[1.3, 0.02, 0.15]} /><meshStandardMaterial color="#f7f5ef" roughness={0.3} /></mesh>
      {[[-0.65, -0.1], [0.65, -0.1], [0.1, -1.6]].map(([x, z], i) => <mesh key={i} position={[x, 0.31, z]} material={m.glossBlack}><cylinderGeometry args={[0.05, 0.04, 0.62, 12]} /></mesh>)}
      <mesh position={[-0.55, 1.05, -0.8]} rotation={[0.55, 0, 0.05]} material={m.glossBlack}><boxGeometry args={[0.02, 0.02, 1.6]} /></mesh>
    </group>
  )
}
