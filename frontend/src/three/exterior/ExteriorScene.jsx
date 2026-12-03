import { Suspense, useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react'
import { Canvas, useFrame, useThree } from '@react-three/fiber'
import { CameraControls, Environment, PerformanceMonitor, AdaptiveDpr, useProgress } from '@react-three/drei'
import { EffectComposer, Bloom, N8AO, SMAA, ToneMapping, Vignette } from '@react-three/postprocessing'
import { ToneMappingMode } from 'postprocessing'
import * as THREE from 'three'
import Tower from './Tower'
import City from './City'
import FloorInset from './FloorInset'
import { installHeightFog } from './heightFog'
import { OPENING, openingProgress, openingPose, levelLit, openingClockStart } from './opening'
import { LEVELS, TOWER, TOWER_HEIGHT, getFloor } from '../../data/hotel'

// Position de la tour dans le repère OSM (x = est, z = sud) : sur l'avenue des FAR, façade au sud.
export const TOWER_POS = [8, 0, -14]

// Ciel du crépuscule (violet → lavande à l'horizon, comme sur la photo).
function SkyDome() {
  const mat = useMemo(() => new THREE.ShaderMaterial({
    side: THREE.BackSide,
    depthWrite: false,
    fog: false,
    uniforms: {
      top: { value: new THREE.Color('#2e2b63') },
      mid: { value: new THREE.Color('#6f5fa8') },
      horizon: { value: new THREE.Color('#c7a6cf') },
      pink: { value: new THREE.Color('#d9a7c9') },
    },
    vertexShader: 'varying vec3 vP; void main(){ vP = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.); }',
    // dégradé de la photo + bande rosée à l'horizon + voiles nuageux très légers (pas d'étoiles)
    fragmentShader: `uniform vec3 top; uniform vec3 mid; uniform vec3 horizon; uniform vec3 pink; varying vec3 vP;
      float hash(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
      float noise(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f);
        return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x), mix(hash(i + vec2(0, 1)), hash(i + vec2(1, 1)), f.x), f.y); }
      float fbm(vec2 p){ float v = 0.0, a = 0.5; for (int i = 0; i < 5; i++) { v += a * noise(p); p *= 2.03; a *= 0.5; } return v; }
      void main(){ float h = max(vP.y, 0.0);
        vec3 c = mix(horizon, mid, smoothstep(0.0, 0.18, h));
        c = mix(c, top, smoothstep(0.18, 0.75, h));
        c = mix(c, pink, (1.0 - smoothstep(0.0, 0.06, h)) * 0.55);
        float az = atan(vP.z, vP.x);
        float wisps = fbm(vec2(az * 3.0, h * 14.0)) * fbm(vec2(az * 7.0 + 3.0, h * 4.0));
        float band = smoothstep(0.05, 0.12, h) * (1.0 - smoothstep(0.18, 0.3, h));
        c += (horizon - c) * 0.35 * band * smoothstep(0.18, 0.4, wisps) ;
        gl_FragColor = vec4(c, 1.0); }`,
  }), [])
  return (
    <mesh material={mat} scale={1800} raycast={() => null} renderOrder={-1}>
      <sphereGeometry args={[1, 32, 16]} />
    </mesh>
  )
}

// Projecteurs qui éclairent la façade blanche depuis le parvis (mise en lumière nocturne).
function FacadeLights() {
  const front = TOWER.D / 2 + TOWER.bulge
  const targets = useMemo(() => [-14, 0, 14].map(() => new THREE.Object3D()), [])
  return (
    <group>
      {[-14, 0, 14].map((x, i) => (
        <group key={x}>
          <primitive object={targets[i]} position={[x, 50, front]} />
          <spotLight position={[x * 1.3, 1, front + 14]} target={targets[i]} angle={0.55} penumbra={1} intensity={900} distance={160} decay={1.4} color="#ffe2c0" />
        </group>
      ))}
    </group>
  )
}

const P = new THREE.Vector3(...TOWER_POS)
// Vue initiale : cadrage de la photo (contre-plongée depuis l'autre côté de l'avenue).
export const VIEWS = {
  photo: { pos: [P.x + 12, 50, P.z + 182], target: [P.x, TOWER_HEIGHT * 0.42, P.z] },
  floor: (n) => {
    const y = LEVELS[n].y
    return { pos: [P.x + 6, y + 50, P.z + 44], target: [P.x, y, P.z + 2] }
  },
}

// Plan d'ouverture : départ au ras du parvis, regard levé vers la façade.
const OPENING_START = { pos: [P.x, 2.5, P.z + 58], target: [P.x, 24, P.z] }

function Rig({ selected, fly, opening, litMats, onOpeningDone, readyAt }) {
  const ref = useRef()
  const { size, camera, gl } = useThree()
  const narrow = size.width < 760
  // état du plan d'ouverture : null quand il ne joue pas (ou plus)
  const run = useRef(opening ? { end: null, t0: null, copied: false } : null)
  const setLit = useCallback((fn) => litMats.current.forEach((mats, n) => mats.forEach((m) => { m.userData.uniforms.uLit.value = fn(n) })), [litMats])
  const finish = useCallback(() => {
    if (!run.current) return
    run.current = null
    setLit(() => 1)
    onOpeningDone?.()
  }, [setLit, onOpeningDone])

  // tout geste de l'utilisateur interrompt le plan : la caméra reste où elle est
  useEffect(() => {
    const el = gl.domElement
    const stop = () => finish()
    for (const ev of ['pointerdown', 'wheel', 'touchstart']) el.addEventListener(ev, stop, { passive: true })
    return () => { for (const ev of ['pointerdown', 'wheel', 'touchstart']) el.removeEventListener(ev, stop) }
  }, [gl, finish])

  useFrame(() => {
    const o = run.current
    const c = ref.current
    if (!o || !o.end || !c) return
    const now = performance.now()
    // l'horloge démarre à l'ouverture du rideau, mais jamais avant que la tour soit chargée :
    // en attendant, la caméra reste au parvis et les étages restent éteints
    if (o.t0 == null) o.t0 = openingClockStart({ mountedAt: opening.at, readyAt: readyAt.current })
    if (o.t0 == null) return
    const t = OPENING.start + Math.max(0, now - o.t0) / 1000
    const p = openingProgress(t)
    const pose = openingPose(p, OPENING_START, o.end)
    c.setLookAt(...pose.pos, ...pose.target, false)
    setLit((n) => levelLit(n, LEVELS.length, p))
    if (!o.copied && t >= OPENING.copyAt) { o.copied = true; onOpeningDone?.() }
    if (p >= 1) finish()
  })

  useEffect(() => {
    const c = ref.current
    if (!c) return
    // outil de développement : ?cam=x,y,z,cx,cy,cz place la caméra précisément
    const dbg = new URLSearchParams(window.location.search).get('cam')?.split(',').map(Number)
    const v = dbg?.length === 6 ? { pos: dbg.slice(0, 3), target: dbg.slice(3) } : selected != null ? VIEWS.floor(selected) : VIEWS.photo
    // écran étroit (portrait) : champ de vision élargi plutôt que caméra éloignée (brouillard)
    camera.fov = narrow ? 62 : 36
    camera.updateProjectionMatrix()
    const k = narrow ? 1.12 : 1
    const pos = v.pos.map((p, i) => v.target[i] + (p - v.target[i]) * k)
    if (run.current && !run.current.end && selected == null && !dbg) {
      // premier montage avec ouverture : on part du parvis, le cadrage final devient la destination
      run.current.end = { pos, target: v.target }
      c.setLookAt(...OPENING_START.pos, ...OPENING_START.target, false)
      setLit((n) => levelLit(n, LEVELS.length, 0))
      fly.current = true
      return
    }
    if (run.current) finish() // un étage a été choisi pendant le plan : on l'interrompt
    c.setLookAt(...pos, ...v.target, fly.current)
    // en mode étage, le panneau latéral occupe la droite : on décale le cadrage
    c.setFocalOffset(selected != null && !narrow ? 11 : 0, selected != null && narrow ? -8 : 0, 0, fly.current)
    fly.current = true
  }, [selected, narrow, fly, camera, finish, setLit])
  return (
    <CameraControls
      ref={ref}
      makeDefault
      minDistance={12}
      maxDistance={420}
      maxPolarAngle={Math.PI * 0.49}
      smoothTime={0.6}
      draggingSmoothTime={0.15}
      dollySpeed={0.6}
    />
  )
}

// Monté dans le Suspense : ne s'exécute qu'une fois textures et HDRI chargés ; on compile ensuite
// tous les shaders hors du rendu pour que le plan d'ouverture ne démarre pas sur des saccades.
function SceneReady({ onReady }) {
  const { gl, scene, camera } = useThree()
  useEffect(() => {
    let alive = true
    const done = () => { if (alive) onReady(performance.now()) }
    if (gl.compileAsync) gl.compileAsync(scene, camera).then(done, done)
    else done()
    return () => { alive = false }
  }, [gl, scene, camera, onReady])
  return null
}

function Loader() {
  const { active, progress } = useProgress()
  if (!active) return null
  return (
    <div className="room-loader room-loader--soft">
      <span>Chargement des textures… {Math.round(progress)} %</span>
      <i><b style={{ width: `${progress}%` }} /></i>
    </div>
  )
}

export default function ExteriorScene({ hovered, selected, selectedUnit, onHover, onSelect, onSelectUnit, opening, onOpeningDone }) {
  const [dpr, setDpr] = useState(1.5)
  // la brume au sol doit être en place avant la compilation des matériaux de la scène
  // (effet de layout : avant le premier rendu du Canvas, et sûr sous StrictMode grâce au compteur)
  useLayoutEffect(() => installHeightFog(), [])
  // instant où la scène est prête (textures chargées, shaders compilés) : le plan d'ouverture l'attend
  const readyAt = useRef(null)
  const onReady = useCallback((t) => { readyAt.current = t }, [])
  const fly = useRef(false)
  // pendant le plan d'ouverture (compilation des shaders + caméra en mouvement), le moniteur de
  // performance verrait une baisse passagère et réduirait la résolution pour de bon : on l'active après.
  const [monitorOn, setMonitorOn] = useState(!opening)
  const handleOpeningDone = useCallback(() => { setMonitorOn(true); onOpeningDone?.() }, [onOpeningDone])
  // matériaux de vitres par niveau, pour allumer les étages pendant le plan d'ouverture
  const litMats = useRef(new Map())
  const onMaterials = useCallback((n, mats) => { litMats.current.set(n, mats) }, [])
  const floor = selected != null ? getFloor(selected) : null
  const plazaPalms = useMemo(() => {
    const front = TOWER_POS[2] + TOWER.D / 2 + TOWER.bulge
    return [-20, -14, 14, 20, 28, 34, 40].map((dx, i) => ({ x: TOWER_POS[0] + dx, z: front + 6 + (i % 2) * 2.5 }))
  }, [])
  return (
    <>
    <Canvas
      shadows="soft"
      dpr={dpr}
      gl={{ antialias: false, powerPreference: 'high-performance', stencil: false }}
      camera={{ position: VIEWS.photo.pos, fov: 36, near: 1, far: 4000 }}
      onPointerMissed={() => onHover(null)}
    >
      {monitorOn && <PerformanceMonitor onDecline={() => setDpr(1)} onIncline={() => setDpr(1.5)} />}
      <AdaptiveDpr pixelated />
      <color attach="background" args={['#3a3470']} />
      <fog attach="fog" args={['#8a76ad', 380, 1400]} />
      <SkyDome />
      <hemisphereLight args={['#8f86c8', '#3b3340', 0.9]} />
      <directionalLight position={[-160, 140, -60]} intensity={0.5} color="#b4a8e8" castShadow shadow-mapSize={[2048, 2048]} shadow-bias={-0.0005}>
        <orthographicCamera attach="shadow-camera" args={[-120, 120, 120, -120, 10, 600]} />
      </directionalLight>
      <Suspense fallback={null}>
        <Environment files="/hdri/dusk.hdr" environmentIntensity={0.45} />
        <group position={TOWER_POS}>
          <Tower hovered={hovered} selected={selected} onHover={onHover} onSelect={onSelect} onMaterials={onMaterials} />
          <FacadeLights />
          {floor && floor.kind === 'rooms' && <FloorInset floor={floor} selected={selectedUnit} onSelect={onSelectUnit} />}
          {/* aile basse à l'est (restaurant, auvent éclairé) */}
          <group position={[TOWER.W / 2 + 13, 0, 1]}>
            <mesh position={[0, 4.2, 0]} castShadow receiveShadow>
              <boxGeometry args={[24, 8.4, 20]} />
              <meshStandardMaterial color="#ece7de" roughness={0.85} />
            </mesh>
            <mesh position={[0, 2.2, 10.05]}>
              <planeGeometry args={[22, 3.6]} />
              <meshBasicMaterial color={new THREE.Color(1.3, 0.9, 0.55)} toneMapped={false} />
            </mesh>
            <mesh position={[0, 4.4, 11.6]} castShadow>
              <boxGeometry args={[24, 0.25, 3.4]} />
              <meshStandardMaterial color="#e6e0d5" roughness={0.6} />
            </mesh>
            <mesh position={[0, 8.5, 0]}>
              <boxGeometry args={[23, 0.4, 19]} />
              <meshStandardMaterial color="#5e7a45" roughness={1} />
            </mesh>
          </group>
          {/* bassin miroir sombre devant l'entrée, bordé de haies basses (photo « Entrée marbre ») */}
          <group position={[0, 0, TOWER.D / 2 + 8.5]}>
            <mesh position={[0, 0.28, 0]} castShadow receiveShadow><boxGeometry args={[11, 0.56, 2.6]} /><meshStandardMaterial color="#2a2826" roughness={0.5} /></mesh>
            <mesh position={[0, 0.57, 0]} rotation-x={-Math.PI / 2}><planeGeometry args={[10.6, 2.2]} /><meshStandardMaterial color="#0d1012" metalness={0.9} roughness={0.04} envMapIntensity={1.5} /></mesh>
            {[-1, 1].map((sd) => (
              <group key={sd}>
                <mesh position={[0, 0.45, sd * 2.1]} castShadow><boxGeometry args={[14, 0.9, 1.1]} /><meshStandardMaterial color="#344d2b" roughness={1} /></mesh>
                {Array.from({ length: 20 }, (_, i) => <mesh key={i} position={[-6.7 + i * 0.7, 0.9, sd * 2.1 + ((i * 37) % 5 - 2) * 0.08]} castShadow><icosahedronGeometry args={[0.42 + ((i * 13) % 4) * 0.04, 1]} /><meshStandardMaterial color={i % 2 ? '#3b5a30' : '#2f4a27'} roughness={1} /></mesh>)}
              </group>
            ))}
          </group>
          {/* haies basses le long du trottoir */}
          {[-24, 24].map((x) => (
            <mesh key={x} position={[x, 0.42, TOWER.D / 2 + 12.5]} castShadow><boxGeometry args={[18, 0.84, 1.4]} /><meshStandardMaterial color="#33502b" roughness={1} /></mesh>
          ))}
        </group>
        <City plazaPalms={plazaPalms} />
        <SceneReady onReady={onReady} />
      </Suspense>
      <Rig selected={selected} fly={fly} opening={opening} litMats={litMats} onOpeningDone={handleOpeningDone} readyAt={readyAt} />
      <EffectComposer multisampling={0} enableNormalPass={false}>
        <N8AO halfRes aoRadius={3} distanceFalloff={1} intensity={2.2} quality="medium" />
        <Bloom mipmapBlur intensity={0.85} luminanceThreshold={1} luminanceSmoothing={0.25} radius={0.75} />
        <ToneMapping mode={ToneMappingMode.ACES_FILMIC} />
        <Vignette eskil={false} offset={0.3} darkness={0.55} />
        <SMAA />
      </EffectComposer>
    </Canvas>
    <Loader />
    </>
  )
}
