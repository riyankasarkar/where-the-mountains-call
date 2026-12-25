import React, { useMemo, useRef } from 'react';
import * as THREE from 'three';
import { useFrame } from '@react-three/fiber';
import { smoothstep } from '../../utils/math';

const shaftVert = /* glsl */ `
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

// Feathered volumetric crepuscular beam — zero hard geometric edges at silhouette or ends!
const shaftFrag = /* glsl */ `
  uniform float uOpacity;
  uniform vec3 uColor;
  varying vec2 vUv;
  varying vec3 vNormalView;
  varying vec3 vViewDir;
  void main() {
    float edgeFade = pow(max(abs(dot(vNormalView, vViewDir)), 0.0001), 2.6);
    float vertFade = smoothstep(0.0, 0.34, vUv.y) * smoothstep(1.0, 0.58, vUv.y);
    float alpha = uOpacity * edgeFade * vertFade;
    if (alpha < 0.001) discard;
    gl_FragColor = vec4(uColor, alpha);
  }
`;

/**
 * Soft feathered atmospheric crepuscular sun-shaft veil breaking through high clouds
 * strictly during the opening valley vista (globalP: 0.00 -> 0.085).
 */
export function OpeningSunShafts({ globalProgressRef }) {
  const matRefs = useRef([]);

  const shafts = useMemo(
    () => [
      { pos: [145, 225, -45], rot: [0.18, 0.24, 0.56], radius: 135, height: 420, baseOp: 0.068 },
      { pos: [40, 215, 35], rot: [0.12, 0.16, 0.52], radius: 115, height: 390, baseOp: 0.052 },
      { pos: [235, 240, -140], rot: [0.22, 0.28, 0.58], radius: 155, height: 440, baseOp: 0.044 },
    ],
    []
  );

  const uniformsList = useMemo(
    () =>
      shafts.map((s) => ({
        uOpacity: { value: s.baseOp },
        uColor: { value: new THREE.Color('#fff0cf') },
      })),
    [shafts]
  );

  useFrame(() => {
    const fade = 1 - smoothstep(0.025, 0.085, globalProgressRef.current);
    matRefs.current.forEach((mat, i) => {
      if (!mat) return;
      mat.uniforms.uOpacity.value = shafts[i].baseOp * fade;
      mat.visible = fade > 0.005;
    });
  });

  return (
    <group name="opening-sun-shafts">
      {shafts.map((s, i) => (
        <mesh key={i} position={s.pos} rotation={s.rot} frustumCulled={false}>
          <coneGeometry args={[s.radius, s.height, 28, 1, true]} />
          <shaderMaterial
            ref={(el) => {
              matRefs.current[i] = el;
            }}
            vertexShader={shaftVert}
            fragmentShader={shaftFrag}
            uniforms={uniformsList[i]}
            transparent
            depthWrite={false}
            side={THREE.DoubleSide}
            blending={THREE.AdditiveBlending}
            fog={false}
          />
        </mesh>
      ))}
    </group>
  );
}
