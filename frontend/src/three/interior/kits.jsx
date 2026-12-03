import { useMemo } from 'react'
import { RoundedBox } from '@react-three/drei'
import * as THREE from 'three'
import Furniture from '../Furniture'
import { RoomShell } from './shell'
import { rugTexture, benchTexture, inlayTexture } from './materials'
import { useMats, Bed, MushroomLamp, CurvedSofa, LoungeChair, Bench, Desk, Art, Rug } from './furniture'
import {
  PedestalTable, DrumNightstand, Minibar, BellLamp, RingMirror, SunMirror, TubChair, VelvetDeskChair, ChannelSofa,
  LatticeScreen, CrownChandelier, BeadCascade, BranchChandelier, GlobeFloorLamp, DomeFloorLamp, Column,
  MarbleBlockTable, RibbedSideboard, HexTable, WovenLounger, SpiralStair, TeddyChair, FlutedWall, GrandPiano,
} from './pieces'

// Intérieurs reconstitués d'après les photos du dossier « Photos_Royal_Mansour_Casablanca »
// (une composition par catégorie). Disposition des pièces : APPROXIMATIVE.
// Repère : baies au nord (z = -D/2), entrée au sud (z = +D/2), salle de bain à l'ouest.
const HALF = Math.PI / 2

// Zone de sol (parquet chêne côté salon, marbre à filets…) posée sur le sol principal.
function FloorZone({ x0, x1, z0, z1, material, tile = 1.2, inlay }) {
  const geo = useMemo(() => {
    const g = new THREE.PlaneGeometry(x1 - x0, z1 - z0)
    const uv = g.attributes.uv
    for (let i = 0; i < uv.count; i++) uv.setXY(i, (uv.getX(i) * (x1 - x0)) / tile, (uv.getY(i) * (z1 - z0)) / tile)
    return g
  }, [x0, x1, z0, z1, tile])
  const inl = useMemo(() => (inlay ? inlayTexture() : null), [inlay])
  return (
    <group position={[(x0 + x1) / 2, 0, (z0 + z1) / 2]}>
      <mesh geometry={geo} material={material} rotation-x={-HALF} position-y={0.006} receiveShadow />
      {inl && <mesh rotation-x={-HALF} position-y={0.008}><planeGeometry args={[x1 - x0, z1 - z0]} /><meshBasicMaterial map={inl} transparent opacity={0.8} depthWrite={false} /></mesh>}
    </group>
  )
}

function RugFrom({ kind, size, at, round = false }) {
  const tex = useMemo(() => rugTexture(kind), [kind])
  if (round) return <mesh rotation-x={-HALF} position={[at[0], 0.012, at[1]]} receiveShadow><circleGeometry args={[size / 2, 64]} /><meshStandardMaterial map={tex} roughness={1} /></mesh>
  return <Rug texture={tex} size={size} position={[at[0], 0.012, at[1]]} />
}

function BenchOf({ kind, ...props }) {
  const tex = useMemo(() => benchTexture(kind), [kind])
  return <Bench texture={tex} {...props} />
}

// Tête de lit de la chambre Deluxe : niche rétroéclairée, bandeau marine capitonné, chêne et laiton.
function DeluxeHeadboard({ width = 3.8, ...props }) {
  const m = useMats()
  const navy = useMemo(() => m.vel('#26304f'), [m])
  return (
    <group {...props}>
      <RoundedBox args={[width, 0.95, 0.12]} radius={0.03} position={[0, 0.95, 0.06]} material={navy} castShadow />
      {[-1, 0, 1].map((k) => <mesh key={k} position={[k * (width / 3), 0.95, 0.125]} material={m.brass}><boxGeometry args={[0.02, 0.95, 0.01]} /></mesh>)}
      <mesh position={[0, 1.72, 0.03]} material={navy}><boxGeometry args={[width, 0.32, 0.06]} /></mesh>
      {[1.5, 1.95].map((y) => (
        <group key={y}>
          <mesh position={[0, y, 0.09]} material={m.brass}><boxGeometry args={[width + 0.1, 0.03, 0.18]} /></mesh>
          <mesh position={[0, y + 0.03, 0.02]}><boxGeometry args={[width - 0.1, 0.012, 0.012]} /><meshBasicMaterial color={new THREE.Color(3, 2.2, 1.3)} toneMapped={false} /></mesh>
        </group>
      ))}
    </group>
  )
}

// Tête de lit à trois panneaux de tissu sous cadres laiton (Premier, Junior Deluxe, Junior Premier).
function PanelHeadboard({ width = 3.0, height = 2.3, fabric = '#7d7a76', ...props }) {
  const m = useMats()
  const mat = useMemo(() => new THREE.MeshPhysicalMaterial({ color: fabric, roughness: 0.95, sheen: 0.5, sheenColor: new THREE.Color('#ffffff') }), [fabric])
  const pw = width / 3
  return (
    <group {...props}>
      {[-1, 0, 1].map((k) => (
        <group key={k} position={[k * pw, 0.35 + height / 2, 0.02]}>
          <mesh material={mat}><boxGeometry args={[pw - 0.08, height, 0.04]} /></mesh>
          {[[0, height / 2, pw - 0.04, 0.035], [0, -height / 2, pw - 0.04, 0.035], [-(pw - 0.08) / 2, 0, 0.035, height], [(pw - 0.08) / 2, 0, 0.035, height], [0, height * 0.18, pw - 0.08, 0.025]].map(([x, y, w, h], i) => (
            <mesh key={i} position={[x, y, 0.03]} material={m.brass}><boxGeometry args={[w, h, 0.03]} /></mesh>
          ))}
        </group>
      ))}
    </group>
  )
}

// Robe sur mannequin (suite Privilège « mode »).
function DressForm(props) {
  const geo = useMemo(() => new THREE.LatheGeometry([[0.001, 0], [0.42, 0.05], [0.3, 0.6], [0.16, 1.05], [0.2, 1.3], [0.16, 1.45], [0.06, 1.55], [0.001, 1.56]].map(([x, y]) => new THREE.Vector2(x, y)), 40), [])
  return (
    <group {...props}>
      <mesh geometry={geo} position={[0, 0.15, 0]} castShadow><meshStandardMaterial color="#1c2238" roughness={0.6} /></mesh>
      <mesh position={[0, 0.08, 0]}><cylinderGeometry args={[0.012, 0.012, 0.16, 6]} /><meshStandardMaterial color="#c9a15a" metalness={1} /></mesh>
    </group>
  )
}

// Chaise de salle à manger : assise cuir sombre, dos enveloppant jaune (Executive).
function DiningChair(props) {
  const m = useMats()
  const back = useMemo(() => new THREE.MeshPhysicalMaterial({ color: '#d9b84a', roughness: 0.9, sheen: 0.6, sheenColor: new THREE.Color('#fff2b0') }), [])
  return (
    <group {...props}>
      <RoundedBox args={[0.48, 0.09, 0.46]} radius={0.04} position={[0, 0.47, 0]} material={m.glossBlack} castShadow />
      <mesh position={[0, 0.72, -0.05]} material={back} castShadow><cylinderGeometry args={[0.27, 0.25, 0.42, 32, 1, true, Math.PI * 0.75, Math.PI * 1.5]} /></mesh>
      {[[-0.18, 0.18], [0.18, 0.18], [-0.18, -0.18], [0.18, -0.18]].map(([x, z], i) => (
        <group key={i} position={[x, 0, z]}>
          <mesh position={[0, 0.24, 0]} material={m.glossBlack}><cylinderGeometry args={[0.02, 0.012, 0.44, 8]} /></mesh>
          <mesh position={[0, 0.02, 0]} material={m.brass}><cylinderGeometry args={[0.013, 0.012, 0.04, 8]} /></mesh>
        </group>
      ))}
    </group>
  )
}

// ───────────── Chambre Deluxe (photo 008) ─────────────
function Deluxe({ overview }) {
  const m = useMats()
  const W = 9, D = 6.2, H = 2.9, bx = -1.9
  return (
    <group>
      <RoomShell W={W} D={D} H={H} floor={m.charcoalCarpet} floorTile={2} walls={{ default: m.honeyWood }} wallTile={1.6} brassLines={[0.6, 2.45]}
        glazing={[{ side: 'back', from: -1.4, to: 4.3 }]} bath={{ x1: bx, marble: m.marble, wood: m.mahogany }} drape="taupe" overview={overview}
        partitions={[{ x: bx, door: [1.5, 2.45], matA: m.marble, matB: m.honeyWood }]} />
      <RugFrom kind="chevron" size={[3.4, 3.8]} at={[bx + 1.9, 0]} />
      <DeluxeHeadboard position={[bx + 0.07, 0, 0]} rotation-y={HALF} />
      <Bed position={[bx + 1.25, 0, 0]} rotation-y={HALF} headboard="none" runner="#b5832e" cushions={['#9e8a6a', '#2c3a70', '#c8962e', '#2c3a70', '#9e8a6a']} />
      {[-1.5, 1.5].map((z) => (
        <group key={z}>
          <DrumNightstand position={[bx + 0.42, 0, z]} />
          <MushroomLamp position={[bx + 0.42, 0.575, z]} />
        </group>
      ))}
      <BenchOf kind="blue" position={[bx + 2.75, 0, 0]} rotation-y={HALF} width={1.6} />
      <PedestalTable position={[1.6, 0, -1.3]} radius={0.5} height={0.62} />
      <Furniture id="ceramic_vase_02" position={[1.6, 0.645, -1.3]} />
      <Desk position={[W / 2 - 0.34, 0, -1.6]} rotation-y={-HALF} width={1.4} />
      <VelvetDeskChair position={[W / 2 - 0.95, 0, -1.6]} rotation-y={HALF} />
      <MushroomLamp position={[W / 2 - 0.3, 0.775, -2.1]} />
      <Minibar position={[W / 2 - 0.35, 0, 1.4]} rotation-y={-HALF} width={1.8} />
      <Art position={[W / 2 - 0.01, 1.85, 1.4]} rotation-y={-HALF} seed={3} size={[0.9, 0.7]} palette={['#efe6d6', '#1f2a44', '#c8962e', '#b5562b']} />
    </group>
  )
}

// ───────────── Chambre Premier (photo 005) ─────────────
function Premier({ overview }) {
  const m = useMats()
  const W = 10.6, D = 6.6, H = 2.9, bx = -W / 2 + 2.8
  return (
    <group>
      <RoomShell W={W} D={D} H={H} floor={m.charcoalCarpet} floorTile={2} walls={{ default: m.walnut, right: m.quartzite }} wallTile={1.6} brassLines={[0.5]}
        glazing={[{ side: 'back', from: bx + 0.4, to: W / 2 - 0.4 }]} bath={{ x1: bx, marble: m.marble, wood: m.mahogany }} drape="taupe" overview={overview}
        partitions={[{ x: bx, door: [1.7, 2.7], matA: m.marble, matB: m.walnut }]} />
      <RugFrom kind="triangles" size={[3.6, 3.6]} at={[bx + 2.1, -0.3]} />
      <PanelHeadboard position={[bx + 0.07, 0, -0.3]} rotation-y={HALF} width={3.1} fabric="#86827c" />
      <Bed position={[bx + 1.25, 0, -0.3]} rotation-y={HALF} headboard="none" runner="#8a7a52" cushions={['#8a7a52', '#b0508a', '#c9b48a', '#b0508a', '#8a7a52']} />
      {[-1.85, 1.25].map((z) => (
        <group key={z}>
          <DrumNightstand position={[bx + 0.42, 0, z]} />
          <BellLamp position={[bx + 0.2, 1.45, z + (z < 0 ? 0.35 : -0.35)]} rotation-y={HALF} />
        </group>
      ))}
      <BenchOf kind="pink" position={[bx + 2.8, 0, -0.3]} rotation-y={HALF} width={1.6} />
      <PedestalTable position={[bx + 4.6, 0, 1.2]} radius={0.5} height={0.6} />
      {/* mur en quartzite : bureau laqué, chaise camel, étagère laiton */}
      <Desk position={[W / 2 - 0.34, 0, -0.2]} rotation-y={-HALF} width={1.7} />
      <VelvetDeskChair position={[W / 2 - 0.98, 0, -0.2]} rotation-y={HALF} color="#b88a5a" />
      <MushroomLamp position={[W / 2 - 0.3, 0.775, -0.85]} />
      <group position={[W / 2 - 0.12, 1.55, -0.1]} rotation-y={-HALF}>
        {[[0, 0, 1.3, 0.03], [0, 0.32, 1.3, 0.03], [-0.65, 0.16, 0.03, 0.35], [0.65, 0.16, 0.03, 0.35]].map(([x, y, w, h], i) => <mesh key={i} position={[x, y, 0]} material={m.brass}><boxGeometry args={[w, h, 0.22]} /></mesh>)}
      </group>
      <Minibar position={[1.2, 0, D / 2 - 0.36]} rotation-y={Math.PI} width={2.6} />
      <RingMirror position={[0.5, 1.75, D / 2 - 0.04]} rotation-y={Math.PI} radius={0.45} />
    </group>
  )
}

// ───────────── Chambre Corner (photo 010) : deux baies, vue Hassan II ─────────────
function Corner({ overview }) {
  const m = useMats()
  const W = 9.6, D = 6.6, H = 2.9, bx = -W / 2 + 2.6
  return (
    <group>
      <RoomShell W={W} D={D} H={H} floor={m.charcoalCarpet} floorTile={2} walls={{ default: m.honeyWood, front: m.honeyWood }} wallTile={1.6} brassLines={[2.6]}
        glazing={[{ side: 'back', from: bx + 0.5, to: W / 2 }, { side: 'right', from: -D / 2, to: 0.8 }]} bath={{ x1: bx, marble: m.marble, wood: m.mahogany }} drape="burgundy" overview={overview}
        partitions={[{ x: bx, door: [1.7, 2.7], matA: m.marble, matB: m.honeyWood }]} />
      {/* alcôve en marbre rouge */}
      <mesh position={[bx + 2.6, H / 2, -D / 2 + 0.03]} material={m.rougeMarble}><planeGeometry args={[1.4, H]} /></mesh>
      <Column position={[bx + 1.7, 0, -D / 2 + 0.45]} radius={0.38} height={H} />
      <RugFrom kind="chevron" size={[3.2, 3.4]} at={[bx + 2.3, 0.6]} />
      <Bed position={[bx + 1.2, 0, 0.6]} rotation-y={HALF} headboard="tall-velvet" accent="#6e1420" runner="#8e1a2a" cushions={['#8e1a2a', '#c9b48a', '#8e1a2a']} />
      <RoundedBox args={[0.5, 0.75, 2.1]} radius={0.04} position={[bx + 2.75, 0.38, 0.6]} material={m.veneerTop} castShadow />
      <mesh position={[bx + 2.75, 0.77, 0.6]} material={m.brass}><boxGeometry args={[0.52, 0.02, 2.12]} /></mesh>
      {/* coin salon face à la baie */}
      <ChannelSofa position={[2.8, 0, -1.4]} width={2.2} color="#7a2a34" cushions={['#8e1a2a', '#e9dcc4', '#8e1a2a']} />
      <PedestalTable position={[2.8, 0, -0.3]} radius={0.45} height={0.48} />
      <TubChair position={[4.0, 0, 0.3]} rotation-y={-HALF - 0.6} leather />
      <GlobeFloorLamp position={[1.2, 0, -2.6]} />
      <Minibar position={[W / 2 - 0.35, 0, 2.2]} rotation-y={-HALF} width={2.0} />
      <RingMirror position={[W / 2 - 0.04, 1.75, 2.2]} rotation-y={-HALF} radius={0.42} />
    </group>
  )
}

// ───────────── Suites Junior Deluxe (014) et Junior Premier (007) ─────────────
function JuniorSuite({ overview, premier = false }) {
  const m = useMats()
  const W = premier ? 12.2 : 11.6, D = premier ? 7.4 : 7, H = 3, bx = -W / 2 + 2.9
  const lx = bx + 6.2 // salon
  return (
    <group>
      <RoomShell W={W} D={D} H={H} floor={m.charcoalCarpet} floorTile={2} walls={{ default: m.walnut }} wallTile={1.6} brassLines={[0.5, 2.55]}
        glazing={[{ side: 'back', from: bx + 4.4, to: W / 2 - 0.3 }]} bath={{ x1: bx, marble: m.marble, wood: m.mahogany }} drape="navy" overview={overview}
        partitions={[{ x: bx, door: [1.9, 2.9], matA: m.marble, matB: m.walnut }]} />
      <FloorZone x0={bx + 4.3} x1={W / 2} z0={-D / 2} z1={D / 2} material={m.oakFloor} tile={1.4} />
      <RugFrom kind="triangles" size={[3.8, 3.8]} at={[bx + 2.2, -0.2]} />
      <PanelHeadboard position={[bx + 0.07, 0, -0.2]} rotation-y={HALF} width={3.2} fabric={premier ? '#5d4a3e' : '#4a3a32'} />
      <Bed position={[bx + 1.25, 0, -0.2]} rotation-y={HALF} headboard="none" runner="#3a2c2a" cushions={['#c8962e', '#d9b07a', '#b5562b', '#d9b07a', '#c8962e']} />
      {[-1.8, 1.4].map((z) => (
        <group key={z}>
          <DrumNightstand position={[bx + 0.42, 0, z]} />
          <BellLamp position={[bx + 0.2, 1.5, z + (z < 0 ? 0.35 : -0.35)]} rotation-y={HALF} />
        </group>
      ))}
      <BenchOf kind="brown" position={[bx + 2.85, 0, -0.2]} rotation-y={HALF} width={1.7} />
      <PedestalTable position={[bx + 3.8, 0, 1.6]} radius={0.5} height={0.62} />
      {/* salon : canapé marine, table marbre, fauteuils cabriolet crème */}
      <ChannelSofa position={[lx + 0.6, 0, -D / 2 + 1.0]} width={2.3} color="#1f2a4a" cushions={['#c8962e', '#9e8a6a', '#c8962e']} />
      <MarbleBlockTable position={[lx + 0.6, 0, -D / 2 + 2.3]} size={[1.1, 0.42, 0.75]} />
      <TubChair position={[lx + 2.2, 0, -D / 2 + 2.6]} rotation-y={-HALF - 0.4} />
      <TubChair position={[lx + 2.4, 0, -D / 2 + 1.5]} rotation-y={-HALF - 0.1} />
      {premier ? <DomeFloorLamp position={[lx - 1.0, 0, D / 2 - 0.8]} /> : <GlobeFloorLamp position={[lx - 1.0, 0, -D / 2 + 0.6]} />}
      <Minibar position={[bx + 3.6, 0, D / 2 - 0.36]} rotation-y={Math.PI} width={2.4} />
      <RingMirror position={[bx + 3.6, 1.8, D / 2 - 0.04]} rotation-y={Math.PI} radius={0.48} />
      {/* niche en marbre rouge avec étagères */}
      <group position={[W / 2 - 0.03, 0, 1.2]} rotation-y={-HALF}>
        <mesh position={[0, 1.6, 0]} material={m.rougeMarble}><planeGeometry args={[0.9, 1.6]} /></mesh>
        {[1.1, 1.6, 2.1].map((y) => <mesh key={y} position={[0, y, 0.12]}><boxGeometry args={[0.86, 0.02, 0.24]} /><meshPhysicalMaterial color="#e8f0f2" transparent opacity={0.4} roughness={0.05} /></mesh>)}
        <Furniture id="ceramic_vase_02" position={[0, 1.62, 0.12]} scale={0.6} />
      </group>
    </group>
  )
}

// ───────────── Suite Executive (photo 013) : salon, salle à manger, chambre ─────────────
function Executive({ overview }) {
  const m = useMats()
  const W = 15, D = 8.6, H = 3, bx = -W / 2 + 2.9
  const pb = bx + 4.8 // cloison chambre / séjour
  return (
    <group>
      <RoomShell W={W} D={D} H={H} floor={m.marble} floorTile={1.6} walls={{ default: m.walnut }} wallTile={1.6} brassLines={[0.5, 2.6]}
        glazing={[{ side: 'back', from: bx + 0.5, to: W / 2 - 0.4 }]} bath={{ x1: bx, marble: m.marble, wood: m.mahogany }} drape="teal" overview={overview}
        partitions={[{ x: bx, door: [2.4, 3.4], matA: m.marble, matB: m.walnut }, { x: pb, door: [-1.0, 1.4], matA: m.walnut, matB: m.walnut }]} />
      <FloorZone x0={bx} x1={pb} z0={-D / 2} z1={D / 2} material={m.charcoalCarpet} tile={2} />
      <FloorZone x0={pb} x1={W / 2} z0={-D / 2} z1={D / 2} material={m.marble} tile={1.6} inlay />
      {/* chambre */}
      <Bed position={[bx + 1.25, 0, 0]} rotation-y={HALF} headboard="tall-velvet" accent="#1f4f5a" runner="#c8962e" cushions={['#1f4f5a', '#e9dcc4', '#1f4f5a']} />
      {[-1.5, 1.5].map((z) => <DrumNightstand key={z} position={[bx + 0.42, 0, z]} />)}
      {/* salle à manger */}
      <group position={[pb + 2.2, 0, 1.2]}>
        <mesh position={[0, 0.36, 0]} material={m.glossBlack} castShadow><cylinderGeometry args={[0.32, 0.42, 0.72, 6]} /></mesh>
        <mesh position={[0, 0.7, 0]} material={m.brass}><cylinderGeometry args={[0.34, 0.34, 0.05, 6]} /></mesh>
        <mesh position={[0, 0.76, 0]} material={m.veneerTop} castShadow receiveShadow><cylinderGeometry args={[0.75, 0.75, 0.05, 64]} /></mesh>
        {[0, 1, 2, 3].map((i) => {
          const a = (i / 4) * Math.PI * 2 + Math.PI / 4
          return <DiningChair key={i} position={[Math.cos(a) * 1.0, 0, Math.sin(a) * 1.0]} rotation-y={-a - HALF} />
        })}
        <BranchChandelier ceiling={H} />
      </group>
      {/* salon : rond violet, fauteuils cuir marine, canapé courbe ivoire, tables gigognes laiton */}
      <RugFrom kind="violet" size={3.6} at={[W / 2 - 2.6, -1.6]} round />
      <CurvedSofa position={[W / 2 - 2.0, 0, -1.6]} rotation-y={Math.PI} radius={2.0} arc={1.6} color="#ede4d4" cushions={['#2c3a70', '#d9c7a4', '#2c3a70']} />
      <LoungeChair position={[W / 2 - 3.9, 0, -2.4]} rotation-y={Math.PI * 0.75} color="#1d2440" />
      <LoungeChair position={[W / 2 - 3.6, 0, -0.8]} rotation-y={Math.PI * 0.6} color="#1d2440" />
      <PedestalTable position={[W / 2 - 2.6, 0, -1.6]} radius={0.45} height={0.42} top={m.marble} />
      <DomeFloorLamp position={[W / 2 - 4.6, 0, -D / 2 + 0.6]} />
      {/* comptoir en marbre noir veiné d'or */}
      <group position={[pb + 0.9, 0, D / 2 - 1.2]}>
        <mesh position={[0, 0.5, 0]} castShadow><cylinderGeometry args={[0.8, 0.8, 1.0, 40, 1, false, 0, Math.PI]} /><meshStandardMaterial color="#e9dfcc" roughness={0.4} /></mesh>
        <mesh position={[0, 1.02, 0]} material={m.glossBlack}><cylinderGeometry args={[0.9, 0.9, 0.05, 40, 1, false, 0, Math.PI]} /></mesh>
      </group>
      <Art position={[W / 2 - 0.01, 1.8, 2.2]} rotation-y={-HALF} seed={21} size={[1.1, 1.4]} palette={['#efe6d6', '#1f4f5a', '#b8904a', '#1f2a44']} />
    </group>
  )
}

// ───────────── Suite Signature (photo 011) ─────────────
function Signature({ overview, category }) {
  const m = useMats()
  const W = 16, D = 9.4, H = 3.1, bx = -W / 2 + 3
  const lx = bx + 9.0
  return (
    <group>
      <RoomShell W={W} D={D} H={H} floor={m.marble} floorTile={1.6} walls={{ default: m.walnut }} wallTile={1.6} brassLines={[2.4]}
        glazing={[{ side: 'back', from: bx + 0.4, to: W / 2 - 0.4 }]} bath={{ x1: bx, marble: m.marble, wood: m.mahogany }} drape="bronze" overview={overview}
        partitions={[{ x: bx, door: [2.6, 3.6], matA: m.marble, matB: m.walnut }]} />
      <FloorZone x0={bx} x1={W / 2} z0={-D / 2} z1={D / 2} material={m.marble} tile={1.6} inlay />
      {/* chambre derrière le paravent en noyer */}
      <Bed position={[bx + 1.25, 0, -0.6]} rotation-y={HALF} headboard="tall-velvet" accent="#5a2a3c" runner="#a8452a" cushions={['#a8452a', '#e9dcc4', '#a8452a']} width={2.1} />
      {[-2.0, 0.8].map((z) => (
        <group key={z}>
          <DrumNightstand position={[bx + 0.42, 0, z]} />
          <MushroomLamp position={[bx + 0.42, 0.575, z]} />
        </group>
      ))}
      <LatticeScreen position={[lx - 3.6, 0, -0.8]} rotation-y={HALF} width={3.4} height={H - 0.25} />
      {/* salon : canapé d'angle rouille capitonné, tapis rouge et noir, lustre couronne, colonne */}
      <RugFrom kind="signature" size={[5.2, 4.2]} at={[lx, 0.2]} />
      <ChannelSofa position={[lx + 0.3, 0, 1.6]} rotation-y={Math.PI} width={3.2} corner={2.4} color="#a8452a" cushions={['#6e1420', '#c8962e', '#5a2a3c', '#6e1420']} />
      <PedestalTable position={[lx, 0, 0.2]} radius={0.62} height={0.4} top={m.glossBlack} />
      <PedestalTable position={[lx - 1.6, 0, -0.9]} radius={0.3} height={0.55} />
      <LoungeChair position={[lx - 2.0, 0, -1.9]} rotation-y={Math.PI * 0.8} color="#e7dcc8" />
      <GlobeFloorLamp position={[lx - 2.7, 0, -2.9]} />
      <CrownChandelier position={[lx, 0, 0.2]} ceiling={H} />
      <mesh position={[lx, H - 0.02, 0.2]} rotation-x={HALF}><ringGeometry args={[1.9, 1.98, 64]} /><meshBasicMaterial color={new THREE.Color(2.4, 1.7, 1)} toneMapped={false} side={THREE.DoubleSide} /></mesh>
      <Column position={[lx + 2.7, 0, -D / 2 + 1.3]} height={H} radius={0.4} />
      <RoundedBox args={[1.6, 0.8, 0.6]} radius={0.03} position={[W / 2 - 0.4, 0.4, 2.6]} rotation-y={-HALF} material={m.glossBlack} castShadow />
      <Art position={[lx + 1.4, 1.8, D / 2 - 0.01]} rotation-y={Math.PI} seed={category.id * 3} size={[1.1, 1.4]} palette={['#e9dcc4', '#a8452a', '#151314', '#c8962e']} />
    </group>
  )
}

// ───────────── Suite Privilège (photo 012) — thème mode ou cinéma ─────────────
function Privilege({ overview }) {
  const m = useMats()
  const W = 17, D = 9.6, H = 3.1, bx = -W / 2 + 3
  const lx = bx + 9.4
  return (
    <group>
      <RoomShell W={W} D={D} H={H} floor={m.marble} floorTile={1.6} walls={{ default: m.walnut }} wallTile={1.6} brassLines={[0.6, 2.4]}
        glazing={[{ side: 'back', from: bx + 0.4, to: W / 2 - 0.4 }]} bath={{ x1: bx, marble: m.marble, wood: m.mahogany }} drape="rust" overview={overview}
        partitions={[{ x: bx, door: [2.6, 3.6], matA: m.marble, matB: m.walnut }]} />
      <FloorZone x0={bx} x1={W / 2} z0={-D / 2} z1={D / 2} material={m.marble} tile={1.6} inlay />
      <Bed position={[bx + 1.25, 0, -0.6]} rotation-y={HALF} headboard="tall-velvet" accent="#1d2440" runner="#c8962e" cushions={['#1d2440', '#e4a58c', '#1d2440']} width={2.1} />
      {[-2.0, 0.8].map((z) => <DrumNightstand key={z} position={[bx + 0.42, 0, z]} />)}
      <LatticeScreen position={[lx - 3.4, 0, -1.2]} rotation-y={HALF} width={3.0} height={H - 0.25} />
      <LatticeScreen position={[lx + 2.4, 0, 2.6]} width={2.0} height={H - 0.25} />
      <RugFrom kind="privilege" size={[5.4, 4.0]} at={[lx, 0.4]} />
      <ChannelSofa position={[lx + 0.2, 0, 1.9]} rotation-y={Math.PI} width={3.2} corner={2.2} color="#1d2a5a" cushions={['#1d2440', '#e4a58c', '#5a6a8a', '#1d2440']} />
      {/* table basse ronde à deux plateaux, noyer et laiton */}
      <group position={[lx - 0.2, 0, 0.3]}>
        <mesh position={[0, 0.42, 0]} material={m.veneerTop} castShadow><cylinderGeometry args={[0.65, 0.65, 0.04, 64]} /></mesh>
        <mesh position={[0, 0.15, 0]} material={m.walnut}><cylinderGeometry args={[0.55, 0.55, 0.03, 64]} /></mesh>
        {[0, 1.57, 3.14, 4.71].map((a) => <mesh key={a} position={[Math.cos(a) * 0.55, 0.21, Math.sin(a) * 0.55]} material={m.walnut}><cylinderGeometry args={[0.025, 0.025, 0.42, 8]} /></mesh>)}
        <mesh position={[0, 0.42, 0]} material={m.brass}><torusGeometry args={[0.65, 0.012, 6, 64]} /></mesh>
      </group>
      <TubChair position={[lx - 2.0, 0, -1.6]} rotation-y={Math.PI * 0.75} leather={false} color="#c8862e" />
      <DressForm position={[lx + 2.6, 0, -D / 2 + 1.1]} />
      <DomeFloorLamp position={[lx + 3.2, 0, 1.0]} />
      <CrownChandelier position={[lx, 0, 0.3]} ceiling={H} />
      <mesh position={[lx, H - 0.02, 0.3]} rotation-x={HALF}><ringGeometry args={[1.9, 1.98, 64]} /><meshBasicMaterial color={new THREE.Color(2.4, 1.7, 1)} toneMapped={false} side={THREE.DoubleSide} /></mesh>
      <Art position={[lx + 1.2, 1.8, D / 2 - 0.01]} rotation-y={Math.PI} seed={77} size={[1.3, 1.0]} palette={['#efe6da', '#1c1a18', '#b8904a', '#8a8580']} />
    </group>
  )
}

// ───────────── Suite Vintage (photo 026) ─────────────
function Vintage({ overview }) {
  const m = useMats()
  const W = 16, D = 9.4, H = 3.1, bx = -W / 2 + 3
  const lx = bx + 8.6
  return (
    <group>
      <RoomShell W={W} D={D} H={H} floor={m.marble} floorTile={1.6} walls={{ default: m.honeyWood }} wallTile={1.6} brassLines={[1.2, 2.4]}
        glazing={[{ side: 'back', from: bx + 0.4, to: W / 2 - 0.4 }]} bath={{ x1: bx, marble: m.marble, wood: m.walnut }} drape="deco" overview={overview}
        partitions={[{ x: bx, door: [2.6, 3.6], matA: m.marble, matB: m.honeyWood }]} />
      <Bed position={[bx + 1.25, 0, -0.6]} rotation-y={HALF} headboard="stepped" accent="#5f6b3a" runner="#a3471e" cushions={['#5f6b3a', '#a3471e', '#5f6b3a']} width={2.1} />
      {[-2.0, 0.8].map((z) => <DrumNightstand key={z} position={[bx + 0.42, 0, z]} />)}
      <RugFrom kind="vintage" size={[5.4, 4.2]} at={[lx, 0.4]} />
      <CurvedSofa position={[lx + 0.2, 0, -0.6]} rotation-y={-HALF} radius={2.6} arc={1.9} color="#6e5f44" cushions={['#3a2a22', '#5f6b3a', '#b5481e', '#8a7a52', '#b5481e', '#3a2a22']} />
      {[[-0.6, 0.6, false], [0.3, 0.2, true], [0.9, 0.9, false], [-0.1, 1.2, false]].map(([x, z, dark], i) => <HexTable key={i} position={[lx + x, 0, z]} height={0.38 + (i % 2) * 0.06} dark={dark} />)}
      <WovenLounger position={[lx - 2.6, 0, -0.4]} rotation-y={HALF + 0.3} />
      <RibbedSideboard position={[lx - 0.8, 0, -D / 2 + 0.45]} width={2.6} />
      <SunMirror position={[lx + 1.6, 1.85, D / 2 - 0.05]} rotation-y={Math.PI} radius={0.65} />
      {/* suspension soucoupe en laiton */}
      <group position={[lx, H, 0.4]}>
        {[-0.2, 0.2].map((x) => <mesh key={x} position={[x, -0.5, 0]}><cylinderGeometry args={[0.004, 0.004, 1, 4]} /><meshStandardMaterial color="#222" /></mesh>)}
        <mesh position={[0, -1.02, 0]} material={m.brass} castShadow><cylinderGeometry args={[0.55, 0.3, 0.12, 48]} /></mesh>
        <mesh position={[0, -1.09, 0]} rotation-x={HALF}><circleGeometry args={[0.3, 32]} /><meshBasicMaterial color={new THREE.Color(3, 2.4, 1.6)} toneMapped={false} side={THREE.DoubleSide} /></mesh>
        <pointLight position={[0, -1.3, 0]} intensity={4} distance={6} decay={2} color="#ffc98a" />
      </group>
      <DomeFloorLamp position={[lx + 2.8, 0, -1.6]} />
    </group>
  )
}

// ───────────── Suites d'exception (photos 022, 024, 025) : double hauteur ─────────────
function Exceptional({ overview, category }) {
  const m = useMats()
  const W = 20, D = 11, H = 5.6
  const piano = category.slug === 'prestige-duplex'
  return (
    <group>
      <RoomShell W={W} D={D} H={H} floor={m.marble} floorTile={2.2} walls={{ default: m.cognac }} wallTile={2}
        glazing={[{ side: 'back', from: -W / 2 + 4.5, to: W / 2 - 0.3 }, { side: 'right', from: -D / 2 + 0.3, to: D / 2 - 2.4 }]} drape="bronze" overview={overview} />
      <FloorZone x0={-W / 2} x1={W / 2} z0={-D / 2} z1={D / 2} material={m.marble} tile={2.2} inlay />
      <FlutedWall position={[-W / 2 + 0.05, 0, 0]} rotation-y={HALF} width={D - 0.2} height={H} />
      <SpiralStair position={[-W / 2 + 2.4, 0, -D / 2 + 2.4]} height={H} />
      {[[-3.2, -D / 2 + 1.0], [3.6, -D / 2 + 1.0]].map(([x, z]) => <Column key={x} position={[x, 0, z]} height={H} radius={0.45} bronze />)}
      <RugFrom kind="swirl" size={[8, 5.4]} at={[-0.5, 0.6]} />
      <CurvedSofa position={[-0.6, 0, -0.4]} rotation-y={-HALF} radius={3.3} arc={2.1} color="#9b9b97" cushions={['#c4643a', '#efe6d6', '#c4643a', '#d9c7a4', '#c4643a', '#efe6d6']} />
      <PedestalTable position={[-1.2, 0, 0.7]} radius={0.85} height={0.38} top={m.rougeMarble} />
      <PedestalTable position={[0.6, 0, 1.2]} radius={0.38} height={0.5} top={m.marble} />
      <TubChair position={[-2.6, 0, -2.2]} rotation-y={Math.PI * 0.85} leather={false} color="#1f6f73" />
      <TubChair position={[-0.4, 0, -2.5]} rotation-y={-Math.PI * 0.9} leather={false} color="#1f6f73" />
      <LoungeChair position={[2.6, 0, -3.2]} rotation-y={-Math.PI * 0.75} leather="orange" />
      <TeddyChair position={[3.3, 0, 1.6]} rotation-y={-HALF - 0.4} />
      <TeddyChair position={[3.6, 0, 0.2]} rotation-y={-HALF} />
      <BeadCascade position={[-0.8, 0, 0.2]} ceiling={H} radius={2.4} drop={2.6} />
      <DomeFloorLamp position={[-4.4, 0, -D / 2 + 0.8]} />
      {piano
        ? <GrandPiano position={[6.6, 0, 1.8]} rotation-y={-0.5} />
        : (
          <group position={[6.6, 0, 1.6]}>
            <Furniture id="dining_table" scale={1.15} />
            {[-0.85, 0, 0.85].map((x) => (
              <group key={x}>
                <DiningChair position={[x, 0, -0.95]} />
                <DiningChair position={[x, 0, 0.95]} rotation-y={Math.PI} />
              </group>
            ))}
            <BranchChandelier ceiling={H - 1.2} />
          </group>
        )}
      <Art position={[1.5, 2.4, D / 2 - 0.01]} rotation-y={Math.PI} seed={41} size={[1.6, 2.0]} palette={['#e9dcc4', '#c4643a', '#1f2a44', '#c9a15a']} />
      <Furniture id="potted_plant_02" position={[W / 2 - 3, 0, D / 2 - 0.8]} scale={1.3} />
    </group>
  )
}

const BY_SLUG = {
  deluxe: Deluxe, premier: Premier, corner: Corner,
  'junior-deluxe': (p) => <JuniorSuite {...p} />, 'junior-premier': (p) => <JuniorSuite {...p} premier />,
  executive: Executive, signature: Signature, privilege: Privilege, vintage: Vintage,
}

export { kitInfo } from './views'

export default function Interior({ category, overview }) {
  const Kit = BY_SLUG[category.slug] ?? (category.group === 'exceptional' ? Exceptional : Deluxe)
  return <Kit category={category} overview={overview} />
}
