import React, { useEffect, useMemo } from 'react';
import * as THREE from 'three';
import { createRng } from '../../utils/math';
import { fbm } from '../../utils/noise';
import { createCliffRockTextures } from './nuranangTextures';
import { CLIFF_LIP_Z, POOL_CENTER_Z, POOL_LEVEL_Y, WATERFALL_TOP_Y } from './nuranangGeography';

function createFracturedRockGeo(baseW, baseH, baseD, seed) {
  const geo = new THREE.DodecahedronGeometry(1, 2);
  const pos = geo.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const vx = pos.getX(i);
    const vy = pos.getY(i);
    const vz = pos.getZ(i);
    const n = fbm(vx * 2.2 + seed, vy * 2.4 - seed * 0.7, 3);
    const factor = 0.84 + n * 0.36;
    pos.setXYZ(i, vx * baseW * factor, vy * baseH * factor, vz * baseD * factor);
  }
  geo.computeVertexNormals();
  return geo;
}

/**
 * Broad natural fractured rock amphitheater behind the 68m-wide Nuranang Falls:
 * - Realistic readable granite/slate tones (NOT pitch black!)
 * - Jagged mid-cliff shelves breaking the left & right side cascades
 * - Foreground wet glossy basalt boulders ringing the churning plunge pool
 */
export function WaterfallCliff() {
  const { textures, rocks } = useMemo(() => {
    const tex = createCliffRockTextures(512);
    const rng = createRng(62109);
    const items = [];

    // Wide curving rock wall buttresses supporting the 68m multi-stage falls
    for (let i = 0; i < 30; i++) {
      const x = -62 + (i / 29) * 124 + (rng() - 0.5) * 4.5;
      const tierY = POOL_LEVEL_Y + 14 + rng() * (WATERFALL_TOP_Y - POOL_LEVEL_Y - 10);
      const zCurve = CLIFF_LIP_Z - 4.2 - Math.pow(x * 0.02, 2) * 3.2 + (rng() - 0.5) * 5.0;
      const isWet = Math.abs(x) < 34;

      items.push({
        id: `buttress-${i}`,
        pos: [x, tierY, zCurve],
        rot: [(rng() - 0.5) * 0.25, rng() * Math.PI, (rng() - 0.5) * 0.2],
        geo: createFracturedRockGeo(7.5 + rng() * 6.5, 16 + rng() * 19, 6 + rng() * 5, i * 1.9 + 3.1),
        wet: isWet,
      });
    }

    // Mid-elevation rock ledges tucked cleanly BEHIND falling curtains (never floating blocks in front!)
    const ledges = [
      [-23, 66, -18.2, 8.2, 4.8, 3.6],
      [22, 58, -17.8, 8.6, 5.0, 3.6],
      [-32, 44, -15.4, 5.8, 5.2, 3.4],
      [34, 38, -15.0, 6.2, 5.0, 3.4],
      [-14, 78, -19.2, 4.4, 3.8, 2.8],
      [11, 84, -19.4, 4.6, 3.6, 2.8],
    ];
    ledges.forEach(([lx, ly, lz, lw, lh, ld], i) => {
      items.push({
        id: `ledge-${i}`,
        pos: [lx, ly, lz],
        rot: [0.1, rng() * Math.PI, (rng() - 0.5) * 0.16],
        geo: createFracturedRockGeo(lw, lh, ld, 80 + i * 3.1),
        wet: true,
      });
    });

    // Irregular rock lip crags shaping the upper crest
    [-36, -15.5, 11.5, 29, 40].forEach((lx, i) => {
      items.push({
        id: `lip-${i}`,
        pos: [lx, WATERFALL_TOP_Y - 1.0, CLIFF_LIP_Z + 1.5],
        rot: [0.1, rng() * Math.PI, (rng() - 0.5) * 0.22],
        geo: createFracturedRockGeo(4.8, 3.6, 4.5, 40 + i * 2.1),
        wet: Math.abs(lx) < 34,
      });
    });

    // Foreground wet reflective boulder clusters ringing the wide plunge pool
    for (let i = 0; i < 24; i++) {
      const a = (i / 23) * Math.PI * 1.48 - Math.PI * 0.24;
      const r = 24 + rng() * 16;
      const bx = Math.cos(a) * r * 1.18;
      const bz = POOL_CENTER_Z + Math.sin(a) * r * 0.78;
      if (bz > POOL_CENTER_Z + 18 && Math.abs(bx) < 11) continue;
      items.push({
        id: `boulder-${i}`,
        pos: [bx, POOL_LEVEL_Y + (rng() - 0.35) * 2.8, bz],
        rot: [rng() * 0.4, rng() * Math.PI, rng() * 0.4],
        geo: createFracturedRockGeo(3.4 + rng() * 4.4, 2.2 + rng() * 3.0, 3.2 + rng() * 3.8, 120 + i * 2.3),
        wet: true,
        moss: false,
      });
    }

    // Lush mossy cushions clinging cleanly to OUTER side rock shoulders (never floating in front of water!)
    [
      [-39, 68, -14.8, 4.8, 2.2, 3.8],
      [-43, 52, -12.6, 4.4, 2.0, 3.6],
      [39, 62, -14.2, 4.8, 2.2, 3.8],
      [42, 44, -11.4, 4.6, 2.0, 3.6],
      [-40, 38, -10.8, 4.4, 2.0, 3.6],
    ].forEach(([mx, my, mz, mw, mh, md], i) => {
      items.push({
        id: `moss-${i}`,
        pos: [mx, my, mz],
        rot: [0.1, i * 1.2, (i % 2 === 0 ? 1 : -1) * 0.1],
        geo: createFracturedRockGeo(mw, mh, md, 220 + i * 3.7),
        wet: false,
        moss: true,
      });
    });

    return { textures: tex, rocks: items };
  }, []);

  useEffect(() => {
    return () => {
      rocks.forEach((r) => r.geo.dispose());
      textures.map.dispose();
      textures.normalMap.dispose();
      textures.roughnessMap.dispose();
    };
  }, [rocks, textures]);

  return (
    <group name="nuranang-waterfall-cliff">
      {rocks.map((r) => (
        <mesh
          key={r.id}
          geometry={r.geo}
          position={r.pos}
          rotation={r.rot}
          castShadow
          receiveShadow
        >
          <meshStandardMaterial
            map={r.moss ? undefined : textures.map}
            normalMap={r.moss ? undefined : textures.normalMap}
            normalScale={r.moss ? undefined : new THREE.Vector2(1.5, 1.5)}
            roughnessMap={r.moss ? undefined : textures.roughnessMap}
            color={r.moss ? '#3a5d31' : r.wet ? '#79858c' : '#b2b4ae'}
            roughness={r.moss ? 0.94 : r.wet ? 0.34 : 0.86}
            metalness={r.moss ? 0.01 : r.wet ? 0.14 : 0.02}
          />
        </mesh>
      ))}
    </group>
  );
}
