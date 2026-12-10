import * as THREE from 'three'

// Fenêtres « interior mapping » : derrière chaque vitre, une pièce virtuelle (plafond éclairé, murs,
// sol, rideaux, lampe) calculée dans le shader, qui se décale avec le point de vue comme une vraie
// pièce. La vitre garde un reflet PBR de l'environnement par-dessus (Fresnel du MeshStandardMaterial).

// Répartition relevée sur la photo de référence au crépuscule : presque tout est allumé, ambre chaud.
export function windowVariant(r) {
  const v = r()
  const curtain = r() < 0.55 ? 0.2 + r() * 0.5 : 0
  const lamp = r() < 0.3
  if (v < 0.08) return { kind: 'off', tint: new THREE.Color(0.06, 0.07, 0.1), curtain, lamp: false }
  if (v < 0.1) return { kind: 'red', tint: new THREE.Color(1.25, 0.2, 0.1), curtain, lamp }
  const k = 0.8 + r() * 0.4
  return { kind: 'warm', tint: new THREE.Color(1.0 * k, (0.58 + r() * 0.07) * k, (0.18 + r() * 0.05) * k), curtain, lamp }
}

const VERT_HEAD = /* glsl */ `
attribute vec2 aRoom;
varying vec2 vRoom;
varying vec2 vPaneUv;
varying vec3 vRayLocal;
`
const VERT_BODY = /* glsl */ `
vRoom = aRoom;
vPaneUv = uv;
mat4 paneToWorld = modelMatrix;
#ifdef USE_INSTANCING
  paneToWorld = modelMatrix * instanceMatrix;
#endif
vec3 camLocal = (inverse(paneToWorld) * vec4(cameraPosition, 1.0)).xyz;
vRayLocal = position - camLocal;
`

const FRAG_HEAD = /* glsl */ `
uniform float uLit;
uniform vec2 uPane;
uniform float uDepth;
varying vec2 vRoom;
varying vec2 vPaneUv;
varying vec3 vRayLocal;

vec3 roomColor(vec2 uv, vec3 dirLocal) {
  // Rayon dans le repère de la pièce : x,y en coordonnées de vitre (0..1), z en profondeur (0 → -1).
  vec3 o = vec3(uv, 0.0);
  vec3 d = vec3(dirLocal.x / uPane.x, dirLocal.y / uPane.y, dirLocal.z / uDepth);
  d.z = min(d.z, -1e-4);
  vec3 tWall = vec3(
    ((d.x > 0.0 ? 1.0 : 0.0) - o.x) / d.x,
    ((d.y > 0.0 ? 1.0 : 0.0) - o.y) / d.y,
    (-1.0 - o.z) / d.z
  );
  float t = min(min(tWall.x, tWall.y), tWall.z);
  vec3 h = o + d * t;
  float depth = -h.z;
  vec3 c;
  if (t == tWall.z) {
    // mur du fond : enduit chaud, plus clair en haut (lumière du plafond)
    c = vec3(0.78, 0.66, 0.52) * mix(0.55, 0.95, h.y);
    if (vRoom.y > 0.5) {
      // lampe sur une console : halo + abat-jour lumineux
      float dl = length((h.xy - vec2(0.74, 0.34)) * vec2(1.0, uPane.y / uPane.x));
      c += vec3(1.6, 1.1, 0.6) * smoothstep(0.22, 0.0, dl) + vec3(2.5, 1.9, 1.1) * smoothstep(0.06, 0.03, dl);
    }
    // silhouette de meuble bas (tête de lit / console)
    c *= mix(0.45, 1.0, step(0.22, h.y));
  } else if (t == tWall.y) {
    if (d.y > 0.0) {
      // plafond : flaque de lumière autour du plafonnier
      float r = length(vec2(h.x - 0.5, (depth - 0.55) * 1.6));
      c = vec3(0.9, 0.78, 0.62) + vec3(1.1, 0.85, 0.5) * smoothstep(0.5, 0.0, r);
    } else {
      // sol : moquette sombre, plus claire sous le plafonnier
      c = vec3(0.28, 0.2, 0.15) * mix(1.4, 0.8, abs(depth - 0.55));
    }
  } else {
    // murs latéraux
    c = vec3(0.62, 0.52, 0.42) * mix(0.95, 0.6, depth) * mix(0.6, 1.0, h.y);
  }
  // un peu d'obscurité au fond de la pièce
  c *= mix(1.0, 0.75, depth);
  // rideaux tirés de part et d'autre, plis verticaux, éclairés par la pièce (translucides)
  float halfW = vRoom.x * 0.5;
  float inCurtain = step(uv.x, halfW) + step(1.0 - halfW, uv.x);
  if (vRoom.x > 0.0 && inCurtain > 0.0) {
    float folds = 0.75 + 0.25 * sin(uv.x * 90.0);
    c = mix(c, vec3(0.95, 0.82, 0.62) * folds * 0.85, 0.85);
  }
  return c;
}
`
const FRAG_EMISSIVE = /* glsl */ `
#include <emissivemap_fragment>
{
  vec3 tint = vec3(1.0);
  #ifdef USE_COLOR
    tint = vColor.rgb;
  #endif
  totalEmissiveRadiance = roomColor(vPaneUv, normalize(vRayLocal)) * tint * uLit * 2.0;
}
`

export function createInteriorWindowMaterial({ pane = [1.4, 1.75], depth = 3 } = {}) {
  const m = new THREE.MeshStandardMaterial({ color: '#05070a', metalness: 0, roughness: 0.05, envMapIntensity: 1.4 })
  const uniforms = {
    uLit: { value: 1 },
    uPane: { value: new THREE.Vector2(...pane) },
    uDepth: { value: depth },
  }
  m.userData.uniforms = uniforms
  m.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, uniforms)
    s.vertexShader = VERT_HEAD + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n' + VERT_BODY)
    s.fragmentShader = FRAG_HEAD + s.fragmentShader
      // la couleur d'instance teinte la lumière intérieure, pas la vitre
      .replace('#include <color_fragment>', '')
      .replace('#include <emissivemap_fragment>', FRAG_EMISSIVE)
  }
  m.customProgramCacheKey = () => 'interior-window-v1'
  return m
}

// Géométrie de vitre avec l'attribut par instance aRoom = (couverture des rideaux, lampe).
export function paneGeometry(w, h, count) {
  const g = new THREE.PlaneGeometry(w, h)
  g.setAttribute('aRoom', new THREE.InstancedBufferAttribute(new Float32Array(count * 2), 2))
  return g
}
