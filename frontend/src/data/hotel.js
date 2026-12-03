// Modèle de l'hôtel d'après le site officiel royalmansour.com (Casablanca, consulté le 19/11/2026).
// Effectifs, surfaces et étages par catégorie = données officielles.
// Plans d'étage et attribution des numéros = RECONSTRUCTION APPROXIMATIVE (plans réels non publics).
// Prix indicatifs (projet pédagogique).

export const PALETTE = {
  mustard: '#c8962e', scarlet: '#9e2a2b', burnt: '#b5562b', olive: '#5f6b3a', navy: '#1f2a44',
  plum: '#5a2a3c', taupe: '#8b7a6b', ash: '#8a8580', cinnamon: '#7b4a2d', brass: '#b8904a',
  ivory: '#efe6d6', cream: '#e9dcc4', violet: '#6d5470', teal: '#1f6f73',
}
const P = PALETTE

// interior = kit d'intérieur 3D reconstitué d'après les photos officielles de la catégorie.
export const categories = [
  { id: 1, slug: 'deluxe', group: 'room', interior: 'deluxe', count: 45, name: 'Chambre Deluxe', tagline: 'Chêne et laiton, tête de lit marine rétroéclairée', size: 55, maxGuests: 2, bed: 'Lit double ou deux lits simples', view: 'Vue ville', pricePerNight: 6500, palette: { wall: '#b98a5a', accent: P.navy, fabric: P.mustard }, amenities: ['Baignoire et douche de pluie', 'Chambres communicantes possibles', 'Majordome 24h/24'] },
  { id: 2, slug: 'premier', group: 'room', interior: 'premier', count: 39, name: 'Chambre Premier', tagline: 'Mur en quartzite, noyer et laiton, décor moderniste', size: 70, maxGuests: 2, bed: 'Lit King size', view: 'Vue ville', pricePerNight: 7800, palette: { wall: P.violet, accent: P.plum, fabric: '#c9a0b4' }, amenities: ['Bureau', 'Baignoire et douche à l’italienne', 'Coin détente'] },
  { id: 3, slug: 'corner', group: 'room', interior: 'premier', corner: true, count: 9, name: 'Chambre Corner', tagline: 'Deux baies sur Hassan II, alcôve en marbre rouge', size: 60, maxGuests: 2, bed: 'Lit King size', view: 'Vue ville et mosquée Hassan II', pricePerNight: 8500, palette: { wall: P.violet, accent: P.plum, fabric: '#c9a0b4' }, amenities: ['Vue d’angle', 'Insonorisation', 'Chambres communicantes possibles'] },
  { id: 4, slug: 'junior-deluxe', group: 'suite', interior: 'juniorDeluxe', count: 12, name: 'Suite Junior Deluxe', tagline: 'Panneaux de noyer, canapé marine et fauteuils cabriolet', size: 80, maxGuests: 3, bed: 'Lit King size', view: 'Vue ville', pricePerNight: 11000, palette: { wall: P.taupe, accent: P.navy, fabric: P.mustard }, amenities: ['Dressing spacieux', 'Salon cosy', 'Salle de bain en marbre'] },
  { id: 5, slug: 'junior-premier', group: 'suite', interior: 'juniorPremier', count: 18, name: 'Suite Junior Premier', tagline: 'Boiseries courbes, salon sur parquet de chêne', size: 90, maxGuests: 3, bed: 'Lit King size', view: 'Vue ville', pricePerNight: 12500, palette: { wall: '#c08a55', accent: '#8c1f28', fabric: P.brass }, amenities: ['Bureau sur mesure', 'Office du majordome', 'Baignoire en marbre et douche à l’italienne'] },
  { id: 6, slug: 'executive', group: 'suite', interior: 'juniorPremier', dining: true, count: 9, name: 'Suite Executive', tagline: 'Salon et salle à manger séparés, œuvres d’art', size: 130, maxGuests: 3, bed: 'Lit King size', view: 'Vue ville et océan', pricePerNight: 16000, palette: { wall: '#c08a55', accent: '#8c1f28', fabric: P.brass }, amenities: ['Salon et salle à manger', 'Œuvres d’art', 'Insonorisation renforcée'] },
  { id: 7, slug: 'signature', group: 'signature', interior: 'signature', count: 6, name: 'Suite Signature', tagline: 'Une chambre, double salon — musique et littérature', size: 150, maxGuests: 3, bed: 'Lit King size', view: 'Vue océan', pricePerNight: 28000, palette: { wall: '#a9784c', accent: P.navy, fabric: P.plum }, amenities: ['Double salon', 'Salle à manger', 'Dressing'] },
  { id: 8, slug: 'privilege', group: 'signature', interior: 'signature', bedrooms: 2, count: 6, name: 'Suite Privilège', tagline: 'Deux chambres à l’ADN théâtral — mode ou cinéma', size: 220, maxGuests: 5, bed: '2 chambres King size', view: 'Grandes baies sur Casablanca', pricePerNight: 36000, palette: { wall: '#a9784c', accent: P.plum, fabric: P.burnt }, amenities: ['Office du majordome', 'Salle à manger', 'Bureau', 'Service de majordome'] },
  { id: 9, slug: 'vintage', group: 'signature', interior: 'signature', bedrooms: 2, count: 1, name: 'Suite Vintage', tagline: 'Les années 50 au 19ᵉ étage', size: 240, maxGuests: 5, bed: '2 chambres King size', view: 'Vue panoramique', pricePerNight: 42000, palette: { wall: '#b48a5e', accent: P.teal, fabric: P.mustard }, amenities: ['Deux chambres', 'Salle à manger', 'Service de majordome'] },
  { id: 10, slug: 'prestige-duplex', group: 'exceptional', interior: 'exceptional', count: 1, name: 'Prestige Duplex', tagline: 'Deux niveaux, véranda et hammam', size: 475, maxGuests: 5, bed: '2 chambres King size', view: 'Vue mosquée Hassan II et océan', pricePerNight: 70000, palette: { wall: '#8a5a36', accent: '#8fa3ad', fabric: P.burnt }, amenities: ['Ascenseur privé', 'Véranda', 'Hammam'] },
  { id: 11, slug: 'grand-duplex', group: 'exceptional', interior: 'exceptional', count: 1, name: 'Grand Duplex', tagline: 'Un pied-à-terre dans le ciel, salle de sport et bureau', size: 545, maxGuests: 5, bed: '2 chambres King size', view: 'Vue panoramique', pricePerNight: 82000, palette: { wall: '#8a5a36', accent: '#8fa3ad', fabric: P.teal }, amenities: ['Ascenseur privé', 'Salle de sport', 'Dressing et bureau'] },
  { id: 12, slug: 'princiere', group: 'exceptional', interior: 'exceptional', count: 1, name: 'Suite Princière', tagline: 'Toit-terrasse, salle de cinéma et bar', size: 835, maxGuests: 6, bed: '2 chambres King size', view: 'Vue 180° ville et océan', pricePerNight: 110000, palette: { wall: '#8a5a36', accent: '#8fa3ad', fabric: P.burnt }, amenities: ['Toit-terrasse', 'Salle de cinéma', 'Bar privé'] },
  { id: 13, slug: 'royale', group: 'exceptional', interior: 'exceptional', count: 1, name: 'Suite Royale', tagline: '1 200 m² sur trois niveaux, quatre chambres', size: 1200, maxGuests: 8, bed: '4 chambres King size', view: 'Vue 360° ville et océan', pricePerNight: 160000, palette: { wall: '#8a5a36', accent: '#8fa3ad', fabric: P.teal }, amenities: ['Double salon', 'Terrasse en plein air', 'Spa et salle de réunion'] },
]

const bySlug = Object.fromEntries(categories.map((c) => [c.slug, c]))
const byId = Object.fromEntries(categories.map((c) => [c.id, c]))

// ───────────── Géométrie de la tour (mètres), d'après la photo de référence ─────────────
// Plan rectangulaire à pans coupés, façades longues légèrement en facettes (bombées).
export const TOWER = { W: 46, D: 24, chamfer: 5, bulge: 1.2, corridor: 2.4, core: 8 }

export function towerPolygon(inset = 0) {
  const { W, D, chamfer: c, bulge: b } = TOWER
  const w = W / 2 - inset, d = D / 2 - inset, cc = Math.max(0, c - inset * 0.4)
  return [
    [-w + cc, d], [-W / 6, d + b], [W / 6, d + b], [w - cc, d],
    [w, d - cc], [w, -d + cc],
    [w - cc, -d], [W / 6, -d - b], [-W / 6, -d - b], [-w + cc, -d],
    [-w, -d + cc], [-w, d - cc],
  ]
}

// Hauteurs : rez-de-chaussée vitré double hauteur, fût en pierre, 3 niveaux vitrés au sommet.
export const LEVELS = (() => {
  const out = []
  let y = 0
  for (let n = 0; n <= 23; n++) {
    const h = n === 0 ? 6.4 : n >= 21 ? 3.7 : 3.25
    out.push({ n, y, h, glazed: n === 0 || n >= 21 })
    y += h
  }
  return out
})()
export const TOWER_HEIGHT = LEVELS[23].y + LEVELS[23].h

// Composition officielle de chaque étage réservable.
function composition() {
  const plan = {}
  for (let f = 6; f <= 23; f++) plan[f] = []
  for (let f = 6; f <= 15; f++) {
    if (f <= 14) plan[f].push('corner')
    plan[f].push(...Array(f <= 10 ? 5 : 4).fill('deluxe'))
    plan[f].push(...Array(f <= 14 ? 4 : 3).fill('premier'))
    plan[f].push(...Array(f <= 13 ? 2 : 1).fill('junior-premier'))
    if (f <= 14) plan[f].push('junior-deluxe')
    if (f >= 10) plan[f].push('executive')
  }
  for (const f of [16, 17, 18]) plan[f].push('junior-deluxe', 'executive', 'signature', 'signature', 'privilege', 'privilege')
  plan[19].push('vintage', { slug: 'prestige-duplex', floors: [19, 20] }, { slug: 'grand-duplex', floors: [19, 20] })
  plan[21].push({ slug: 'princiere', floors: [21, 22, 23] }, { slug: 'royale', floors: [21, 22, 23] })
  return plan
}

function seeded(str) {
  let h = 2166136261
  for (const ch of str) h = Math.imul(h ^ ch.charCodeAt(0), 16777619)
  return ((h >>> 0) % 1000) / 1000
}

// Découpe d'un polygone convexe par un autre (Sutherland–Hodgman) : pans coupés des angles.
export function clipPolygon(subject, clip) {
  let out = subject
  for (let i = 0; i < clip.length; i++) {
    const a = clip[i], b = clip[(i + 1) % clip.length]
    const inside = (p) => (b[0] - a[0]) * (p[1] - a[1]) - (b[1] - a[1]) * (p[0] - a[0]) <= 1e-9
    const cross = (p, q) => {
      const A1 = q[1] - p[1], B1 = p[0] - q[0], C1 = A1 * p[0] + B1 * p[1]
      const A2 = b[1] - a[1], B2 = a[0] - b[0], C2 = A2 * a[0] + B2 * a[1]
      const det = A1 * B2 - A2 * B1
      return [(B2 * C1 - B1 * C2) / det, (A1 * C2 - A2 * C1) / det]
    }
    const input = out
    out = []
    for (let j = 0; j < input.length; j++) {
      const p = input[j], q = input[(j + 1) % input.length]
      if (inside(q)) { if (!inside(p)) out.push(cross(p, q)); out.push(q) } else if (inside(p)) out.push(cross(p, q))
    }
    if (!out.length) break
  }
  // supprime les sommets confondus (arête passant par un sommet)
  return out.filter((p, i) => { const q = out[(i + 1) % out.length]; return Math.hypot(p[0] - q[0], p[1] - q[1]) > 1e-6 })
}
export const polygonArea = (pts) => Math.abs(pts.reduce((s, p, i) => { const q = pts[(i + 1) % pts.length]; return s + p[0] * q[1] - q[0] * p[1] }, 0) / 2)

// Répartit les unités autour du couloir central ; noyau d'ascenseurs au centre, côté nord.
function layoutFloor(entries) {
  const { W, D, corridor, core } = TOWER
  const half = (D - corridor) / 2
  const big = entries.every((e) => e.size >= 400)
  if (big) {
    const total = entries.reduce((s, e) => s + e.size, 0)
    let x = -W / 2
    return entries.map((e) => { const w = (e.size / total) * W; const r = { x, z: -D / 2, w, d: D }; x += w; return r })
  }
  const segs = [
    { x0: -W / 2, x1: -core / 2, z: -D / 2, list: [], area: 0 },
    { x0: core / 2, x1: W / 2, z: -D / 2, list: [], area: 0 },
    { x0: -W / 2, x1: W / 2, z: corridor / 2, list: [], area: 0 },
  ]
  const cap = (s) => (s.x1 - s.x0) * half
  ;[...entries].map((e, i) => ({ e, i })).sort((a, b) => b.e.size - a.e.size).forEach((it) => {
    const s = segs.reduce((best, s) => (s.area / cap(s) < best.area / cap(best) ? s : best))
    s.list.push(it)
    s.area += it.e.size
  })
  const rects = []
  for (const s of segs) {
    // angles : les chambres Corner aux extrémités
    s.list.sort((a, b) => (b.e.corner ? 1 : 0) - (a.e.corner ? 1 : 0) || a.i - b.i)
    if (s.list.length > 1 && s.list[0].e.corner && s.x0 > -W / 2) s.list.push(s.list.shift())
    const total = s.list.reduce((t, { e }) => t + e.size, 0)
    let x = s.x0
    for (const { e, i } of s.list) {
      const w = (e.size / total) * (s.x1 - s.x0)
      rects[i] = { x, z: s.z, w, d: half }
      x += w
    }
  }
  return rects
}

function build() {
  const plan = composition()
  const units = []
  const placements = {}
  for (let f = 0; f <= 23; f++) placements[f] = []
  for (let f = 6; f <= 23; f++) {
    plan[f].forEach((item, i) => {
      const { slug, floors } = typeof item === 'string' ? { slug: item, floors: [f] } : item
      const c = bySlug[slug]
      const number = String(f * 100 + i + 1)
      const theme = slug === 'signature' ? (i % 2 ? 'Littérature' : 'Musique') : slug === 'privilege' ? (i % 2 ? 'Cinéma' : 'Mode') : undefined
      units.push({ number, floor: f, floors, index: i, categoryId: c.id, theme, available: seeded(number) > 0.25 })
    })
  }
  const poly = towerPolygon()
  const perFloor = {}
  for (const u of units) for (const lv of u.floors) (perFloor[lv] ||= []).push(u)
  for (const [lv, list] of Object.entries(perFloor)) {
    const rects = layoutFloor(list.map((u) => ({ size: byId[u.categoryId].size, corner: byId[u.categoryId].corner })))
    list.forEach((u, i) => {
      const r = rects[i]
      const polygon = clipPolygon([[r.x, r.z], [r.x + r.w, r.z], [r.x + r.w, r.z + r.d], [r.x, r.z + r.d]], poly)
      const placement = { ...u, position: r, polygon, level: Number(lv) === u.floor ? 'main' : 'upper' }
      placements[lv].push(placement)
      if (placement.level === 'main') { u.position = r; u.polygon = polygon }
    })
  }
  const PUBLIC = ['Lobby, réception & boutique', 'Restaurants', 'Bar & salons', 'Spa & hammam', 'Piscine & fitness', 'Salons & événements']
  const floors = Array.from({ length: 24 }, (_, n) => {
    const isPublic = n <= 5
    const list = placements[n]
    const groups = [...new Set(list.map((u) => byId[u.categoryId].group))]
    const label = isPublic ? PUBLIC[n] : groups.includes('exceptional') ? 'Suites d’exception' : groups.includes('signature') ? 'Suites Signature' : 'Chambres & Suites'
    return { number: n, kind: isPublic ? 'public' : 'rooms', label, units: list }
  })
  return { units, floors }
}

export const { units, floors } = build()

export const getFloor = (n) => (/^\d+$/.test(String(n)) ? floors[Number(n)] : undefined)
export const getUnit = (number) => units.find((u) => u.number === String(number))
export const getCategory = (key) => (typeof key === 'number' ? byId[key] : bySlug[key] ?? byId[Number(key)])

export const GROUP_COLORS = { room: '#8a9a6a', suite: P.mustard, signature: '#b4434a', exceptional: '#d8b46a' }
export const GROUP_LABELS = { room: 'Chambres', suite: 'Suites', signature: 'Signature', exceptional: 'Exception' }
export const APPROX_NOTE = 'Plans d’étage et numéros de chambre : reconstruction approximative (plans réels non publics).'
