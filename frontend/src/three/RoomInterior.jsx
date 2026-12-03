import { Suspense, useEffect, useLayoutEffect, useMemo, useRef } from 'react'
import { Canvas } from '@react-three/fiber'
import { CameraControls, Environment, useProgress, PerformanceMonitor } from '@react-three/drei'
import { EffectComposer, Bloom, N8AO, SMAA, ToneMapping, Vignette } from '@react-three/postprocessing'
import { ToneMappingMode } from 'postprocessing'
import CameraControlsImpl from 'camera-controls'
import { RectAreaLightUniformsLib } from 'three/examples/jsm/lights/RectAreaLightUniformsLib.js'
import * as THREE from 'three'
import Interior from './interior/kits'
import { kitInfo } from './interior/views'
import { Mats } from './interior/furniture'
import { useInteriorMaterials } from './interior/materials'

RectAreaLightUniformsLib.init()

function Loader() {
  const { active, progress } = useProgress()
  if (!active) return null
  return (
    <div className="room-loader">
      <span>Préparation de la suite…</span>
      <i><b style={{ width: `${progress}%` }} /></i>
    </div>
  )
}

function WithMaterials({ children }) {
  const mats = useInteriorMaterials()
  return <Mats.Provider value={mats}>{children}</Mats.Provider>
}

// Lumière du crépuscule entrant par la baie + éclairage chaud d'ambiance.
function Lighting({ W, D, H }) {
  const rect = useRef()
  useLayoutEffect(() => { rect.current?.lookAt(0, H * 0.4, 0) }, [H])
  return (
    <group>
      <ambientLight intensity={0.12} color="#ffe9d0" />
      <rectAreaLight ref={rect} position={[W * 0.15, H * 0.55, -D / 2 + 0.3]} width={W * 0.7} height={H * 0.8} intensity={2.2} color="#c9c0ff" />
      <spotLight
        position={[W * 0.1, H - 0.1, D * 0.1]}
        angle={1.15}
        penumbra={1}
        intensity={18}
        distance={W * 1.4}
        decay={1.6}
        color="#ffd9a8"
        castShadow
        shadow-mapSize={[2048, 2048]}
        shadow-bias={-0.0004}
        shadow-radius={6}
      />
    </group>
  )
}

// Caméra : vue à hauteur d'œil (on tourne la tête) ou vue d'ensemble (maison de poupée).
function Rig({ mode, view, info, controlsRef }) {
  const ref = useRef()
  useEffect(() => { controlsRef && (controlsRef.current = ref.current) }, [controlsRef])
  useEffect(() => {
    const c = ref.current
    if (!c) return
    if (mode === 'overview') {
      c.minDistance = 4
      c.maxDistance = info.W * 2
      c.azimuthRotateSpeed = 1
      c.polarRotateSpeed = 1
      c.maxPolarAngle = Math.PI * 0.42
      c.mouseButtons.wheel = CameraControlsImpl.ACTION.DOLLY
      c.touches.two = CameraControlsImpl.ACTION.TOUCH_DOLLY
      c.setLookAt(info.W * 0.32, info.W * 0.75 + 3, info.D * 0.5 + info.W * 0.45, 0, 0.4, 0, true)
    } else {
      const v = info.views[view] ?? info.views[0]
      const p = new THREE.Vector3(...v.pos), t = new THREE.Vector3(...v.target)
      const near = p.clone().add(t.sub(p).normalize().multiplyScalar(0.05))
      c.minDistance = 0.04
      c.maxDistance = 0.06
      c.azimuthRotateSpeed = -0.35
      c.polarRotateSpeed = -0.35
      c.maxPolarAngle = Math.PI * 0.85
      c.mouseButtons.wheel = CameraControlsImpl.ACTION.ZOOM
      c.touches.two = CameraControlsImpl.ACTION.TOUCH_ZOOM_TRUCK
      c.zoomTo(1, true)
      c.setLookAt(p.x, p.y, p.z, near.x, near.y, near.z, true)
    }
  }, [mode, view, info])
  return <CameraControls ref={ref} makeDefault smoothTime={0.7} draggingSmoothTime={0.12} truckSpeed={0} minZoom={0.8} maxZoom={2.2} />
}

export default function RoomInterior({ category, mode = 'overview', view = 0, compact = false }) {
  const info = useMemo(() => kitInfo(category), [category])
  return (
    <>
      <Canvas
        shadows="soft"
        dpr={[1, compact ? 1.25 : 1.6]}
        gl={{ antialias: false, powerPreference: 'high-performance', stencil: false }}
        camera={{ position: [info.W * 0.5, info.W + 4, info.D + info.W * 0.8], fov: 50, near: 0.05, far: 200 }}
      >
        <PerformanceMonitor />
        <color attach="background" args={['#0b0d13']} />
        <Suspense fallback={null}>
          <Environment files="/hdri/hotel.hdr" environmentIntensity={0.42} />
          <WithMaterials>
            <Interior category={category} overview={mode === 'overview'} />
          </WithMaterials>
        </Suspense>
        <Lighting {...info} />
        <Rig mode={mode} view={view} info={info} />
        <EffectComposer multisampling={0} enableNormalPass={false}>
          <N8AO halfRes={compact} aoRadius={0.7} distanceFalloff={0.6} intensity={2.4} quality={compact ? 'low' : 'medium'} />
          <Bloom mipmapBlur intensity={0.6} luminanceThreshold={1} luminanceSmoothing={0.3} />
          <ToneMapping mode={ToneMappingMode.ACES_FILMIC} />
          <Vignette eskil={false} offset={0.32} darkness={0.5} />
          <SMAA />
        </EffectComposer>
      </Canvas>
      <Loader />
    </>
  )
}
