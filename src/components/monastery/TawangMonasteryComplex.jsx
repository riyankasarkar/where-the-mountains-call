import React, { useEffect, useMemo } from 'react';
import { createMonasteryMaterials } from './monasteryMaterials';
import { DukhangHall } from './DukhangHall';
import { MonasteryWings } from './MonasteryWings';
import { KakalingGate } from './KakalingGate';
import { CourtyardElements } from './CourtyardElements';
import { PrayerFlags } from './PrayerFlags';
import { TibetanWindows } from './TibetanWindow';
import { MONASTERY_Y } from './monasteryTerrainData';

/**
 * Complete modular 3D assembly of Tawang Monastery (Galden Namgey Lhatse),
 * seated precisely on the flattened mountain spur plateau at y = MONASTERY_Y.
 */
export function TawangMonasteryComplex() {
  const { materials, dispose } = useMemo(() => createMonasteryMaterials(), []);

  useEffect(() => dispose, [dispose]);

  // Precomputed facade placements for instanced black-bordered Tibetan windows
  const windowPlacements = useMemo(() => {
    const list = [];

    // Dukhang south facade (upper two stories above portico)
    const dukhangSouthX = [-10.2, -6.8, -3.4, 0, 3.4, 6.8, 10.2];
    dukhangSouthX.forEach((x) => {
      list.push({ x, y: 12.1, z: -18 + 9.95, rotY: 0, scale: 0.96 });
      if (Math.abs(x) > 5.0) {
        list.push({ x, y: 8.6, z: -18 + 10.1, rotY: 0, scale: 0.94 });
      }
    });

    // Dukhang north facade (facing dramatic Himalayan cliffs)
    [-9.5, -5.7, -1.9, 1.9, 5.7, 9.5].forEach((x) => {
      list.push({ x, y: 12.1, z: -18 - 9.95, rotY: Math.PI, scale: 0.94 });
      list.push({ x, y: 8.4, z: -18 - 10.1, rotY: Math.PI, scale: 0.94 });
    });

    // Dukhang east & west facades
    [-6.2, -2.1, 2.1, 6.2].forEach((dz) => {
      list.push({ x: 13.7, y: 12.1, z: -18 + dz, rotY: Math.PI / 2, scale: 0.94 });
      list.push({ x: 13.85, y: 8.4, z: -18 + dz, rotY: Math.PI / 2, scale: 0.94 });
      list.push({ x: -13.7, y: 12.1, z: -18 + dz, rotY: -Math.PI / 2, scale: 0.94 });
      list.push({ x: -13.85, y: 8.4, z: -18 + dz, rotY: -Math.PI / 2, scale: 0.94 });
    });

    // Dukhang upper clerestory sanctuary windows
    [-4.4, 0, 4.4].forEach((x) => {
      list.push({ x, y: 20.6, z: -18 + 5.28, rotY: 0, scale: 0.72 });
      list.push({ x, y: 20.6, z: -18 - 5.88, rotY: Math.PI, scale: 0.72 });
    });

    // East monk wing courtyard-facing & outer windows
    [-11, -6.5, -2, 2.5, 7, 11].forEach((z) => {
      [4.2, 7.0].forEach((y) => {
        list.push({ x: 21.18, y, z: -2.5 + z, rotY: -Math.PI / 2, scale: 0.76 });
        list.push({ x: 31.82, y, z: -2.5 + z, rotY: Math.PI / 2, scale: 0.76 });
      });
    });

    // West library/wing courtyard-facing & outer windows
    [-10, -5.5, -1, 3.5, 8].forEach((z) => {
      [4.4, 7.4].forEach((y) => {
        list.push({ x: -21.18, y, z: -3.5 + z, rotY: Math.PI / 2, scale: 0.76 });
        list.push({ x: -31.82, y, z: -3.5 + z, rotY: -Math.PI / 2, scale: 0.76 });
      });
    });

    // Southern east & west residential wings
    [-3.5, 1.5, 4.8].forEach((dz) => {
      list.push({ x: 23.82, y: 5.2, z: 19.5 + dz, rotY: -Math.PI / 2, scale: 0.74 });
      list.push({ x: -22.82, y: 5.4, z: 19.0 + dz, rotY: Math.PI / 2, scale: 0.74 });
    });

    return list;
  }, []);

  return (
    <group name="tawang-monastery-complex" position={[0, MONASTERY_Y, 0]}>
      <CourtyardElements materials={materials} />
      <DukhangHall position={[0, 0, -18]} materials={materials} />
      <MonasteryWings materials={materials} />
      <KakalingGate position={[0, 0, 36.5]} materials={materials} />
      <TibetanWindows placements={windowPlacements} materials={materials} />
      <PrayerFlags />
    </group>
  );
}
