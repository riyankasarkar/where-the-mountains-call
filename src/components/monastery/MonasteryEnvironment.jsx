import React, { useEffect, useMemo, useRef } from 'react';
import * as THREE from 'three';
import { createRng, smoothstep, clamp } from '../../utils/math';
import { fbm } from '../../utils/noise';
import { createTerrainPBRTextures } from '../../terrain/textures';
import {
  getMonasteryTerrainHeight,
  getMonasteryTerrainNormal,
  MONASTERY_TERRAIN_SIZE,
  MONASTERY_Y,
} from './monasteryTerrainData';

const COL_DEEP_FOREST = new THREE.Color('#183020');
const COL_MOSS = new THREE.Color('#28442a');
const COL_MEADOW = new THREE.Color('#475835');
const COL_EARTH = new THREE.Color('#5a5343');
const COL_SLATE = new THREE.Color('#454c4f');
const COL_GRANITE = new THREE.Color('#635b51');
const COL_HIGH_FROST = new THREE.Color('#c4cfd7');

/**
 * Dedicated Eastern Himalayan mountain spur terrain and instanced conifer
 * vegetation surrounding Tawang Monastery (zero trees inside compound walls).
 */
export function MonasteryEnvironment({ segments = 196, treeCount = 2400 }) {
  const treeRef = useRef();

  const { terrainGeo, terrainMat, textures, treeGeo, treeMat, treeInstances } = useMemo(() => {
    const geo = new THREE.PlaneGeometry(MONASTERY_TERRAIN_SIZE, MONASTERY_TERRAIN_SIZE, segments, segments);
    geo.rotateX(-Math.PI / 2);

    const pos = geo.attributes.position;
    const colors = new Float32Array(pos.count * 3);
    const col = new THREE.Color();

    for (let i = 0; i < pos.count; i++) {
      const x = pos.getX(i);
      const z = pos.getZ(i);
      const y = getMonasteryTerrainHeight(x, z);
      pos.setY(i, y);

      const { nx, ny, nz, slope } = getMonasteryTerrainNormal(x, z, 2.0);
      const nMacro = fbm(x * 0.0085 + 3.2, z * 0.0085 - 1.9, 3) * 0.5 + 0.5;
      const nFine = fbm(x * 0.036 - 4.1, z * 0.036 + 5.7, 2) * 0.5 + 0.5;
      const sunAspect = clamp(nx * 0.55 + nz * 0.35 + 0.5, 0, 1);

      col.copy(COL_DEEP_FOREST).lerp(COL_MOSS, smoothstep(14, 58, y));
      const meadowMask = smoothstep(42, 74, y + (nMacro - 0.5) * 14) * (1 - smoothstep(0.28, 0.54, slope));
      col.lerp(COL_MEADOW, meadowMask * (0.48 + 0.35 * sunAspect));

      // Warm worn mountain earth right around the outer monastery spur & pathway
      const spurDist = Math.hypot(x / 58, z / 52);
      const earthMask = (1 - smoothstep(0.75, 1.35, spurDist)) * (1 - smoothstep(0.22, 0.44, slope));
      col.lerp(COL_EARTH, earthMask * 0.55);

      const rockMask = clamp(
        Math.max(smoothstep(0.26, 0.52, slope), smoothstep(92, 138, y + (nMacro - 0.5) * 14) * 0.85),
        0,
        1
      );
      const rockTone = COL_SLATE.clone().lerp(COL_GRANITE, clamp(nMacro * 0.55 + sunAspect * 0.35, 0, 1));
      col.lerp(rockTone, rockMask);

      const frostMask =
        smoothstep(148, 208, y + (nMacro - 0.5) * 18) *
        (1 - smoothstep(0.28, 0.62, slope));
      col.lerp(COL_HIGH_FROST, frostMask * 0.72);

      col.multiplyScalar((0.86 + 0.14 * smoothstep(10, 68, y)) * (0.91 + nFine * 0.18) * (0.94 + ny * 0.08));
      colors[i * 3] = col.r;
      colors[i * 3 + 1] = col.g;
      colors[i * 3 + 2] = col.b;
    }

    geo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
    geo.computeVertexNormals();
    geo.computeBoundingSphere();

    const tex = createTerrainPBRTextures(512);
    const mat = new THREE.MeshStandardMaterial({
      vertexColors: true,
      map: tex.map,
      normalMap: tex.normalMap,
      normalScale: new THREE.Vector2(1.4, 1.4),
      roughnessMap: tex.roughnessMap,
      roughness: 0.96,
      metalness: 0.02,
    });

    // Multi-tiered Himalayan pine silhouette for instanced surrounding forest
    const tGeo = new THREE.ConeGeometry(2.3, 9.2, 7);
    tGeo.translate(0, 4.6, 0);
    const tMat = new THREE.MeshStandardMaterial({
      roughness: 0.93,
      metalness: 0.01,
    });

    const rng = createRng(40821);
    const instances = [];
    const palette = [
      new THREE.Color('#193320'),
      new THREE.Color('#213d25'),
      new THREE.Color('#29492a'),
      new THREE.Color('#1c362c'),
    ];

    let attempts = 0;
    while (instances.length < treeCount && attempts < treeCount * 9) {
      attempts++;
      const x = (rng() * 2 - 1) * 440;
      const z = (rng() * 2 - 1) * 440;

      // Strictly keep compound walls, courtyard, and southern approach path clear
      if (Math.abs(x) < 48 && z > -42 && z < 44) continue;
      if (Math.abs(x) < 12 && z >= 42 && z < 116) continue;

      const y = getMonasteryTerrainHeight(x, z);
      if (y < 14 || y > 92) continue;

      const { slope } = getMonasteryTerrainNormal(x, z, 2.0);
      if (slope > 0.44) continue;

      const grove = fbm(x * 0.016 + 2.1, z * 0.016 - 4.3, 3) * 0.5 + 0.5;
      if (rng() > grove * 1.12) continue;

      // Slight height restraint directly beside outer walls so architecture commands skyline
      const wallProximity = smoothstep(48, 86, Math.max(Math.abs(x), Math.abs(z)));
      const sXZ = (0.68 + rng() * 0.88) * (0.72 + wallProximity * 0.28);
      const sY = sXZ * (0.9 + rng() * 0.45);
      const tint = palette[Math.floor(rng() * palette.length)].clone();
      tint.multiplyScalar(0.84 + rng() * 0.34);

      instances.push({ x, y: y - 0.65, z, sXZ, sY, rotY: rng() * Math.PI * 2, color: tint });
    }

    return { terrainGeo: geo, terrainMat: mat, textures: tex, treeGeo: tGeo, treeMat: tMat, treeInstances: instances };
  }, [segments, treeCount]);

  useEffect(() => {
    if (!treeRef.current) return;
    const dummy = new THREE.Object3D();
    treeInstances.forEach((item, i) => {
      dummy.position.set(item.x, item.y, item.z);
      dummy.rotation.set(0, item.rotY, 0);
      dummy.scale.set(item.sXZ, item.sY, item.sXZ);
      dummy.updateMatrix();
      treeRef.current.setMatrixAt(i, dummy.matrix);
      treeRef.current.setColorAt(i, item.color);
    });
    treeRef.current.instanceMatrix.needsUpdate = true;
    if (treeRef.current.instanceColor) treeRef.current.instanceColor.needsUpdate = true;
  }, [treeInstances]);

  useEffect(() => {
    return () => {
      terrainGeo.dispose();
      terrainMat.dispose();
      textures.map.dispose();
      textures.normalMap.dispose();
      textures.roughnessMap.dispose();
      treeGeo.dispose();
      treeMat.dispose();
    };
  }, [terrainGeo, terrainMat, textures, treeGeo, treeMat]);

  return (
    <group name="monastery-environment">
      <mesh geometry={terrainGeo} material={terrainMat} receiveShadow castShadow />
      <instancedMesh
        ref={treeRef}
        args={[treeGeo, treeMat, treeInstances.length]}
        castShadow
        receiveShadow
        frustumCulled={false}
      />
      {/* Subtle ridge overlook marker reference height */}
      <group position={[0, MONASTERY_Y, 0]} />
    </group>
  );
}
