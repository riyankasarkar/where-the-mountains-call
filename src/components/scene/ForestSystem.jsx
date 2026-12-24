import React, { useEffect, useMemo, useRef } from 'react';
import * as THREE from 'three';
import { useFrame } from '@react-three/fiber';
import { generateForestInstances } from '../../terrain/scatterVegetation';
import { createRng } from '../../utils/math';

/**
 * Adds organic wind-sculpted vertex jitter to foliage geometry so trees avoid
 * rigid geometric cone/sphere silhouettes from close-up valley angles.
 */
function jitterFoliageVertices(geo, ampXZ, ampY, seed) {
  const rng = createRng(seed);
  const pos = geo.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const y = pos.getY(i);
    // Keep apex nearly centered while perturbing drooping outer boughs
    const radialScale = y < 0.4 ? 1.0 : 0.4 + rng() * 0.6;
    pos.setX(i, pos.getX(i) + (rng() - 0.5) * ampXZ * radialScale);
    pos.setZ(i, pos.getZ(i) + (rng() - 0.5) * ampXZ * radialScale);
    pos.setY(i, y + (rng() - 0.5) * ampY);
  }
  pos.needsUpdate = true;
  geo.computeVertexNormals();
}

/**
 * Deterministic merger for non-indexed colored geometries with identical attributes.
 */
function mergeColoredParts(parts) {
  let totalVerts = 0;
  const nonIndexed = parts.map(({ geo, colorHex }) => {
    const g = geo.index ? geo.toNonIndexed() : geo.clone();
    g.computeVertexNormals();
    const count = g.attributes.position.count;
    totalVerts += count;

    const c = new THREE.Color(colorHex);
    const colors = new Float32Array(count * 3);
    const pos = g.attributes.position;
    for (let i = 0; i < count; i++) {
      // Natural crown self-occlusion (darker inner base, brighter sunlit crown top)
      const y = pos.getY(i);
      const shade = THREE.MathUtils.clamp(0.75 + y * 0.032, 0.7, 1.12);
      colors[i * 3] = c.r * shade;
      colors[i * 3 + 1] = c.g * shade;
      colors[i * 3 + 2] = c.b * shade;
    }
    g.setAttribute('color', new THREE.BufferAttribute(colors, 3));
    return g;
  });

  const positions = new Float32Array(totalVerts * 3);
  const normals = new Float32Array(totalVerts * 3);
  const colors = new Float32Array(totalVerts * 3);

  let offset = 0;
  for (const g of nonIndexed) {
    const len = g.attributes.position.array.length;
    positions.set(g.attributes.position.array, offset);
    normals.set(g.attributes.normal.array, offset);
    colors.set(g.attributes.color.array, offset);
    offset += len;
    g.dispose();
  }

  const merged = new THREE.BufferGeometry();
  merged.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  merged.setAttribute('normal', new THREE.BufferAttribute(normals, 3));
  merged.setAttribute('color', new THREE.BufferAttribute(colors, 3));
  merged.computeBoundingSphere();
  return merged;
}

/**
 * Species 1: Tall slender sub-alpine Himalayan Silver Fir / Spruce.
 */
function createFirGeometry() {
  const trunk = new THREE.CylinderGeometry(0.16, 0.38, 3.6, 5);
  trunk.translate(0, 1.8, 0);

  const tier1 = new THREE.ConeGeometry(2.05, 3.6, 8);
  jitterFoliageVertices(tier1, 0.42, 0.35, 101);
  tier1.translate(0, 3.7, 0);

  const tier2 = new THREE.ConeGeometry(1.68, 3.4, 8);
  jitterFoliageVertices(tier2, 0.36, 0.3, 202);
  tier2.rotateY(0.5);
  tier2.translate(0, 5.75, 0);

  const tier3 = new THREE.ConeGeometry(1.24, 3.0, 7);
  jitterFoliageVertices(tier3, 0.28, 0.24, 303);
  tier3.rotateY(1.1);
  tier3.translate(0, 7.65, 0);

  const tier4 = new THREE.ConeGeometry(0.76, 2.55, 6);
  jitterFoliageVertices(tier4, 0.16, 0.18, 404);
  tier4.rotateY(0.25);
  tier4.translate(0, 9.4, 0);

  const merged = mergeColoredParts([
    { geo: trunk, colorHex: '#8d735c' },
    { geo: tier1, colorHex: '#b8ccb8' },
    { geo: tier2, colorHex: '#cadaca' },
    { geo: tier3, colorHex: '#dce8db' },
    { geo: tier4, colorHex: '#ebf4ea' },
  ]);

  trunk.dispose();
  tier1.dispose();
  tier2.dispose();
  tier3.dispose();
  tier4.dispose();
  return merged;
}

/**
 * Species 2: Broad, tiered Himalayan Blue Pine / Deodar with wider sweeping boughs.
 */
function createPineGeometry() {
  const trunk = new THREE.CylinderGeometry(0.22, 0.46, 3.4, 5);
  trunk.translate(0, 1.7, 0);

  const tier1 = new THREE.ConeGeometry(2.75, 3.1, 8);
  jitterFoliageVertices(tier1, 0.56, 0.38, 505);
  tier1.translate(0.12, 3.35, -0.08);

  const tier2 = new THREE.ConeGeometry(2.22, 2.9, 8);
  jitterFoliageVertices(tier2, 0.48, 0.34, 606);
  tier2.rotateY(0.62);
  tier2.translate(-0.1, 5.1, 0.12);

  const tier3 = new THREE.ConeGeometry(1.58, 2.65, 7);
  jitterFoliageVertices(tier3, 0.34, 0.25, 707);
  tier3.rotateY(1.2);
  tier3.translate(0.06, 6.85, -0.05);

  const merged = mergeColoredParts([
    { geo: trunk, colorHex: '#866b54' },
    { geo: tier1, colorHex: '#bfd1be' },
    { geo: tier2, colorHex: '#d2e1cf' },
    { geo: tier3, colorHex: '#e6f0e3' },
  ]);

  trunk.dispose();
  tier1.dispose();
  tier2.dispose();
  tier3.dispose();
  return merged;
}

/**
 * Species 3: Mossy Rhododendron / Mountain Oak broadleaf canopy cluster.
 */
function createBroadleafGeometry() {
  const trunk = new THREE.CylinderGeometry(0.17, 0.36, 2.7, 5);
  trunk.translate(0, 1.35, 0);

  const crownMain = new THREE.DodecahedronGeometry(2.3, 1);
  crownMain.scale(1.2, 0.74, 1.1);
  jitterFoliageVertices(crownMain, 0.42, 0.28, 808);
  crownMain.translate(0, 3.65, 0);

  const crownSideA = new THREE.DodecahedronGeometry(1.58, 0);
  crownSideA.scale(1.12, 0.76, 1.0);
  crownSideA.translate(1.28, 3.15, 0.68);

  const crownSideB = new THREE.DodecahedronGeometry(1.44, 0);
  crownSideB.scale(1.06, 0.8, 1.12);
  crownSideB.translate(-1.12, 3.35, -0.58);

  const merged = mergeColoredParts([
    { geo: trunk, colorHex: '#886d57' },
    { geo: crownMain, colorHex: '#dbe5d5' },
    { geo: crownSideA, colorHex: '#cdd9c7' },
    { geo: crownSideB, colorHex: '#e8efe2' },
  ]);

  trunk.dispose();
  crownMain.dispose();
  crownSideA.dispose();
  crownSideB.dispose();
  return merged;
}

function attachWindSway(material, timeUniform, cacheKey) {
  material.onBeforeCompile = (shader) => {
    shader.uniforms.uWindTime = timeUniform;
    shader.vertexShader = shader.vertexShader
      .replace(
        '#include <common>',
        `#include <common>
         uniform float uWindTime;`
      )
      .replace(
        '#include <begin_vertex>',
        `#include <begin_vertex>
         #ifdef USE_INSTANCING
           vec3 instPos = vec3(instanceMatrix[3][0], instanceMatrix[3][1], instanceMatrix[3][2]);
           float swayFactor = smoothstep(1.2, 9.0, position.y);
           float gust = sin(uWindTime * 1.1 + instPos.x * 0.075 + instPos.z * 0.055);
           float flutter = cos(uWindTime * 2.05 + instPos.x * 0.16 - instPos.z * 0.14);
           transformed.x += (gust * 0.15 + flutter * 0.045) * swayFactor;
           transformed.z += (flutter * 0.11) * swayFactor;
         #endif`
      );
  };
  material.customProgramCacheKey = () => cacheKey;
}

function populateInstancedMesh(mesh, list) {
  if (!mesh || !list.length) return;
  const dummy = new THREE.Object3D();
  for (let i = 0; i < list.length; i++) {
    const item = list[i];
    dummy.position.set(item.x, item.y, item.z);
    dummy.rotation.set(item.tiltX, item.rotY, item.tiltZ);
    dummy.scale.set(item.scaleXZ, item.scaleY, item.scaleXZ);
    dummy.updateMatrix();
    mesh.setMatrixAt(i, dummy.matrix);
    mesh.setColorAt(i, item.color);
  }
  mesh.instanceMatrix.needsUpdate = true;
  if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
}

export function ForestSystem({ coniferCount = 6000, broadleafCount = 1800 }) {
  const firRef = useRef();
  const pineRef = useRef();
  const broadleafRef = useRef();
  const windTime = useRef({ value: 0 });

  const { firGeo, pineGeo, broadleafGeo, firMat, pineMat, broadleafMat, instances } = useMemo(() => {
    const fGeo = createFirGeometry();
    const pGeo = createPineGeometry();
    const bGeo = createBroadleafGeometry();

    const makeMat = (roughness, cacheKey) => {
      const m = new THREE.MeshStandardMaterial({
        vertexColors: true,
        roughness,
        metalness: 0.01,
        envMapIntensity: 0.28,
      });
      attachWindSway(m, windTime.current, cacheKey);
      return m;
    };

    return {
      firGeo: fGeo,
      pineGeo: pGeo,
      broadleafGeo: bGeo,
      firMat: makeMat(0.94, 'himalayan-fir-wind-v2'),
      pineMat: makeMat(0.93, 'himalayan-pine-wind-v2'),
      broadleafMat: makeMat(0.91, 'himalayan-broadleaf-wind-v2'),
      instances: generateForestInstances(coniferCount, broadleafCount),
    };
  }, [coniferCount, broadleafCount]);

  useEffect(() => {
    populateInstancedMesh(firRef.current, instances.firs);
    populateInstancedMesh(pineRef.current, instances.pines);
    populateInstancedMesh(broadleafRef.current, instances.broadleaf);
  }, [instances]);

  useFrame((_, delta) => {
    windTime.current.value += Math.min(delta, 0.05);
  });

  useEffect(() => {
    return () => {
      firGeo.dispose();
      pineGeo.dispose();
      broadleafGeo.dispose();
      firMat.dispose();
      pineMat.dispose();
      broadleafMat.dispose();
    };
  }, [firGeo, pineGeo, broadleafGeo, firMat, pineMat, broadleafMat]);

  return (
    <group name="himalayan-forest">
      <instancedMesh
        ref={firRef}
        args={[firGeo, firMat, instances.firs.length]}
        castShadow
        receiveShadow
        frustumCulled={false}
      />
      <instancedMesh
        ref={pineRef}
        args={[pineGeo, pineMat, instances.pines.length]}
        castShadow
        receiveShadow
        frustumCulled={false}
      />
      <instancedMesh
        ref={broadleafRef}
        args={[broadleafGeo, broadleafMat, instances.broadleaf.length]}
        castShadow
        receiveShadow
        frustumCulled={false}
      />
    </group>
  );
}
