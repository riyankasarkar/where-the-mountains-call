import React from 'react';

/**
 * The iconic hut-shaped ceremonial entrance gateway (Kakaling) at the southern approach.
 * Features thick whitewashed masonry piers, mandala-adorned interior ceiling vault,
 * overhanging dark-slate hipped roof with gold finial, and recessed prayer-wheel niches.
 */
export function KakalingGate({ position = [0, 0, 36.5], materials }) {
  return (
    <group name="kakaling-gate" position={position}>
      {/* Thick whitewashed stone side piers framing the ceremonial portal */}
      {[-5.0, 5.0].map((px) => (
        <group key={px} position={[px, 0, 0]}>
          <mesh position={[0, 3.1, 0]} castShadow receiveShadow>
            <boxGeometry args={[3.4, 6.2, 6.2]} />
            <primitive object={materials.whitewash} attach="material" />
          </mesh>
          <mesh position={[0, 0.9, 0]} castShadow receiveShadow>
            <boxGeometry args={[3.7, 1.8, 6.5]} />
            <primitive object={materials.stoneBase} attach="material" />
          </mesh>
          {/* Red-painted timber alcove for small brass prayer wheels */}
          <group position={[px > 0 ? -1.78 : 1.78, 2.2, 1.65]}>
            <mesh>
              <boxGeometry args={[0.25, 1.65, 1.9]} />
              <primitive object={materials.redAccent} attach="material" />
            </mesh>
            {[-0.48, 0.0, 0.48].map((wz, idx) => (
              <mesh key={idx} position={[px > 0 ? -0.18 : 0.18, 0, wz]} castShadow>
                <cylinderGeometry args={[0.17, 0.17, 0.72, 10]} />
                <primitive object={materials.gildedBronze} attach="material" />
              </mesh>
            ))}
          </group>
        </group>
      ))}

      {/* Painted interior overhead beam & sacred mandala ceiling panel */}
      <mesh position={[0, 6.05, 0]} castShadow receiveShadow>
        <boxGeometry args={[13.6, 1.1, 6.8]} />
        <primitive object={materials.penmaFrieze} attach="material" />
      </mesh>
      <mesh position={[0, 5.45, 0]} rotation={[Math.PI / 2, 0, 0]}>
        <planeGeometry args={[5.8, 5.4]} />
        <primitive object={materials.mandalaPanel} attach="material" />
      </mesh>

      {/* Overhanging hut-shaped Tibetan pitched roof */}
      <mesh position={[0, 7.15, 0]} castShadow receiveShadow>
        <boxGeometry args={[15.8, 0.75, 9.2]} />
        <primitive object={materials.slateRoof} attach="material" />
      </mesh>
      <mesh position={[0, 8.2, 0]} castShadow receiveShadow>
        <boxGeometry args={[11.6, 1.45, 6.2]} />
        <primitive object={materials.slateRoof} attach="material" />
      </mesh>
      <mesh position={[0, 9.15, 0]} castShadow>
        <boxGeometry args={[7.2, 0.55, 2.2]} />
        <primitive object={materials.goldenRoof} attach="material" />
      </mesh>

      {/* Golden central finial */}
      <mesh position={[0, 10.1, 0]} castShadow>
        <cylinderGeometry args={[0.24, 0.34, 1.3, 10]} />
        <primitive object={materials.gildedBronze} attach="material" />
      </mesh>
      <mesh position={[0, 10.95, 0]}>
        <sphereGeometry args={[0.28, 10, 10]} />
        <primitive object={materials.gildedBronze} attach="material" />
      </mesh>
    </group>
  );
}
