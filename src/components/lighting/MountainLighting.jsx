import React, { useMemo, useRef } from 'react';
import * as THREE from 'three';
import { useFrame } from '@react-three/fiber';

export const SUN_DIRECTION = new THREE.Vector3(290, 210, -210);

/**
 * Natural bright clear-daylight Eastern Himalayan lighting rig:
 * - Tracks camera focus smoothly across the full 9 km continuous corridor so
 *   sunlight & crisp shadows remain consistent at every single destination.
 */
export function MountainLighting({ shadowMapSize = 2048 }) {
  const shadowCameraBounds = useMemo(() => 520, []);
  const keyLightRef = useRef();
  const fillLightRef = useRef();
  const targetObj = useMemo(() => new THREE.Object3D(), []);
  const lastSnap = useRef({ x: 0, z: 0 });

  useFrame((state) => {
    const cam = state.camera.position;
    // Quantize shadow anchor to 24m grid to eliminate shadow edge shimmering while flying
    const sx = Math.round(cam.x / 24) * 24;
    const sz = Math.round(cam.z / 24) * 24;
    if (sx !== lastSnap.current.x || sz !== lastSnap.current.z) {
      lastSnap.current.x = sx;
      lastSnap.current.z = sz;
      targetObj.position.set(sx, 60, sz);
      targetObj.updateMatrixWorld();
      if (keyLightRef.current) {
        keyLightRef.current.position.set(
          sx + SUN_DIRECTION.x,
          SUN_DIRECTION.y + 60,
          sz + SUN_DIRECTION.z
        );
      }
      if (fillLightRef.current) {
        fillLightRef.current.position.set(sx - 280, 145, sz + 290);
      }
    }
  });

  return (
    <>
      <primitive object={targetObj} />
      <ambientLight intensity={0.34} color="#d6e4f0" />

      <hemisphereLight
        args={['#c6dcf0', '#445447', 1.24]}
        position={[0, 320, 0]}
      />

      <directionalLight
        ref={keyLightRef}
        target={targetObj}
        position={[SUN_DIRECTION.x, SUN_DIRECTION.y + 60, SUN_DIRECTION.z]}
        intensity={2.85}
        color="#fff3e0"
        castShadow
        shadow-mapSize={[shadowMapSize, shadowMapSize]}
        shadow-camera-left={-shadowCameraBounds}
        shadow-camera-right={shadowCameraBounds}
        shadow-camera-top={shadowCameraBounds}
        shadow-camera-bottom={-shadowCameraBounds}
        shadow-camera-near={40}
        shadow-camera-far={1200}
        shadow-bias={-0.00028}
        shadow-normalBias={0.6}
      />

      {/* Cool blue atmospheric bounce filling shaded gorge cliffs cleanly */}
      <directionalLight
        ref={fillLightRef}
        target={targetObj}
        position={[-280, 145, 290]}
        intensity={0.78}
        color="#9db9cf"
      />
    </>
  );
}
