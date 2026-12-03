import { useMemo } from 'react'
import * as THREE from 'three'
import { usePBR, canvasTexture, rng } from '../pbr'

// Matériaux PBR des intérieurs, relevés sur les photos officielles des chambres :
// placages de bois (miel, noyer, palissandre), marbres (blanc veiné, violet), laiton, velours, cuir,
// moquettes à motifs Art déco, voilages translucides.

export const BRASS = () => new THREE.MeshStandardMaterial({ color: '#c9a15a', metalness: 1, roughness: 0.22 })

export function velvet(color, sheen = '#ffffff') {
  const c = new THREE.Color(color)
  return new THREE.MeshPhysicalMaterial({ color: c, roughness: 0.85, sheen: 1, sheenRoughness: 0.45, sheenColor: c.clone().lerp(new THREE.Color(sheen), 0.45) })
}

export function fabric(color, rough = 0.95) {
  return new THREE.MeshPhysicalMaterial({ color, roughness: rough, sheen: 0.4, sheenRoughness: 0.8, sheenColor: new THREE.Color(color).lerp(new THREE.Color('#ffffff'), 0.3) })
}

// Motifs de moquette générés (les moquettes Art déco des photos ne sont pas disponibles en CC0).
export function carpetTexture(kind, repeat = [1, 1]) {
  return canvasTexture(1024, 1024, (g, w, h) => {
    const r = rng(kind.length * 31)
    if (kind === 'deco-beige') {
      // Deluxe : fond beige, éventails et losanges taupe/or
      g.fillStyle = '#d9c7a8'; g.fillRect(0, 0, w, h)
      const s = 128
      for (let y = 0; y < h; y += s) for (let x = 0; x < w; x += s) {
        g.strokeStyle = '#a88a62'; g.lineWidth = 5
        for (let k = 1; k <= 4; k++) { g.beginPath(); g.arc(x + s / 2, y + s, (s / 2) * (k / 4), Math.PI, 2 * Math.PI); g.stroke() }
        g.fillStyle = '#8c6d4a'
        g.beginPath(); g.moveTo(x, y + s / 2); g.lineTo(x + 10, y + s / 2 - 10); g.lineTo(x + 20, y + s / 2); g.lineTo(x + 10, y + s / 2 + 10); g.fill()
      }
    } else if (kind === 'triangles') {
      // Premier / Corner : triangles noir et beige
      g.fillStyle = '#d8ccb6'; g.fillRect(0, 0, w, h)
      const s = 96
      for (let y = 0; y < h; y += s) for (let x = 0; x < w; x += s) {
        g.fillStyle = (x / s + y / s) % 2 ? '#1c1a1a' : '#3a332c'
        g.beginPath(); g.moveTo(x, y + s); g.lineTo(x + s / 2, y); g.lineTo(x + s, y + s); g.fill()
      }
    } else if (kind === 'black-gold') {
      // Junior Premier : géométrie noir et or
      g.fillStyle = '#16141a'; g.fillRect(0, 0, w, h)
      g.strokeStyle = '#b8904a'; g.lineWidth = 6
      const s = 170
      for (let y = 0; y < h; y += s) for (let x = 0; x < w; x += s) {
        g.beginPath(); g.moveTo(x + s / 2, y); g.lineTo(x + s, y + s / 2); g.lineTo(x + s / 2, y + s); g.lineTo(x, y + s / 2); g.closePath(); g.stroke()
        g.beginPath(); g.moveTo(x + s / 2, y + s * 0.25); g.lineTo(x + s * 0.75, y + s / 2); g.lineTo(x + s / 2, y + s * 0.75); g.lineTo(x + s * 0.25, y + s / 2); g.closePath(); g.stroke()
      }
    } else if (kind === 'rug-cream') {
      // Signature / Junior Deluxe : tapis laine crème à bordure
      g.fillStyle = '#e7dccb'; g.fillRect(0, 0, w, h)
      for (let i = 0; i < 9000; i++) { g.fillStyle = `rgba(120,100,80,${r() * 0.06})`; g.fillRect(r() * w, r() * h, 2, 2) }
      g.strokeStyle = '#a07a4a'; g.lineWidth = 14; g.strokeRect(40, 40, w - 80, h - 80)
      g.lineWidth = 4; g.strokeRect(70, 70, w - 140, h - 140)
    } else if (kind === 'bench-geo') {
      // banc Deluxe : motif géométrique bleu et blanc
      g.fillStyle = '#e9e6df'; g.fillRect(0, 0, w, h)
      g.fillStyle = '#25406e'
      const s = 64
      for (let y = 0; y < h; y += s) for (let x = 0; x < w; x += s) { g.fillRect(x + 8, y + 8, s / 2 - 8, s / 2 - 8); g.fillRect(x + s / 2 + 4, y + s / 2 + 4, s / 2 - 8, s / 2 - 8) }
    } else if (kind === 'greek-key') {
      // coussins : grecque prune
      g.fillStyle = '#5a2a3c'; g.fillRect(0, 0, w, h)
      g.strokeStyle = '#c99ab0'; g.lineWidth = 10
      const s = 128
      for (let y = 0; y < h; y += s) for (let x = 0; x < w; x += s) {
        g.beginPath(); g.moveTo(x + 16, y + s - 16); g.lineTo(x + 16, y + 16); g.lineTo(x + s - 16, y + 16); g.lineTo(x + s - 16, y + s - 40); g.lineTo(x + 48, y + s - 40); g.lineTo(x + 48, y + 48); g.stroke()
      }
    }
  }, { repeat })
}

// Toiles d'art moderne encadrées (les suites en sont décorées) — compositions génériques.
export function artTexture(seed, palette) {
  return canvasTexture(512, 640, (g, w, h) => {
    const r = rng(seed)
    g.fillStyle = palette[0]; g.fillRect(0, 0, w, h)
    for (let i = 0; i < 7; i++) {
      g.fillStyle = palette[1 + (i % (palette.length - 1))]
      g.globalAlpha = 0.85
      const t = r()
      if (t < 0.4) { g.beginPath(); g.arc(r() * w, r() * h, 40 + r() * 140, 0, Math.PI * 2); g.fill() }
      else if (t < 0.75) g.fillRect(r() * w * 0.7, r() * h * 0.8, 60 + r() * 200, 20 + r() * 160)
      else { g.beginPath(); g.moveTo(r() * w, r() * h); g.lineTo(r() * w, r() * h); g.lineTo(r() * w, r() * h); g.fill() }
    }
    g.globalAlpha = 1
  })
}

// Panorama vu des fenêtres : Casablanca au crépuscule, la ville blanche, l'Atlantique et le minaret de Hassan II.
export function viewTexture(seed = 3) {
  return canvasTexture(2048, 768, (g, w, h) => {
    const r = rng(seed)
    const sky = g.createLinearGradient(0, 0, 0, h * 0.62)
    sky.addColorStop(0, '#3a3a78'); sky.addColorStop(0.55, '#8c74b4'); sky.addColorStop(1, '#e2b2b6')
    g.fillStyle = sky; g.fillRect(0, 0, w, h * 0.62)
    const sea = g.createLinearGradient(0, h * 0.5, 0, h * 0.62)
    sea.addColorStop(0, '#5c5f95'); sea.addColorStop(1, '#3e4677')
    g.fillStyle = sea; g.fillRect(0, h * 0.5, w, h * 0.12)
    // minaret de la mosquée Hassan II sur la mer
    const mx = w * 0.27, base = h * 0.53
    g.fillStyle = '#d9c9b6'; g.fillRect(mx - 14, base - 230, 28, 230)
    g.fillStyle = '#b89a7a'; g.fillRect(mx - 18, base - 238, 36, 10); g.fillRect(mx - 7, base - 272, 14, 34)
    g.fillStyle = '#4b8a6e'; g.fillRect(mx - 14, base - 150, 28, 6); g.fillRect(mx - 14, base - 90, 28, 6)
    g.fillStyle = '#cdbca8'; g.fillRect(mx - 120, base - 30, 240, 30)
    // ville blanche en dégradé de profondeur
    for (let layer = 0; layer < 4; layer++) {
      const y0 = h * (0.56 + layer * 0.11)
      for (let x = -20; x < w; x += 22 + r() * 40) {
        const bw = 26 + r() * 70, bh = 18 + r() * (50 + layer * 60)
        const shade = 190 + layer * 14 + r() * 20
        g.fillStyle = `rgb(${shade},${shade - 8},${shade - 4})`
        g.fillRect(x, y0 - bh, bw, bh + h)
        g.fillStyle = 'rgba(255,190,110,0.9)'
        for (let yy = y0 - bh + 6; yy < y0 - 4; yy += 9 + layer * 2) for (let xx = x + 4; xx < x + bw - 4; xx += 8 + layer * 2) if (r() < 0.22) g.fillRect(xx, yy, 3 + layer, 3 + layer)
      }
    }
  })
}

export function useInteriorMaterials() {
  const honey = usePBR('honey', [1.5, 1])
  const walnut = usePBR('walnut', [1.5, 1])
  const dark = usePBR('darkwood', [2, 2])
  const marble = usePBR('marble', [1, 1])
  const tiles = usePBR('marbletiles', [3, 3])
  const velvetN = usePBR('velvet', [3, 3], { rough: false })
  const leather = usePBR('leather', [2, 2])
  const ash = usePBR('ash', [1, 1])
  return useMemo(() => {
    const quartz = quartziteTexture()
    const rouge = rougeMarbleTexture()
    const vel = (color, sheen) => { const m = velvet(color, sheen); m.normalMap = velvetN.normalMap; m.normalScale.set(0.4, 0.4); return m }
    return {
      honeyWood: new THREE.MeshStandardMaterial({ ...honey, color: '#c99868', roughness: 0.4 }),
      walnut: new THREE.MeshStandardMaterial({ ...walnut, color: '#a8754a', roughness: 0.35 }),
      cognac: new THREE.MeshStandardMaterial({ ...walnut, color: '#b26b3a', roughness: 0.32 }),
      darkFloor: new THREE.MeshStandardMaterial({ ...dark, color: '#6b4a34', roughness: 0.45 }),
      rosewood: new THREE.MeshStandardMaterial({ ...dark, color: '#5a3426', roughness: 0.25 }),
      marble: new THREE.MeshStandardMaterial({ ...marble, color: '#ffffff', roughness: 0.12 }),
      violetMarble: new THREE.MeshStandardMaterial({ map: marble.map, normalMap: marble.normalMap, color: '#8b6a96', roughness: 0.12 }),
      greyMarble: new THREE.MeshStandardMaterial({ map: marble.map, normalMap: marble.normalMap, color: '#b9b4ad', roughness: 0.14 }),
      marbleTiles: new THREE.MeshStandardMaterial({ ...tiles, color: '#f2ece2', roughness: 0.18 }),
      brass: BRASS(),
      leather: new THREE.MeshStandardMaterial({ ...leather, color: '#c58a4a', roughness: 0.5 }),
      orangeLeather: new THREE.MeshStandardMaterial({ ...leather, color: '#d0632a', roughness: 0.45 }),
      linen: fabric('#f7f3ec'),
      vel,
      paint: (c) => new THREE.MeshStandardMaterial({ color: c, roughness: 0.9 }),
      lacquer: (c) => new THREE.MeshStandardMaterial({ color: c, roughness: 0.18, metalness: 0.1 }),
      // ─── relevés sur les photos du dossier « Photos_Royal_Mansour_Casablanca » ───
      // acajou laqué brillant (minibars, chevets, pieds de guéridons)
      mahogany: new THREE.MeshPhysicalMaterial({ ...dark, roughnessMap: null, color: '#7a2b22', roughness: 0.18, clearcoat: 1, clearcoatRoughness: 0.06 }),
      // plateau en bois verni à fil rayonnant (guéridons)
      veneerTop: new THREE.MeshPhysicalMaterial({ ...honey, roughnessMap: null, color: '#b07040', roughness: 0.2, clearcoat: 1, clearcoatRoughness: 0.05 }),
      oakFloor: new THREE.MeshStandardMaterial({ ...ash, color: '#9a6a44', roughness: 0.45 }),
      charcoalCarpet: new THREE.MeshStandardMaterial({ map: speckleTexture('#4b4a4f', '#5e5c62', '#3a393e'), roughness: 1 }),
      quartzite: new THREE.MeshPhysicalMaterial({ map: quartz, roughness: 0.12, clearcoat: 0.6 }),
      rougeMarble: new THREE.MeshPhysicalMaterial({ map: rouge, roughness: 0.1, clearcoat: 0.7 }),
      ivoryLeather: new THREE.MeshStandardMaterial({ ...leather, color: '#ece4d6', roughness: 0.5 }),
      taupeVelvet: vel('#8c7b6b'),
      bronze: new THREE.MeshStandardMaterial({ color: '#5a4030', metalness: 0.85, roughness: 0.32 }),
      blackSteel: new THREE.MeshStandardMaterial({ color: '#1b1b1d', metalness: 0.6, roughness: 0.4 }),
      glossBlack: new THREE.MeshPhysicalMaterial({ color: '#0d0d0f', roughness: 0.1, clearcoat: 1 }),
    }
  }, [honey, walnut, dark, marble, tiles, velvetN, leather, ash])
}

// ───────────── Textures générées d'après les photos (matières non disponibles en CC0) ─────────────

// Moquette anthracite chinée (sol de toutes les chambres).
export function speckleTexture(base, light, dark) {
  return canvasTexture(512, 512, (g, w, h) => {
    const r = rng(9)
    g.fillStyle = base; g.fillRect(0, 0, w, h)
    for (let i = 0; i < 26000; i++) { g.fillStyle = r() < 0.5 ? light : dark; g.fillRect(r() * w, r() * h, 2, 2) }
  }, { repeat: [1, 1] })
}

// Quartzite « fusion » du mur de la chambre Premier : ondes rouille, gris-bleu et sable.
export function quartziteTexture() {
  return canvasTexture(1024, 1024, (g, w, h) => {
    const r = rng(21)
    g.fillStyle = '#b8aa98'; g.fillRect(0, 0, w, h)
    const cols = ['#8a4a2a', '#6f7f8f', '#c98a54', '#4f5866', '#d9cbb5', '#9a5a36', '#5c6f7d']
    for (let k = 0; k < 140; k++) {
      g.strokeStyle = cols[k % cols.length]
      g.globalAlpha = 0.25 + r() * 0.5
      g.lineWidth = 2 + r() * 14
      const x0 = r() * w, amp = 20 + r() * 60, fr = 0.004 + r() * 0.01, ph = r() * 6
      g.beginPath()
      for (let y = 0; y <= h; y += 8) {
        const x = x0 + Math.sin(y * fr + ph) * amp + Math.sin(y * fr * 3.1 + ph) * amp * 0.3
        if (y) g.lineTo(x, y); else g.moveTo(x, y)
      }
      g.stroke()
    }
    g.globalAlpha = 1
  })
}

// Marbre rouge veiné de blanc (alcôve de la chambre Corner, niches).
export function rougeMarbleTexture() {
  return canvasTexture(1024, 1024, (g, w, h) => {
    const r = rng(33)
    const grd = g.createLinearGradient(0, 0, w, h)
    grd.addColorStop(0, '#5a1a17'); grd.addColorStop(0.5, '#7a2a22'); grd.addColorStop(1, '#4a1512')
    g.fillStyle = grd; g.fillRect(0, 0, w, h)
    for (let k = 0; k < 40; k++) {
      g.strokeStyle = r() < 0.7 ? 'rgba(240,225,210,0.55)' : 'rgba(30,8,6,0.6)'
      g.lineWidth = 0.6 + r() * 2.4
      let x = r() * w, y = r() * h
      g.beginPath(); g.moveTo(x, y)
      for (let i = 0; i < 30; i++) { x += (r() - 0.3) * 60; y += (r() - 0.5) * 60; g.lineTo(x, y) }
      g.stroke()
    }
  })
}

// Filets incrustés dans les sols en marbre des suites (chevrons).
export function inlayTexture(color = 'rgba(40,32,26,0.9)') {
  return canvasTexture(1024, 1024, (g, w, h) => {
    g.clearRect(0, 0, w, h)
    g.strokeStyle = color; g.lineWidth = 5
    for (let x = -h; x < w; x += 256) { g.beginPath(); g.moveTo(x, h); g.lineTo(x + h, 0); g.stroke() }
    for (let y = 0; y < h; y += 256) { g.beginPath(); g.moveTo(0, y); g.lineTo(w * 0.35, y); g.stroke() }
  })
}

// Rideaux à motif (photos) : marine/or, bordeaux à médaillons, bleu canard à lignes or,
// bronze tacheté (Signature), noir/brun Art déco (Vintage), rouille ondé (Privilège).
export function curtainTexture(kind) {
  return canvasTexture(512, 1024, (g, w, h) => {
    const r = rng(kind.length * 7)
    const base = { navy: '#1d2438', burgundy: '#6e1420', teal: '#1f4f5a', bronze: '#3a3128', deco: '#e8dcc6', rust: '#7a3a1e', taupe: '#8b7f73' }[kind] ?? '#555'
    g.fillStyle = base; g.fillRect(0, 0, w, h)
    if (kind === 'navy') { g.fillStyle = '#b8904a'; for (let i = 0; i < 60; i++) { const x = r() * w, y = r() * h; g.beginPath(); g.moveTo(x, y); g.lineTo(x + 8, y + 50); g.lineTo(x - 8, y + 50); g.fill() } }
    if (kind === 'burgundy') { g.strokeStyle = '#a3384a'; g.lineWidth = 6; for (let y = 0; y < h; y += 90) for (let x = 0; x < w; x += 90) { g.beginPath(); g.ellipse(x + 45 * ((y / 90) % 2), y, 26, 34, 0, 0, 7); g.stroke() } }
    if (kind === 'teal') { g.strokeStyle = '#c9a15a'; g.lineWidth = 3; for (let x = -h; x < w; x += 140) { g.beginPath(); g.moveTo(x, 0); g.lineTo(x + h * 0.5, h); g.stroke() } }
    if (kind === 'bronze') { for (let i = 0; i < 2200; i++) { g.fillStyle = r() < 0.5 ? '#8a7350' : '#1c1814'; g.fillRect(r() * w, r() * h, 3 + r() * 6, 8 + r() * 14) } }
    if (kind === 'deco') { for (let y = 0; y < h; y += 64) for (let x = 0; x < w; x += 64) { g.fillStyle = ((x + y) / 64) % 2 ? '#1c1a18' : '#8a5a34'; g.beginPath(); g.arc(x + 32, y + 32, 30, Math.PI * ((y / 64) % 2), Math.PI * (1 + ((y / 64) % 2))); g.fill() } }
    if (kind === 'rust') { g.strokeStyle = '#c98a54'; g.lineWidth = 4; for (let y = 0; y < h; y += 40) { g.beginPath(); for (let x = 0; x <= w; x += 16) g.lineTo(x, y + Math.sin(x * 0.05 + y) * 8); g.stroke() } }
    if (kind === 'taupe') { g.strokeStyle = '#6a6058'; g.lineWidth = 3; for (let y = 0; y < h; y += 30) for (let x = 0; x < w; x += 30) { g.beginPath(); g.moveTo(x, y); g.lineTo(x + 15, y + 15); g.lineTo(x + 30, y); g.stroke() } }
  })
}

// Tissus de banc de pied de lit : cubes bleu/or (Deluxe), cubes rose/violet (Premier), treillis brun (Junior).
export function benchTexture(kind) {
  return canvasTexture(512, 512, (g, w, h) => {
    const pal = { blue: ['#3e5c9a', '#c9a15a', '#9fb3d6'], pink: ['#a04a8a', '#d9a0c8', '#6a3a6a'], brown: ['#5a3a22', '#c98a4a', '#2a1a10'] }[kind]
    if (kind === 'brown') {
      g.fillStyle = pal[1]; g.fillRect(0, 0, w, h)
      g.strokeStyle = pal[2]; g.lineWidth = 6
      for (let i = 0; i < 40; i++) { const x = (i * 53) % w, y = (i * 97) % h; g.strokeRect(x, y, 40 + (i % 3) * 20, 24 + (i % 4) * 10) }
      return
    }
    const s = 64, hh = s * 0.866
    for (let y = -hh; y < h + hh; y += hh * 1.5) for (let x = -s; x < w + s; x += s) {
      const ox = x + ((Math.round(y / (hh * 1.5)) % 2) * s) / 2
      const faces = [[[0, 0], [s / 2, -hh / 2], [s, 0], [s / 2, hh / 2]], [[0, 0], [s / 2, hh / 2], [s / 2, hh * 1.5], [0, hh]], [[s / 2, hh / 2], [s, 0], [s, hh], [s / 2, hh * 1.5]]]
      faces.forEach((f, k) => { g.fillStyle = pal[k]; g.beginPath(); f.forEach(([a, b], i) => (i ? g.lineTo(ox + a, y + b) : g.moveTo(ox + a, y + b))); g.fill() })
    }
  }, { repeat: [3, 1] })
}

// Tapis relevés sur les photos.
export function rugTexture(kind) {
  return canvasTexture(1024, 1024, (g, w, h) => {
    const r = rng(kind.length * 13)
    if (kind === 'chevron') {
      g.fillStyle = '#efe4cf'; g.fillRect(0, 0, w, h)
      const s = 128
      for (let y = 0; y < h; y += s / 2) for (let x = 0; x < w; x += s) {
        g.fillStyle = '#4a3326'
        g.beginPath(); g.moveTo(x, y + s / 2); g.lineTo(x + s / 2, y); g.lineTo(x + s / 2 + 18, y + 10); g.lineTo(x + 18, y + s / 2 + 10); g.fill()
        g.fillStyle = '#b89a76'
        g.beginPath(); g.moveTo(x + s / 2, y); g.lineTo(x + s, y + s / 2); g.lineTo(x + s - 14, y + s / 2 + 8); g.lineTo(x + s / 2 - 14, y + 8); g.fill()
      }
    } else if (kind === 'triangles') {
      const cols = ['#e2a83c', '#f3e3c2', '#1c1a1d', '#c98a2e', '#f0d28a']
      const s = 128
      for (let y = 0; y < h; y += s) for (let x = 0; x < w; x += s) {
        g.fillStyle = cols[Math.floor(r() * cols.length)]; g.beginPath(); g.moveTo(x, y); g.lineTo(x + s, y); g.lineTo(x, y + s); g.fill()
        g.fillStyle = cols[Math.floor(r() * cols.length)]; g.beginPath(); g.moveTo(x + s, y); g.lineTo(x + s, y + s); g.lineTo(x, y + s); g.fill()
      }
    } else if (kind === 'signature') {
      g.fillStyle = '#d9c7a4'; g.fillRect(0, 0, w, h)
      g.fillStyle = '#a3241c'; g.beginPath(); g.arc(w * 0.62, h * 0.4, w * 0.36, 0, 7); g.fill()
      g.fillStyle = '#c84a26'; g.fillRect(0, h * 0.35, w * 0.5, h * 0.2)
      g.fillStyle = '#151314'; g.beginPath(); g.arc(w * 0.75, h * 0.85, w * 0.3, 0, 7); g.fill()
      g.fillStyle = '#e9dcc4'; g.beginPath(); g.arc(w * 0.45, h * 0.62, w * 0.12, 0, 7); g.fill()
    } else if (kind === 'privilege') {
      g.fillStyle = '#efe6da'; g.fillRect(0, 0, w, h)
      for (let i = 0; i < 9; i++) { g.fillStyle = i % 3 ? '#e4a58c' : '#c87a66'; g.beginPath(); g.ellipse(r() * w, r() * h, 70 + r() * 60, 40 + r() * 30, 0, 0, 7); g.fill() }
      for (let i = 0; i < 6; i++) { g.fillStyle = i % 2 ? '#1d2440' : '#5a6a8a'; g.fillRect(r() * w, r() * h, 260, 26) }
    } else if (kind === 'vintage') {
      g.fillStyle = '#a3471e'; g.fillRect(0, 0, w, h)
      const s = 110
      for (let y = 0; y < h; y += s) for (let x = 0; x < w; x += s) {
        const cx = x + s / 2, cy = y + s / 2
        for (let k = 0; k < 4; k++) { g.fillStyle = ['#e9dcc4', '#6f7a80', '#d8b48a', '#4a5560'][k]; g.beginPath(); g.moveTo(cx, cy); g.arc(cx, cy, 30, (k * Math.PI) / 2, ((k + 1) * Math.PI) / 2 - 0.5); g.fill() }
      }
    } else if (kind === 'violet') {
      g.fillStyle = '#4a4058'; g.fillRect(0, 0, w, h)
      for (let i = 0; i < 400; i++) { g.strokeStyle = r() < 0.5 ? '#5d5270' : '#352d40'; g.lineWidth = 3; g.beginPath(); g.arc(w / 2, h / 2, r() * w * 0.5, r() * 6, r() * 6 + 0.6); g.stroke() }
    } else {
      g.fillStyle = '#d9c7a6'; g.fillRect(0, 0, w, h)
      for (let i = 0; i < 60; i++) { g.strokeStyle = r() < 0.5 ? '#c49a52' : '#b6a07e'; g.lineWidth = 3 + r() * 8; g.beginPath(); const y = r() * h; g.moveTo(0, y); g.bezierCurveTo(w * 0.3, y - 120, w * 0.6, y + 140, w, y - 20); g.stroke() }
    }
  })
}
