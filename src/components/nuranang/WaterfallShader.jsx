import * as THREE from 'three';

/**
 * Custom GLSL shaders for the rebuilt multi-stage Nuranang Falls:
 * - Natural aerated water curtain (rich dual-frequency rushing foam streaks,
 *   cool blue-grey inner depth, dark rock transparency breaks, NO glowing plastic white!)
 * - Churning concentric plunge pool water
 */

export const waterfallVertexShader = /* glsl */ `
  uniform float uTime;
  varying vec2 vUv;
  varying vec3 vWorldPos;
  #include <fog_pars_vertex>

  void main() {
    vUv = uv;
    vec3 displaced = position;
    float fallFactor = 1.0 - uv.y;
    float wave = sin(uv.y * 16.0 + uTime * 6.8 + uv.x * 13.0) * 0.55;
    float ripple = cos(uv.x * 19.0 - uTime * 3.6 + uv.y * 10.0) * 0.34;
    displaced.z += (wave + ripple) * (0.28 + fallFactor * 1.15);
    displaced.x += sin(uv.y * 8.0 + uTime * 2.2 + uv.x * 4.0) * 0.28 * fallFactor;

    vec4 worldPosition = modelMatrix * vec4(displaced, 1.0);
    vWorldPos = worldPosition.xyz;
    vec4 mvPosition = viewMatrix * worldPosition;
    gl_Position = projectionMatrix * mvPosition;
    #include <fog_vertex>
  }
`;

export const waterfallFragmentShader = /* glsl */ `
  uniform float uTime;
  uniform float uOpacity;
  uniform float uSpeed;
  uniform float uSeed;
  uniform vec3 uSunDir;
  varying vec2 vUv;
  varying vec3 vWorldPos;
  #include <fog_pars_fragment>

  float hash21(vec2 p) {
    return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453);
  }

  float vnoise(vec2 p) {
    vec2 i = floor(p);
    vec2 f = fract(p);
    f = f * f * (3.0 - 2.0 * f);
    return mix(
      mix(hash21(i), hash21(i + vec2(1.0, 0.0)), f.x),
      mix(hash21(i + vec2(0.0, 1.0)), hash21(i + vec2(1.0, 1.0)), f.x),
      f.y
    );
  }

  float fbm(vec2 p) {
    float v = 0.0;
    float a = 0.5;
    for (int i = 0; i < 4; i++) {
      v += a * vnoise(p);
      p *= 2.12;
      a *= 0.5;
    }
    return v;
  }

  void main() {
    float fallDist = 1.0 - vUv.y;

    // Multi-frequency rushing vertical water filaments (prevents uniform white tube look)
    vec2 uvA = vec2(vUv.x * 11.0 + uSeed, vUv.y * 2.0 + uTime * uSpeed * 0.62);
    vec2 uvB = vec2(vUv.x * 23.0 - uSeed * 1.4, vUv.y * 4.1 + uTime * uSpeed * 1.08);
    vec2 uvC = vec2(vUv.x * 5.2 + uSeed * 0.7, vUv.y * 1.2 + uTime * uSpeed * 0.36);
    float sA = fbm(uvA);
    float sB = fbm(uvB);
    float gaps = fbm(uvC);
    float turbulence = sA * 0.52 + sB * 0.3 + gaps * 0.18;

    // Physically grounded LINEAR radiance palette (prevents ACES + sRGB blown-out white tube!)
    float froth = clamp(smoothstep(0.32, 0.84, turbulence + fallDist * 0.24), 0.0, 1.0);
    vec3 deepWater = vec3(0.055, 0.115, 0.155);
    vec3 midWater = vec3(0.16, 0.23, 0.27);
    vec3 foamWhite = vec3(0.45, 0.5, 0.53); // Renders crisp sunlit whitewater after ACES + sRGB, NEVER clipped #FFF!

    // Subtle sunlight forward-scatter shading across vertical width for genuine 3D volume
    float volumeShade = 0.72 + 0.28 * sin(vUv.x * 3.14159);
    float sunRim = pow(max(dot(normalize(uSunDir), normalize(vec3(vUv.x - 0.5, 0.28, 0.85))), 0.0001), 4.0) * 0.08;
    vec3 col = mix(deepWater, midWater, smoothstep(0.18, 0.62, turbulence));
    col = mix(col, foamWhite, froth * 0.82) * volumeShade + vec3(0.5, 0.48, 0.42) * sunRim * froth;

    // Organic feathered sides & dark wet-rock peek-through crevices
    float edgeDist = abs(vUv.x - 0.5) * 2.0;
    float sideFade = 1.0 - smoothstep(0.42, 0.96, edgeDist + (sB - 0.5) * 0.44);
    float topFade = smoothstep(0.0, 0.08, fallDist);
    float breakMask = smoothstep(0.22, 0.68, gaps + fallDist * 0.28 + (1.0 - edgeDist) * 0.28);
    float alpha = uOpacity * sideFade * topFade * breakMask * (0.44 + froth * 0.46);

    if (alpha < 0.02) discard;
    gl_FragColor = vec4(col, clamp(alpha, 0.0, 0.78));
    #include <fog_fragment>
  }
`;

export const poolVertexShader = /* glsl */ `
  varying vec2 vUv;
  varying vec3 vWorldPos;
  #include <fog_pars_vertex>
  void main() {
    vUv = uv;
    vec4 wp = modelMatrix * vec4(position, 1.0);
    vWorldPos = wp.xyz;
    vec4 mvPosition = viewMatrix * wp;
    gl_Position = projectionMatrix * mvPosition;
    #include <fog_vertex>
  }
`;

export const poolFragmentShader = /* glsl */ `
  uniform float uTime;
  uniform vec3 uSunDir;
  varying vec2 vUv;
  varying vec3 vWorldPos;
  #include <fog_pars_fragment>

  float ph(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
  float pn(vec2 p) {
    vec2 i = floor(p); vec2 f = fract(p); f = f*f*(3.0-2.0*f);
    return mix(mix(ph(i), ph(i+vec2(1,0)), f.x), mix(ph(i+vec2(0,1)), ph(i+vec2(1,1)), f.x), f.y);
  }

  void main() {
    // Broad elliptical impact zone matching our 68m multi-stage waterfall!
    vec2 impactDelta = (vWorldPos.xz - vec2(0.0, 2.0)) * vec2(0.65, 1.15);
    float distImpact = length(impactDelta);

    float rings = sin(distImpact * 1.15 - uTime * 3.8) * 0.5 + 0.5;
    float chop = pn(vWorldPos.xz * 0.24 + vec2(0.0, -uTime * 0.72));
    float fine = pn(vWorldPos.xz * 0.68 - vec2(uTime * 0.2, uTime * 1.1));

    // Linear radiance calibrated so pool water reads deep glacial teal with crisp foam boil
    vec3 deepPool = vec3(0.04, 0.1, 0.13);
    vec3 midPool = vec3(0.09, 0.17, 0.2);
    vec3 foamWhite = vec3(0.44, 0.49, 0.52);

    vec3 viewDir = normalize(cameraPosition - vWorldPos);
    vec3 rippleNorm = normalize(vec3((chop - 0.5) * 0.34, 1.0, (fine - 0.5) * 0.34));
    float fresnel = pow(max(1.0 - max(dot(viewDir, rippleNorm), 0.0), 0.0001), 3.0);

    vec3 col = mix(deepPool, midPool, chop);
    col = mix(col, vec3(0.28, 0.36, 0.42), fresnel * 0.52);

    float boil = (1.0 - smoothstep(5.0, 26.0, distImpact)) * (0.62 + 0.32 * rings);
    float trailFoam = (1.0 - smoothstep(0.0, 24.0, abs(vWorldPos.x))) * smoothstep(2.0, 20.0, vWorldPos.z) * (1.0 - smoothstep(20.0, 46.0, vWorldPos.z)) * (0.52 + 0.48 * fine) * chop * 0.52;
    float foamMask = clamp(boil + trailFoam, 0.0, 1.0);
    col = mix(col, foamWhite, foamMask * 0.8);

    vec3 halfVec = normalize(viewDir + normalize(uSunDir));
    float spec = pow(max(dot(rippleNorm, halfVec), 0.0001), 96.0);
    col += vec3(0.62, 0.6, 0.55) * spec * 0.6;

    float rUv = length(vUv - 0.5) * 2.0;
    float alpha = (1.0 - smoothstep(0.74, 1.0, rUv)) * 0.94;
    gl_FragColor = vec4(col, alpha);
    #include <fog_fragment>
  }
`;

export function createBaseUniforms(sunDir, extra = {}) {
  return THREE.UniformsUtils.merge([
    THREE.UniformsLib.fog,
    {
      uTime: { value: 0 },
      uSunDir: { value: sunDir.clone().normalize() },
      ...extra,
    },
  ]);
}
