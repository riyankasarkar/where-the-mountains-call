import React, { useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import { BuddhaStatue } from './BuddhaStatue';
import { AttendantStatues } from './AttendantStatues';

/**
 * Full monumental Northern Altar Wall composition inside the Dukhang:
 * - Central ~25-ft gilded Shakyamuni Buddha
 * - Flanking principal disciples Sariputra & Maudgalyayana
 * - Side tiered crimson/gold shrine shelves with cloth-wrapped sacred texts (pecha) & small gilded figures
 * - 7 traditional water offering bowls (ting) + 12 warm brass butter lamps
 * - Decorative silk brocade altar valance & flanking hanging thangkas
 */
export function NorthernAltar({ materials }) {
  const flamesRef = useRef([]);

  useFrame((state) => {
    const t = state.clock.elapsedTime;
    flamesRef.current.forEach((f, i) => {
      if (!f) return;
      const flicker = 0.88 + Math.sin(t * 7.5 + i * 1.9) * 0.1 + Math.cos(t * 11.2 + i) * 0.06;
      f.scale.set(flicker, flicker * 1.15, flicker);
    });
  });

  const offeringBowlXs = [-2.4, -1.6, -0.8, 0, 0.8, 1.6, 2.4];
  const butterLampXs = [-4.4, -3.6, -2.8, -2.0, -1.2, -0.4, 0.4, 1.2, 2.0, 2.8, 3.6, 4.4];

  return (
    <group name="dukhang-northern-altar" position={[0, 0, -6.2]}>
      {/* Elevated stepped sanctuary altar dais across entire northern wall */}
      <mesh position={[0, 0.25, 0.4]} receiveShadow castShadow>
        <boxGeometry args={[17.8, 0.5, 6.2]} />
        <primitive object={materials.crimsonLacquer} attach="material" />
      </mesh>
      <mesh position={[0, 0.54, 0.4]} receiveShadow>
        <boxGeometry args={[17.9, 0.1, 6.3]} />
        <primitive object={materials.antiqueGold} attach="material" />
      </mesh>

      {/* Main focal Buddha statue rising prominently into the 2nd-story gallery */}
      <BuddhaStatue position={[0, 0.58, -0.35]} materials={materials} />

      {/* Symmetrical principal disciples Sariputra & Maudgalyayana */}
      <group position={[0, 0.58, 0.0]}>
        <AttendantStatues materials={materials} />
      </group>

      {/* Flanking multi-tier sacred scripture shelves (pecha racks) & smaller gilded figures */}
      {[-7.2, 7.2].map((sx, sideIdx) => (
        <group key={sx} position={[sx, 0.58, -1.55]}>
          {/* Carved wooden shrine cabinet */}
          <mesh position={[0, 3.1, 0]} castShadow receiveShadow>
            <boxGeometry args={[2.8, 6.2, 1.5]} />
            <primitive object={materials.crimsonLacquer} attach="material" />
          </mesh>
          {[1.4, 2.9, 4.4, 5.8].map((sy, shelfIdx) => (
            <group key={sy} position={[0, sy, 0.78]}>
              <mesh>
                <boxGeometry args={[2.9, 0.14, 0.52]} />
                <primitive object={materials.antiqueGold} attach="material" />
              </mesh>
              {/* Cloth-wrapped traditional pecha scripture volumes & small seated statues */}
              {shelfIdx % 2 === 0
                ? [-0.75, 0.0, 0.75].map((vx, j) => (
                    <mesh key={j} position={[vx, 0.24, -0.15]}>
                      <boxGeometry args={[0.58, 0.28, 0.42]} />
                      <meshStandardMaterial
                        color={(sideIdx + j) % 2 === 0 ? '#c98e26' : '#8d221c'}
                        roughness={0.82}
                      />
                    </mesh>
                  ))
                : [-0.72, 0.72].map((fx, j) => (
                    <group key={j} position={[fx, 0.18, -0.15]}>
                      <mesh position={[0, 0.22, 0]}>
                        <cylinderGeometry args={[0.14, 0.22, 0.42, 10]} />
                        <primitive object={materials.gildedGold} attach="material" />
                      </mesh>
                      <mesh position={[0, 0.54, 0]}>
                        <sphereGeometry args={[0.13, 10, 8]} />
                        <primitive object={materials.gildedGold} attach="material" />
                      </mesh>
                    </group>
                  ))}
            </group>
          ))}
        </group>
      ))}

      {/* Large carved ceremonial front offering table */}
      <group position={[0, 0.58, 2.85]}>
        <mesh position={[0, 0.54, 0]} castShadow receiveShadow>
          <boxGeometry args={[10.4, 1.08, 1.45]} />
          <primitive object={materials.crimsonLacquer} attach="material" />
        </mesh>
        {/* Front silk brocade altar drape */}
        <mesh position={[0, 0.54, 0.74]}>
          <planeGeometry args={[10.2, 0.92]} />
          <primitive object={materials.silkValance} attach="material" />
        </mesh>
        {/* Golden tabletop edge */}
        <mesh position={[0, 1.1, 0]}>
          <boxGeometry args={[10.6, 0.08, 1.56]} />
          <primitive object={materials.antiqueGold} attach="material" />
        </mesh>

        {/* 7 traditional water offering bowls (ting) */}
        {offeringBowlXs.map((bx, i) => (
          <group key={i} position={[bx, 1.16, -0.25]}>
            <mesh>
              <cylinderGeometry args={[0.18, 0.11, 0.16, 14]} />
              <primitive object={materials.brassLamp} attach="material" />
            </mesh>
            <mesh position={[0, 0.06, 0]} rotation={[-Math.PI / 2, 0, 0]}>
              <circleGeometry args={[0.15, 12]} />
              <meshStandardMaterial color="#8fb4c2" roughness={0.1} metalness={0.35} />
            </mesh>
          </group>
        ))}

        {/* 12 gleaming brass butter lamps casting warm amber highlights */}
        {butterLampXs.map((lx, i) => (
          <group key={i} position={[lx, 1.16, 0.34]}>
            <mesh position={[0, 0.12, 0]}>
              <cylinderGeometry args={[0.16, 0.08, 0.24, 12]} />
              <primitive object={materials.brassLamp} attach="material" />
            </mesh>
            <mesh
              ref={(el) => {
                flamesRef.current[i] = el;
              }}
              position={[0, 0.3, 0]}
            >
              <sphereGeometry args={[0.055, 8, 8]} />
              <meshBasicMaterial color="#ffe4a3" />
            </mesh>
          </group>
        ))}
      </group>

      {/* Hanging ceremonial thangkas framing the northern altar flanks */}
      {[-5.25, 5.25].map((tx, i) => (
        <mesh key={i} position={[tx, 7.6, -2.5]}>
          <planeGeometry args={[1.95, 3.85]} />
          <primitive object={i === 0 ? materials.thangkaA : materials.thangkaB} attach="material" />
        </mesh>
      ))}
    </group>
  );
}
