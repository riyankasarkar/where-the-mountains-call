import React, { useEffect, useMemo, useRef } from 'react';
import * as THREE from 'three';
import { useFrame } from '@react-three/fiber';
import { SUN_DIRECTION } from '../lighting/MountainLighting';
import { getDownstreamRiverY, getGorgeRiverX, POOL_CENTER_Z, POOL_LEVEL_Y } from './nuranangGeography';

const riverVert = /* glsl */ `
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

const riverFrag = /* glsl */ `
  uniform float uTime;
  uniform vec3 uSunDir;
  varying vec2 vUv;
  varying vec3 vWorldPos;
  #include <fog_pars_fragment>

  float rh(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
  float rn(vec2 p) {
    vec2 i = floor(p); vec2 f = fract(p); f = f*f*(3.0-2.0*f);
    return mix(mix(rh(i), rh(i+vec2(1,0)), f.x), mix(rh(i+vec2(0,1)), rh(i+vec2(1,1)), f.x), f.y);
  }

  void main() {
    float bankDist = abs(vUv.x - 0.5) * 2.0;
    float flow = rn(vec2(vWorldPos.x * 0.24, vWorldPos.z * 0.18 - uTime * 1.65));
    float ripple = rn(vec2(vWorldPos.x * 0.55, vWorldPos.z * 0.45 - uTime * 2.4));

    vec3 deepCol = vec3(0.09, 0.22, 0.26);
    vec3 shallowCol = vec3(0.21, 0.33, 0.33);
    vec3 col = mix(deepCol, shallowCol, bankDist);

    // Fresnel sky sheen
    vec3 viewDir = normalize(cameraPosition - vWorldPos);
    vec3 norm = normalize(vec3((flow - 0.5) * 0.35, 1.0, (ripple - 0.5) * 0.35));
    float fresnel = pow(max(1.0 - max(dot(viewDir, norm), 0.0), 0.0001), 3.0);
    col = mix(col, vec3(0.55, 0.68, 0.76), fresnel * 0.62);

    // Crisp sunlit whitewater rapids near boulders & outlet
    float rapids = smoothstep(0.58, 0.9, flow * 0.65 + ripple * 0.35) * (0.4 + 0.6 * (1.0 - smoothstep(0.0, 65.0, vWorldPos.z)));
    col = mix(col, vec3(0.84, 0.9, 0.93), rapids * 0.55);

    float bankAlpha = 1.0 - smoothstep(0.75, 1.0, bankDist);
    gl_FragColor = vec4(col, 0.9 * bankAlpha);
    #include <fog_fragment>
  }
`;

/**
 * Downstream Nuranang River flowing away from the plunge pool through the gorge
 * toward the Tawang River, plus a subtle authentic small Jang Hydel facility
 * resting on the rocky eastern terrace near the base.
 */
export function GorgeRiver() {
  const matRef = useRef();

  const { riverGeo, uniforms } = useMemo(() => {
    const segs = 120;
    const zStart = POOL_CENTER_Z + 6;
    const zEnd = 365;
    const pos = [];
    const uv = [];
    const idx = [];

    for (let i = 0; i <= segs; i++) {
      const t = i / segs;
      const z = zStart + t * (zEnd - zStart);
      const cx = getGorgeRiverX(z);
      const y = getDownstreamRiverY(z);
      const hw = 13.5 + Math.sin(z * 0.025) * 3.2 + t * 5.0;
      pos.push(cx - hw, y, z);
      pos.push(cx + hw, y, z);
      uv.push(0, t * 14);
      uv.push(1, t * 14);
      if (i < segs) {
        const a = i * 2;
        idx.push(a, a + 2, a + 1, a + 1, a + 2, a + 3);
      }
    }

    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
    geo.setIndex(idx);
    geo.computeVertexNormals();

    const uni = THREE.UniformsUtils.merge([
      THREE.UniformsLib.fog,
      {
        uTime: { value: 0 },
        uSunDir: { value: SUN_DIRECTION.clone().normalize() },
      },
    ]);
    return { riverGeo: geo, uniforms: uni };
  }, []);

  useFrame((_, delta) => {
    if (matRef.current) matRef.current.uniforms.uTime.value += Math.min(delta, 0.05);
  });

  useEffect(() => {
    return () => {
      riverGeo.dispose();
    };
  }, [riverGeo]);

  return (
    <group name="nuranang-downstream-river-and-hydel">
      <mesh geometry={riverGeo}>
        <shaderMaterial
          ref={matRef}
          vertexShader={riverVert}
          fragmentShader={riverFrag}
          uniforms={uniforms}
          transparent
          depthWrite={false}
          fog
        />
      </mesh>

      {/* Subtle authentic small Jang Hydel Plant perched on eastern rocky terrace near base */}
      <group name="jang-hydel-facility" position={[36, POOL_LEVEL_Y + 3.1, 46]} rotation={[0, -0.45, 0]}>
        <mesh position={[0, 1.0, 0]} castShadow receiveShadow>
          <boxGeometry args={[12.5, 2.0, 8.2]} />
          <meshStandardMaterial color="#6e716d" roughness={0.92} />
        </mesh>
        <mesh position={[0, 3.6, 0]} castShadow receiveShadow>
          <boxGeometry args={[10.8, 3.6, 6.8]} />
          <meshStandardMaterial color="#c9c6bc" roughness={0.88} />
        </mesh>
        {/* Pitched corrugated blue-slate roof */}
        <mesh position={[0, 5.75, 0]} castShadow>
          <boxGeometry args={[11.8, 0.7, 7.8]} />
          <meshStandardMaterial color="#3c5263" roughness={0.62} metalness={0.3} />
        </mesh>
        {/* Dark steel penstock pipe angled along eastern rock slope */}
        <mesh position={[-3.2, 8.2, -11.5]} rotation={[0.58, 0, -0.18]} castShadow>
          <cylinderGeometry args={[0.58, 0.65, 24, 10]} />
          <meshStandardMaterial color="#2f363a" roughness={0.5} metalness={0.65} />
        </mesh>
      </group>
    </group>
  );
}
