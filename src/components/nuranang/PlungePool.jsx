import React, { useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import { SUN_DIRECTION } from '../lighting/MountainLighting';
import { POOL_CENTER_Z, POOL_LEVEL_Y } from './nuranangGeography';
import { createBaseUniforms, poolFragmentShader, poolVertexShader } from './WaterfallShader';

/**
 * Churning rocky plunge pool seated right underneath the 100 m waterfall drop
 * with radial impact ripples, white boil foam, cool sky reflections & feathered shores.
 */
export function PlungePool() {
  const matRef = useRef();
  const uniforms = useMemo(() => createBaseUniforms(SUN_DIRECTION), []);

  useFrame((_, delta) => {
    if (matRef.current) matRef.current.uniforms.uTime.value += Math.min(delta, 0.05);
  });

  return (
    <mesh
      name="nuranang-plunge-pool"
      position={[0, POOL_LEVEL_Y, POOL_CENTER_Z]}
      rotation={[-Math.PI / 2, 0, 0]}
      scale={[1.28, 0.92, 1]}
    >
      <circleGeometry args={[46, 52]} />
      <shaderMaterial
        ref={matRef}
        vertexShader={poolVertexShader}
        fragmentShader={poolFragmentShader}
        uniforms={uniforms}
        transparent
        depthWrite={false}
        fog
      />
    </mesh>
  );
}
