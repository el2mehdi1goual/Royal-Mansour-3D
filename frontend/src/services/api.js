import { rooms as mockRooms } from '../data/rooms'

// Si VITE_API_URL est défini (ex: "/api"), on appelle le backend ASP.NET Core.
// Sinon, on utilise les données locales pour développer le front seul.
const API_URL = import.meta.env.VITE_API_URL || ''
const useMock = !API_URL

const wait = (ms) => new Promise((r) => setTimeout(r, ms))

async function http(path, options = {}) {
  const res = await fetch(`${API_URL}${path}`, {
    headers: { 'Content-Type': 'application/json' },
    ...options,
  })
  if (!res.ok) {
    const text = await res.text()
    throw new Error(text || `Erreur ${res.status}`)
  }
  return res.status === 204 ? null : res.json()
}

export async function getRooms() {
  if (useMock) {
    await wait(150)
    return mockRooms
  }
  return http('/rooms')
}

export async function checkAvailability({ roomId, checkIn, checkOut }) {
  if (useMock) {
    await wait(300)
    return { available: true, roomId, checkIn, checkOut }
  }
  const q = new URLSearchParams({ checkIn, checkOut })
  return http(`/rooms/${roomId}/availability?${q}`)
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
  return http('/reservations', { method: 'POST', body: JSON.stringify(payload) })
}

export function nightsBetween(checkIn, checkOut) {
  if (!checkIn || !checkOut) return 0
  const ms = new Date(checkOut) - new Date(checkIn)
  return Math.max(0, Math.round(ms / 86400000))
}

export const formatMAD = (n) =>
  new Intl.NumberFormat('fr-MA', { maximumFractionDigits: 0 }).format(n) + ' MAD'
