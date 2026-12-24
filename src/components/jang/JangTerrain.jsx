import React, { useEffect, useMemo } from 'react';
import * as THREE from 'three';
import { clamp, smoothstep } from '../../utils/math';
import { fbm } from '../../utils/noise';
import { createTerrainPBRTextures } from '../../terrain/textures';
import { getJangHeight, getJangNormal, getJangRoadX, JANG_WORLD_SIZE } from './JangGeography';

const COL_VALLEY_FOREST = new THREE.Color('#25442b');
const COL_MOSS = new THREE.Color('#395b34');
const COL_MEADOW = new THREE.Color('#5a6b42');
const COL_EARTH_CUT = new THREE.Color('#7d6f58');
const COL_SLATE_ROCK = new THREE.Color('#5b6469');
const COL_WARM_GRANITE = new THREE.Color('#847b6f');
const COL_DISTANT_SNOW = new THREE.Color('#e2ebf1');

/**
 * Sloping Eastern Himalayan hillside terrain for Jang town:
 * - Natural green forested lower slopes & lush town setting (NO snow blanketing town or road!)
 * - Exposed warm rocky highway cuts & retaining earth shoulders
 * - Subtle snow patches strictly on far high-altitude background peaks (y > 142)
 */
export function JangTerrain({ segments = 200 }) {
  const { geo, mat, textures } = useMemo(() => {
    const geometry = new THREE.PlaneGeometry(JANG_WORLD_SIZE, JANG_WORLD_SIZE, segments, segments);
    geometry.rotateX(-Math.PI / 2);

    const pos = geometry.attributes.position;
    const colors = new Float32Array(pos.count * 3);
    const col = new THREE.Color();

    for (let i = 0; i < pos.count; i++) {
      const x = pos.getX(i);
      const z = pos.getZ(i);
      const y = getJangHeight(x, z);
      pos.setY(i, y);

      const { nx, ny, nz, slope } = getJangNormal(x, z, 2.0);
      const nMacro = fbm(x * 0.008 + 1.9, z * 0.008 - 2.6, 3) * 0.5 + 0.5;
      const nFine = fbm(x * 0.036 - 4.1, z * 0.036 + 5.2, 2) * 0.5 + 0.5;
      const sunAspect = clamp(nx * 0.5 + nz * 0.35 + 0.5, 0, 1);

      col.copy(COL_VALLEY_FOREST).lerp(COL_MOSS, smoothstep(18, 72, y));
      const meadowMask = smoothstep(42, 92, y) * (1 - smoothstep(0.28, 0.56, slope));
      col.lerp(COL_MEADOW, meadowMask * 0.48);

      // Rocky mountain-cut cliffs along steep faces
      const rockMask = smoothstep(0.24, 0.5, slope + (nFine - 0.5) * 0.08);
      const rockTone = COL_SLATE_ROCK.clone().lerp(COL_WARM_GRANITE, clamp(nMacro * 0.55 + sunAspect * 0.35, 0, 1));
      col.lerp(rockTone, rockMask);

      // Warm soil shoulders flanking the asphalt highway
      if (z > -255 && z < 275) {
        const dRoad = Math.abs(x - getJangRoadX(z));
        const shoulder = 1 - smoothstep(6.5, 16, dRoad);
        col.lerp(COL_EARTH_CUT, shoulder * 0.62);
      }

      // Snow ONLY on cold high distant ridges (never on Jang town, lower slopes, or the road!)
      const farDist = Math.hypot(x, z + 25);
      if (farDist > 165) {
        const snowNoise = fbm(x * 0.011 + 6.2, z * 0.011 - 3.9, 3) * 0.5 + 0.5;
        const snowMask =
          smoothstep(138, 194, y + (nMacro - 0.5) * 18) *
          (1 - smoothstep(0.32, 0.62, slope)) *
          smoothstep(0.28, 0.72, snowNoise);
        col.lerp(COL_DISTANT_SNOW, snowMask * 0.85);
      }

      col.multiplyScalar((0.88 + 0.12 * smoothstep(14, 72, y)) * (0.92 + nFine * 0.16) * (0.95 + ny * 0.06));
      colors[i * 3] = col.r;
      colors[i * 3 + 1] = col.g;
      colors[i * 3 + 2] = col.b;
    }

    geometry.setAttribute('color', new THREE.BufferAttribute(colors, 3));
    geometry.computeVertexNormals();
    geometry.computeBoundingSphere();

    const tex = createTerrainPBRTextures(512);
    const material = new THREE.MeshStandardMaterial({
      vertexColors: true,
      map: tex.map,
      normalMap: tex.normalMap,
      normalScale: new THREE.Vector2(1.2, 1.2),
      roughnessMap: tex.roughnessMap,
      roughness: 0.94,
      metalness: 0.02,
    });

    return { geo: geometry, mat: material, textures: tex };
  }, [segments]);

  useEffect(() => {
    return () => {
      geo.dispose();
      mat.dispose();
      textures.map.dispose();
      textures.normalMap.dispose();
      textures.roughnessMap.dispose();
    };
  }, [geo, mat, textures]);

  return <mesh name="jang-terrain" geometry={geo} material={mat} castShadow receiveShadow />;
}
