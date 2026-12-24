import React from 'react';

/**
 * Ground-floor assembly hall seating & traditional ritual instruments:
 * - Ceremonial central woven carpet runner leading toward the northern altar
 * - Symmetrical rows of low carved wooden monk seating platforms with maroon/saffron cushions (seden)
 * - Low painted scriptural reading tables (chogtse) with brass ritual bells (drilbu)
 * - Twin tall lacquered frames suspending circular Tibetan prayer drums (nga)
 */
export function PrayerHallSeating({ materials }) {
  const rowZs = [-0.6, 1.75, 4.1, 6.45];
  const sideXs = [-4.6, 4.6];

  return (
    <group name="prayer-hall-seating-and-drums">
      {/* Central ceremonial red-and-gold woven aisle carpet runner */}
      <mesh position={[0, 0.03, 3.0]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
        <planeGeometry args={[3.4, 11.8]} />
        <primitive object={materials.carpet} attach="material" />
      </mesh>

      {/* Symmetrical rows of monk seating platforms, prayer cushions & low reading tables */}
      {sideXs.map((sx, sideIdx) => (
        <group key={sx}>
          {rowZs.map((rz, rIdx) => (
            <group key={`${sx}-${rIdx}`} position={[sx, 0, rz]}>
              {/* Long low padded seating platform base */}
              <mesh position={[0, 0.16, 0]} castShadow receiveShadow>
                <boxGeometry args={[4.4, 0.32, 1.15]} />
                <primitive object={materials.darkCedar} attach="material" />
              </mesh>
              {/* Individual maroon & saffron woven prayer cushions (seden) */}
              {[-1.35, 0, 1.35].map((cx, cIdx) => (
                <mesh key={cIdx} position={[cx, 0.38, 0]} castShadow receiveShadow>
                  <boxGeometry args={[1.18, 0.14, 0.96]} />
                  <meshStandardMaterial
                    color={(rIdx + cIdx + sideIdx) % 3 === 0 ? '#b98324' : '#731e19'}
                    roughness={0.92}
                  />
                </mesh>
              ))}
              {/* Low painted scriptural reading table (chogtse) in front of row */}
              <mesh position={[0, 0.44, -0.82]} castShadow receiveShadow>
                <boxGeometry args={[3.9, 0.12, 0.48]} />
                <primitive object={materials.crimsonLacquer} attach="material" />
              </mesh>
              <mesh position={[0, 0.2, -0.82]}>
                <boxGeometry args={[3.7, 0.38, 0.38]} />
                <primitive object={materials.antiqueGold} attach="material" />
              </mesh>
              {/* Small brass ritual bell (drilbu) resting on inner table */}
              {rIdx === 0 && (
                <mesh position={[sideIdx === 0 ? 1.45 : -1.45, 0.56, -0.82]}>
                  <coneGeometry args={[0.1, 0.18, 10]} />
                  <primitive object={materials.brassLamp} attach="material" />
                </mesh>
              )}
            </group>
          ))}
        </group>
      ))}

      {/* Twin tall lacquered stands suspending traditional ritual prayer drums (nga) */}
      {[-6.8, 6.8].map((dx, i) => (
        <group key={dx} position={[dx, 0, -1.6]} rotation={[0, i === 0 ? 0.32 : -0.32, 0]}>
          {/* Stepped painted pedestal base */}
          <mesh position={[0, 0.22, 0]} castShadow receiveShadow>
            <boxGeometry args={[1.1, 0.44, 0.9]} />
            <primitive object={materials.crimsonLacquer} attach="material" />
          </mesh>
          {/* Tall supporting curved pillar */}
          <mesh position={[0, 1.38, 0]} castShadow>
            <cylinderGeometry args={[0.075, 0.095, 2.0, 8]} />
            <primitive object={materials.antiqueGold} attach="material" />
          </mesh>
          {/* Circular red-rimmed drum frame with parchment faces */}
          <group position={[0, 2.35, 0]}>
            <mesh rotation={[0, Math.PI / 2, 0]} castShadow>
              <cylinderGeometry args={[0.88, 0.88, 0.42, 24]} />
              <primitive object={materials.crimsonLacquer} attach="material" />
            </mesh>
            <mesh position={[0.22, 0, 0]} rotation={[0, Math.PI / 2, 0]}>
              <circleGeometry args={[0.78, 22]} />
              <meshStandardMaterial color="#e4d6b5" roughness={0.86} />
            </mesh>
            <mesh position={[-0.22, 0, 0]} rotation={[0, -Math.PI / 2, 0]}>
              <circleGeometry args={[0.78, 22]} />
              <meshStandardMaterial color="#e4d6b5" roughness={0.86} />
            </mesh>
            {/* Decorative gold ring border */}
            <mesh position={[0.225, 0, 0]} rotation={[0, Math.PI / 2, 0]}>
              <torusGeometry args={[0.81, 0.04, 8, 24]} />
              <primitive object={materials.gildedGold} attach="material" />
            </mesh>
          </group>
        </group>
      ))}
    </group>
  );
}
