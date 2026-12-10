import { rooms as localRooms } from '../data/rooms'

// Si VITE_API_URL est défini (ex: "/api"), on appelle le backend ASP.NET Core.
// Sinon, on utilise les données locales pour développer le front seul.
const API_URL = import.meta.env.VITE_API_URL || ''
const useMock = !API_URL

const wait = (ms) => new Promise((r) => setTimeout(r, ms))

// Les identifiants de catégorie diffèrent entre hotel.js et la base : on fait le lien par slug.
const apiIds = new Map()

async function errorMessage(res) {
  const text = await res.text()
  try {
    const problem = JSON.parse(text)
    if (problem.errors) return Object.values(problem.errors).flat()[0]
    if (problem.detail) return problem.detail
    if (problem.title) return problem.title
  } catch { /* réponse non JSON */ }
  return text || `Erreur ${res.status}`
}

// Jeton JWT du personnel (admin / réception), gardé le temps de l'onglet.
const TOKEN_KEY = 'rm_token'
const readSession = () => {
  try { return JSON.parse(sessionStorage.getItem(TOKEN_KEY)) } catch { return null }
}

export function getSession() {
  const s = readSession()
  if (!s || new Date(s.expiresAt) <= new Date()) {
    sessionStorage.removeItem(TOKEN_KEY)
    return null
  }
  return s
}

async function http(path, options = {}) {
  const token = getSession()?.token
  const res = await fetch(`${API_URL}${path}`, {
    ...options,
    headers: {
      'Content-Type': 'application/json',
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...options.headers,
    },
  })
  if (res.status === 401 && token) sessionStorage.removeItem(TOKEN_KEY)
  if (!res.ok) throw new Error(await errorMessage(res))
  return res.status === 204 ? null : res.json()
}

export async function login(email, password) {
  const session = await http('/auth/login', { method: 'POST', body: JSON.stringify({ email, password }) })
  sessionStorage.setItem(TOKEN_KEY, JSON.stringify(session))
  return session.user
}

export function logout() {
  sessionStorage.removeItem(TOKEN_KEY)
}

// Données de la base (prix, capacité, équipements) + données visuelles locales (palette, kit 3D).
export async function getRooms() {
  if (useMock) {
    await wait(150)
    return localRooms
  }
  const remote = new Map((await http('/rooms')).map((r) => [r.slug, r]))
  return localRooms
    .filter((c) => remote.has(c.slug))
    .map((c) => {
      const r = remote.get(c.slug)
      apiIds.set(c.id, r.id)
      return {
        ...c,
        apiId: r.id,
        name: r.name,
        tagline: r.tagline,
        size: r.size,
        maxGuests: r.maxGuests,
        bed: r.bed,
        view: r.view,
        pricePerNight: r.pricePerNight,
        amenities: r.amenities,
        count: r.count,
      }
    })
}

async function apiId(roomId) {
  if (!apiIds.has(roomId)) await getRooms()
  return apiIds.get(roomId)
}

export async function checkAvailability({ roomId, unitNumber, checkIn, checkOut }) {
  if (useMock) {
    await wait(300)
    return { available: true, roomId, checkIn, checkOut }
  }
  const q = new URLSearchParams({ checkIn, checkOut })
  if (unitNumber) return http(`/units/${encodeURIComponent(unitNumber)}/availability?${q}`)
  return http(`/rooms/${await apiId(roomId)}/availability?${q}`)
}

export async function createReservation(payload) {
  if (useMock) {
    await wait(700)
    const reservation = {
      ...payload,
      id: Date.now(),
      confirmationCode: 'RMC-' + Math.random().toString(36).slice(2, 8).toUpperCase(),
      status: 'Confirmed',
      createdAt: new Date().toISOString(),
    }
    try {
      const all = JSON.parse(localStorage.getItem('rm_reservations') || '[]')
      localStorage.setItem('rm_reservations', JSON.stringify([...all, reservation]))
    } catch { /* stockage indisponible : on ignore */ }
    return reservation
  }
  // Le prix total est recalculé par le serveur : on ne l'envoie pas.
  // eslint-disable-next-line no-unused-vars
  const { totalPrice, ...body } = payload
  return http('/reservations', {
    method: 'POST',
    body: JSON.stringify({ ...body, roomId: await apiId(payload.roomId) }),
  })
}

export function nightsBetween(checkIn, checkOut) {
  if (!checkIn || !checkOut) return 0
  const ms = new Date(checkOut) - new Date(checkIn)
  return Math.max(0, Math.round(ms / 86400000))
}

export const formatMAD = (n) =>
  new Intl.NumberFormat('fr-MA', { maximumFractionDigits: 0 }).format(n) + ' MAD'
