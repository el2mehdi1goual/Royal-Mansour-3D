import { describe, it, expect } from 'vitest'
import * as THREE from 'three'
import { installHeightFog } from './heightFog'

const KEYS = ['fog_pars_vertex', 'fog_vertex', 'fog_pars_fragment', 'fog_fragment']

describe('installHeightFog', () => {
  it('patches the fog chunks while installed', () => {
    const original = THREE.ShaderChunk.fog_fragment
    const restore = installHeightFog()
    expect(THREE.ShaderChunk.fog_fragment).toContain('groundHaze')
    restore()
    expect(THREE.ShaderChunk.fog_fragment).toBe(original)
  })
  it('restores the original chunks after a double install (StrictMode)', () => {
    const originals = Object.fromEntries(KEYS.map((k) => [k, THREE.ShaderChunk[k]]))
    const r1 = installHeightFog()
    const r2 = installHeightFog()
    r2()
    expect(THREE.ShaderChunk.fog_fragment).toContain('groundHaze') // still mounted once
    r1()
    for (const k of KEYS) expect(THREE.ShaderChunk[k]).toBe(originals[k])
  })
  it('ignores a second call of the same restore', () => {
    const originals = Object.fromEntries(KEYS.map((k) => [k, THREE.ShaderChunk[k]]))
    const r1 = installHeightFog()
    const r2 = installHeightFog()
    r1(); r1()
    expect(THREE.ShaderChunk.fog_fragment).toContain('groundHaze')
    r2()
    for (const k of KEYS) expect(THREE.ShaderChunk[k]).toBe(originals[k])
  })
})
