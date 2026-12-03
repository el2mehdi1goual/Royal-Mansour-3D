import { useMemo, useRef, useState } from 'react'
import { useFrame } from '@react-three/fiber'
import { Html } from '@react-three/drei'
import * as THREE from 'three'
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js'
import { LEVELS, TOWER, towerPolygon, getCategory, GROUP_COLORS } from '../../data/hotel'
import { capGeometry, edges, shapeFrom } from './geom'
import { usePBR } from '../pbr'

// Plan de l'étage sélectionné, affiché DANS la tour (les étages supérieurs sont masqués).
// Contours des unités découpés par les pans coupés ; reconstruction approximative.

const WALL_H = 2.4
const T = 0.16

function wallsFor(poly, y) {
  const parts = []
  for (const e of edges(poly)) {
    const g = new THREE.BoxGeometry(e.len + T, WALL_H, T)
    g.rotateY(e.angle)
    g.translate((e.a[0] + e.b[0]) / 2, y + WALL_H / 2, (e.a[1] + e.b[1]) / 2)
    parts.push(g)
  }
  return parts
}

function Unit({ u, y, selected, onSelect }) {
  const glow = useRef()
  const [hover, setHover] = useState(false)
  const c = getCategory(u.categoryId)
  const isSel = selected === u.number
  const floorGeo = useMemo(() => {
    const g = new THREE.ShapeGeometry(shapeFrom(u.polygon))
    g.rotateX(-Math.PI / 2)
    g.translate(0, y + 0.06, 0)
    return g
  }, [u.polygon, y])
  const volume = useMemo(() => {
    const g = new THREE.ExtrudeGeometry(shapeFrom(u.polygon), { depth: WALL_H - 0.1, bevelEnabled: false })
    g.rotateX(-Math.PI / 2)
    g.translate(0, y + 0.05, 0)
    return g
  }, [u.polygon, y])
  const center = useMemo(() => {
    const n = u.polygon.length
    return u.polygon.reduce((a, p) => [a[0] + p[0] / n, a[1] + p[1] / n], [0, 0])
  }, [u.polygon])
  useFrame((_, dt) => {
    const target = isSel ? 0.5 : hover ? 0.3 : 0
    glow.current.material.opacity = THREE.MathUtils.damp(glow.current.material.opacity, target, 10, dt)
  })
  const tint = u.available ? GROUP_COLORS[c.group] : '#55555c'
  return (
    <group>
      <mesh geometry={floorGeo} receiveShadow raycast={() => null}>
        <meshStandardMaterial color={tint} roughness={0.7} transparent opacity={u.level === 'upper' ? 0.5 : 0.92} />
      </mesh>
      <mesh
        ref={glow}
        geometry={volume}
        onPointerOver={(e) => { e.stopPropagation(); setHover(true); document.body.style.cursor = 'pointer' }}
        onPointerOut={() => { setHover(false); document.body.style.cursor = '' }}
        onClick={(e) => { e.stopPropagation(); onSelect(u.number) }}
      >
        <meshBasicMaterial color={new THREE.Color(2.2, 1.6, 0.7)} transparent opacity={0} depthWrite={false} toneMapped={false} />
      </mesh>
      <Html position={[center[0], y + WALL_H + 0.6, center[1]]} center zIndexRange={[3, 0]} style={{ pointerEvents: 'none' }}>
        <div className={`unit-tag ${isSel ? 'on' : ''} ${u.available ? '' : 'off'}`}>
          <b>{u.number}</b>
          {u.level === 'upper' && <span>niv. sup.</span>}
        </div>
      </Html>
    </group>
  )
}

export default function FloorInset({ floor, selected, onSelect }) {
  const { y } = LEVELS[floor.number]
  const marble = usePBR('marbletiles', [1, 1], { rough: false })
  const { slab, walls } = useMemo(() => {
    const slab = capGeometry(towerPolygon(0.2), y + 0.03, 3)
    const parts = floor.units.flatMap((u) => wallsFor(u.polygon, y + 0.05))
    return { slab, walls: parts.length ? mergeGeometries(parts) : null }
  }, [floor, y])
  return (
    <group>
      {/* éclairage de présentation du plan */}
      <pointLight position={[-10, y + 14, 4]} intensity={260} distance={60} decay={1.6} color="#fff1dc" />
      <pointLight position={[12, y + 14, -4]} intensity={260} distance={60} decay={1.6} color="#fff1dc" />
      <mesh geometry={slab} receiveShadow raycast={() => null}>
        <meshStandardMaterial {...marble} color="#e9e2d6" roughness={0.3} />
      </mesh>
      {/* couloir (tapis) et noyau d'ascenseurs */}
      <mesh position={[0, y + 0.07, 0]} rotation-x={-Math.PI / 2} raycast={() => null}>
        <planeGeometry args={[TOWER.W - 4, TOWER.corridor * 0.75]} />
        <meshStandardMaterial color="#6e2a2a" roughness={0.95} />
      </mesh>
      <mesh position={[0, y + WALL_H / 2, -TOWER.D / 4 - TOWER.corridor / 4]} castShadow raycast={() => null}>
        <boxGeometry args={[TOWER.core - 0.4, WALL_H, (TOWER.D - TOWER.corridor) / 2 - 0.4]} />
        <meshStandardMaterial color="#3a3530" roughness={0.6} />
      </mesh>
      {walls && (
        <mesh geometry={walls} castShadow receiveShadow raycast={() => null}>
          <meshStandardMaterial color="#f5f0e7" roughness={0.8} />
        </mesh>
      )}
      {floor.units.map((u) => <Unit key={u.number + u.level} u={u} y={y} selected={selected} onSelect={onSelect} />)}
    </group>
  )
}
