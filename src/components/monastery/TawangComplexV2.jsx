import React, { useEffect, useMemo } from 'react';
import * as THREE from 'three';
import { createMonasteryMaterials } from './monasteryMaterials';
import { DukhangPrayerHall } from './dukhang/DukhangPrayerHall';
import { MonasteryWings } from './MonasteryWings';
import { KakalingGate } from './KakalingGate';
import { TibetanWindows } from './TibetanWindow';
import { PrayerFlags } from './PrayerFlags';
import { MONASTERY_POS } from '../../world/tawangGeography';

function createBatteredBox(width, height, depth, taper = 0.935) {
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

function createHippedRoof(bottomW, bottomD, topW, topD, height) {
  const geo = new THREE.BoxGeometry(bottomW, height, bottomD);
  const pos = geo.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    if (pos.getY(i) > 0) {
      pos.setX(i, pos.getX(i) * (topW / bottomW));
      pos.setZ(i, pos.getZ(i) * (topD / bottomD));
    }
  }
  geo.computeVertexNormals();
  return geo;
}

/**
 * Rebuilt geospatially accurate Tawang Monastery complex centered at
 * MONASTERY_POS = (0, 92, -310):
 *  - North (-Z): Narrow ridge approach -> Separate Outer Main Gate -> Standalone Kakaling
 *  - Center: Paved Cham dance courtyard flanked by monk residential quarters (Shakhas)
 *  - North of courtyard: Monumental 3-story Dukhang with open portico revealing the Golden Buddha hall
 *  - South (+Z) & West (-X): Massive defensive dzong compound walls right above deep ravines
 *  - East (+X): Overlooking the gradual descending eastern slope toward Tawang settlement
 */
export function TawangComplexV2() {
  const { materials, dispose } = useMemo(() => createMonasteryMaterials(), []);

  const dukhangGeos = useMemo(
    () => ({
      plinth: createBatteredBox(30.5, 2.2, 22.8, 0.97),
      bodySide: createBatteredBox(5.2, 13.8, 20.6, 0.95),
      frieze: new THREE.BoxGeometry(27.0, 2.35, 19.7),
      lowerRoof: createHippedRoof(33.2, 25.4, 19.8, 13.4, 3.85),
      clerestory: createBatteredBox(16.8, 3.9, 11.4, 0.95),
      upperGoldRoof: createHippedRoof(21.0, 15.4, 7.6, 1.4, 3.5),
      ridgeBeam: new THREE.BoxGeometry(8.4, 0.45, 0.72),
    }),
    []
  );

  useEffect(() => {
    return () => {
      dispose();
      Object.values(dukhangGeos).forEach((g) => g.dispose());
    };
  }, [dispose, dukhangGeos]);

  // Repeated authentic trapezoidal Tibetan windows across every building facade
  const windowPlacements = useMemo(() => {
    const list = [];
    // Dukhang south facade (upper two stories flanking the grand portal)
    [-10.2, -6.8, -3.4, 0, 3.4, 6.8, 10.2].forEach((x) => {
      list.push({ x, y: 12.1, z: -18 + 9.9, rotY: 0, scale: 0.96 });
      if (Math.abs(x) > 5.0) list.push({ x, y: 8.6, z: -18 + 10.0, rotY: 0, scale: 0.94 });
    });
    // Dukhang north facade
    [-9.5, -5.7, -1.9, 1.9, 5.7, 9.5].forEach((x) => {
      list.push({ x, y: 12.1, z: -18 - 9.9, rotY: Math.PI, scale: 0.94 });
      list.push({ x, y: 8.6, z: -18 - 10.0, rotY: Math.PI, scale: 0.94 });
    });
    // Dukhang east & west facades
    [-6.2, -2.1, 2.1, 6.2].forEach((dz) => {
      list.push({ x: 13.7, y: 12.1, z: -18 + dz, rotY: Math.PI / 2, scale: 0.94 });
      list.push({ x: 13.85, y: 8.6, z: -18 + dz, rotY: Math.PI / 2, scale: 0.94 });
      list.push({ x: -13.7, y: 12.1, z: -18 + dz, rotY: -Math.PI / 2, scale: 0.94 });
      list.push({ x: -13.85, y: 8.6, z: -18 + dz, rotY: -Math.PI / 2, scale: 0.94 });
    });
    // Upper clerestory windows
    [-4.4, 0, 4.4].forEach((x) => {
      list.push({ x, y: 20.6, z: -18 + 5.25, rotY: 0, scale: 0.72 });
      list.push({ x, y: 20.6, z: -18 - 5.85, rotY: Math.PI, scale: 0.72 });
    });
    // East monk quarters & West library wings
    [-11, -6.5, -2, 2.5, 7, 11].forEach((z) => {
      [4.2, 7.0].forEach((y) => {
        list.push({ x: 21.18, y, z: -2.5 + z, rotY: -Math.PI / 2, scale: 0.76 });
        list.push({ x: 31.82, y, z: -2.5 + z, rotY: Math.PI / 2, scale: 0.76 });
      });
    });
    [-10, -5.5, -1, 3.5, 8].forEach((z) => {
      [4.4, 7.4].forEach((y) => {
        list.push({ x: -21.18, y, z: -3.5 + z, rotY: Math.PI / 2, scale: 0.76 });
        list.push({ x: -31.82, y, z: -3.5 + z, rotY: -Math.PI / 2, scale: 0.76 });
      });
    });
    [-3.5, 1.5, 4.8].forEach((dz) => {
      list.push({ x: 23.82, y: 5.2, z: 19.5 + dz, rotY: -Math.PI / 2, scale: 0.74 });
      list.push({ x: -22.82, y: 5.4, z: 19.0 + dz, rotY: Math.PI / 2, scale: 0.74 });
    });
    return list;
  }, []);

  return (
    <group name="tawang-monastery-complex-v2" position={[MONASTERY_POS.x, MONASTERY_POS.y, MONASTERY_POS.z]}>
      {/* Central stone-paved Cham dance courtyard & southern cliff overlook */}
      <mesh position={[0, 0.14, 2.0]} receiveShadow>
        <boxGeometry args={[83.0, 0.3, 72.0]} />
        <primitive object={materials.courtyardPaving} attach="material" />
      </mesh>
      <mesh position={[0, 0.31, 10.5]} receiveShadow>
        <boxGeometry args={[24.5, 0.08, 22.0]} />
        <primitive object={materials.stoneBase} attach="material" />
      </mesh>

      {/* Deep fortified foundation skirt anchoring monastery solidly into the rocky spur */}
      <mesh position={[0, -4.2, 0]} receiveShadow castShadow>
        <boxGeometry args={[86.5, 8.6, 75.5]} />
        <primitive object={materials.stoneBase} attach="material" />
      </mesh>

      {/* --- NORTHERN APPROACH: Separate Main Outer Gate & Standalone Kakaling --- */}
      {/* Deep fortified stone forecourt bastion anchoring the Main Outer Gate into the northern ridge */}
      <mesh position={[10, -6.9, -46.5]} receiveShadow castShadow>
        <boxGeometry args={[19.2, 14.3, 21.5]} />
        <primitive object={materials.stoneBase} attach="material" />
      </mesh>
      {/* Stone ridge ramp descending seamlessly north toward the mountain approach road */}
      <mesh position={[10, -1.3, -59.5]} rotation={[0.18, 0, 0]} receiveShadow castShadow>
        <boxGeometry args={[11.4, 3.2, 8.8]} />
        <primitive object={materials.courtyardPaving} attach="material" />
      </mesh>

      {/* Main Outer Monastery Gate situated at the end of the narrow northern ridge road */}
      <group name="main-monastery-north-gate" position={[10, 0, -47.0]}>
        {[-5.6, 5.6].map((px) => (
          <mesh key={px} position={[px, 3.3, 0]} castShadow receiveShadow>
            <boxGeometry args={[2.8, 6.6, 3.4]} />
            <primitive object={materials.whitewash} attach="material" />
          </mesh>
        ))}
        <mesh position={[0, 6.25, 0]} castShadow>
          <boxGeometry args={[14.4, 1.35, 3.8]} />
          <primitive object={materials.penmaFrieze} attach="material" />
        </mesh>
        <mesh position={[0, 7.25, 0]} castShadow>
          <boxGeometry args={[15.8, 0.65, 5.2]} />
          <primitive object={materials.slateRoof} attach="material" />
        </mesh>
      </group>

      {/* Standalone Hut-Shaped Kakaling ceremonial portal framed inside the northern perimeter wall opening */}
      <KakalingGate position={[10, 0, -36.0]} materials={materials} />

      {/* Flagstone walkway connecting northern approach -> Main Gate -> Kakaling -> east corridor -> courtyard */}
      <mesh position={[10, 0.25, -41.5]} receiveShadow>
        <boxGeometry args={[7.8, 0.24, 18.0]} />
        <primitive object={materials.courtyardPaving} attach="material" />
      </mesh>
      <mesh position={[14.2, 0.25, -31.6]} receiveShadow>
        <boxGeometry args={[12.8, 0.24, 4.4]} />
        <primitive object={materials.courtyardPaving} attach="material" />
      </mesh>
      <mesh position={[17.8, 0.25, -17.5]} receiveShadow>
        <boxGeometry args={[5.8, 0.24, 30.0]} />
        <primitive object={materials.courtyardPaving} attach="material" />
      </mesh>

      {/* Traditional whitewashed Chorten (Stupa) overlooking the south-west ravine */}
      <group position={[-12.5, 0.25, 22.5]}>
        <mesh position={[0, 0.8, 0]} castShadow receiveShadow>
          <boxGeometry args={[5.2, 1.6, 5.2]} />
          <primitive object={materials.whitewash} attach="material" />
        </mesh>
        <mesh position={[0, 1.85, 0]} castShadow>
          <boxGeometry args={[4.1, 0.75, 4.1]} />
          <primitive object={materials.whitewash} attach="material" />
        </mesh>
        <mesh position={[0, 3.15, 0]} castShadow>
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
      </group>

      {/* Courtyard brass mani prayer-wheel gallery tucked along the WEST wing (completely clear of camera path!) */}
      <group name="courtyard-prayer-wheels" position={[-20.1, 0.28, 3.2]}>
        <mesh position={[0, 1.25, 0]} castShadow receiveShadow>
          <boxGeometry args={[1.55, 2.5, 15.6]} />
          <primitive object={materials.redAccent} attach="material" />
        </mesh>
        <mesh position={[0.1, 2.65, 0]} castShadow>
          <boxGeometry args={[2.1, 0.36, 16.2]} />
          <primitive object={materials.slateRoof} attach="material" />
        </mesh>
        {[-6.4, -4.8, -3.2, -1.6, 0, 1.6, 3.2, 4.8, 6.4].map((wz) => (
          <mesh key={wz} position={[0.78, 1.38, wz]} castShadow>
            <cylinderGeometry args={[0.3, 0.3, 1.05, 12]} />
            <primitive object={materials.gildedBronze} attach="material" />
          </mesh>
        ))}
      </group>

      {/* Traditional carved stone incense kiln (sangbum) off-center in western courtyard plaza */}
      <group name="courtyard-sangbum-incense" position={[-10.5, 0.28, 10.2]}>
        <mesh position={[0, 0.65, 0]} castShadow receiveShadow>
          <boxGeometry args={[2.4, 1.3, 2.4]} />
          <primitive object={materials.stoneBase} attach="material" />
        </mesh>
        <mesh position={[0, 1.85, 0]} castShadow>
          <boxGeometry args={[1.75, 1.2, 1.75]} />
          <primitive object={materials.whitewash} attach="material" />
        </mesh>
        <mesh position={[0, 2.7, 0]} castShadow>
          <boxGeometry args={[2.15, 0.28, 2.15]} />
          <primitive object={materials.goldenRoof} attach="material" />
        </mesh>
      </group>

      {/* Twin tall darchog vertical prayer flag masts */}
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

      {/* --- MAIN 3-STORY DUKHANG ASSEMBLY HALL with OPEN SANCTUARY INTERIOR --- */}
      <group name="dukhang-hall-with-interior" position={[0, 0, -18]}>
        <mesh geometry={dukhangGeos.plinth} material={materials.stoneBase} position={[0, 1.1, 0]} castShadow receiveShadow />

        {/* Left & Right outer hall masonry walls leaving full 3-story open atrium interior */}
        <mesh geometry={dukhangGeos.bodySide} material={materials.whitewash} position={[-11.8, 9.1, 0]} castShadow receiveShadow />
        <mesh geometry={dukhangGeos.bodySide} material={materials.whitewash} position={[11.8, 9.1, 0]} castShadow receiveShadow />

        {/* Back northern masonry wall sealing the rear facade */}
        <mesh position={[0, 9.1, -9.8]} castShadow receiveShadow>
          <boxGeometry args={[28.2, 13.8, 1.4]} />
          <primitive object={materials.whitewash} attach="material" />
        </mesh>

        {/* Hollow south facade header wall spanning strictly above the open doorway (keeps 2nd/3rd floor atrium open!) */}
        <mesh position={[0, 12.6, 9.65]} castShadow receiveShadow>
          <boxGeometry args={[18.8, 6.4, 1.3]} />
          <primitive object={materials.whitewash} attach="material" />
        </mesh>

        {/* Monumental 3-Story Dukhang Prayer Hall with sculpted Shakyamuni Buddha & attendants */}
        <DukhangPrayerHall />

        {/* Grand carved south-facing portico pillars & entry stairs */}
        <group position={[0, 2.2, 10.6]}>
          <mesh position={[0, 0.15, 0.8]} receiveShadow>
            <boxGeometry args={[15.8, 0.35, 4.0]} />
            <primitive object={materials.stoneBase} attach="material" />
          </mesh>
          {[0, 1, 2, 3].map((step) => (
            <mesh key={step} position={[0, -0.35 - step * 0.42, 3.05 + step * 0.68]} receiveShadow castShadow>
              <boxGeometry args={[9.4 + step * 0.4, 0.45, 0.8]} />
              <primitive object={materials.stoneBase} attach="material" />
            </mesh>
          ))}
          {/* Outer carved stone stair cheek-walls & brass railings (well outside central portico gap) */}
          {[-4.95, 4.95].map((sx) => (
            <mesh key={sx} position={[sx, -0.45, 3.85]} rotation={[0.42, 0, 0]} castShadow receiveShadow>
              <boxGeometry args={[0.68, 1.15, 3.4]} />
              <primitive object={materials.redAccent} attach="material" />
            </mesh>
          ))}
          {/* Folded heavy crimson-and-gold open sanctuary entrance door leaves pinned inside portico flanks */}
          {[-2.35, 2.35].map((dx) => (
            <group key={dx} position={[dx, 2.55, -0.92]} rotation={[0, dx < 0 ? 1.42 : -1.42, 0]}>
              <mesh castShadow>
                <boxGeometry args={[1.72, 4.8, 0.16]} />
                <primitive object={materials.redAccent} attach="material" />
              </mesh>
              <mesh position={[dx < 0 ? 0.52 : -0.52, -0.2, 0.11]}>
                <torusGeometry args={[0.16, 0.035, 8, 16]} />
                <primitive object={materials.gildedBronze} attach="material" />
              </mesh>
            </group>
          ))}
          {[-5.8, -2.5, 2.5, 5.8].map((px) => (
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
          {/* Decorative pleated ochre & crimson doorway valance */}
          <mesh position={[0, 5.4, 1.85]} castShadow>
            <boxGeometry args={[15.2, 0.72, 0.28]} />
            <primitive object={materials.ochreWall} attach="material" />
          </mesh>
          <mesh position={[0, 5.84, 1.92]}>
            <boxGeometry args={[15.5, 0.28, 0.34]} />
            <primitive object={materials.redAccent} attach="material" />
          </mesh>
          {/* Portico overhanging slate canopy */}
          <mesh position={[0, 6.26, 1.1]} rotation={[0.16, 0, 0]} castShadow receiveShadow>
            <boxGeometry args={[16.8, 0.38, 4.4]} />
            <primitive object={materials.slateRoof} attach="material" />
          </mesh>
        </group>

        {/* Maroon penma frieze, carved timber eave dentils, slate lower roof & golden sanctuary roof */}
        <mesh geometry={dukhangGeos.frieze} material={materials.penmaFrieze} position={[0, 15.1, 0]} castShadow receiveShadow />
        {/* Upturned gilded eave corner dragon-horn trims around lower roof */}
        {[[-16.4, 16.3, 12.4], [16.4, 16.3, 12.4], [-16.4, 16.3, -12.4], [16.4, 16.3, -12.4]].map(([ex, ey, ez], i) => (
          <mesh key={i} position={[ex, ey, ez]} rotation={[0, i * (Math.PI / 2), 0]} castShadow>
            <boxGeometry args={[1.2, 0.36, 1.2]} />
            <primitive object={materials.gildedBronze} attach="material" />
          </mesh>
        ))}
        <mesh geometry={dukhangGeos.lowerRoof} material={materials.slateRoof} position={[0, 18.0, 0]} castShadow receiveShadow />
        <mesh geometry={dukhangGeos.clerestory} material={materials.whitewash} position={[0, 20.6, -0.3]} castShadow receiveShadow />
        <mesh position={[0, 22.15, -0.3]} castShadow>
          <boxGeometry args={[16.2, 0.95, 11.1]} />
          <primitive object={materials.penmaFrieze} attach="material" />
        </mesh>
        <mesh geometry={dukhangGeos.upperGoldRoof} material={materials.goldenRoof} position={[0, 24.15, -0.3]} castShadow receiveShadow />
        <mesh geometry={dukhangGeos.ridgeBeam} material={materials.gildedBronze} position={[0, 25.92, -0.3]} castShadow />

        {/* Dharmachakra (Wheel of Dharma) & flanking kneeling golden deer */}
        <group position={[0, 26.85, 0.25]}>
          <mesh position={[0, -0.62, 0]}>
            <boxGeometry args={[1.6, 0.36, 0.7]} />
            <primitive object={materials.gildedBronze} attach="material" />
          </mesh>
          <mesh castShadow>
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

        {/* Golden *gyaltsen* victory finials */}
        {[
          [-3.7, 26.8, -0.3], [3.7, 26.8, -0.3],
          [-9.2, 22.9, 6.7], [9.2, 22.9, 6.7],
          [-9.2, 22.9, -7.3], [9.2, 22.9, -7.3],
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

      {/* Flanking monk residential dormitories (Shakhas), library wing (Parkhang) & outer dzong wall */}
      <MonasteryWings materials={materials} />

      {/* Instanced black-bordered Tibetan windows across all buildings */}
      <TibetanWindows placements={windowPlacements} materials={materials} />

      {/* Draped fluttering five-element Tibetan prayer flags */}
      <PrayerFlags />
    </group>
  );
}
