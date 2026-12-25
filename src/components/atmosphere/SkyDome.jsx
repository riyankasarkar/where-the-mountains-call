import React, { useMemo, useRef } from 'react';
import * as THREE from 'three';
import { useFrame } from '@react-three/fiber';
import { SUN_DIRECTION } from '../lighting/MountainLighting';

const vertexShader = /* glsl */ `
  varying vec3 vWorldDir;
  void main() {
    vec4 worldPosition = modelMatrix * vec4(position, 1.0);
    vWorldDir = normalize(worldPosition.xyz);
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`;

const fragmentShader = /* glsl */ `
  uniform vec3 uSunDir;
  uniform float uTime;
  varying vec3 vWorldDir;

  float hash(vec2 p) {
    return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453123);
  }

  float noise(vec2 p) {
    vec2 i = floor(p);
    vec2 f = fract(p);
    f = f * f * (3.0 - 2.0 * f);
    float a = hash(i);
    float b = hash(i + vec2(1.0, 0.0));
    float c = hash(i + vec2(0.0, 1.0));
    float d = hash(i + vec2(1.0, 1.0));
    return mix(mix(a, b, f.x), mix(c, d, f.x), f.y);
  }

  float fbm(vec2 p) {
    float v = 0.0;
    float a = 0.5;
    for (int i = 0; i < 4; i++) {
      v += a * noise(p);
      p *= 2.06;
      a *= 0.5;
    }
    return v;
  }

  void main() {
    vec3 dir = normalize(vWorldDir);
    float elev = clamp(dir.y, 0.0, 1.0);

    // Natural high-altitude Himalayan sky gradient (cool slate-blue zenith to pale grey-blue horizon)
    vec3 zenithColor = vec3(0.16, 0.29, 0.43);
    vec3 midSkyColor = vec3(0.45, 0.57, 0.67);
    vec3 horizonColor = vec3(0.72, 0.78, 0.82);

    vec3 sky = mix(horizonColor, midSkyColor, smoothstep(0.0, 0.3, elev));
    sky = mix(sky, zenithColor, smoothstep(0.18, 0.88, elev));

    // Restrained Rayleigh / Mie atmospheric solar scatter (no excessive orange wash)
    vec3 sunDir = normalize(uSunDir);
    float sunCos = max(dot(dir, sunDir), 0.0001);
    float mieGlow = pow(sunCos, 7.0) * 0.22 + pow(sunCos, 52.0) * 0.32;
    float sunDisc = smoothstep(0.9991, 0.9997, sunCos);

    vec3 naturalSunTint = vec3(1.0, 0.92, 0.78);
    sky += naturalSunTint * mieGlow * (1.0 - elev * 0.32);
    sky += vec3(1.0, 0.97, 0.9) * sunDisc * 1.65;

    // Very gentle warm horizon airlight toward the eastern sun
    float horizonWarmth = exp(-elev * 8.2) * (0.18 + 0.82 * pow(sunCos, 2.2));
    sky = mix(sky, vec3(0.84, 0.82, 0.78), horizonWarmth * 0.32);

    // Delicate drifting high-altitude cirrus veil
    if (dir.y > 0.04) {
      vec2 skyUv = dir.xz / (dir.y + 0.22);
      float cirrus = fbm(skyUv * 1.18 + vec2(uTime * 0.0036, -uTime * 0.0018));
      float cirrusMask = smoothstep(0.47, 0.79, cirrus) * smoothstep(0.05, 0.26, dir.y) * smoothstep(0.92, 0.42, dir.y);
      vec3 cirrusColor = mix(vec3(0.81, 0.85, 0.88), vec3(0.96, 0.93, 0.88), pow(sunCos, 3.0) * 0.55);
      sky = mix(sky, cirrusColor, cirrusMask * 0.28);
    }

    // Soft atmospheric ground fade below horizon
    if (dir.y < 0.0) {
      sky = mix(horizonColor, vec3(0.32, 0.39, 0.42), smoothstep(0.0, -0.35, dir.y));
    }

    gl_FragColor = vec4(sky, 1.0);
  }
`;

export function SkyDome() {
  const meshRef = useRef();
  const matRef = useRef();

  const uniforms = useMemo(
    () => ({
      uSunDir: { value: SUN_DIRECTION.clone().normalize() },
      uTime: { value: 0 },
    }),
    []
  );

  useFrame((state, delta) => {
    if (meshRef.current) {
      meshRef.current.position.copy(state.camera.position);
    }
    if (matRef.current) {
      matRef.current.uniforms.uTime.value += Math.min(delta, 0.05);
    }
  });

  return (
    <mesh ref={meshRef} name="sky-dome" scale={[4800, 4800, 4800]} frustumCulled={false}>
      <sphereGeometry args={[1, 48, 32]} />
      <shaderMaterial
        ref={matRef}
        vertexShader={vertexShader}
        fragmentShader={fragmentShader}
        uniforms={uniforms}
        side={THREE.BackSide}
        depthWrite={false}
        fog={false}
      />
    </mesh>
  );
}
