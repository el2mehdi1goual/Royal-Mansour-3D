import { getCategory } from '../data/hotel'

export const ordinal = (n) => (n === 0 ? 'Rez-de-chaussée' : n === 1 ? '1ᵉʳ étage' : `${n}ᵉ étage`)

export function floorSummary(floor) {
  if (floor.kind === 'public') return 'Espaces communs — non réservable'
  const main = floor.units.filter((u) => u.level === 'main')
  const upper = floor.units.length - main.length
  const free = floor.units.filter((u) => u.available).length
  const parts = []
  if (main.length) parts.push(`${main.length} hébergement${main.length > 1 ? 's' : ''}`)
  if (upper) parts.push(`${upper} niveau${upper > 1 ? 'x' : ''} supérieur${upper > 1 ? 's' : ''} de duplex`)
  parts.push(`${free} disponible${free > 1 ? 's' : ''}`)
  return parts.join(' · ')
}

export const unitTitle = (u) => `${getCategory(u.categoryId).name} · n° ${u.number}`
