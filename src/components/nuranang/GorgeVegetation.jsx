import React, { useEffect, useMemo, useRef } from 'react';
import * as THREE from 'three';
import { createRng, lerp } from '../../utils/math';
import { fbm } from '../../utils/noise';
import {
  createBroadleafGeometry,
  createCedarGeometry,
  createShrubGeometry,
} from '../shared/RealisticTrees';
import {
  CLIFF_LIP_Z,
  getGorgeRiverX,
  getNuranangHeight,
  getNuranangNormal,
  POOL_CENTER_Z,
} from './nuranangGeography';

/**
 * Dense lush Eastern Himalayan gorge vegetation using organic non-triangular
 * deodar cedars, rounded mossy broadleaf crowns, and damp riverside ferns/shrubs.
 */
export function GorgeVegetation({ treeCount = 2600 }) {
  const cedarRef = useRef();
  const broadleafRef = useRef();
  const shrubRef = useRef();

  const { cGeo, bGeo, sGeo, mat, cedars, broadleafs, shrubs } = useMemo(() => {
    const cg = createCedarGeometry();
    const bg = createBroadleafGeometry();
    const sg = createShrubGeometry();
    const sharedMat = new THREE.MeshStandardMaterial({
      vertexColors: true,
      roughness: 0.91,
      metalness: 0.01,
    });

    const rng = createRng(51908);
    const cList = [];
    const bList = [];
    const sList = [];
    const cTarget = Math.floor(treeCount * 0.56);
    const bTarget = Math.floor(treeCount * 0.3);
    const sTarget = Math.floor(treeCount * 0.32);

    const cPal = [new THREE.Color('#234229'), new THREE.Color('#2d5031'), new THREE.Color('#355a36'), new THREE.Color('#274734')];
    const bPal = [new THREE.Color('#33542b'), new THREE.Color('#426332'), new THREE.Color('#4e6e36'), new THREE.Color('#3a5b30')];
    const sPal = [new THREE.Color('#335d2d'), new THREE.Color('#416d33'), new THREE.Color('#4d7839')];

    let attempts = 0;
    while ((cList.length < cTarget || bList.length < bTarget) && attempts < treeCount * 10) {
      attempts++;
      const x = (rng() * 2 - 1) * 440;
      const z = -340 + rng() * 680;

      // Clear wide multi-stage waterfall zone, plunge pool & hydel facility
      if (Math.abs(x) < 42 && z > CLIFF_LIP_Z - 14 && z < POOL_CENTER_Z + 32) continue;
      if (Math.abs(x - 36) < 14 && Math.abs(z - 46) < 14) continue;
      const rx = getGorgeRiverX(z);
      if (Math.abs(x - rx) < 16.0) continue;

      const y = getNuranangHeight(x, z);
      if (y < 14 || y > 165) continue;
      const { slope } = getNuranangNormal(x, z, 2.0);
      if (slope > 0.45) continue;

      const grove = fbm(x * 0.014 + 4.1, z * 0.014 - 2.3, 3) * 0.5 + 0.5;
      if (rng() > grove * 1.15) continue;

      const sXZ = 0.72 + rng() * 0.98;
      const sY = sXZ * lerp(0.88, 1.32, rng());
      if (y > 62 && cList.length < cTarget) {
        cList.push({
          x,
          y: y - 0.65,
          z,
          sXZ,
          sY,
          rotY: rng() * Math.PI * 2,
          color: cPal[Math.floor(rng() * cPal.length)].clone().multiplyScalar(0.88 + rng() * 0.28),
        });
      } else if (bList.length < bTarget) {
        bList.push({
          x,
          y: y - 0.5,
          z,
          sXZ,
          sY: sXZ * 0.88,
          rotY: rng() * Math.PI * 2,
          color: bPal[Math.floor(rng() * bPal.length)].clone().multiplyScalar(0.88 + rng() * 0.28),
        });
      }
    }

    // Lush shrubs & ferns hugging moist gorge edges, upper cliff rims & boulders
    attempts = 0;
    while (sList.length < sTarget && attempts < sTarget * 10) {
      attempts++;
      const z = -24 + rng() * 250;
      const rx = getGorgeRiverX(z);
      const side = rng() > 0.5 ? 1 : -1;
      const x = z < 4 ? side * (36 + rng() * 28) : rx + side * (16 + rng() * 44);
      if (Math.abs(x - 36) < 12 && Math.abs(z - 46) < 12) continue;

      const y = getNuranangHeight(x, z);
      if (y < 12 || y > 130) continue;
      const { slope } = getNuranangNormal(x, z, 1.8);
      if (slope > 0.48) continue;

      sList.push({
        x,
        y: y - 0.2,
        z,
        sXZ: 0.95 + rng() * 1.45,
        sY: 0.9 + rng() * 1.15,
        rotY: rng() * Math.PI * 2,
        color: sPal[Math.floor(rng() * sPal.length)].clone().multiplyScalar(0.88 + rng() * 0.28),
      });
    }

    return { cGeo: cg, bGeo: bg, sGeo: sg, mat: sharedMat, cedars: cList, broadleafs: bList, shrubs: sList };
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
    fill(broadleafRef.current, broadleafs);
    fill(shrubRef.current, shrubs);
  }, [cedars, broadleafs, shrubs]);

  useEffect(() => {
    return () => {
      cGeo.dispose(); bGeo.dispose(); sGeo.dispose(); mat.dispose();
    };
  }, [cGeo, bGeo, sGeo, mat]);

  return (
    <group name="nuranang-gorge-vegetation">
      <instancedMesh ref={cedarRef} args={[cGeo, mat, cedars.length]} castShadow receiveShadow frustumCulled={false} />
      <instancedMesh ref={broadleafRef} args={[bGeo, mat, broadleafs.length]} castShadow receiveShadow frustumCulled={false} />
      <instancedMesh ref={shrubRef} args={[sGeo, mat, shrubs.length]} receiveShadow frustumCulled={false} />
    </group>
  );
}
