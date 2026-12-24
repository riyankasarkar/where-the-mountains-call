import React, { useEffect, useMemo, useRef } from 'react';
import * as THREE from 'three';
import { useFrame } from '@react-three/fiber';
import { buildWorldMainTerrain, buildWorldOuterTerrain } from './buildWorldTerrain';
import { createTerrainPBRTextures } from '../terrain/textures';
import { createBroadleafGeometry, createCedarGeometry } from '../components/shared/RealisticTrees';
import { createRng, lerp, smoothstep } from '../utils/math';
import { fbm } from '../utils/noise';
import {
  getRoadCenterX,
  getWorldHeight,
  getWorldNormal,
  MONASTERY_POS,
  WELCOME_GATE_Z,
} from './tawangGeography';

function attachOrganicRockAndCloudShadow(material, timeUniform, cacheKey) {
  material.onBeforeCompile = (shader) => {
    shader.uniforms.uCloudTime = timeUniform;
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', `#include <common>\nvarying vec3 vWorldPosT;\nvarying vec3 vWorldNormT;`)
      .replace(
        '#include <worldpos_vertex>',
        `#include <worldpos_vertex>\nvWorldPosT = (modelMatrix * vec4(transformed, 1.0)).xyz;\nvWorldNormT = normalize(mat3(modelMatrix) * objectNormal);`
      );
    shader.fragmentShader = shader.fragmentShader
      .replace(
        '#include <common>',
        `#include <common>
         uniform float uCloudTime;
         varying vec3 vWorldPosT;
         varying vec3 vWorldNormT;
         float wHash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
         float wNoise(vec2 p) {
           vec2 i = floor(p); vec2 f = fract(p); f = f * f * (3.0 - 2.0 * f);
           return mix(mix(wHash(i), wHash(i + vec2(1.0, 0.0)), f.x), mix(wHash(i + vec2(0.0, 1.0)), wHash(i + vec2(1.0, 1.0)), f.x), f.y);
         }`
      )
      .replace(
        '#include <color_fragment>',
        `#include <color_fragment>
         // Organic multi-scale fBM rock breakup (replaces repetitive horizontal stripes!)
         float cliffMask = smoothstep(0.24, 0.56, clamp(1.0 - vWorldNormT.y, 0.0, 1.0));
         float rA = wNoise(vWorldPosT.xz * 0.022 + vWorldPosT.y * 0.015);
         float rB = wNoise(vWorldPosT.xz * 0.075 - vWorldPosT.y * 0.045);
         diffuseColor.rgb *= 1.0 + ((rA * 0.6 + rB * 0.4) - 0.5) * 0.22 * cliffMask;

         // Gentle drifting cloud shadows synced along Himalayan wind vector
         vec2 cUv = vWorldPosT.xz * 0.0022 + vec2(-uCloudTime * 0.009, uCloudTime * 0.0036);
         float cMask = wNoise(cUv) * 0.62 + wNoise(cUv * 2.2 + 4.1) * 0.38;
         diffuseColor.rgb *= mix(0.8, 1.04, smoothstep(0.32, 0.72, cMask));`
      );
  };
  material.customProgramCacheKey = () => cacheKey;
}

/**
 * Renders the continuous Eastern Himalayan terrain with patchy high-altitude snow
 * & multi-species organic (non-triangular) instanced cedar/broadleaf forests.
 */
export function WorldTerrainAndForest({ terrainSegments = 224, outerSegments = 112, treeCount = 5400 }) {
  const cedarRef = useRef();
  const broadleafRef = useRef();
  const timeUniform = useRef({ value: 0 });

  const { mainGeo, outerGeo, textures, mainMat, outerMat, cedarGeo, broadGeo, treeMat, cedars, broadleafs } = useMemo(() => {
    const mGeo = buildWorldMainTerrain(terrainSegments);
    const oGeo = buildWorldOuterTerrain(outerSegments);
    const tex = createTerrainPBRTextures(512);

    const mMat = new THREE.MeshStandardMaterial({
      vertexColors: true,
      map: tex.map,
      normalMap: tex.normalMap,
      normalScale: new THREE.Vector2(1.25, 1.25),
      roughnessMap: tex.roughnessMap,
      roughness: 0.94,
      metalness: 0.02,
    });
    attachOrganicRockAndCloudShadow(mMat, timeUniform.current, 'tawang-world-main-v2');

    const oMat = new THREE.MeshStandardMaterial({
      vertexColors: true,
      roughness: 0.96,
      metalness: 0.01,
    });
    attachOrganicRockAndCloudShadow(oMat, timeUniform.current, 'tawang-world-outer-v2');

    const cGeo = createCedarGeometry();
    const bGeo = createBroadleafGeometry();
    const tMat = new THREE.MeshStandardMaterial({
      vertexColors: true,
      roughness: 0.91,
      metalness: 0.01,
    });

    const rng = createRng(88421);
    const cedarList = [];
    const broadList = [];
    const cedarTarget = Math.floor(treeCount * 0.58);
    const broadTarget = treeCount - cedarTarget;

    const cedarPal = [
      new THREE.Color('#23422a'),
      new THREE.Color('#2c4d32'),
      new THREE.Color('#1f3b28'),
      new THREE.Color('#325638'),
    ];
    const broadPal = [
      new THREE.Color('#34522e'),
      new THREE.Color('#426134'),
      new THREE.Color('#4d6836'),
      new THREE.Color('#3b5932'),
    ];

    let attempts = 0;
    while ((cedarList.length < cedarTarget || broadList.length < broadTarget) && attempts < treeCount * 10) {
      attempts++;
      const x = (rng() * 2 - 1) * 660;
      const z = -540 + rng() * 1020;

      if (z > -465 && z < 490) {
        const dRoad = Math.abs(x - getRoadCenterX(z));
        if (dRoad < 12.5) continue;
        if (Math.abs(z - WELCOME_GATE_Z) < 22 && dRoad < 24) continue;
      }

      const mx = x - MONASTERY_POS.x;
      const mz = z - MONASTERY_POS.z;
      if (Math.abs(mx) < 56 && Math.abs(mz) < 48) continue;
      if (Math.abs(mx - 6) < 16 && mz <= -40 && mz > -135) continue;

      const y = getWorldHeight(x, z);
      if (y < 14 || y > 96) continue; // Keep upper snowy peaks naturally above treeline!

      const { slope } = getWorldNormal(x, z, 2.2);
      if (slope > 0.44) continue;

      const glade = fbm(x * 0.008 - 3.2, z * 0.008 + 2.1, 3) * 0.5 + 0.5;
      if (glade < 0.34 && rng() < 0.85) continue;

      const grove = fbm(x * 0.014 + 5.4, z * 0.014 - 3.1, 3) * 0.5 + 0.5;
      const treelineFade = 1 - smoothstep(72, 96, y);
      if (rng() > grove * treelineFade * 1.2 + 0.05) continue;

      const altDwarf = lerp(1.0, 0.62, smoothstep(68, 95, y));
      const scaleXZ = 0.72 + rng() * 0.96;
      const scaleY = scaleXZ * (0.9 + rng() * 0.48) * altDwarf;

      const pickCedar = y > 58 ? rng() > 0.25 : rng() > 0.55;
      if (pickCedar && cedarList.length < cedarTarget) {
        const c = cedarPal[Math.floor(rng() * cedarPal.length)].clone().multiplyScalar(0.86 + rng() * 0.3);
        cedarList.push({ x, y: y - 0.65, z, scaleXZ, scaleY, rotY: rng() * Math.PI * 2, color: c });
      } else if (broadList.length < broadTarget) {
        const c = broadPal[Math.floor(rng() * broadPal.length)].clone().multiplyScalar(0.86 + rng() * 0.3);
        broadList.push({ x, y: y - 0.55, z, scaleXZ, scaleY: scaleY * 0.88, rotY: rng() * Math.PI * 2, color: c });
      }
    }

    return {
      mainGeo: mGeo,
      outerGeo: oGeo,
      textures: tex,
      mainMat: mMat,
      outerMat: oMat,
      cedarGeo: cGeo,
      broadGeo: bGeo,
      treeMat: tMat,
      cedars: cedarList,
      broadleafs: broadList,
    };
  }, [terrainSegments, outerSegments, treeCount]);

  useEffect(() => {
    const dummy = new THREE.Object3D();
    const fill = (mesh, list) => {
      if (!mesh) return;
      list.forEach((item, i) => {
        dummy.position.set(item.x, item.y, item.z);
        dummy.rotation.set(0, item.rotY, 0);
        dummy.scale.set(item.scaleXZ, item.scaleY, item.scaleXZ);
        dummy.updateMatrix();
        mesh.setMatrixAt(i, dummy.matrix);
        mesh.setColorAt(i, item.color);
      });
      mesh.instanceMatrix.needsUpdate = true;
      if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
    };
    fill(cedarRef.current, cedars);
    fill(broadleafRef.current, broadleafs);
  }, [cedars, broadleafs]);

  useFrame((_, delta) => {
    timeUniform.current.value += Math.min(delta, 0.05);
  });

  useEffect(() => {
    return () => {
      mainGeo.dispose(); outerGeo.dispose();
      textures.map.dispose(); textures.normalMap.dispose(); textures.roughnessMap.dispose();
      mainMat.dispose(); outerMat.dispose();
      cedarGeo.dispose(); broadGeo.dispose(); treeMat.dispose();
    };
  }, [mainGeo, outerGeo, textures, mainMat, outerMat, cedarGeo, broadGeo, treeMat]);

  return (
    <group name="tawang-world-terrain-and-forest">
      <mesh geometry={mainGeo} material={mainMat} castShadow receiveShadow />
      <mesh geometry={outerGeo} material={outerMat} receiveShadow />
      <instancedMesh ref={cedarRef} args={[cedarGeo, treeMat, cedars.length]} castShadow receiveShadow frustumCulled={false} />
      <instancedMesh ref={broadleafRef} args={[broadGeo, treeMat, broadleafs.length]} castShadow receiveShadow frustumCulled={false} />
    </group>
  );
}
