import { describe, it, expect } from 'vitest'
import { categories, floors, units, getFloor, getUnit, getCategory, TOWER, polygonArea, LEVELS } from './hotel'

const byGroup = (g) => units.filter((u) => getCategory(u.categoryId).group === g)
const bySlug = (s) => units.filter((u) => getCategory(u.categoryId).slug === s)

describe('hotel data', () => {
  it('compte exactement 149 hébergements uniques', () => {
    expect(units).toHaveLength(149)
    expect(new Set(units.map((u) => u.number)).size).toBe(149)
  })

  it('respecte la répartition officielle par groupe', () => {
    expect(byGroup('room')).toHaveLength(93)
    expect(byGroup('suite')).toHaveLength(39)
    expect(byGroup('signature')).toHaveLength(13)
    expect(byGroup('exceptional')).toHaveLength(4)
    // effectifs officiels par catégorie
    const official = { deluxe: 45, premier: 39, corner: 9, 'junior-deluxe': 12, 'junior-premier': 18, executive: 9, signature: 6, privilege: 6, vintage: 1, 'prestige-duplex': 1, 'grand-duplex': 1, princiere: 1, royale: 1 }
    for (const [slug, n] of Object.entries(official)) expect(bySlug(slug), slug).toHaveLength(n)
    for (const c of categories) expect(bySlug(c.slug)).toHaveLength(c.count)
  })

  it('place chaque catégorie sur ses étages', () => {
    for (const u of units) {
      expect(u.floor).toBeGreaterThanOrEqual(6)
      expect(u.floor).toBeLessThanOrEqual(23)
    }
    byGroup('room').forEach((u) => expect(u.floor).toBeLessThanOrEqual(15))
    bySlug('junior-premier').forEach((u) => expect(u.floor).toBeLessThanOrEqual(15))
    bySlug('junior-deluxe').forEach((u) => expect(u.floor).toBeLessThanOrEqual(18))
    byGroup('signature').forEach((u) => expect(u.floor).toBeGreaterThanOrEqual(16))
    byGroup('signature').forEach((u) => expect(u.floor).toBeLessThanOrEqual(19))
    expect(bySlug('royale')[0].floors).toEqual([21, 22, 23])
    expect(bySlug('princiere')[0].floors).toEqual([21, 22, 23])
    expect(bySlug('vintage')[0].floor).toBe(19)
  })

  it('expose 24 niveaux, 0–5 publics', () => {
    expect(floors).toHaveLength(24)
    expect(getFloor(3).kind).toBe('public')
    expect(getFloor(17).kind).toBe('rooms')
    expect(getFloor(99)).toBeUndefined()
    expect(getFloor('abc')).toBeUndefined()
  })

  it('retrouve unités et catégories', () => {
    expect(getUnit('1705')).toBeDefined()
    expect(getUnit('abc')).toBeUndefined()
    expect(getCategory('royale').name).toMatch(/Royale/)
    expect(categories.every((c) => c.pricePerNight > 0 && c.palette && c.interior)).toBe(true)
  })

  it('les duplex apparaissent sur leurs deux niveaux', () => {
    const d = bySlug('prestige-duplex')[0]
    expect(d.floors).toEqual([19, 20])
    expect(getFloor(20).units.some((u) => u.number === d.number)).toBe(true)
  })

  it('les unités d’un étage ne se chevauchent pas et restent dans l’emprise', () => {
    for (const f of floors) {
      const r = f.units.map((u) => u.position)
      for (const p of r) {
        expect(p.x).toBeGreaterThanOrEqual(-TOWER.W / 2 - 1e-6)
        expect(p.x + p.w).toBeLessThanOrEqual(TOWER.W / 2 + 1e-6)
      }
      for (let i = 0; i < r.length; i++)
        for (let j = i + 1; j < r.length; j++) {
          const a = r[i], b = r[j]
          const overlap = a.x < b.x + b.w - 1e-6 && b.x < a.x + a.w - 1e-6 && a.z < b.z + b.d - 1e-6 && b.z < a.z + a.d - 1e-6
          expect(overlap, `${f.number}: ${f.units[i].number}/${f.units[j].number}`).toBe(false)
        }
    }
  })

  it('chaque unité a un contour découpé par les pans coupés de la tour', () => {
    for (const f of floors) for (const u of f.units) {
      expect(u.polygon.length).toBeGreaterThanOrEqual(3)
      expect(polygonArea(u.polygon)).toBeGreaterThan(5)
    }
    const corners = units.filter((u) => getCategory(u.categoryId).slug === 'corner')
    // les chambres Corner sont aux extrémités : un pan coupé rogne leur rectangle
    for (const u of corners) expect(polygonArea(u.polygon), u.number).toBeLessThan(u.position.w * u.position.d - 1)
  })

  it('les hauteurs d’étage sont continues', () => {
    expect(LEVELS).toHaveLength(24)
    LEVELS.slice(1).forEach((l, i) => expect(l.y).toBeCloseTo(LEVELS[i].y + LEVELS[i].h))
  })

  it('la disponibilité est déterministe', async () => {
    const again = await import('./hotel?again')
    expect(again.units.map((u) => u.available)).toEqual(units.map((u) => u.available))
  })
})
