import { createContext, useContext, useMemo } from 'react'
import { RoundedBox } from '@react-three/drei'
import * as THREE from 'three'
import { canvasTexture } from '../pbr'
import { artTexture } from './materials'

// Mobilier modélisé d'après les photos officielles (formes années 50, laiton, velours, marbre).
export const Mats = createContext(null)
export const useMats = () => useContext(Mats)
const HALF = Math.PI / 2

function Light({ position, intensity = 3, distance = 5, color = '#ffc98a', shadow = false }) {
  return <pointLight position={position} intensity={intensity} distance={distance} decay={2} color={color} castShadow={shadow} shadow-mapSize={[512, 512]} shadow-bias={-0.002} />
}

// ───────────── Lits ─────────────
export function Bed({ width = 2, length = 2.15, headboard = 'navy-brass', accent = '#1f2a44', runner = '#c8962e', cushions = [], ...props }) {
  const m = useMats()
  const head = useMemo(() => m.vel(accent), [m, accent])
  const run = useMemo(() => m.vel(runner, '#ffe2a0'), [m, runner])
  const cush = useMemo(() => cushions.map((c) => (typeof c === 'string' ? m.vel(c) : c)), [m, cushions])
  const hw = width + (headboard === 'navy-brass' ? 1.7 : headboard === 'brass-grid' ? 0.9 : 0.5)
  return (
    <group {...props}>
      <RoundedBox args={[width + 0.08, 0.32, length + 0.06]} radius={0.04} position={[0, 0.2, 0]} castShadow receiveShadow material={m.rosewood} />
      <RoundedBox args={[width, 0.28, length]} radius={0.09} smoothness={4} position={[0, 0.5, 0]} castShadow material={m.linen} />
      {/* couette retournée */}
      <RoundedBox args={[width + 0.06, 0.1, length * 0.7]} radius={0.05} position={[0, 0.66, length * 0.15]} castShadow material={m.linen} />
      <RoundedBox args={[width + 0.08, 0.11, 0.18]} radius={0.05} position={[0, 0.67, -length * 0.2]} material={m.linen} />
      <RoundedBox args={[width + 0.12, 0.12, 0.62]} radius={0.05} position={[0, 0.69, length * 0.32]} castShadow material={run} />
      {[-0.48, 0.48].map((x) => (
        <group key={x}>
          <RoundedBox args={[0.82, 0.22, 0.48]} radius={0.1} smoothness={4} position={[x * width / 2, 0.78, -length / 2 + 0.3]} rotation-x={-0.35} castShadow material={m.linen} />
          <RoundedBox args={[0.78, 0.2, 0.44]} radius={0.1} smoothness={4} position={[x * width / 2, 0.86, -length / 2 + 0.48]} rotation-x={-0.4} castShadow material={m.linen} />
        </group>
      ))}
      {cush.map((mat, i) => {
        const n = cush.length
        const x = (i - (n - 1) / 2) * Math.min(0.55, (width - 0.3) / n)
        return <RoundedBox key={i} args={[0.5, 0.42, 0.14]} radius={0.07} smoothness={4} position={[x, 0.9, -length / 2 + 0.72]} rotation-x={-0.35} castShadow material={mat} />
      })}
      {headboard === 'navy-brass' && (
        <group position={[0, 1.15, -length / 2 - 0.07]}>
          <RoundedBox args={[hw, 1.25, 0.12]} radius={0.04} material={head} castShadow />
          {Array.from({ length: 13 }, (_, i) => <mesh key={i} position={[-hw / 2 + (i + 0.5) * (hw / 13), 0, 0.062]}><boxGeometry args={[0.012, 1.15, 0.01]} /><meshStandardMaterial color="#0d1220" /></mesh>)}
          {[[0, 0.66, hw + 0.08, 0.05], [0, -0.66, hw + 0.08, 0.05], [-hw / 2 - 0.02, 0, 0.05, 1.37], [hw / 2 + 0.02, 0, 0.05, 1.37]].map(([x, y, w, h], i) => (
            <mesh key={i} position={[x, y, 0.03]} material={m.brass}><boxGeometry args={[w, h, 0.16]} /></mesh>
          ))}
        </group>
      )}
      {headboard === 'brass-grid' && (
        <group position={[0, 1.2, -length / 2 - 0.07]}>
          {[-1, 0, 1].map((cx) => [0.33, -0.33].map((cy) => (
            <RoundedBox key={`${cx}${cy}`} args={[hw / 3 - 0.06, 0.6, 0.1]} radius={0.04} position={[cx * hw / 3, cy, 0]} material={head} castShadow />
          )))}
          {[-1.5, -0.5, 0.5, 1.5].map((k) => <mesh key={k} position={[k * hw / 3, 0, 0.04]} material={m.brass}><boxGeometry args={[0.035, 1.38, 0.14]} /></mesh>)}
          {[-0.68, 0, 0.68].map((y) => <mesh key={y} position={[0, y, 0.04]} material={m.brass}><boxGeometry args={[hw + 0.05, 0.035, 0.14]} /></mesh>)}
        </group>
      )}
      {headboard === 'stepped' && (
        <group position={[0, 0, -length / 2 - 0.08]}>
          {[[hw + 0.6, 1.0, 0.7], [hw + 0.2, 1.45, 0.8], [hw - 0.4, 1.9, 0.9]].map(([w, h, z], i) => (
            <RoundedBox key={i} args={[w, h, 0.1]} radius={0.04} position={[0, h / 2 + 0.25, -0.06 * (2 - i)]} material={i === 2 ? head : m.honeyWood} castShadow />
          ))}
          <mesh position={[0, 2.18, 0.06]} material={m.brass}><boxGeometry args={[hw - 0.35, 0.04, 0.04]} /></mesh>
        </group>
      )}
      {headboard === 'tall-velvet' && (
        <group position={[0, 1.35, -length / 2 - 0.08]}>
          {Array.from({ length: 6 }, (_, i) => <RoundedBox key={i} args={[hw / 6 - 0.02, 1.9, 0.16]} radius={0.07} smoothness={4} position={[-hw / 2 + (i + 0.5) * (hw / 6), 0, 0]} material={head} castShadow />)}
        </group>
      )}
    </group>
  )
}

// ───────────── Tables & luminaires ─────────────
export function RoundTable({ radius = 0.32, height = 0.6, top, base, pedestal = true, ...props }) {
  const m = useMats()
  return (
    <group {...props}>
      <mesh position={[0, height, 0]} castShadow receiveShadow material={top ?? m.marble}><cylinderGeometry args={[radius, radius, 0.035, 48]} /></mesh>
      {pedestal
        ? <mesh position={[0, height / 2, 0]} castShadow material={base ?? m.rosewood}><cylinderGeometry args={[radius * 0.55, radius * 0.7, height - 0.03, 40]} /></mesh>
        : (
          <group>
            <mesh position={[0, height - 0.08, 0]} material={m.brass}><torusGeometry args={[radius * 0.8, 0.012, 8, 48]} /></mesh>
            {[0, 1, 2].map((i) => {
              const a = (i / 3) * Math.PI * 2
              return <mesh key={i} position={[Math.cos(a) * radius * 0.8, height / 2, Math.sin(a) * radius * 0.8]} material={m.brass}><cylinderGeometry args={[0.012, 0.012, height, 8]} /></mesh>
            })}
          </group>
        )}
    </group>
  )
}

export function PendantDome({ drop = 1.1, ceiling = 2.9, light = true, ...props }) {
  const m = useMats()
  return (
    <group {...props}>
      <mesh position={[0, ceiling - drop / 2, 0]}><cylinderGeometry args={[0.004, 0.004, drop, 6]} /><meshStandardMaterial color="#222" /></mesh>
      <mesh position={[0, ceiling - drop, 0]} material={m.brass} castShadow><sphereGeometry args={[0.16, 32, 16, 0, Math.PI * 2, 0, Math.PI * 0.55]} /></mesh>
      <mesh position={[0, ceiling - drop - 0.04, 0]}><circleGeometry args={[0.13, 24]} /><meshBasicMaterial color={new THREE.Color(4, 3, 1.9)} toneMapped={false} side={THREE.DoubleSide} /></mesh>
      {light && <Light position={[0, ceiling - drop - 0.15, 0]} intensity={2.2} distance={3.5} />}
    </group>
  )
}

export function MushroomLamp({ ...props }) {
  const m = useMats()
  const pts = useMemo(() => [[0.001, 0], [0.11, 0], [0.11, 0.015], [0.03, 0.03], [0.022, 0.32], [0.03, 0.34], [0.22, 0.36], [0.24, 0.39], [0.2, 0.45], [0.1, 0.49], [0.001, 0.5]].map(([x, y]) => new THREE.Vector2(x, y)), [])
  return (
    <group {...props}>
      <mesh castShadow material={m.brass}><latheGeometry args={[pts, 48]} /></mesh>
      <mesh position={[0, 0.355, 0]} rotation-x={HALF}><circleGeometry args={[0.2, 32]} /><meshBasicMaterial color={new THREE.Color(3.5, 2.6, 1.6)} toneMapped={false} side={THREE.DoubleSide} /></mesh>
      <Light position={[0, 0.3, 0]} intensity={1.6} distance={3} />
    </group>
  )
}

export function FloorLamp({ height = 1.65, ...props }) {
  const m = useMats()
  return (
    <group {...props}>
      <mesh position={[0, 0.015, 0]} material={m.brass}><cylinderGeometry args={[0.17, 0.19, 0.03, 32]} /></mesh>
      <mesh position={[0, height / 2, 0]} material={m.brass}><cylinderGeometry args={[0.012, 0.012, height, 8]} /></mesh>
      <mesh position={[0, height, 0]}><cylinderGeometry args={[0.17, 0.24, 0.3, 32, 1, true]} /><meshStandardMaterial color="#f5ead6" emissive="#ffcf8a" emissiveIntensity={1.4} side={THREE.DoubleSide} transparent opacity={0.95} /></mesh>
      <Light position={[0, height - 0.05, 0]} intensity={3} distance={5} />
    </group>
  )
}

// ───────────── Assises ─────────────
export function Sofa({ width = 2.2, depth = 0.95, color = '#1f2a44', cushions = [], ...props }) {
  const m = useMats()
  const v = useMemo(() => m.vel(color), [m, color])
  const cush = useMemo(() => cushions.map((c) => m.vel(c, '#fff0d0')), [m, cushions])
  return (
    <group {...props}>
      <RoundedBox args={[width, 0.38, depth]} radius={0.08} smoothness={4} position={[0, 0.27, 0]} material={v} castShadow receiveShadow />
      <RoundedBox args={[width, 0.5, 0.22]} radius={0.1} smoothness={4} position={[0, 0.68, -depth / 2 + 0.11]} material={v} castShadow />
      {[-1, 1].map((s) => <RoundedBox key={s} args={[0.18, 0.55, depth]} radius={0.08} smoothness={4} position={[s * (width / 2 - 0.09), 0.48, 0]} material={v} castShadow />)}
      {[-1, 1].map((s) => <RoundedBox key={s} args={[width / 2 - 0.2, 0.14, depth - 0.3]} radius={0.06} smoothness={4} position={[s * (width / 4 - 0.02), 0.52, 0.08]} material={v} castShadow />)}
      {[-1, 1].map((s) => <mesh key={s} position={[s * (width / 2 - 0.15), 0.04, depth / 2 - 0.12]} material={m.brass}><cylinderGeometry args={[0.02, 0.015, 0.08, 10]} /></mesh>)}
      {cush.map((mat, i) => <RoundedBox key={i} args={[0.48, 0.44, 0.15]} radius={0.07} smoothness={4} position={[(i - (cush.length - 1) / 2) * 0.55, 0.78, -depth / 2 + 0.3]} rotation-x={-0.25} material={mat} castShadow />)}
    </group>
  )
}

// Grand canapé courbe (Signature : bouclé crème ; Exception : velours bleu-gris).
export function CurvedSofa({ radius = 2.4, arc = 2.2, depth = 0.95, color = '#ece3d3', cushions = [], ...props }) {
  const m = useMats()
  const mat = useMemo(() => m.vel(color, '#ffffff'), [m, color])
  const cush = useMemo(() => cushions.map((c) => m.vel(c, '#fff0d0')), [m, cushions])
  const geos = useMemo(() => {
    const sector = (r0, r1, h, y) => {
      const s = new THREE.Shape()
      s.absarc(0, 0, r1, -arc / 2, arc / 2, false)
      s.absarc(0, 0, r0, arc / 2, -arc / 2, true)
      const g = new THREE.ExtrudeGeometry(s, { depth: h, bevelEnabled: true, bevelThickness: 0.06, bevelSize: 0.06, bevelSegments: 4, curveSegments: 48 })
      g.rotateX(-HALF)
      g.translate(0, y, 0)
      return g
    }
    return { seat: sector(radius - depth, radius - 0.2, 0.26, 0.14), back: sector(radius - 0.24, radius, 0.5, 0.42) }
  }, [radius, arc, depth])
  return (
    <group {...props}>
      <mesh geometry={geos.seat} material={mat} castShadow receiveShadow />
      <mesh geometry={geos.back} material={mat} castShadow />
      {cush.map((c, i) => {
        const a = -arc / 2 + ((i + 0.5) / cush.length) * arc
        const r = radius - 0.42
        return <RoundedBox key={i} args={[0.5, 0.42, 0.15]} radius={0.07} smoothness={4} position={[Math.cos(a) * r, 0.68, Math.sin(a) * r]} rotation={[0, -a + HALF + Math.PI, 0]} material={c} castShadow />
      })}
    </group>
  )
}

// Fauteuil mid-century (dossier haut, pieds fuselés en laiton).
export function LoungeChair({ color = '#1f2a44', leather = false, ...props }) {
  const m = useMats()
  const mat = useMemo(() => (leather ? leather === 'orange' ? m.orangeLeather : m.leather : m.vel(color)), [m, color, leather])
  const back = useMemo(() => {
    const s = new THREE.Shape()
    s.moveTo(-0.3, 0); s.lineTo(0.3, 0); s.lineTo(0.38, 0.85); s.quadraticCurveTo(0, 1.0, -0.38, 0.85); s.closePath()
    return new THREE.ExtrudeGeometry(s, { depth: 0.1, bevelEnabled: true, bevelThickness: 0.05, bevelSize: 0.05, bevelSegments: 4, curveSegments: 24 })
  }, [])
  return (
    <group {...props}>
      <RoundedBox args={[0.72, 0.14, 0.66]} radius={0.06} smoothness={4} position={[0, 0.4, 0.02]} rotation-x={-0.08} material={mat} castShadow />
      <mesh geometry={back} position={[0, 0.42, -0.3]} rotation-x={-0.32} material={mat} castShadow />
      {[[-0.3, 0.25], [0.3, 0.25], [-0.28, -0.25], [0.28, -0.25]].map(([x, z], i) => (
        <mesh key={i} position={[x, 0.17, z]} rotation={[z > 0 ? 0.12 : -0.12, 0, x > 0 ? -0.08 : 0.08]} material={m.brass}><cylinderGeometry args={[0.018, 0.01, 0.34, 10]} /></mesh>
      ))}
    </group>
  )
}

export function ClubChair({ color = '#5a2a3c', ...props }) {
  const m = useMats()
  const mat = useMemo(() => m.vel(color), [m, color])
  return (
    <group {...props}>
      <RoundedBox args={[0.8, 0.4, 0.78]} radius={0.12} smoothness={4} position={[0, 0.28, 0]} material={mat} castShadow />
      <RoundedBox args={[0.8, 0.45, 0.2]} radius={0.1} smoothness={4} position={[0, 0.66, -0.29]} rotation-x={-0.1} material={mat} castShadow />
      {[-1, 1].map((s) => <RoundedBox key={s} args={[0.16, 0.34, 0.74]} radius={0.08} smoothness={4} position={[s * 0.36, 0.58, 0]} material={mat} castShadow />)}
    </group>
  )
}

export function Bench({ width = 1.4, texture, ...props }) {
  const m = useMats()
  const top = useMemo(() => new THREE.MeshPhysicalMaterial({ map: texture, roughness: 0.9, sheen: 0.5, sheenColor: new THREE.Color('#ffffff') }), [texture])
  return (
    <group {...props}>
      <RoundedBox args={[width, 0.16, 0.48]} radius={0.06} smoothness={4} position={[0, 0.42, 0]} material={top} castShadow />
      {[[-1, -1], [1, -1], [-1, 1], [1, 1]].map(([sx, sz], i) => (
        <mesh key={i} position={[sx * (width / 2 - 0.08), 0.17, sz * 0.17]} material={m.brass}><cylinderGeometry args={[0.018, 0.014, 0.34, 10]} /></mesh>
      ))}
    </group>
  )
}

// ───────────── Bureau ─────────────
export function Desk({ width = 1.5, ...props }) {
  const m = useMats()
  return (
    <group {...props}>
      <RoundedBox args={[width, 0.05, 0.62]} radius={0.015} position={[0, 0.75, 0]} material={m.walnut} castShadow receiveShadow />
      <RoundedBox args={[0.5, 0.36, 0.56]} radius={0.015} position={[width / 2 - 0.27, 0.55, 0]} material={m.walnut} castShadow />
      <mesh position={[0, 0.775, 0.312]} material={m.brass}><boxGeometry args={[width, 0.012, 0.012]} /></mesh>
      {[[-1, -1], [-1, 1]].map(([sx, sz], i) => <mesh key={i} position={[sx * (width / 2 - 0.05), 0.37, sz * 0.26]} material={m.brass}><boxGeometry args={[0.025, 0.74, 0.025]} /></mesh>)}
    </group>
  )
}

export function DeskChair(props) {
  const m = useMats()
  return (
    <group {...props}>
      <RoundedBox args={[0.5, 0.08, 0.48]} radius={0.035} position={[0, 0.46, 0]} material={m.leather} castShadow />
      <RoundedBox args={[0.5, 0.36, 0.06]} radius={0.03} position={[0, 0.72, -0.24]} rotation-x={-0.15} material={m.leather} castShadow />
      {[[-0.2, 0.2], [0.2, 0.2], [-0.2, -0.2], [0.2, -0.2]].map(([x, z], i) => <mesh key={i} position={[x, 0.22, z]} material={m.rosewood}><cylinderGeometry args={[0.02, 0.014, 0.44, 8]} /></mesh>)}
    </group>
  )
}

// ───────────── Paravent Art déco ajouré en laiton (Signature) ─────────────
export function BrassScreen({ width = 2.4, height = 2.6, ...props }) {
  const m = useMats()
  const geo = useMemo(() => {
    const parts = []
    const add = (x, y, w, h) => { const g = new THREE.BoxGeometry(w, h, 0.03); g.translate(x, y, 0); parts.push(g) }
    const cols = Math.round(width / 0.4)
    const cw = width / cols
    for (let c = 0; c <= cols; c++) add(-width / 2 + c * cw, height / 2, 0.025, height)
    for (let y = 0.3; y < height; y += 0.6) add(0, y, width, 0.025)
    for (let c = 0; c < cols; c++) for (let y = 0.3; y < height - 0.3; y += 0.6) {
      const x = -width / 2 + (c + 0.5) * cw
      add(x, y + 0.3, cw * 0.5, 0.02); add(x - cw * 0.25, y + 0.15, 0.02, 0.3); add(x + cw * 0.25, y + 0.15, 0.02, 0.3)
    }
    return mergeBoxes(parts)
  }, [width, height])
  return <mesh geometry={geo} material={m.brass} castShadow {...props} />
}
function mergeBoxes(parts) {
  // fusion légère sans dépendance : concatène les attributs
  let n = 0, idx = 0
  for (const p of parts) { n += p.attributes.position.count; idx += p.index.count }
  const pos = new Float32Array(n * 3), nor = new Float32Array(n * 3), uv = new Float32Array(n * 2), ind = new Uint32Array(idx)
  let o = 0, io = 0
  for (const p of parts) {
    pos.set(p.attributes.position.array, o * 3); nor.set(p.attributes.normal.array, o * 3); uv.set(p.attributes.uv.array, o * 2)
    const a = p.index.array
    for (let i = 0; i < a.length; i++) ind[io + i] = a[i] + o
    o += p.attributes.position.count; io += a.length
  }
  const g = new THREE.BufferGeometry()
  g.setAttribute('position', new THREE.BufferAttribute(pos, 3))
  g.setAttribute('normal', new THREE.BufferAttribute(nor, 3))
  g.setAttribute('uv', new THREE.BufferAttribute(uv, 2))
  g.setIndex(new THREE.BufferAttribute(ind, 1))
  return g
}

// ───────────── Rideaux plissés ─────────────
export function Curtain({ width = 1.6, height = 2.8, color = '#f4efe6', sheer = false, folds = 9, texture, ...props }) {
  const geo = useMemo(() => {
    const g = new THREE.PlaneGeometry(width, height, folds * 8, 1)
    const p = g.attributes.position
    for (let i = 0; i < p.count; i++) p.setZ(i, Math.sin((p.getX(i) / width) * folds * Math.PI * 2) * (sheer ? 0.035 : 0.06))
    g.computeVertexNormals()
    g.translate(0, height / 2, 0)
    return g
  }, [width, height, folds, sheer])
  const mat = useMemo(() => sheer
    ? new THREE.MeshPhysicalMaterial({ color, roughness: 0.9, transparent: true, opacity: 0.55, side: THREE.DoubleSide, sheen: 0.6, sheenColor: new THREE.Color('#ffffff'), depthWrite: false })
    : new THREE.MeshPhysicalMaterial({ color: texture ? '#ffffff' : color, map: texture ?? null, roughness: 0.92, side: THREE.DoubleSide, sheen: 0.6, sheenColor: new THREE.Color(texture ? '#fff3dc' : color).lerp(new THREE.Color('#fff'), 0.4) }), [color, sheer, texture])
  return <mesh geometry={geo} material={mat} castShadow={!sheer} {...props} />
}

export function Art({ seed = 1, palette = ['#efe6d6', '#1f2a44', '#c8962e', '#9e2a2b'], size = [1, 1.25], ...props }) {
  const m = useMats()
  const map = useMemo(() => artTexture(seed, palette), [seed, palette])
  return (
    <group {...props}>
      <mesh position={[0, 0, 0.02]} material={m.brass}><boxGeometry args={[size[0] + 0.08, size[1] + 0.08, 0.04]} /></mesh>
      <mesh position={[0, 0, 0.045]}><planeGeometry args={size} /><meshStandardMaterial map={map} roughness={0.85} /></mesh>
    </group>
  )
}

export function Rug({ texture, size = [3, 2.2], ...props }) {
  return (
    <mesh rotation-x={-HALF} receiveShadow {...props}>
      <planeGeometry args={size} />
      <meshStandardMaterial map={texture} roughness={1} />
    </mesh>
  )
}

export const PlainTexture = (c) => canvasTexture(4, 4, (g) => { g.fillStyle = c; g.fillRect(0, 0, 4, 4) })
