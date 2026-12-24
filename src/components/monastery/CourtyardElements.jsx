import React, { useMemo, useRef } from 'react';
import * as THREE from 'three';
import { useFrame } from '@react-three/fiber';
import { createCloudTexture } from '../../terrain/textures';
import { getMonasteryTerrainHeight, MONASTERY_Y } from './monasteryTerrainData';

/**
 * Central paved Cham dance courtyard, winding stone approach pathway up the spur,
 * whitewashed Buddhist chorten (stupa), and gently curling juniper incense smoke.
 */
export function CourtyardElements({ materials }) {
  const smokeGroupRef = useRef();
  const smokeTex = useMemo(() => createCloudTexture(128, 'wisp'), []);

  // Build stepped flagstone pathway curving down the southern ridge approach
  const pathSteps = useMemo(() => {
    const items = [];
    for (let i = 0; i < 22; i++) {
      const z = 40.5 + i * 3.1;
      const x = Math.sin(Math.min((z - 42) * 0.022, 1.4)) * 12;
      const groundY = getMonasteryTerrainHeight(x, z) - MONASTERY_Y;
      items.push({ x, y: groundY + 0.14, z, width: 7.4 + (i % 2) * 0.5 });
    }
    return items;
  }, []);

  useFrame((state) => {
    const t = state.clock.elapsedTime;
    if (!smokeGroupRef.current) return;
    smokeGroupRef.current.children.forEach((sprite, i) => {
      const cycle = ((t * 0.22 + i * 0.24) % 1);
      sprite.position.y = 2.6 + cycle * 9.5;
      sprite.position.x = Math.sin(t * 0.45 + i * 1.1) * (0.4 + cycle * 2.4) + cycle * 1.8;
      sprite.position.z = Math.cos(t * 0.35 + i) * 0.45;
      const s = 1.1 + cycle * 3.2;
      sprite.scale.set(s, s * 0.85, 1);
      sprite.material.opacity = Math.sin(cycle * Math.PI) * 0.24;
    });
  });

  return (
    <group name="courtyard-and-approach">
      {/* Main stone-slabbed central plaza courtyard */}
      <mesh position={[0, 0.12, 5.5]} receiveShadow>
        <boxGeometry args={[82.5, 0.28, 70.5]} />
        <primitive object={materials.courtyardPaving} attach="material" />
      </mesh>

      {/* Subtle slightly darker ceremonial center stone frame */}
      <mesh position={[0, 0.28, 12.0]} receiveShadow>
        <boxGeometry args={[24.0, 0.08, 22.0]} />
        <primitive object={materials.stoneBase} attach="material" />
      </mesh>

      {/* Traditional whitewashed Buddhist Chorten (Stupa) overlooking the south-west ridge */}
      <group position={[-12.5, 0.25, 24.5]}>
        <mesh position={[0, 0.8, 0]} castShadow receiveShadow>
          <boxGeometry args={[5.2, 1.6, 5.2]} />
          <primitive object={materials.whitewash} attach="material" />
        </mesh>
        <mesh position={[0, 1.85, 0]} castShadow receiveShadow>
          <boxGeometry args={[4.1, 0.75, 4.1]} />
          <primitive object={materials.whitewash} attach="material" />
        </mesh>
        <mesh position={[0, 3.15, 0]} castShadow receiveShadow>
          <cylinderGeometry args={[1.35, 1.65, 2.0, 16]} />
          <primitive object={materials.whitewash} attach="material" />
        </mesh>
        <mesh position={[0, 4.35, 0]} castShadow>
          <boxGeometry args={[1.4, 0.7, 1.4]} />
          <primitive object={materials.ochreWall} attach="material" />
        </mesh>
        <mesh position={[0, 5.85, 0]} castShadow>
          <coneGeometry args={[0.62, 2.5, 14]} />
          <primitive object={materials.gildedBronze} attach="material" />
        </mesh>
        <mesh position={[0, 7.32, 0]}>
          <sphereGeometry args={[0.24, 10, 10]} />
          <primitive object={materials.gildedBronze} attach="material" />
        </mesh>
      </group>

      {/* Tall white *darchog* vertical prayer-flag masts standing in the courtyard corners */}
      {[-15.5, 15.5].map((fx, idx) => (
        <group key={idx} position={[fx, 0.25, 1.5]}>
          <mesh position={[0, 7.2, 0]} castShadow>
            <cylinderGeometry args={[0.09, 0.16, 14.4, 8]} />
            <primitive object={materials.darkTimber} attach="material" />
          </mesh>
          <mesh position={[0, 14.6, 0]}>
            <coneGeometry args={[0.18, 0.65, 8]} />
            <primitive object={materials.gildedBronze} attach="material" />
          </mesh>
          <mesh position={[0.92, 9.4, 0]}>
            <boxGeometry args={[1.7, 8.8, 0.06]} />
            <meshStandardMaterial color={idx === 0 ? '#e6e3da' : '#c99b34'} roughness={0.92} side={THREE.DoubleSide} />
          </mesh>
        </group>
      ))}

      {/* Traditional juniper incense kiln (*sang bum*) releasing gentle curling smoke */}
      <group position={[11.2, 0.25, 21.5]}>
        <mesh position={[0, 0.95, 0]} castShadow receiveShadow>
          <boxGeometry args={[2.5, 1.9, 2.5]} />
          <primitive object={materials.whitewash} attach="material" />
        </mesh>
        <mesh position={[0, 2.05, 0]} castShadow>
          <boxGeometry args={[2.9, 0.35, 2.9]} />
          <primitive object={materials.penmaFrieze} attach="material" />
        </mesh>
        <group ref={smokeGroupRef}>
          {[0, 1, 2, 3, 4].map((i) => (
            <sprite key={i} position={[0, 2.8 + i * 1.4, 0]}>
              <spriteMaterial
                map={smokeTex}
                color="#e5eaec"
                transparent
                opacity={0.18}
                depthWrite={false}
              />
            </sprite>
          ))}
        </group>
      </group>

      {/* Stepped stone-flagged approach pathway climbing the southern spur to the Kakaling */}
      {pathSteps.map((s, idx) => (
        <mesh key={idx} position={[s.x, s.y, s.z]} receiveShadow>
          <boxGeometry args={[s.width, 0.45, 2.9]} />
          <primitive object={materials.courtyardPaving} attach="material" />
        </mesh>
      ))}
    </group>
  );
}
