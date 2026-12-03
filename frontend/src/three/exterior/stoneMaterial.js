import * as THREE from 'three'

// Pierre de façade telle que sur la photo du crépuscule : calcaire crème, propre, mis en lumière
// de façon homogène du pied au sommet (projecteurs), joints verticaux discrets entre panneaux.

const LEVEL0 = 6.4 // hauteur du socle
const LEVEL_H = 3.25 // hauteur d'un étage courant
const JOINT = 1.4 // pas des joints verticaux, en mètres

export function patchStone(material, { towerHeight }) {
  const uniforms = {
    uFlood: { value: new THREE.Color('#fff1dc') },
    uFloodStrength: { value: 0.22 },
    uTowerHeight: { value: towerHeight },
  }
  material.userData.stoneUniforms = uniforms
  material.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, uniforms)
    s.vertexShader = 'varying vec3 vStoneWorld;\nvarying vec2 vStoneUv;\n' + s.vertexShader.replace(
      '#include <worldpos_vertex>',
      `#include <worldpos_vertex>
      vStoneWorld = (modelMatrix * vec4(transformed, 1.0)).xyz;
      vStoneUv = uv;`,
    )
    s.fragmentShader = `
uniform vec3 uFlood;
uniform float uFloodStrength;
uniform float uTowerHeight;
varying vec3 vStoneWorld;
varying vec2 vStoneUv;
float stoneHash(float n) { return fract(sin(n * 127.1) * 43758.5453); }
float stoneJoint(float m) {
  float f = fract(m / ${JOINT.toFixed(2)});
  float d = min(f, 1.0 - f) * ${JOINT.toFixed(2)};
  float w = fwidth(m);
  return 1.0 - smoothstep(0.015, 0.015 + w, d);
}
` + s.fragmentShader
      .replace(
        '#include <color_fragment>',
        `#include <color_fragment>
        // légère variation de teinte d'un étage à l'autre (±2 %)
        float lvl = floor((vStoneWorld.y - ${LEVEL0.toFixed(2)}) / ${LEVEL_H.toFixed(2)});
        diffuseColor.rgb *= 1.0 + (stoneHash(lvl + 3.0) - 0.5) * 0.04;
        // joints verticaux entre panneaux (coordonnée le long du mur, en mètres)
        diffuseColor.rgb *= 1.0 - 0.06 * stoneJoint(vStoneUv.x * 3.0);`,
      )
      .replace(
        '#include <emissivemap_fragment>',
        `#include <emissivemap_fragment>
        // mise en lumière homogène + un peu de chaleur au pied (socle éclairé)
        float base = 1.0 - smoothstep(0.0, 8.0, vStoneWorld.y);
        totalEmissiveRadiance += diffuseColor.rgb * uFlood * (uFloodStrength + 0.06 * base);`,
      )
  }
  material.customProgramCacheKey = () => 'stone-v1'
  return material
}
