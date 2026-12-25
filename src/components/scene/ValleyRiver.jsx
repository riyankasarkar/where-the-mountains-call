import React, { useEffect, useMemo, useRef } from 'react';
import * as THREE from 'three';
import { useFrame } from '@react-three/fiber';
import {
  getRiverElevation,
  getRiverHalfWidth,
  getValleyCenterX,
} from '../../terrain/elevation';
import { SUN_DIRECTION } from '../lighting/MountainLighting';

const vertexShader = /* glsl */ `
  varying vec2 vUv;
  varying vec3 vWorldPos;
  #include <fog_pars_vertex>

  void main() {
    vUv = uv;
    vec4 worldPosition = modelMatrix * vec4(position, 1.0);
    vWorldPos = worldPosition.xyz;
    vec4 mvPosition = viewMatrix * worldPosition;
    gl_Position = projectionMatrix * mvPosition;
    #include <fog_vertex>
  }
`;

const fragmentShader = /* glsl */ `
  uniform float uTime;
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

  float waveHeight(vec2 p, float t) {
    float flow1 = sin(p.x * 0.52 + p.y * 0.31 - t * 1.65) * 0.4;
    float flow2 = sin(p.x * -0.44 + p.y * 0.72 + t * 1.25) * 0.25;
    float detail = (vnoise(p * 0.95 + vec2(0.0, -t * 0.55)) - 0.5) * 0.85;
    float ripple = (vnoise(p * 2.1 + vec2(t * 0.18, -t * 0.95)) - 0.5) * 0.4;
    return flow1 + flow2 + detail + ripple;
  }

  void main() {
    // Organic downstream ripples & eddy perturbation
    vec2 p = vWorldPos.xz * 0.45;
    float eps = 0.22;
    float hC = waveHeight(p, uTime);
    float hX = waveHeight(p + vec2(eps, 0.0), uTime);
    float hZ = waveHeight(p + vec2(0.0, eps), uTime);
    vec3 normal = normalize(vec3((hC - hX) * 0.48, 1.0, (hC - hZ) * 0.48));

    vec3 viewDir = normalize(cameraPosition - vWorldPos);
    vec3 sunDir = normalize(uSunDir);
    vec3 halfVec = normalize(viewDir + sunDir);

    // Bank-to-channel depth profile
    float bankDist = abs(vUv.x - 0.5) * 2.0;
    float depthMask = clamp(1.0 - smoothstep(0.08, 0.92, bankDist), 0.0, 1.0);
    float colorVar = vnoise(vWorldPos.xz * 0.035);

    // Realistic glacial Himalayan river palette: mossy olive shallows -> deep emerald slate center
    vec3 shallowCol = vec3(0.18, 0.27, 0.24);
    vec3 deepCol = mix(vec3(0.06, 0.16, 0.19), vec3(0.09, 0.21, 0.22), colorVar);
    vec3 waterBase = mix(shallowCol, deepCol, depthMask);

    // Cool sky reflection driven by natural Fresnel curve
    vec3 skyReflect = vec3(0.52, 0.64, 0.72);
    float fresnel = pow(max(1.0 - max(dot(viewDir, normal), 0.0), 0.0001), 3.4);
    vec3 col = mix(waterBase, skyReflect, clamp(fresnel * 0.78 + 0.1, 0.0, 0.85));

    // Restrained crisp sunlight glints along wave crests
    float spec = pow(max(dot(normal, halfVec), 0.0001), 110.0);
    col += vec3(0.98, 0.93, 0.84) * spec * 1.1;

    // Subtle organic whitewater eddy streaks along shallow rocky banks and narrow rapids
    float bankNoise = vnoise(vWorldPos.xz * 0.26 + vec2(0.0, -uTime * 0.7));
    float rapidFoam = smoothstep(0.58, 0.92, bankDist + bankNoise * 0.22) * smoothstep(0.32, 0.72, bankNoise);
    col = mix(col, vec3(0.75, 0.82, 0.85), rapidFoam * 0.34);

    // Feathered shoreline edge blending into wet pebble banks
    float edgeAlpha = 1.0 - smoothstep(0.76, 1.0, bankDist + (bankNoise - 0.5) * 0.12);
    gl_FragColor = vec4(col, (0.72 + depthMask * 0.2) * edgeAlpha);
    #include <fog_fragment>
  }
`;

/**
 * Organic glacial river ribbon with natural width variations matching carved
 * gorge pools and narrow rocky chutes.
 */
export function ValleyRiver() {
  const matRef = useRef();

  const geometry = useMemo(() => {
    const lengthSegments = 188;
    const widthSegments = 10;
    const zStart = 395;
    const zEnd = -325;

    const positions = [];
    const uvs = [];
    const indices = [];

    for (let i = 0; i <= lengthSegments; i++) {
      const v = i / lengthSegments;
      const z = zStart + (zEnd - zStart) * v;
      const cx = getValleyCenterX(z);
      const halfWidth = getRiverHalfWidth(z) + 1.8; // Slight tuck under wet shore slopes
      const y = getRiverElevation(z);

      for (let j = 0; j <= widthSegments; j++) {
        const u = j / widthSegments;
        const x = cx + (u - 0.5) * 2 * halfWidth;
        positions.push(x, y, z);
        uvs.push(u, v * 14);
      }
    }

    const stride = widthSegments + 1;
    for (let i = 0; i < lengthSegments; i++) {
      for (let j = 0; j < widthSegments; j++) {
        const a = i * stride + j;
        const b = a + 1;
        const c = (i + 1) * stride + j;
        const d = c + 1;
        indices.push(a, b, c, b, d, c);
      }
    }

    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
    geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
    geo.setIndex(indices);
    geo.computeVertexNormals();
    return geo;
  }, []);

  const uniforms = useMemo(
    () =>
      THREE.UniformsUtils.merge([
        THREE.UniformsLib.fog,
        {
          uTime: { value: 0 },
          uSunDir: { value: SUN_DIRECTION.clone().normalize() },
        },
      ]),
    []
  );

  useFrame((_, delta) => {
    if (matRef.current) {
      matRef.current.uniforms.uTime.value += Math.min(delta, 0.05);
    }
  });

  useEffect(() => {
    return () => {
      geometry.dispose();
    };
  }, [geometry]);

  return (
    <mesh name="valley-river" geometry={geometry} receiveShadow={false}>
      <shaderMaterial
        ref={matRef}
        vertexShader={vertexShader}
        fragmentShader={fragmentShader}
        uniforms={uniforms}
        transparent
        fog
        depthWrite={false}
      />
    </mesh>
  );
}
