import React, { useMemo } from 'react';
import * as THREE from 'three';

/**
 * Helper building a gently inward-tapering (battered) Tibetan dzong masonry block.
 */
function createBatteredBox(width, height, depth, taper = 0.94) {
  const geo = new THREE.BoxGeometry(width, height, depth);
  const pos = geo.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    if (pos.getY(i) > 0) {
      pos.setX(i, pos.getX(i) * taper);
      pos.setZ(i, pos.getZ(i) * taper);
    }
  }
  geo.computeVertexNormals();
  return geo;
}

/**
 * Builds a traditional four-sided hipped sloping roof prism.
 */
function createHippedRoof(bottomW, bottomD, topW, topD, height) {
  const geo = new THREE.BoxGeometry(bottomW, height, bottomD);
  const pos = geo.attributes.position;
  const rx = topW / bottomW;
  const rz = topD / bottomD;
  for (let i = 0; i < pos.count; i++) {
    if (pos.getY(i) > 0) {
      pos.setX(i, pos.getX(i) * rx);
      pos.setZ(i, pos.getZ(i) * rz);
    }
  }
  geo.computeVertexNormals();
  return geo;
}

/**
 * Monumental 3-story Main Assembly Hall (Dukhang) standing on the northern
 * flank of Tawang Monastery's central stone courtyard.
 */
export function DukhangHall({ position = [0, 0, -18], materials }) {
  const geos = useMemo(
    () => ({
      plinth: createBatteredBox(30.5, 2.2, 22.8, 0.97),
      body: createBatteredBox(28.2, 13.8, 20.6, 0.935),
      frieze: new THREE.BoxGeometry(27.0, 2.35, 19.7),
      lowerRoof: createHippedRoof(32.8, 25.0, 19.5, 13.2, 3.8),
      clerestory: createBatteredBox(16.6, 3.8, 11.4, 0.95),
      upperGoldRoof: createHippedRoof(20.6, 15.2, 7.6, 1.4, 3.4),
      ridgeBeam: new THREE.BoxGeometry(8.2, 0.45, 0.72),
    }),
    []
  );

  const pillarXs = [-5.8, -2.1, 2.1, 5.8];

  return (
    <group name="dukhang-hall" position={position}>
      {/* Raised stone foundation plinth */}
      <mesh geometry={geos.plinth} material={materials.stoneBase} position={[0, 1.1, 0]} castShadow receiveShadow />

      {/* Main 3-story battered whitewashed hall */}
      <mesh geometry={geos.body} material={materials.whitewash} position={[0, 9.1, 0]} castShadow receiveShadow />

      {/* Traditional ochre-yellow lower band framing ground portico flank walls */}
      <mesh position={[0, 4.1, 9.85]} castShadow receiveShadow>
        <boxGeometry args={[27.2, 4.0, 0.25]} />
        <primitive object={materials.ochreWall} attach="material" />
      </mesh>

      {/* Recessed ground-floor ceremonial portico framing south entrance */}
      <group position={[0, 2.2, 10.6]}>
        {/* Portico floor deck */}
        <mesh position={[0, 0.15, 0.8]} receiveShadow>
          <boxGeometry args={[15.8, 0.35, 4.0]} />
          <primitive object={materials.stoneBase} attach="material" />
        </mesh>

        {/* Stone entry steps descending into central courtyard */}
        {[0, 1, 2, 3].map((step) => (
          <mesh key={step} position={[0, -0.35 - step * 0.42, 3.05 + step * 0.68]} receiveShadow castShadow>
            <boxGeometry args={[9.2 + step * 0.4, 0.45, 0.8]} />
            <primitive object={materials.stoneBase} attach="material" />
          </mesh>
        ))}

        {/* Deep shadowed portico recess */}
        <mesh position={[0, 3.2, -0.65]}>
          <boxGeometry args={[13.6, 6.2, 0.3]} />
          <primitive object={materials.redAccent} attach="material" />
        </mesh>

        {/* Heavy double ceremonial doors with brass bosses */}
        <group position={[0, 2.55, -0.45]}>
          <mesh castShadow>
            <boxGeometry args={[4.4, 5.0, 0.3]} />
            <primitive object={materials.darkTimber} attach="material" />
          </mesh>
          <mesh position={[-1.08, 0, 0.16]}>
            <boxGeometry args={[1.95, 4.45, 0.1]} />
            <primitive object={materials.redAccent} attach="material" />
          </mesh>
          <mesh position={[1.08, 0, 0.16]}>
            <boxGeometry args={[1.95, 4.45, 0.1]} />
            <primitive object={materials.redAccent} attach="material" />
          </mesh>
          {/* Gilded brass door knockers */}
          {[-0.45, 0.45].map((kx) => (
            <mesh key={kx} position={[kx, -0.1, 0.24]} rotation={[Math.PI / 2, 0, 0]}>
              <torusGeometry args={[0.22, 0.045, 8, 18]} />
              <primitive object={materials.gildedBronze} attach="material" />
            </mesh>
          ))}
        </group>

        {/* Decorative pleated valance drapery over main door */}
        <mesh position={[0, 5.35, 1.85]} castShadow>
          <boxGeometry args={[15.0, 0.72, 0.28]} />
          <primitive object={materials.ochreWall} attach="material" />
        </mesh>
        <mesh position={[0, 5.8, 1.92]}>
          <boxGeometry args={[15.3, 0.28, 0.34]} />
          <primitive object={materials.redAccent} attach="material" />
        </mesh>

        {/* Tall carved red-lacquered timber portico columns with gilded capitals */}
        {pillarXs.map((px) => (
          <group key={px} position={[px, 0.3, 1.6]}>
            <mesh position={[0, 0.25, 0]} castShadow receiveShadow>
              <boxGeometry args={[0.92, 0.5, 0.92]} />
              <primitive object={materials.stoneBase} attach="material" />
            </mesh>
            <mesh position={[0, 3.05, 0]} castShadow>
              <cylinderGeometry args={[0.31, 0.36, 5.1, 10]} />
              <primitive object={materials.redAccent} attach="material" />
            </mesh>
            <mesh position={[0, 5.65, 0]} castShadow>
              <boxGeometry args={[1.15, 0.36, 0.85]} />
              <primitive object={materials.gildedBronze} attach="material" />
            </mesh>
          </group>
        ))}

        {/* Portico overhanging slate awning */}
        <mesh position={[0, 6.22, 1.1]} rotation={[0.16, 0, 0]} castShadow receiveShadow>
          <boxGeometry args={[16.8, 0.38, 4.4]} />
          <primitive object={materials.slateRoof} attach="material" />
        </mesh>
      </group>

      {/* Iconic continuous deep maroon-crimson *penma* frieze beneath eaves */}
      <mesh geometry={geos.frieze} material={materials.penmaFrieze} position={[0, 15.1, 0]} castShadow receiveShadow />

      {/* Broad overhanging dark-slate lower pitched roof */}
      <mesh geometry={geos.lowerRoof} material={materials.slateRoof} position={[0, 18.0, 0]} castShadow receiveShadow />

      {/* Upper gilded sanctuary clerestory pavilion */}
      <mesh geometry={geos.clerestory} material={materials.whitewash} position={[0, 20.6, -0.3]} castShadow receiveShadow />
      <mesh position={[0, 22.15, -0.3]} castShadow>
        <boxGeometry args={[16.2, 0.95, 11.1]} />
        <primitive object={materials.penmaFrieze} attach="material" />
      </mesh>

      {/* Iconic golden-yellow Gelugpa sanctuary roof */}
      <mesh geometry={geos.upperGoldRoof} material={materials.goldenRoof} position={[0, 24.15, -0.3]} castShadow receiveShadow />
      <mesh geometry={geos.ridgeBeam} material={materials.gildedBronze} position={[0, 25.92, -0.3]} castShadow />

      {/* Traditional golden roof ornaments: Dharmachakra (Wheel of Dharma) & flanking deer */}
      <group position={[0, 26.85, 0.25]}>
        {/* Pedestal */}
        <mesh position={[0, -0.62, 0]}>
          <boxGeometry args={[1.6, 0.36, 0.7]} />
          <primitive object={materials.gildedBronze} attach="material" />
        </mesh>
        {/* Dharma wheel */}
        <mesh rotation={[0, 0, 0]} castShadow>
          <torusGeometry args={[0.92, 0.12, 10, 28]} />
          <primitive object={materials.gildedBronze} attach="material" />
        </mesh>
        <mesh rotation={[Math.PI / 2, 0, 0]}>
          <cylinderGeometry args={[0.24, 0.24, 0.18, 12]} />
          <primitive object={materials.gildedBronze} attach="material" />
        </mesh>
        {[0, 1, 2, 3].map((i) => (
          <mesh key={i} rotation={[0, 0, (i * Math.PI) / 4]}>
            <boxGeometry args={[0.09, 1.72, 0.08]} />
            <primitive object={materials.gildedBronze} attach="material" />
          </mesh>
        ))}

        {/* Kneeling golden deer silhouettes flanking the wheel */}
        {[-1.95, 1.95].map((dx) => (
          <group key={dx} position={[dx, -0.18, 0]}>
            <mesh castShadow>
              <boxGeometry args={[0.95, 0.56, 0.42]} />
              <primitive object={materials.gildedBronze} attach="material" />
            </mesh>
            <mesh position={[dx > 0 ? -0.38 : 0.38, 0.52, 0]} rotation={[0, 0, dx > 0 ? 0.22 : -0.22]} castShadow>
              <boxGeometry args={[0.24, 0.68, 0.24]} />
              <primitive object={materials.gildedBronze} attach="material" />
            </mesh>
            <mesh position={[dx > 0 ? -0.52 : 0.52, 0.86, 0]}>
              <sphereGeometry args={[0.2, 8, 8]} />
              <primitive object={materials.gildedBronze} attach="material" />
            </mesh>
          </group>
        ))}
      </group>

      {/* Four golden *gyaltsen* (victory banners / finials) on upper ridge & corners */}
      {[
        [-3.7, 26.8, -0.3],
        [3.7, 26.8, -0.3],
        [-9.2, 22.9, 6.7],
        [9.2, 22.9, 6.7],
        [-9.2, 22.9, -7.3],
        [9.2, 22.9, -7.3],
      ].map(([fx, fy, fz], idx) => (
        <group key={idx} position={[fx, fy, fz]}>
          <mesh castShadow>
            <cylinderGeometry args={[0.28, 0.34, 1.1, 10]} />
            <primitive object={materials.gildedBronze} attach="material" />
          </mesh>
          <mesh position={[0, 0.78, 0]} castShadow>
            <coneGeometry args={[0.3, 0.7, 10]} />
            <primitive object={materials.gildedBronze} attach="material" />
          </mesh>
        </group>
      ))}
    </group>
  );
}
