import { useMemo } from 'react'
import { RoundedBox } from '@react-three/drei'
import * as THREE from 'three'
import { useMats, Curtain } from './furniture'
import { viewTexture, curtainTexture } from './materials'

// Enveloppe de pièce : murs orientés vers l'intérieur (ils s'effacent d'eux-mêmes vue de dehors,
// pour la vue d'ensemble), plafond à gorge lumineuse, baies vitrées toute hauteur sur Casablanca.
const HALF = Math.PI / 2

// Plan avec UV en mètres (texture répétée selon la taille réelle).
function Plane({ size, tile = 2, material, ...props }) {
  const geo = useMemo(() => {
    const g = new THREE.PlaneGeometry(size[0], size[1])
    const uv = g.attributes.uv
    for (let i = 0; i < uv.count; i++) uv.setXY(i, (uv.getX(i) * size[0]) / tile, (uv.getY(i) * size[1]) / tile)
    return g
  }, [size, tile])
  return <mesh geometry={geo} material={material} receiveShadow {...props} />
}

// Segment de mur : de x0 à x1 le long d'un côté. side ∈ back|front|left|right.
function WallSeg({ side, from, to, W, D, H, material, tile = 2 }) {
  const len = to - from
  const mid = (from + to) / 2
  const conf = {
    back: { pos: [mid, H / 2, -D / 2], rot: 0 },
    front: { pos: [mid, H / 2, D / 2], rot: Math.PI },
    left: { pos: [-W / 2, H / 2, mid], rot: HALF },
    right: { pos: [W / 2, H / 2, mid], rot: -HALF },
  }[side]
  return <Plane size={[len, H]} tile={tile} material={material} position={conf.pos} rotation-y={conf.rot} />
}

// Baie vitrée toute hauteur + menuiseries bronze + voilage et doubles rideaux.
const PATTERNS = ['navy', 'burgundy', 'teal', 'bronze', 'deco', 'rust', 'taupe']
function Glazing({ side, from, to, W, D, H, drape = '#8b7a6b', view }) {
  const m = useMats()
  const tex = useMemo(() => (PATTERNS.includes(drape) ? curtainTexture(drape) : null), [drape])
  const len = to - from
  const mid = (from + to) / 2
  const conf = {
    back: { pos: [mid, 0, -D / 2], rot: 0 },
    left: { pos: [-W / 2, 0, mid], rot: HALF },
    right: { pos: [W / 2, 0, mid], rot: -HALF },
  }[side]
  const panes = Math.max(1, Math.round(len / 1.5))
  return (
    <group position={conf.pos} rotation-y={conf.rot}>
      {/* vue sur la ville, au loin derrière la vitre */}
      <mesh position={[0, H * 0.45, -9]}>
        <planeGeometry args={[len + 26, 14]} />
        <meshBasicMaterial map={view} toneMapped={false} color="#c9c0d8" />
      </mesh>
      <mesh position={[0, H / 2, -0.02]}>
        <planeGeometry args={[len, H]} />
        <meshPhysicalMaterial color="#9fb0c4" metalness={0} roughness={0.03} transparent opacity={0.12} envMapIntensity={1.4} depthWrite={false} />
      </mesh>
      {Array.from({ length: panes + 1 }, (_, i) => (
        <mesh key={i} position={[-len / 2 + (i * len) / panes, H / 2, 0]}><boxGeometry args={[0.06, H, 0.1]} /><meshStandardMaterial color="#3a3027" metalness={0.7} roughness={0.35} /></mesh>
      ))}
      <mesh position={[0, 0.05, 0]}><boxGeometry args={[len, 0.1, 0.14]} /><meshStandardMaterial color="#3a3027" metalness={0.7} roughness={0.35} /></mesh>
      {/* tringle laiton, voilage et rideaux ouverts sur les côtés */}
      <mesh position={[0, H - 0.12, 0.28]} material={m.brass}><boxGeometry args={[len, 0.03, 0.03]} /></mesh>
      <Curtain sheer width={len * 0.62} height={H - 0.15} position={[len * 0.12, 0, 0.2]} folds={Math.round(len * 3)} />
      <Curtain color={drape} texture={tex} width={1.0} height={H - 0.12} position={[-len / 2 + 0.55, 0, 0.32]} folds={6} />
      <Curtain color={drape} texture={tex} width={1.0} height={H - 0.12} position={[len / 2 - 0.55, 0, 0.32]} folds={6} />
    </group>
  )
}

// Plafond (face vers le bas) + gorge lumineuse périphérique (LED chaude), comme sur les photos.
function Ceiling({ W, D, H, overview, x0 = -W / 2 }) {
  const w = W / 2 - x0
  const cx = (x0 + W / 2) / 2
  if (overview) return null
  return (
    <group>
      <mesh position={[cx, H, 0]} rotation-x={HALF}><planeGeometry args={[w, D]} /><meshStandardMaterial color="#f3eee6" roughness={0.95} /></mesh>
      {/* faux-plafond périphérique */}
      {[[cx, -D / 2 + 0.3, w, 0.6], [cx, D / 2 - 0.3, w, 0.6], [x0 + 0.3, 0, 0.6, D], [W / 2 - 0.3, 0, 0.6, D]].map(([x, z, sx, sz], i) => (
        <mesh key={i} position={[x, H - 0.16, z]}><boxGeometry args={[sx, 0.32, sz]} /><meshStandardMaterial color="#f3eee6" roughness={0.95} /></mesh>
      ))}
      {[[cx, -D / 2 + 0.62, w - 1.2, 0.04], [cx, D / 2 - 0.62, w - 1.2, 0.04], [x0 + 0.62, 0, 0.04, D - 1.2], [W / 2 - 0.62, 0, 0.04, D - 1.2]].map(([x, z, sx, sz], i) => (
        <mesh key={i} position={[x, H - 0.3, z]}><boxGeometry args={[sx, 0.03, sz]} /><meshBasicMaterial color={new THREE.Color(2.4, 1.7, 1.0)} toneMapped={false} /></mesh>
      ))}
    </group>
  )
}

// Salle de bain en marbre : baignoire îlot, double vasque, douche à l'italienne vitrée.
export function Bathroom({ x0, x1, D, H, marble, vanityWood }) {
  const m = useMats()
  const cx = (x0 + x1) / 2
  const w = x1 - x0
  const tub = useMemo(() => {
    const pts = [[0.001, 0], [0.34, 0], [0.4, 0.08], [0.42, 0.56], [0.4, 0.6], [0.36, 0.6], [0.36, 0.14], [0.001, 0.12]].map(([x, y]) => new THREE.Vector2(x, y))
    const g = new THREE.LatheGeometry(pts, 48)
    g.scale(2.1, 1, 1)
    return g
  }, [])
  return (
    <group>
      <Plane size={[w, D]} tile={1.6} material={marble} rotation-x={-HALF} position={[cx, 0.005, 0]} />
      <mesh geometry={tub} position={[cx + 0.2, 0, -D / 2 + 0.75]} castShadow><meshPhysicalMaterial color="#fbfaf7" roughness={0.08} clearcoat={1} /></mesh>
      <mesh position={[cx + 0.2, 0.5, -D / 2 + 0.75]} rotation-x={-HALF}><circleGeometry args={[0.34, 32]} /><meshPhysicalMaterial color="#cfe2ea" roughness={0.02} transmission={0.5} /></mesh>
      <mesh position={[cx + 0.2, 0.62, -D / 2 + 0.33]} rotation-x={0.2} material={m.brass}><cylinderGeometry args={[0.015, 0.015, 0.3, 8]} /></mesh>
      {/* double vasque */}
      <group position={[x0 + 0.3, 0, 0.35]}>
        <RoundedBox args={[0.55, 0.62, 1.7]} radius={0.02} position={[0, 0.5, 0]} material={vanityWood ?? m.rosewood} castShadow />
        <mesh position={[0, 0.83, 0]} material={marble}><boxGeometry args={[0.6, 0.05, 1.76]} /></mesh>
        {[-0.42, 0.42].map((z) => (
          <group key={z}>
            <mesh position={[0.02, 0.9, z]}><cylinderGeometry args={[0.19, 0.15, 0.1, 32]} /><meshPhysicalMaterial color="#ffffff" roughness={0.08} clearcoat={1} /></mesh>
            <mesh position={[-0.22, 1.0, z]} material={m.brass}><cylinderGeometry args={[0.012, 0.012, 0.24, 8]} /></mesh>
            {/* miroir rond cerclé de laiton */}
            <group position={[-0.29, 1.65, z]} rotation-y={HALF}>
              <mesh material={m.brass}><torusGeometry args={[0.34, 0.025, 12, 48]} /></mesh>
              <mesh><circleGeometry args={[0.34, 48]} /><meshStandardMaterial color="#d8dde2" metalness={1} roughness={0.03} /></mesh>
            </group>
          </group>
        ))}
      </group>
      {/* douche vitrée à cadre laiton + pomme de pluie */}
      <group position={[x1 - 0.7, 0, D / 2 - 0.7]}>
        <mesh position={[-0.6, 1.1, 0]}><boxGeometry args={[0.02, 2.2, 1.2]} /><meshPhysicalMaterial color="#e8f1f4" roughness={0.03} transparent opacity={0.22} depthWrite={false} /></mesh>
        <mesh position={[-0.6, 2.2, 0]} material={m.brass}><boxGeometry args={[0.04, 0.04, 1.2]} /></mesh>
        <mesh position={[0, 2.25, 0]} material={m.brass}><cylinderGeometry args={[0.15, 0.15, 0.02, 32]} /></mesh>
      </group>
      <pointLight position={[cx, H - 0.5, 0]} intensity={3} distance={5} decay={2} color="#ffe2bf" />
    </group>
  )
}

// Porte d'entrée en bois avec poignée laiton.
export function EntryDoor({ x, D, wood }) {
  const m = useMats()
  return (
    <group position={[x, 0, D / 2 - 0.03]} rotation-y={Math.PI}>
      <mesh position={[0, 1.15, 0]} material={wood}><boxGeometry args={[1.0, 2.3, 0.05]} /></mesh>
      <mesh position={[0.38, 1.05, -0.04]} material={m.brass}><boxGeometry args={[0.14, 0.02, 0.04]} /></mesh>
    </group>
  )
}

// Assemble l'enveloppe. walls : { back, left, right, front } → matériaux ; glazing : segments vitrés.
export function RoomShell({ W, D, H, floor, floorTile = 2, walls, wallTile = 1.2, glazing = [], bath, drape, overview, partitions = [], brassLines = [] }) {
  const view = useMemo(() => viewTexture(W * 7 + D), [W, D])
  const segs = []
  const glassBack = glazing.filter((g) => g.side === 'back')
  // mur du fond : morceaux pleins entre les baies
  let cursor = -W / 2
  for (const g of [...glassBack].sort((a, b) => a.from - b.from)) {
    if (g.from > cursor) segs.push({ side: 'back', from: cursor, to: g.from })
    cursor = g.to
  }
  if (cursor < W / 2) segs.push({ side: 'back', from: cursor, to: W / 2 })
  for (const side of ['left', 'right']) {
    const gl = glazing.find((g) => g.side === side)
    if (!gl) segs.push({ side, from: -D / 2, to: D / 2 })
    else {
      if (gl.from > -D / 2) segs.push({ side, from: -D / 2, to: gl.from })
      if (gl.to < D / 2) segs.push({ side, from: gl.to, to: D / 2 })
    }
  }
  segs.push({ side: 'front', from: -W / 2, to: W / 2 })
  const mat = (seg) => {
    if (bath && seg.side === 'left') return bath.marble
    if (bath && seg.side === 'back' && seg.to <= bath.x1 + 1e-6) return bath.marble
    return walls[seg.side] ?? walls.default
  }
  // le mur du fond est coupé à la cloison de la salle de bain
  const finalSegs = bath ? segs.flatMap((s) => (s.side === 'back' && s.from < bath.x1 && s.to > bath.x1 ? [{ ...s, to: bath.x1 }, { ...s, from: bath.x1 }] : [s])) : segs
  return (
    <group>
      <Plane size={[W, D]} tile={floorTile} material={floor} rotation-x={-HALF} />
      {finalSegs.map((s, i) => <WallSeg key={i} {...s} W={W} D={D} H={H} material={mat(s)} tile={wallTile} />)}
      {brassLines.length > 0 && finalSegs.filter((s) => mat(s) !== bath?.marble).map((s, i) => <BrassStrips key={i} {...s} W={W} D={D} heights={brassLines} />)}
      {glazing.map((g, i) => <Glazing key={i} {...g} W={W} D={D} H={H} drape={drape} view={view} />)}
      {partitions.map((p, i) => <Partition key={i} {...p} D={D} H={H} />)}
      <Ceiling W={W} D={D} H={H} overview={overview} />
      {bath && <Bathroom x0={-W / 2} x1={bath.x1} D={D} H={H} marble={bath.marble} vanityWood={bath.wood} />}
    </group>
  )
}

// Filets de laiton horizontaux encastrés dans les boiseries.
function BrassStrips({ side, from, to, W, D, heights }) {
  const m = useMats()
  const len = to - from, mid = (from + to) / 2
  const conf = { back: [[mid, 0, -D / 2 + 0.006], 0], front: [[mid, 0, D / 2 - 0.006], Math.PI], left: [[-W / 2 + 0.006, 0, mid], HALF], right: [[W / 2 - 0.006, 0, mid], -HALF] }[side]
  return heights.map((y) => (
    <mesh key={y} position={[conf[0][0], y, conf[0][2]]} rotation-y={conf[1]} material={m.brass}><boxGeometry args={[len, 0.018, 0.01]} /></mesh>
  ))
}

// Cloison avec ouverture de porte ; matériaux distincts de chaque côté (marbre côté bain).
function Partition({ x, D, H, door = [0.8, 1.8], matA, matB }) {
  const segs = [[-D / 2, door[0]], [door[1], D / 2]].filter(([a, b]) => b - a > 0.05)
  return (
    <group>
      {segs.map(([a, b]) => (
        <group key={a} position={[x, H / 2, (a + b) / 2]}>
          <mesh position={[-0.061, 0, 0]} rotation-y={-HALF} material={matA} receiveShadow><planeGeometry args={[b - a, H]} /></mesh>
          <mesh position={[0.061, 0, 0]} rotation-y={HALF} material={matB} receiveShadow castShadow><planeGeometry args={[b - a, H]} /></mesh>
          <mesh position={[0, H / 2 - 0.01, 0]}><boxGeometry args={[0.12, 0.02, b - a]} /><meshStandardMaterial color="#eee8de" /></mesh>
        </group>
      ))}
      <mesh position={[x, H - 0.3, (door[0] + door[1]) / 2]}><boxGeometry args={[0.12, 0.6, door[1] - door[0]]} /><meshStandardMaterial color="#eee8de" /></mesh>
    </group>
  )
}
