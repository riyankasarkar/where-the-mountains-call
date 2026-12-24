import React from 'react';

function WingBuilding({ pos, size, rotY = 0, roofColor = 'slate', hasBalcony = false, materials }) {
  const [w, h, d] = size;
  const roofMat = roofColor === 'gold' ? materials.goldenRoof : materials.slateRoof;
  return (
    <group position={pos} rotation={[0, rotY, 0]}>
      <mesh position={[0, 0.7, 0]} castShadow receiveShadow>
        <boxGeometry args={[w + 0.8, 1.4, d + 0.8]} />
        <primitive object={materials.stoneBase} attach="material" />
      </mesh>
      <mesh position={[0, 1.4 + h / 2, 0]} castShadow receiveShadow>
        <boxGeometry args={[w, h, d]} />
        <primitive object={materials.whitewash} attach="material" />
      </mesh>
      {/* Carved timber ground-level doorway band & optional courtyard balcony gallery */}
      {hasBalcony && (
        <group position={[pos[0] > 0 ? -w / 2 - 0.52 : w / 2 + 0.52, 1.4 + h * 0.52, 0]}>
          <mesh castShadow receiveShadow>
            <boxGeometry args={[1.05, 0.24, d * 0.86]} />
            <primitive object={materials.darkTimber} attach="material" />
          </mesh>
          <mesh position={[pos[0] > 0 ? -0.44 : 0.44, 0.55, 0]}>
            <boxGeometry args={[0.14, 0.92, d * 0.86]} />
            <primitive object={materials.redAccent} attach="material" />
          </mesh>
          <mesh position={[pos[0] > 0 ? -0.44 : 0.44, 1.05, 0]}>
            <boxGeometry args={[0.2, 0.14, d * 0.88]} />
            <primitive object={materials.gildedBronze} attach="material" />
          </mesh>
        </group>
      )}
      <mesh position={[0, 1.4 + h - 0.55, 0]} castShadow>
        <boxGeometry args={[w + 0.16, 1.05, d + 0.16]} />
        <primitive object={materials.penmaFrieze} attach="material" />
      </mesh>
      {/* Projecting timber eave band directly below roof overhang */}
      <mesh position={[0, 1.4 + h + 0.52, 0]}>
        <boxGeometry args={[w + 1.4, 0.24, d + 1.6]} />
        <primitive object={materials.darkTimber} attach="material" />
      </mesh>
      <mesh position={[0, 1.4 + h + 0.9, 0]} castShadow receiveShadow>
        <boxGeometry args={[w + 2.2, 0.55, d + 2.4]} />
        <primitive object={roofMat} attach="material" />
      </mesh>
      <mesh position={[0, 1.4 + h + 1.55, 0]} castShadow receiveShadow>
        <boxGeometry args={[w + 1.3, 0.9, d * 0.58]} />
        <primitive object={roofMat} attach="material" />
      </mesh>
    </group>
  );
}

/**
 * Flanking residential monk quarters (Shakhas), library wing (Parkhang),
 * and defensive outer dzong compound wall:
 *  - Solid defensive wall guarding the deep SOUTH (+Z) and WEST (-X) ravines
 *  - Clean opening on the NORTH (-Z) wall aligned with the ridge road, Main Gate & Kakaling
 */
export function MonasteryWings({ materials }) {
  const wallHeight = 5.4;
  const wallThickness = 2.0;

  return (
    <group name="monastery-wings-and-wall">
      {/* East monk residential dormitory wing */}
      <WingBuilding pos={[26.5, 0, -2.5]} size={[10.5, 7.6, 30.0]} hasBalcony materials={materials} />

      {/* East secondary lower residence */}
      <WingBuilding pos={[28.5, 0, 19.5]} size={[9.2, 6.2, 13.5]} materials={materials} />

      {/* West library (Parkhang) & monastic wing */}
      <WingBuilding pos={[-26.5, 0, -3.5]} size={[10.5, 8.2, 28.0]} hasBalcony materials={materials} />

      {/* West southern administrative & hostel wing */}
      <WingBuilding pos={[-27.5, 0, 19.0]} size={[9.2, 6.4, 14.0]} materials={materials} />

      {/* Small side shrine chapel tucked north-east of the Dukhang */}
      <WingBuilding pos={[26.0, 0, -24.5]} size={[9.2, 6.6, 9.2]} roofColor="gold" materials={materials} />

      {/* North perimeter wall split cleanly at x = +10 for the northern ridge gate & Kakaling */}
      <mesh position={[-20.0, wallHeight / 2, -36.5]} castShadow receiveShadow>
        <boxGeometry args={[46.0, wallHeight + 1.0, wallThickness]} />
        <primitive object={materials.whitewash} attach="material" />
      </mesh>
      <mesh position={[-20.0, wallHeight + 0.75, -36.5]}>
        <boxGeometry args={[46.5, 0.55, wallThickness + 0.5]} />
        <primitive object={materials.redAccent} attach="material" />
      </mesh>
      <mesh position={[30.0, wallHeight / 2, -36.5]} castShadow receiveShadow>
        <boxGeometry args={[26.0, wallHeight + 1.0, wallThickness]} />
        <primitive object={materials.whitewash} attach="material" />
      </mesh>
      <mesh position={[30.0, wallHeight + 0.75, -36.5]}>
        <boxGeometry args={[26.5, 0.55, wallThickness + 0.5]} />
        <primitive object={materials.redAccent} attach="material" />
      </mesh>

      {/* East perimeter wall overlooking the gradual slope */}
      <mesh position={[42.2, wallHeight / 2, 0]} castShadow receiveShadow>
        <boxGeometry args={[wallThickness, wallHeight, 74.5]} />
        <primitive object={materials.whitewash} attach="material" />
      </mesh>
      <mesh position={[42.2, wallHeight + 0.25, 0]}>
        <boxGeometry args={[wallThickness + 0.5, 0.55, 75.0]} />
        <primitive object={materials.redAccent} attach="material" />
      </mesh>

      {/* West perimeter wall guarding the deep western ravine */}
      <mesh position={[-42.2, wallHeight / 2, 0]} castShadow receiveShadow>
        <boxGeometry args={[wallThickness, wallHeight, 74.5]} />
        <primitive object={materials.whitewash} attach="material" />
      </mesh>
      <mesh position={[-42.2, wallHeight + 0.25, 0]}>
        <boxGeometry args={[wallThickness + 0.5, 0.55, 75.0]} />
        <primitive object={materials.redAccent} attach="material" />
      </mesh>

      {/* Solid south defensive cliffside wall guarding the deep southern ravine */}
      <mesh position={[0, wallHeight / 2, 36.5]} castShadow receiveShadow>
        <boxGeometry args={[86.4, wallHeight + 0.8, wallThickness]} />
        <primitive object={materials.whitewash} attach="material" />
      </mesh>
      <mesh position={[0, wallHeight + 0.65, 36.5]}>
        <boxGeometry args={[86.9, 0.55, wallThickness + 0.5]} />
        <primitive object={materials.redAccent} attach="material" />
      </mesh>

      {/* Corner defensive dzong stone bastions */}
      {[
        [-42.2, -36.5],
        [42.2, -36.5],
        [-42.2, 36.5],
        [42.2, 36.5],
      ].map(([bx, bz], i) => (
        <group key={i} position={[bx, 0, bz]}>
          <mesh position={[0, 3.8, 0]} castShadow receiveShadow>
            <boxGeometry args={[4.4, 7.6, 4.4]} />
            <primitive object={materials.stoneBase} attach="material" />
          </mesh>
          <mesh position={[0, 7.85, 0]}>
            <boxGeometry args={[4.9, 0.65, 4.9]} />
            <primitive object={materials.slateRoof} attach="material" />
          </mesh>
        </group>
      ))}
    </group>
  );
}
