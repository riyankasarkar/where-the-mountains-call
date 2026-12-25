import React, { useEffect, useMemo, useRef } from 'react';
import * as THREE from 'three';
import { useFrame } from '@react-three/fiber';
import { createRng } from '../../utils/math';
import { createMistTexture } from '../../terrain/textures';
import { POOL_CENTER_Z, POOL_LEVEL_Y } from './nuranangGeography';

const gorgeRayVert = /* glsl */ `
  varying vec2 vUv;
  varying vec3 vNormalView;
  varying vec3 vViewDir;
  void main() {
    vUv = uv;
    vec4 mvPos = modelViewMatrix * vec4(position, 1.0);
    vNormalView = normalize(normalMatrix * normal);
    vViewDir = normalize(-mvPos.xyz);
    gl_Position = projectionMatrix * mvPos;
  }
`;

// Feathered diagonal sunlight glow inside gorge spray (eliminates hard cone edges)
const gorgeRayFrag = /* glsl */ `
  varying vec2 vUv;
  varying vec3 vNormalView;
  varying vec3 vViewDir;
  void main() {
    float edgeFade = pow(max(abs(dot(vNormalView, vViewDir)), 0.0001), 2.8);
    float vertFade = smoothstep(0.0, 0.36, vUv.y) * smoothstep(1.0, 0.56, vUv.y);
    float alpha = 0.072 * edgeFade * vertFade;
    if (alpha < 0.001) discard;
    gl_FragColor = vec4(1.0, 0.955, 0.855, alpha);
  }
`;

const rainbowVert = /* glsl */ `
  varying vec2 vUv;
  void main() {
    vUv = uv;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`;

/**
 * Physically inspired soft optical rainbow arc shader:
 * Smooth continuous spectral gradient (violet inner -> red outer),
 * soft Gaussian edge falloff, delicate transparency, zero cartoon rings!
 */
const rainbowFrag = /* glsl */ `
  uniform float uTime;
  varying vec2 vUv;

  void main() {
    // Centered polar arc coordinate mapped from uv (0..1)
    vec2 p = (vUv - vec2(0.5, 0.0)) * vec2(2.0, 1.0);
    float r = length(p);
    // Primary spectral arc (violet inner -> red outer)
    float band = (r - 0.56) / 0.24;
    // Faint outer secondary atmospheric bow (reversed red inner -> violet outer)
    float band2 = (r - 0.85) / 0.14;

    if (p.y < 0.0) discard;

    vec3 col = vec3(0.0);
    float alpha = 0.0;
    float legFade = smoothstep(0.0, 0.28, p.y);
    float shimmer = 0.88 + 0.12 * sin(uTime * 0.7 + p.x * 3.0);

    if (band >= 0.0 && band <= 1.0) {
      vec3 c = mix(vec3(0.45, 0.35, 0.85), vec3(0.24, 0.58, 0.92), smoothstep(0.0, 0.22, band));
      c = mix(c, vec3(0.26, 0.78, 0.54), smoothstep(0.22, 0.44, band));
      c = mix(c, vec3(0.92, 0.86, 0.28), smoothstep(0.44, 0.66, band));
      c = mix(c, vec3(0.96, 0.58, 0.24), smoothstep(0.66, 0.84, band));
      c = mix(c, vec3(0.88, 0.26, 0.26), smoothstep(0.84, 1.0, band));
      float env = pow(max(sin(band * 3.14159), 0.0001), 1.35);
      col += c * env;
      alpha += env * 0.32;
    }

    if (band2 >= 0.0 && band2 <= 1.0) {
      vec3 c2 = mix(vec3(0.88, 0.3, 0.28), vec3(0.92, 0.84, 0.34), smoothstep(0.0, 0.35, band2));
      c2 = mix(c2, vec3(0.28, 0.74, 0.56), smoothstep(0.35, 0.68, band2));
      c2 = mix(c2, vec3(0.4, 0.46, 0.86), smoothstep(0.68, 1.0, band2));
      float env2 = pow(max(sin(band2 * 3.14159), 0.0001), 1.5);
      col += c2 * env2 * 0.35;
      alpha += env2 * 0.085;
    }

    if (alpha < 0.004) discard;
    gl_FragColor = vec4(col, alpha * legFade * shimmer);
  }
`;

/**
 * Rich Nuranang waterfall atmosphere:
 * - Broad billowing mist plumes across the 68m impact apron
 * - Fine swirling water spray particles
 * - Subtle diagonal sunlit rays slanting into the gorge
 * - Realistic soft spectral RAINBOW arc shimmering across the sunlit base mist
 */
export function WaterfallMist({ sprayCount = 340 }) {
  const mistGroupRef = useRef();
  const sprayRef = useRef();
  const rainbowMatRef = useRef();
  const mistTex = useMemo(() => createMistTexture(256), []);

  const { plumes, sprayGeo, rainbowUniforms } = useMemo(() => {
    const rng = createRng(82144);
    const items = [];
    for (let i = 0; i < 24; i++) {
      items.push({
        id: `plume-${i}`,
        baseX: (rng() - 0.5) * 64,
        baseZ: POOL_CENTER_Z - 6 + rng() * 26,
        phase: rng(),
        speed: 0.13 + rng() * 0.12,
        scaleBase: 22 + rng() * 24,
        driftX: (rng() - 0.5) * 16,
      });
    }

    const sCount = sprayCount;
    const sPos = new Float32Array(sCount * 3);
    for (let i = 0; i < sCount; i++) {
      const a = rng() * Math.PI * 2;
      const r = 6 + rng() * 40;
      sPos[i * 3] = Math.cos(a) * r * 1.15;
      sPos[i * 3 + 1] = POOL_LEVEL_Y + 1 + rng() * 30;
      sPos[i * 3 + 2] = POOL_CENTER_Z - 4 + Math.sin(a) * r * 0.65;
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(sPos, 3));

    return {
      plumes: items,
      sprayGeo: geo,
      rainbowUniforms: { uTime: { value: 0 } },
    };
  }, [sprayCount]);

  useFrame((state, delta) => {
    const t = state.clock.elapsedTime;
    if (mistGroupRef.current) {
      mistGroupRef.current.children.forEach((sprite, i) => {
        const p = plumes[i];
        if (!p) return;
        const cycle = (p.phase + t * p.speed) % 1.0;
        sprite.position.set(
          p.baseX + Math.sin(t * 0.25 + i) * 4 + cycle * p.driftX,
          POOL_LEVEL_Y + 4 + cycle * 36,
          p.baseZ + cycle * 16
        );
        const s = p.scaleBase * (0.78 + cycle * 0.88);
        sprite.scale.set(s * 1.45, s * 0.9, 1);
        sprite.material.opacity = Math.sin(cycle * Math.PI) * 0.24;
      });
    }
    if (sprayRef.current) {
      sprayRef.current.rotation.y = Math.sin(t * 0.14) * 0.1;
      sprayRef.current.position.y = Math.sin(t * 0.45) * 1.1;
    }
    if (rainbowMatRef.current) {
      rainbowMatRef.current.uniforms.uTime.value += Math.min(delta, 0.05);
    }
  });

  useEffect(() => {
    return () => {
      mistTex.dispose();
      sprayGeo.dispose();
    };
  }, [mistTex, sprayGeo]);

  return (
    <group name="nuranang-waterfall-mist">
      <group ref={mistGroupRef}>
        {plumes.map((p) => (
          <sprite key={p.id}>
            <spriteMaterial map={mistTex} color="#e2ecf1" transparent opacity={0.2} depthWrite={false} fog />
          </sprite>
        ))}
      </group>

      <points ref={sprayRef} geometry={sprayGeo}>
        <pointsMaterial
          map={mistTex}
          color="#f0f6f9"
          size={2.1}
          sizeAttenuation
          transparent
          opacity={0.46}
          depthWrite={false}
        />
      </points>

      {/* Soft feathered volumetric sunlight beam slanting into spray (no hard polygon edge) */}
      <group position={[24, POOL_LEVEL_Y + 46, POOL_CENTER_Z + 14]} rotation={[0.16, 0.24, 0.54]}>
        <mesh>
          <coneGeometry args={[34, 108, 28, 1, true]} />
          <shaderMaterial
            vertexShader={gorgeRayVert}
            fragmentShader={gorgeRayFrag}
            transparent
            depthWrite={false}
            side={THREE.DoubleSide}
            blending={THREE.AdditiveBlending}
          />
        </mesh>
      </group>

      {/* Soft optical spectral RAINBOW arc shimmering across the sunlit base mist */}
      <mesh position={[-6, POOL_LEVEL_Y + 18, POOL_CENTER_Z + 19]} rotation={[0.04, 0.18, 0]}>
        <planeGeometry args={[76, 38]} />
        <shaderMaterial
          ref={rainbowMatRef}
          vertexShader={rainbowVert}
          fragmentShader={rainbowFrag}
          uniforms={rainbowUniforms}
          transparent
          depthWrite={false}
          side={THREE.DoubleSide}
          blending={THREE.AdditiveBlending}
        />
      </mesh>
    </group>
  );
}
