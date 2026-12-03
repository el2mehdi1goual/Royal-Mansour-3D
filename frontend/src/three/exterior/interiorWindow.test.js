import { describe, it, expect } from 'vitest'
import { windowVariant, createInteriorWindowMaterial } from './interiorWindow'
import { rng } from '../pbr'

describe('windowVariant', () => {
  const r = rng(42)
  const draws = Array.from({ length: 5000 }, () => windowVariant(r))
  const share = (k) => draws.filter((d) => d.kind === k).length / draws.length

  it('matches the reference photo: ~90% warm, ~8% dim, ~2% red', () => {
    expect(share('off')).toBeGreaterThanOrEqual(0.06)
    expect(share('off')).toBeLessThanOrEqual(0.10)
    expect(share('red')).toBeGreaterThanOrEqual(0.01)
    expect(share('red')).toBeLessThanOrEqual(0.03)
    expect(share('warm')).toBeGreaterThanOrEqual(0.87)
  })
  it('keeps curtain coverage within the pane', () => {
    for (const d of draws) {
      expect(d.curtain).toBeGreaterThanOrEqual(0)
      expect(d.curtain).toBeLessThanOrEqual(1)
    }
  })
  it('keeps unlit windows dim and cool, not black (photo)', () => {
    for (const d of draws.filter((x) => x.kind === 'off')) {
      const sum = d.tint.r + d.tint.g + d.tint.b
      expect(sum).toBeGreaterThan(0)
      expect(sum).toBeLessThan(0.4)
      expect(d.tint.b).toBeGreaterThan(d.tint.r)
    }
  })
})

describe('createInteriorWindowMaterial', () => {
  it('exposes a per-level light switch defaulting to on', () => {
    const m = createInteriorWindowMaterial()
    expect(m.userData.uniforms.uLit.value).toBe(1)
  })
})
