import React, { useEffect, useMemo, useRef } from 'react';
import * as THREE from 'three';
import { useFrame } from '@react-three/fiber';
import { createRng } from '../../utils/math';
import { getValleyCenterX, WATER_LEVEL } from '../../terrain/elevation';

/**
 * Subtle living atmospheric details:
 * - Sunlit mist/pollen motes drifting gently through the mid-valley air
 * - Small distant flock of gliding Himalayan birds/eagles soaring high in thermals
 */
export function AmbientDetails() {
  const motesRef = useRef();
  const birdsRef = useRef();

  const { moteGeo, birdSpecs } = useMemo(() => {
    const rng = createRng(31415);
    const count = 220;
    const positions = new Float32Array(count * 3);

    for (let i = 0; i < count; i++) {
      const z = -220 + rng() * 480;
      const vx = getValleyCenterX(z);
      positions[i * 3] = vx + (rng() - 0.5) * 260;
      positions[i * 3 + 1] = WATER_LEVEL + 18 + rng() * 125;
      positions[i * 3 + 2] = z;
    }

    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));

    const birds = Array.from({ length: 7 }, (_, i) => ({
      id: i,
      centerX: getValleyCenterX(-40 - i * 18) + (rng() - 0.5) * 65,
      centerZ: -15 - i * 28,
      height: 102 + rng() * 42,
      radius: 28 + rng() * 34,
      speed: 0.14 + rng() * 0.08,
      phase: rng() * Math.PI * 2,
      flapSpeed: 3.4 + rng() * 1.4,
      scale: 0.9 + rng() * 0.45,
    }));

    return { moteGeo: geo, birdSpecs: birds };
  }, []);

  useFrame((state) => {
    const t = state.clock.elapsedTime;
    if (motesRef.current) {
      motesRef.current.position.x = Math.sin(t * 0.09) * 8;
      motesRef.current.position.y = Math.cos(t * 0.07) * 3.5;
    }

    if (birdsRef.current) {
      birdsRef.current.children.forEach((bird, i) => {
        const b = birdSpecs[i];
        const angle = t * b.speed + b.phase;
        const x = b.centerX + Math.cos(angle) * b.radius;
        const z = b.centerZ + Math.sin(angle) * b.radius * 0.72;
        const y = b.height + Math.sin(t * 0.55 + b.phase) * 3.2;

        bird.position.set(x, y, z);
        bird.rotation.y = -angle;
        bird.rotation.z = 0.14;

        // Gentle soaring wing motion
        const flap = Math.sin(t * b.flapSpeed + b.phase) * 0.24;
        const leftWing = bird.children[0];
        const rightWing = bird.children[1];
        if (leftWing && rightWing) {
          leftWing.rotation.z = flap;
          rightWing.rotation.z = -flap;
        }
      });
    }
  });

  useEffect(() => {
    return () => {
      moteGeo.dispose();
    };
  }, [moteGeo]);

  return (
    <group name="ambient-details">
      <points ref={motesRef} geometry={moteGeo}>
        <pointsMaterial
          color="#f4ebd8"
          size={1.05}
          sizeAttenuation
          transparent
          opacity={0.32}
          depthWrite={false}
        />
      </points>

      <group ref={birdsRef}>
        {birdSpecs.map((b) => (
          <group key={b.id} scale={[b.scale, b.scale, b.scale]}>
            <mesh position={[-0.75, 0, 0]} rotation={[-Math.PI / 2, 0, 0]}>
              <planeGeometry args={[1.6, 0.34]} />
              <meshBasicMaterial color="#1a2224" side={THREE.DoubleSide} />
            </mesh>
            <mesh position={[0.75, 0, 0]} rotation={[-Math.PI / 2, 0, 0]}>
              <planeGeometry args={[1.6, 0.34]} />
              <meshBasicMaterial color="#1a2224" side={THREE.DoubleSide} />
            </mesh>
          </group>
        ))}
      </group>
    </group>
  );
}
