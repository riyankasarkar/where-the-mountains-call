import React, { useEffect, useMemo } from 'react';
import * as THREE from 'three';
import { clamp, smoothstep } from '../../utils/math';
import { fbm } from '../../utils/noise';
import { createTerrainPBRTextures } from '../../terrain/textures';
import {
  CLIFF_LIP_Z,
  getNuranangHeight,
  getNuranangNormal,
  GORGE_SIZE,
  POOL_CENTER_Z,
  POOL_LEVEL_Y,
} from './nuranangGeography';

// Natural bright Himalayan gorge palette (lush green lower gorge, zero black mud,
// subtle snow dusting ONLY on far high distant peaks above y = 168 m!)
const COL_DEEP_FOREST = new THREE.Color('#27472c');
const COL_MOSS = new THREE.Color('#395c34');
const COL_ALPINE = new THREE.Color('#5a6d42');
const COL_WET_SLATE = new THREE.Color('#4a5459');
const COL_CLIFF_SLATE = new THREE.Color('#646d70');
const COL_WARM_GRANITE = new THREE.Color('#867e72');
const COL_LICHEN_MOSS = new THREE.Color('#4e6343');
const COL_HIGH_PEAK_SNOW = new THREE.Color('#dde7ee');

export function GorgeTerrain({ segments = 216 }) {
  const { geo, mat, textures } = useMemo(() => {
    const geometry = new THREE.PlaneGeometry(GORGE_SIZE, GORGE_SIZE, segments, segments);
    geometry.rotateX(-Math.PI / 2);

    const pos = geometry.attributes.position;
    const colors = new Float32Array(pos.count * 3);
    const col = new THREE.Color();

    for (let i = 0; i < pos.count; i++) {
      const x = pos.getX(i);
      const z = pos.getZ(i);
      const y = getNuranangHeight(x, z);
      pos.setY(i, y);

      const { nx, ny, nz, slope } = getNuranangNormal(x, z, 2.0);
      const nMacro = fbm(x * 0.008 + 1.4, z * 0.008 - 2.2, 3) * 0.5 + 0.5;
      const nFine = fbm(x * 0.036 - 3.1, z * 0.036 + 5.7, 2) * 0.5 + 0.5;
      const sunAspect = clamp(nx * 0.5 + nz * 0.3 + 0.5, 0, 1);

      col.copy(COL_DEEP_FOREST).lerp(COL_MOSS, smoothstep(14, 76, y));
      const meadowMask = smoothstep(56, 128, y) * (1 - smoothstep(0.28, 0.56, slope));
      col.lerp(COL_ALPINE, meadowMask * 0.48);

      // Exposed natural fractured rock faces (bright readable stone tones, zero black wash)
      const rockMask = smoothstep(0.22, 0.5, slope + (nFine - 0.5) * 0.1);
      const rockTone = COL_CLIFF_SLATE.clone().lerp(COL_WARM_GRANITE, clamp(nMacro * 0.5 + sunAspect * 0.35, 0, 1));
      if (nFine > 0.46 && y < 126) rockTone.lerp(COL_LICHEN_MOSS, 0.42);
      col.lerp(rockTone, rockMask);

      // Subtle cool damp darkening strictly behind waterfall splash zone & pool basin
      const distFalls = Math.hypot(x * 0.72, z - (CLIFF_LIP_Z + 6));
      const distPool = Math.hypot(x, z - POOL_CENTER_Z);
      const wetZone = Math.max(
        1 - smoothstep(28, 62, distFalls),
        (1 - smoothstep(18, 42, distPool)) * (1 - smoothstep(POOL_LEVEL_Y, POOL_LEVEL_Y + 22, y))
      );
      col.lerp(COL_WET_SLATE, wetZone * 0.52);

      // Delicate high-altitude frost strictly on FAR distant soaring peaks (NOT the waterfall or gorge!)
      const farDist = Math.hypot(x, z + 60);
      if (farDist > 260) {
        const snowPatch = fbm(x * 0.012 + 5.1, z * 0.012 - 3.3, 3) * 0.5 + 0.5;
        const snowMask =
          smoothstep(168, 224, y) *
          (1 - smoothstep(0.32, 0.62, slope)) *
          smoothstep(0.28, 0.75, snowPatch);
        col.lerp(COL_HIGH_PEAK_SNOW, snowMask * 0.78);
      }

      col.multiplyScalar((0.88 + 0.12 * smoothstep(12, 74, y)) * (0.92 + nFine * 0.16) * (0.94 + ny * 0.08));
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
      normalScale: new THREE.Vector2(1.25, 1.25),
      roughnessMap: tex.roughnessMap,
      roughness: 0.92,
      metalness: 0.02,
    });

    // Organic multi-scale fBM rock breakup (replaces artificial horizontal sin stripes!)
    material.onBeforeCompile = (shader) => {
      shader.vertexShader = shader.vertexShader
        .replace('#include <common>', `#include <common>\nvarying vec3 vGPos;\nvarying vec3 vGNorm;`)
        .replace(
          '#include <worldpos_vertex>',
          `#include <worldpos_vertex>\nvGPos = (modelMatrix * vec4(transformed, 1.0)).xyz;\nvGNorm = normalize(mat3(modelMatrix) * objectNormal);`
        );
      shader.fragmentShader = shader.fragmentShader
        .replace(
          '#include <common>',
          `#include <common>
           varying vec3 vGPos;
           varying vec3 vGNorm;
           float gh(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
           float gn(vec2 p) {
             vec2 i = floor(p); vec2 f = fract(p); f = f*f*(3.0-2.0*f);
             return mix(mix(gh(i), gh(i+vec2(1,0)), f.x), mix(gh(i+vec2(0,1)), gh(i+vec2(1,1)), f.x), f.y);
           }`
        )
        .replace(
          '#include <color_fragment>',
          `#include <color_fragment>
           float steep = clamp(1.0 - vGNorm.y, 0.0, 1.0);
           float rockA = gn(vGPos.xz * 0.028 + vGPos.y * 0.018);
           float rockB = gn(vGPos.xz * 0.085 - vGPos.y * 0.052);
           diffuseColor.rgb *= 1.0 + ((rockA * 0.6 + rockB * 0.4) - 0.5) * 0.24 * smoothstep(0.24, 0.56, steep);`
        );
    };
    material.customProgramCacheKey = () => 'nuranang-gorge-terrain-v2';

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

  return <mesh name="nuranang-gorge-terrain" geometry={geo} material={mat} castShadow receiveShadow />;
}
