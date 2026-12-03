import * as THREE from 'three'

// Convention : polygones en plan [x, z] (x = est, z = sud), Y vers le haut.

export function edges(poly) {
  return poly.map((a, i) => {
    const b = poly[(i + 1) % poly.length]
    const dx = b[0] - a[0], dz = b[1] - a[1]
    const len = Math.hypot(dx, dz)
    return { a, b, len, dir: [dx / len, dz / len], normal: [-dz / len, dx / len], angle: Math.atan2(-dz, dx) }
  })
}

// Murs extérieurs d'un polygone entre y0 et y1, UV en mètres / tile (texture continue autour du bâtiment).
export function wallGeometry(poly, y0, y1, tile = 3, uOffset = 0) {
  const pos = [], nor = [], uv = [], idx = []
  let u = uOffset
  for (const e of edges(poly)) {
    const i = pos.length / 3
    const [ax, az] = e.a, [bx, bz] = e.b
    pos.push(ax, y0, az, bx, y0, bz, bx, y1, bz, ax, y1, az)
    for (let k = 0; k < 4; k++) nor.push(e.normal[0], 0, e.normal[1])
    const u1 = u + e.len / tile
    uv.push(u, y0 / tile, u1, y0 / tile, u1, y1 / tile, u, y1 / tile)
    idx.push(i, i + 1, i + 2, i, i + 2, i + 3)
    u = u1
  }
  const g = new THREE.BufferGeometry()
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3))
  g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3))
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2))
  g.setIndex(idx)
  return g
}

export function shapeFrom(poly) {
  const s = new THREE.Shape()
  poly.forEach(([x, z], i) => (i ? s.lineTo(x, -z) : s.moveTo(x, -z)))
  s.closePath()
  return s
}

// Dalle horizontale face vers le haut (pour un sous-face, utiliser side: BackSide/DoubleSide).
export function capGeometry(poly, y, tile = 4) {
  const g = new THREE.ShapeGeometry(shapeFrom(poly))
  g.rotateX(-Math.PI / 2)
  g.translate(0, y, 0)
  const p = g.attributes.position, uv = g.attributes.uv
  for (let i = 0; i < p.count; i++) uv.setXY(i, p.getX(i) / tile, p.getZ(i) / tile)
  return g
}

export function extrudePolygon(poly, y0, h, bevel = 0) {
  const g = new THREE.ExtrudeGeometry(shapeFrom(poly), { depth: h, bevelEnabled: bevel > 0, bevelThickness: bevel, bevelSize: bevel, bevelSegments: 2 })
  g.rotateX(-Math.PI / 2)
  g.translate(0, y0, 0)
  return g
}

// Décale un polygone convexe vers l'extérieur (d > 0) ou l'intérieur (d < 0).
export function offsetPolygon(poly, d) {
  const es = edges(poly)
  return poly.map((p, i) => {
    const e1 = es[(i - 1 + es.length) % es.length], e2 = es[i]
    const nx = e1.normal[0] + e2.normal[0], nz = e1.normal[1] + e2.normal[1]
    const l = Math.hypot(nx, nz) || 1
    const cos = (e1.normal[0] * nx + e1.normal[1] * nz) / l
    const k = d / Math.max(cos, 0.3)
    return [p[0] + (nx / l) * k, p[1] + (nz / l) * k]
  })
}

// Ruban (route, trottoir, marquage) le long d'une polyligne, à hauteur y.
export function ribbon(pts, width, y = 0, tile = 6) {
  if (pts.length < 2) return null
  const pos = [], uv = [], idx = []
  let dist = 0
  for (let i = 0; i < pts.length; i++) {
    const p = pts[i]
    const prev = pts[Math.max(0, i - 1)], next = pts[Math.min(pts.length - 1, i + 1)]
    let dx = next[0] - prev[0], dz = next[1] - prev[1]
    const l = Math.hypot(dx, dz) || 1
    dx /= l; dz /= l
    const nx = -dz * width / 2, nz = dx * width / 2
    if (i > 0) dist += Math.hypot(p[0] - pts[i - 1][0], p[1] - pts[i - 1][1])
    pos.push(p[0] + nx, y, p[1] + nz, p[0] - nx, y, p[1] - nz)
    uv.push(0, dist / tile, width / tile, dist / tile)
    if (i > 0) { const k = (i - 1) * 2; idx.push(k, k + 2, k + 1, k + 1, k + 2, k + 3) }
  }
  const g = new THREE.BufferGeometry()
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3))
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2))
  g.setIndex(idx)
  g.computeVertexNormals()
  // force la normale vers le haut (rubans plats)
  const n = g.attributes.normal
  for (let i = 0; i < n.count; i++) n.setXYZ(i, 0, 1, 0)
  return g
}

// Rend chaque InstancedMesh compatible avec une couleur par instance appliquée à l'émission
// (fenêtres éclairées) : diffuse sombre et réfléchissante, émission = couleur d'instance.
export function emissiveInstanceMaterial(params) {
  const m = new THREE.MeshStandardMaterial({ emissive: '#ffffff', emissiveIntensity: 1, ...params })
  m.onBeforeCompile = (s) => {
    s.fragmentShader = s.fragmentShader
      .replace('#include <color_fragment>', '')
      .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n#ifdef USE_COLOR\n totalEmissiveRadiance *= vColor.rgb;\n#endif')
  }
  return m
}
