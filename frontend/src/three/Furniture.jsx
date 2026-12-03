import { Component, Suspense, useMemo } from 'react'
import { useGLTF } from '@react-three/drei'
import * as THREE from 'three'

// Meubles CC0 Poly Haven (public/models/<id>/<id>_1k.gltf), à l'échelle réelle (mètres).
export const modelUrl = (id) => `/models/${id}/${id}_1k.gltf`

// Un meuble qui échoue au chargement ne doit jamais casser la pièce.
class SkipOnError extends Component {
  state = { failed: false }
  static getDerivedStateFromError() { return { failed: true } }
  componentDidCatch(err) { console.warn('Meuble ignoré :', this.props.id, err?.message) }
  render() { return this.state.failed ? null : this.props.children }
}

function Model({ id, tint, tintOnly, position, rotation = 0, scale = 1 }) {
  const { scene } = useGLTF(modelUrl(id))
  const object = useMemo(() => {
    const clone = scene.clone(true)
    clone.traverse((o) => {
      if (!o.isMesh) return
      o.castShadow = true
      o.receiveShadow = true
      if (tint && (!tintOnly || tintOnly.includes(o.material.name))) {
        o.material = o.material.clone()
        o.material.color = new THREE.Color(tint)
      }
    })
    // Pose le meuble au sol et centre-le sur son emprise : les positions sont des centres au sol.
    const box = new THREE.Box3().setFromObject(clone)
    const c = box.getCenter(new THREE.Vector3())
    clone.position.set(-c.x, -box.min.y, -c.z)
    const g = new THREE.Group()
    g.add(clone)
    return g
  }, [scene, tint, tintOnly])
  return <primitive object={object} position={position} rotation-y={rotation} scale={scale} />
}

export default function Furniture(props) {
  return (
    <SkipOnError id={props.id}>
      <Suspense fallback={null}>
        <Model {...props} />
      </Suspense>
    </SkipOnError>
  )
}
