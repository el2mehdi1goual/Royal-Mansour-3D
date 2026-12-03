// Télécharge une fois les assets CC0 de Poly Haven (https://polyhaven.com, licence CC0)
// dans public/. Usage : node scripts/fetch-assets.mjs
import { mkdir, writeFile, stat } from 'node:fs/promises'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'

const root = join(dirname(fileURLToPath(import.meta.url)), '..', 'public')
const API = 'https://api.polyhaven.com/files/'

const MODELS = [
  'sofa_02', 'sofa_03', 'mid_century_lounge_chair', 'modern_coffee_table_01', 'modern_coffee_table_02',
  'ClassicConsole_01', 'ClassicNightstand_01', 'ornate_mirror_01', 'dining_table', 'dining_chair_02',
  'side_table_01', 'Ottoman_01',
  // refonte archviz : éclairage, déco, mobilier urbain
  'street_lamp_01', 'Chandelier_02', 'potted_plant_02', 'throw_pillows_01', 'brass_vase_02',
  'ceramic_vase_02', 'modern_ceiling_lamp_01',
]
const TEXTURES = {
  marble: 'marble_01', parquet: 'herringbone_parquet',
  facade: 'painted_plaster_wall', asphalt: 'asphalt_02', sidewalk: 'concrete_pavement', plaza: 'rectangular_paving',
  walnut: 'american_walnut_veneer', honey: 'cherry_veneer', darkwood: 'black_walnut_veneer_01', ash: 'ash_veneer',
  velvet: 'velour_velvet', leather: 'brown_leather', marbletiles: 'marble_tiles',
}
const HDRIS = { interior: 'lebombo', hotel: 'hotel_room', dusk: 'rooftop_night' }

let total = 0
async function exists(p) { try { await stat(p); return true } catch { return false } }
async function download(url, dest) {
  if (await exists(dest)) return
  const res = await fetch(url)
  if (!res.ok) throw new Error(`${res.status} ${url}`)
  const buf = Buffer.from(await res.arrayBuffer())
  await mkdir(dirname(dest), { recursive: true })
  await writeFile(dest, buf)
  total += buf.length
}
const files = async (id) => (await fetch(API + id)).json()

for (const id of MODELS) {
  try {
    const g = (await files(id)).gltf['1k'].gltf
    const dir = join(root, 'models', id)
    await download(g.url, join(dir, `${id}_1k.gltf`))
    for (const [rel, f] of Object.entries(g.include)) await download(f.url, join(dir, rel))
    console.log('✓ modèle', id)
  } catch (e) { console.warn('✗ modèle', id, e.message) }
}

for (const [name, id] of Object.entries(TEXTURES)) {
  try {
    const f = await files(id)
    const pick = (k) => f[k]?.['1k']?.jpg?.url
    await download(pick('Diffuse'), join(root, 'textures', `${name}_diff.jpg`))
    if (pick('nor_gl')) await download(pick('nor_gl'), join(root, 'textures', `${name}_nor.jpg`))
    if (pick('Rough')) await download(pick('Rough'), join(root, 'textures', `${name}_rough.jpg`))
    console.log('✓ texture', name, `(${id})`)
  } catch (e) { console.warn('✗ texture', name, e.message) }
}

for (const [name, id] of Object.entries(HDRIS)) {
  try {
    const f = await files(id)
    await download(f.hdri['1k'].hdr.url, join(root, 'hdri', `${name}.hdr`))
    console.log('✓ hdri', name, `(${id})`)
  } catch (e) { console.warn('✗ hdri', name, e.message) }
}

console.log(`Terminé — ${(total / 1e6).toFixed(1)} Mo téléchargés.`)
