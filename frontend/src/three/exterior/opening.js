// Plan d'ouverture : après le rideau, la caméra part du parvis et s'élève le long de la façade
// jusqu'au cadrage de la photo ; les étages s'allument du bas vers le haut, un peu devant la caméra.

// Temps en secondes depuis le chargement de la page.
export const OPENING = { start: 2.6, duration: 6.5, copyAt: 8.0 }

export function shouldPlayOpening({ path, seen, reducedMotion }) {
  return path === '/' && !seen && !reducedMotion
}

export const easeInOutCubic = (x) => (x < 0.5 ? 4 * x * x * x : 1 - (-2 * x + 2) ** 3 / 2)

const clamp01 = (x) => Math.min(1, Math.max(0, x))

export function openingProgress(t) {
  return easeInOutCubic(clamp01((t - OPENING.start) / OPENING.duration))
}

const lerp = (a, b, k) => a.map((v, i) => v + (b[i] - v) * k)

// Mouvement de grue : la hauteur monte vite au début, le recul se fait ensuite.
export function openingPose(p, start, end) {
  const climb = 1 - (1 - p) ** 2
  const back = p * p // le recul attend que la caméra ait dépassé les toits du front de rue
  const pos = [
    start.pos[0] + (end.pos[0] - start.pos[0]) * back,
    start.pos[1] + (end.pos[1] - start.pos[1]) * climb,
    start.pos[2] + (end.pos[2] - start.pos[2]) * back,
  ]
  return { pos, target: lerp(start.target, end.target, climb) }
}

const LEAD = 0.08 // l'étage s'allume avant que la caméra ne l'atteigne
const RAMP = 0.06

export function levelLit(i, count, p) {
  if (p >= 1) return 1
  return clamp01((p - (i / count - LEAD)) / RAMP)
}

// Instant (ms) où démarre l'horloge du plan : à l'ouverture du rideau, mais jamais avant que la
// scène (textures, HDRI, tour) soit prête — sinon la caméra survolerait un ciel vide.
export function openingClockStart({ mountedAt, readyAt }) {
  if (readyAt == null) return null
  return Math.max(mountedAt + OPENING.start * 1000, readyAt)
}
