import React, { useEffect, useMemo, useRef } from 'react';
import * as THREE from 'three';
import { createRng, lerp } from '../../utils/math';
import { fbm } from '../../utils/noise';
import {
  createBroadleafGeometry,
  createCedarGeometry,
  createShrubGeometry,
} from '../shared/RealisticTrees';
import { getJangHeight, getJangNormal, getJangRoadX } from './JangGeography';

/**
 * Natural Himalayan vegetation surrounding Jang town & mountain road
 * using organic non-triangular cedar, rounded broadleaf & shrub clusters.
 */
export function JangVegetation({ treeCount = 2400 }) {
  const cedarRef = useRef();
  const broadRef = useRef();
  const shrubRef = useRef();

  const { cGeo, bGeo, sGeo, mat, cedars, broadleafs, shrubs } = useMemo(() => {
    const cg = createCedarGeometry();
    const bg = createBroadleafGeometry();
    const sg = createShrubGeometry();
    const m = new THREE.MeshStandardMaterial({
      vertexColors: true,
      roughness: 0.91,
      metalness: 0.01,
    });

    const rng = createRng(60412);
    const cList = [];
    const bList = [];
    const sList = [];
    const cPal = [new THREE.Color('#23422a'), new THREE.Color('#2c5031'), new THREE.Color('#345835')];
    const bPal = [new THREE.Color('#34532b'), new THREE.Color('#426232'), new THREE.Color('#4e6c36')];
    const sPal = [new THREE.Color('#345b2c'), new THREE.Color('#426932'), new THREE.Color('#4c7438')];

    let attempts = 0;
    while ((cList.length < treeCount * 0.55 || bList.length < treeCount * 0.3) && attempts < treeCount * 10) {
      attempts++;
      const x = (rng() * 2 - 1) * 440;
      const z = -290 + rng() * 580;

      // Clear highway corridor
      const rx = getJangRoadX(Math.max(-245, Math.min(265, z)));
      if (Math.abs(x - rx) < 12.5) continue;

      // Clear Jang town building footprints
      if (z > -62 && z < 28 && x > rx - 18 && x < rx + 58) continue;

      const y = getJangHeight(x, z);
      if (y < 14 || y > 132) continue;
      const { slope } = getJangNormal(x, z, 2.0);
      if (slope > 0.44) continue;

      const grove = fbm(x * 0.014 + 3.1, z * 0.014 - 4.2, 3) * 0.5 + 0.5;
      if (rng() > grove * 1.15) continue;

      const sXZ = 0.72 + rng() * 0.94;
      const sY = sXZ * lerp(0.88, 1.32, rng());
      if (y > 62 && cList.length < treeCount * 0.55) {
        cList.push({ x, y: y - 0.65, z, sXZ, sY, rotY: rng() * Math.PI * 2, color: cPal[Math.floor(rng() * cPal.length)].clone().multiplyScalar(0.88 + rng() * 0.28) });
      } else if (bList.length < treeCount * 0.3) {
        bList.push({ x, y: y - 0.5, z, sXZ, sY: sXZ * 0.88, rotY: rng() * Math.PI * 2, color: bPal[Math.floor(rng() * bPal.length)].clone().multiplyScalar(0.88 + rng() * 0.28) });
      }
    }

    // Bushes & shrubs tucked naturally along road edges & between town terraces
    attempts = 0;
    while (sList.length < 280 && attempts < 2800) {
      attempts++;
      const z = -220 + rng() * 440;
      const rx = getJangRoadX(Math.max(-245, Math.min(265, z)));
      const x = rx + (rng() > 0.5 ? 1 : -1) * (10 + rng() * 48);
      const y = getJangHeight(x, z);
      if (y < 14 || y > 110) continue;
      sList.push({
        x,
        y: y - 0.2,
        z,
        sXZ: 0.9 + rng() * 1.3,
        sY: 0.85 + rng() * 1.05,
        rotY: rng() * Math.PI * 2,
        color: sPal[Math.floor(rng() * sPal.length)].clone().multiplyScalar(0.88 + rng() * 0.28),
      });
    }

    return { cGeo: cg, bGeo: bg, sGeo: sg, mat: m, cedars: cList, broadleafs: bList, shrubs: sList };
  }, [treeCount]);

  useEffect(() => {
    const dummy = new THREE.Object3D();
    const fill = (mesh, list) => {
      if (!mesh || !list.length) return;
      list.forEach((item, i) => {
        dummy.position.set(item.x, item.y, item.z);
        dummy.rotation.set(0, item.rotY, 0);
        dummy.scale.set(item.sXZ, item.sY, item.sXZ);
        dummy.updateMatrix();
        mesh.setMatrixAt(i, dummy.matrix);
        mesh.setColorAt(i, item.color);
      });
      mesh.instanceMatrix.needsUpdate = true;
      if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
    };
    fill(cedarRef.current, cedars);
    fill(broadRef.current, broadleafs);
    fill(shrubRef.current, shrubs);
  }, [cedars, broadleafs, shrubs]);

  useEffect(() => {
    return () => {
      cGeo.dispose(); bGeo.dispose(); sGeo.dispose(); mat.dispose();
    };
  }, [cGeo, bGeo, sGeo, mat]);

  return (
    <group name="jang-vegetation">
      <instancedMesh ref={cedarRef} args={[cGeo, mat, cedars.length]} castShadow receiveShadow frustumCulled={false} />
      <instancedMesh ref={broadRef} args={[bGeo, mat, broadleafs.length]} castShadow receiveShadow frustumCulled={false} />
      <instancedMesh ref={shrubRef} args={[sGeo, mat, shrubs.length]} receiveShadow frustumCulled={false} />
    </group>
  );
}
