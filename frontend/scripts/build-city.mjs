// Construit src/data/city.json (bâtiments + rues autour de l'hôtel) depuis OpenStreetMap.
// Données © OpenStreetMap contributors, licence ODbL — attribution affichée dans l'interface.
// Usage : node scripts/build-city.mjs
import { writeFile } from 'node:fs/promises'
import { join, dirname } from 'node:path'
import { fileURLToPath } from 'node:url'

const LAT0 = 33.5969402, LON0 = -7.6143345 // épingle Google Maps de l'hôtel
const M_LAT = 111000, M_LON = 111320 * Math.cos((LAT0 * Math.PI) / 180)
const RADIUS = 340
// Emprise réservée à l'hôtel (tour + aile basse + parvis), en mètres, repère x=est, z=sud.
export const SITE = { x0: -22, x1: 52, z0: -34, z1: 16 }

const toXZ = (n) => [+((n.lon - LON0) * M_LON).toFixed(1), +(-(n.lat - LAT0) * M_LAT).toFixed(1)]
const dLat = RADIUS / M_LAT, dLon = RADIUS / M_LON
const bbox = [LON0 - dLon, LAT0 - dLat, LON0 + dLon, LAT0 + dLat].map((v) => v.toFixed(5)).join(',')

const res = await fetch(`https://api.openstreetmap.org/api/0.6/map.json?bbox=${bbox}`, { headers: { 'User-Agent': 'arch-viz-demo/1.0' } })
if (!res.ok) throw new Error(`OSM ${res.status}`)
const osm = await res.json()
const nodes = new Map(osm.elements.filter((e) => e.type === 'node').map((e) => [e.id, e]))

function hash(n) { let h = 2166136261; for (const c of String(n)) h = Math.imul(h ^ c.charCodeAt(0), 16777619); return ((h >>> 0) % 1000) / 1000 }
const inSite = ([x, z], pad = 0) => x > SITE.x0 - pad && x < SITE.x1 + pad && z > SITE.z0 - pad && z < SITE.z1 + pad

const ROAD_W = { trunk: 12, primary: 10.5, primary_link: 6, secondary: 9, tertiary: 8, unclassified: 7, residential: 7, living_street: 5, service: 4.5, pedestrian: 6, footway: 2.5, path: 2, steps: 2.5 }

const buildings = []
const roads = []
for (const w of osm.elements) {
  if (w.type !== 'way' || !w.tags) continue
  const pts = w.nodes.map((id) => nodes.get(id)).filter(Boolean).map(toXZ)
  if (pts.length < 2) continue
  const near = pts.some(([x, z]) => Math.hypot(x, z) < RADIUS)
  if (!near) continue
  if (w.tags.building && pts.length >= 4) {
    // la tour réelle n'est pas cartographiée : on libère son emprise
    const c = pts.reduce((a, p) => [a[0] + p[0] / pts.length, a[1] + p[1] / pts.length], [0, 0])
    if (inSite(c, 4) || pts.some((p) => inSite(p, -2))) continue
    const levels = Number(w.tags['building:levels']) || Math.round(4 + hash(w.id) * 7 + (hash(w.id + 1) > 0.9 ? 6 : 0))
    buildings.push({ id: w.id, pts: pts.slice(0, -1), levels })
  } else if (w.tags.highway && ROAD_W[w.tags.highway]) {
    roads.push({ type: w.tags.highway, name: w.tags.name, oneway: w.tags.oneway === 'yes', w: ROAD_W[w.tags.highway], pts })
  } else if (w.tags.railway === 'tram' || w.tags.railway === 'light_rail') {
    roads.push({ type: 'tram', name: w.tags.name, w: 3, pts })
  }
}

const out = {
  attribution: '© OpenStreetMap contributors (ODbL)',
  origin: { lat: LAT0, lon: LON0 },
  site: SITE,
  buildings,
  roads,
}
const file = join(dirname(fileURLToPath(import.meta.url)), '..', 'src', 'data', 'city.json')
await writeFile(file, JSON.stringify(out))
console.log(`✓ ${buildings.length} bâtiments, ${roads.length} voies → src/data/city.json`)
