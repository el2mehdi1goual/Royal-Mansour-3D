import { describe, it, expect } from 'vitest'
import { OPENING, shouldPlayOpening, openingProgress, openingPose, levelLit, openingClockStart } from './opening'

const S = { pos: [0, 3, 30], target: [0, 40, 0] }
const E = { pos: [12, 50, 182], target: [0, 30, 0] }

describe('shouldPlayOpening', () => {
  const base = { path: '/', seen: false, reducedMotion: false }
  it('plays on first visit to the home page', () => expect(shouldPlayOpening(base)).toBe(true))
  it('does not replay once seen this session', () => expect(shouldPlayOpening({ ...base, seen: true })).toBe(false))
  it('respects reduced motion', () => expect(shouldPlayOpening({ ...base, reducedMotion: true })).toBe(false))
  it('never plays on a floor URL', () => expect(shouldPlayOpening({ ...base, path: '/etage/12' })).toBe(false))
})

describe('openingProgress', () => {
  it('is 0 until the curtain has opened', () => {
    expect(openingProgress(0)).toBe(0)
    expect(openingProgress(OPENING.start)).toBe(0)
  })
  it('is 1 at the end and stays clamped (tab backgrounded)', () => {
    expect(openingProgress(OPENING.start + OPENING.duration)).toBe(1)
    expect(openingProgress(60)).toBe(1)
  })
  it('increases strictly during the move', () => {
    const a = openingProgress(4), b = openingProgress(6), c = openingProgress(8)
    expect(a).toBeGreaterThan(0)
    expect(b).toBeGreaterThan(a)
    expect(c).toBeGreaterThan(b)
    expect(c).toBeLessThan(1)
  })
})

describe('openingPose', () => {
  const close = (a, b) => a.forEach((v, i) => expect(v).toBeCloseTo(b[i], 6))
  it('starts at the start pose and ends at the end pose', () => {
    const p0 = openingPose(0, S, E), p1 = openingPose(1, S, E)
    close(p0.pos, S.pos); close(p0.target, S.target)
    close(p1.pos, E.pos); close(p1.target, E.target)
  })
  it('is already above the 3-storey street front before pulling back past it', () => {
    // les immeubles du couloir de vue (~10 m) commencent à ~14 m devant le point de départ
    for (let p = 0; p <= 1; p += 0.01) {
      const { pos } = openingPose(p, { pos: [8, 2.5, 44], target: [8, 24, -14] }, { pos: [20, 50, 168], target: [8, 34.65, -14] })
      if (pos[2] > 56) expect(pos[1]).toBeGreaterThan(14)
    }
  })
  it('climbs before it pulls back (crane move)', () => {
    const { pos } = openingPose(0.3, S, E)
    const fy = (pos[1] - S.pos[1]) / (E.pos[1] - S.pos[1])
    const fz = (pos[2] - S.pos[2]) / (E.pos[2] - S.pos[2])
    expect(fy).toBeGreaterThan(fz)
  })
})

describe('levelLit', () => {
  it('lights the lowest floor first', () => expect(levelLit(0, 24, 0.05)).toBeGreaterThan(0))
  it('keeps the top floor dark midway', () => expect(levelLit(23, 24, 0.5)).toBe(0))
  it('lights every floor at the end', () => {
    for (let i = 0; i < 24; i++) expect(levelLit(i, 24, 1)).toBe(1)
  })
  it('never dims as progress advances', () => {
    for (let i = 0; i < 24; i += 5) {
      let prev = 0
      for (let p = 0; p <= 1.0001; p += 0.01) {
        const v = levelLit(i, 24, Math.min(p, 1))
        expect(v).toBeGreaterThanOrEqual(prev)
        prev = v
      }
    }
  })
})

describe('openingClockStart', () => {
  it('does not start while the scene is still loading', () => {
    expect(openingClockStart({ mountedAt: 0, readyAt: null })).toBeNull()
  })
  it('starts when the curtain opens if the scene was ready before', () => {
    expect(openingClockStart({ mountedAt: 1000, readyAt: 1500 })).toBe(1000 + OPENING.start * 1000)
  })
  it('waits for the scene when it is ready after the curtain', () => {
    expect(openingClockStart({ mountedAt: 1000, readyAt: 9000 })).toBe(9000)
  })
})
