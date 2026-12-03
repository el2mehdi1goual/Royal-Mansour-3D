import { describe, it, expect } from 'vitest'
import * as THREE from 'three'
import { patchStone } from './stoneMaterial'

const compile = (m) => {
  const shader = {
    uniforms: {},
    vertexShader: THREE.ShaderLib.standard.vertexShader,
    fragmentShader: THREE.ShaderLib.standard.fragmentShader,
  }
  m.onBeforeCompile(shader)
  return shader
}

describe('patchStone', () => {
  it('patches the material in place and shares one program across levels', () => {
    const m = new THREE.MeshStandardMaterial()
    expect(patchStone(m, { towerHeight: 82.5 })).toBe(m)
    expect(m.customProgramCacheKey()).toBe(patchStone(new THREE.MeshStandardMaterial(), { towerHeight: 82.5 }).customProgramCacheKey())
  })
  it('adds the floodlight wash and panel joints, with no grime', () => {
    const s = compile(patchStone(new THREE.MeshStandardMaterial(), { towerHeight: 82.5 }))
    expect(s.vertexShader).toContain('vStoneWorld')
    expect(s.fragmentShader).toContain('uFlood')
    expect(s.fragmentShader).toContain('stoneJoint')
    expect(s.fragmentShader).not.toMatch(/grime/i)
    expect(s.uniforms.uTowerHeight.value).toBeCloseTo(82.5)
  })
})
