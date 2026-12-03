import { useMemo } from 'react'
import { useTexture } from '@react-three/drei'
import * as THREE from 'three'

// Jeux de textures PBR CC0 (Poly Haven) téléchargés dans public/textures/<nom>_{diff,nor,rough}.jpg
export function usePBR(name, repeat = [1, 1], { normal = true, rough = true } = {}) {
  const urls = [`/textures/${name}_diff.jpg`]
  if (normal) urls.push(`/textures/${name}_nor.jpg`)
  if (rough) urls.push(`/textures/${name}_rough.jpg`)
  const tex = useTexture(urls)
  return useMemo(() => {
    const [map, n, r] = [tex[0], normal ? tex[1] : null, rough ? tex[normal ? 2 : 1] : null]
    const out = {}
    for (const [key, t] of [['map', map], ['normalMap', n], ['roughnessMap', r]]) {
      if (!t) continue
      const c = t.clone()
      c.wrapS = c.wrapT = THREE.RepeatWrapping
      c.repeat.set(repeat[0], repeat[1])
      c.anisotropy = 8
      c.colorSpace = key === 'map' ? THREE.SRGBColorSpace : THREE.NoColorSpace
      c.needsUpdate = true
      out[key] = c
    }
    return out
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [tex, repeat[0], repeat[1]])
}

export function canvasTexture(w, h, draw, { srgb = true, repeat } = {}) {
  const c = document.createElement('canvas')
  c.width = w
  c.height = h
  draw(c.getContext('2d'), w, h)
  const t = new THREE.CanvasTexture(c)
  if (srgb) t.colorSpace = THREE.SRGBColorSpace
  t.anisotropy = 8
  if (repeat) { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(...repeat) }
  return t
}

// Générateur pseudo-aléatoire déterministe.
export function rng(seed = 1) {
  let s = seed >>> 0 || 1
  return () => ((s = Math.imul(s ^ (s >>> 15), 2246822519) ^ Math.imul(s ^ (s >>> 13), 3266489917)) >>> 0) / 4294967296
}
