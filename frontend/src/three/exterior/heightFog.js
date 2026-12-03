import * as THREE from 'three'

// Brume de ville : en plus du brouillard linéaire lointain, une brume qui s'épaissit avec la
// distance mais reste collée au sol (elle s'efface avec l'altitude), pour que les rues et les
// immeubles bas s'estompent et que la tour se détache. Actif seulement pendant la vue extérieure.

const PATCH = {
  fog_pars_vertex: `#ifdef USE_FOG
  varying float vFogDepth;
  varying float vFogWorldY;
#endif`,
  fog_vertex: `#ifdef USE_FOG
  vFogDepth = - mvPosition.z;
  vFogWorldY = (inverse(viewMatrix) * mvPosition).y;
#endif`,
  fog_pars_fragment: `#ifdef USE_FOG
  uniform vec3 fogColor;
  varying float vFogDepth;
  varying float vFogWorldY;
  #ifdef FOG_EXP2
    uniform float fogDensity;
  #else
    uniform float fogNear;
    uniform float fogFar;
  #endif
#endif`,
  fog_fragment: `#ifdef USE_FOG
  #ifdef FOG_EXP2
    float fogFactor = 1.0 - exp( - fogDensity * fogDensity * vFogDepth * vFogDepth );
  #else
    float fogFactor = smoothstep( fogNear, fogFar, vFogDepth );
  #endif
  float groundHaze = ( 1.0 - exp( -0.0025 * vFogDepth ) ) * exp( - max( vFogWorldY, 0.0 ) / 40.0 ) * 0.45;
  fogFactor = max( fogFactor, groundHaze );
  gl_FragColor.rgb = mix( gl_FragColor.rgb, fogColor, fogFactor );
#endif`,
}

export function installHeightFog() {
  const saved = {}
  for (const k of Object.keys(PATCH)) {
    saved[k] = THREE.ShaderChunk[k]
    THREE.ShaderChunk[k] = PATCH[k]
  }
  return () => Object.assign(THREE.ShaderChunk, saved)
}
