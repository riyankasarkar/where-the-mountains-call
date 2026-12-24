import React, { useEffect, useMemo } from 'react';
import * as THREE from 'three';
import { createAsphaltPBR } from '../components/road/RoadSurface';
import { RoadInfrastructure } from '../components/road/RoadInfrastructure';
import { getRoadCenterX, getRoadElevation, getRoadYaw, getWorldHeight, WELCOME_GATE_Z } from './tawangGeography';

/**
 * Upgraded dark-grey asphalt mountain highway draped cleanly over terrain:
 * - Guaranteed terrain-free clearance across center & both edges (stops white snow poke-through!)
 * - Proper physical UV scaling (1 tile per ~24 m — crisp road markings, zero smeared stripe!)
 * - Thick downward stone embankment skirt anchoring the highway into sloping hillsides
 * - Terrain-aware metal crash barriers & reflective roadside posts on steep drop-offs
 */
export function MountainRoad() {
  const { roadGeo, skirtGeo, barrierSamples, signSpecs, asphalt } = useMemo(() => {
    const lengthSegs = 220;
    const zStart = 470;
    const zEnd = -425;
    const halfW = 6.8;

    const positions = [];
    const uvs = [];
    const indices = [];

    const skirtPos = [];
    const skirtIdx = [];

    const samples = [];
    let arcLen = 0;
    let prevX = getRoadCenterX(zStart);
    let prevZ = zStart;

    for (let i = 0; i <= lengthSegs; i++) {
      const t = i / lengthSegs;
      const z = zStart + (zEnd - zStart) * t;
      const cx = getRoadCenterX(z);
      const yaw = getRoadYaw(z);
      const rightX = Math.cos(yaw);
      const rightZ = -Math.sin(yaw);

      arcLen += Math.hypot(cx - prevX, z - prevZ);
      prevX = cx;
      prevZ = z;

      const lx = cx - rightX * halfW;
      const lz = z - rightZ * halfW;
      const rx = cx + rightX * halfW;
      const rz = z + rightZ * halfW;

      // Sample center & BOTH edges to guarantee zero white terrain triangle poking through asphalt!
      const hC = getWorldHeight(cx, z);
      const hL = getWorldHeight(lx, lz);
      const hR = getWorldHeight(rx, rz);
      const yRoad = Math.max(getRoadElevation(z), hC, hL, hR) + 0.62;

      positions.push(lx, yRoad, lz);
      positions.push(rx, yRoad, rz);
      // Physical 1:1 metre UV repeat: 1 dashed segment cycle ≈ 24m
      const vCoord = arcLen / 24.0;
      uvs.push(0, vCoord);
      uvs.push(1, vCoord);

      // Thick stone retaining embankment skirt descending cleanly into the slope
      const skirtDepth = 5.5;
      skirtPos.push(lx, yRoad - 0.05, lz);
      skirtPos.push(lx, yRoad - skirtDepth, lz);
      skirtPos.push(rx, yRoad - 0.05, rz);
      skirtPos.push(rx, yRoad - skirtDepth, rz);

      if (i < lengthSegs) {
        const a = i * 2;
        indices.push(a, a + 2, a + 1, a + 1, a + 2, a + 3);
        const s = i * 4;
        // Left & Right skirts
        skirtIdx.push(s, s + 4, s + 1, s + 1, s + 4, s + 5);
        skirtIdx.push(s + 2, s + 3, s + 6, s + 3, s + 7, s + 6);
      }

      // Check real valley drop-off 6m outside each road edge for realistic barrier placement
      if (i % 4 === 0 && Math.abs(z - WELCOME_GATE_Z) > 14) {
        const dropL = yRoad - getWorldHeight(cx - rightX * (halfW + 6), z - rightZ * (halfW + 6));
        const dropR = yRoad - getWorldHeight(cx + rightX * (halfW + 6), z + rightZ * (halfW + 6));
        samples.push({
          x: cx,
          y: yRoad,
          z,
          leftX: lx + rightX * 0.35,
          rightX: rx - rightX * 0.35,
          leftExposed: dropL > 2.4,
          rightExposed: dropR > 2.4,
        });
      }
    }

    const rGeo = new THREE.BufferGeometry();
    rGeo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
    rGeo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
    rGeo.setIndex(indices);
    rGeo.computeVertexNormals();

    const sGeo = new THREE.BufferGeometry();
    sGeo.setAttribute('position', new THREE.Float32BufferAttribute(skirtPos, 3));
    sGeo.setIndex(skirtIdx);
    sGeo.computeVertexNormals();

    const signs = [
      {
        x: getRoadCenterX(232) + 8.0,
        y: getRoadElevation(232) + 0.5,
        z: 232,
        yaw: getRoadYaw(232),
        label: 'TAWANG 2 KM',
        bg: '#1c5c3b',
        fg: '#f2f2eb',
      },
    ];

    return { roadGeo: rGeo, skirtGeo: sGeo, barrierSamples: samples, signSpecs: signs, asphalt: createAsphaltPBR(512) };
  }, []);

  useEffect(() => {
    return () => {
      roadGeo.dispose();
      skirtGeo.dispose();
      asphalt.dispose();
    };
  }, [roadGeo, skirtGeo, asphalt]);

  return (
    <group name="tawang-mountain-road">
      <mesh geometry={roadGeo} material={asphalt.material} receiveShadow />
      <mesh geometry={skirtGeo} receiveShadow castShadow>
        <meshStandardMaterial color="#6e6b63" roughness={0.94} side={THREE.DoubleSide} />
      </mesh>
      <RoadInfrastructure samples={barrierSamples} signSpecs={signSpecs} />
    </group>
  );
}
