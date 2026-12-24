import React, { useEffect, useMemo } from 'react';
import * as THREE from 'three';
import { createAsphaltPBR } from '../road/RoadSurface';
import { RoadInfrastructure } from '../road/RoadInfrastructure';
import { JangBuildings } from './JangBuildings';
import { getJangHeight, getJangRoadX, getJangRoadY, getJangRoadYaw } from './JangGeography';

/**
 * Complete Jang town streetscape & highway corridor:
 * - Dark-grey weathered asphalt NH-13 highway (100% isolated from terrain snow!)
 * - Concrete retaining embankment skirts & exposed-edge metal crash barriers
 * - Reflective roadside posts & directional signs (JANG / NURANANG FALLS 2 KM)
 * - Parking pull-off apron overlooking the western valley
 * - Connecting paved side street ascending the terraced eastern hillside
 * - Streetlights & utility poles with sagging overhead catenary wires
 * - Handcrafted varied residential & commercial JangBuildings
 */
export function JangTown() {
  const { roadGeo, skirtGeo, sideRoadGeo, wireGeos, poleSpecs, barrierSamples, signSpecs, asphalt } = useMemo(() => {
    const lengthSegs = 180;
    const zStart = 265;
    const zEnd = -245;
    const halfW = 6.8;

    const positions = [];
    const uvs = [];
    const indices = [];
    const skirtPos = [];
    const skirtIdx = [];
    const samples = [];
    const poles = [];
    const wires = [];

    let arcLen = 0;
    let prevX = getJangRoadX(zStart);
    let prevZ = zStart;

    for (let i = 0; i <= lengthSegs; i++) {
      const t = i / lengthSegs;
      const z = zStart + (zEnd - zStart) * t;
      const cx = getJangRoadX(z);
      const yaw = getJangRoadYaw(z);
      const rightX = Math.cos(yaw);
      const rightZ = -Math.sin(yaw);

      arcLen += Math.hypot(cx - prevX, z - prevZ);
      prevX = cx;
      prevZ = z;

      const lx = cx - rightX * halfW;
      const lz = z - rightZ * halfW;
      const rx = cx + rightX * halfW;
      const rz = z + rightZ * halfW;

      const yRoad = Math.max(getJangRoadY(z), getJangHeight(cx, z), getJangHeight(lx, lz), getJangHeight(rx, rz)) + 0.58;

      positions.push(lx, yRoad, lz, rx, yRoad, rz);
      uvs.push(0, arcLen / 24.0, 1, arcLen / 24.0);

      skirtPos.push(lx, yRoad - 0.05, lz, lx, yRoad - 5.2, lz, rx, yRoad - 0.05, rz, rx, yRoad - 5.2, rz);

      if (i < lengthSegs) {
        const a = i * 2;
        indices.push(a, a + 2, a + 1, a + 1, a + 2, a + 3);
        const s = i * 4;
        skirtIdx.push(s, s + 4, s + 1, s + 1, s + 4, s + 5);
        skirtIdx.push(s + 2, s + 3, s + 6, s + 3, s + 7, s + 6);
      }

      // Exposed drop-off metal crash barriers ONLY outside town storefronts & where steep
      const inTownCore = z < 26 && z > -60;
      if (!inTownCore && i % 4 === 0) {
        const dropL = yRoad - getJangHeight(cx - rightX * (halfW + 6), z - rightZ * (halfW + 6));
        const dropR = yRoad - getJangHeight(cx + rightX * (halfW + 6), z + rightZ * (halfW + 6));
        samples.push({
          x: cx,
          y: yRoad,
          z,
          leftX: lx + rightX * 0.35,
          rightX: rx - rightX * 0.35,
          leftExposed: dropL > 2.2,
          rightExposed: dropR > 2.2,
        });
      }

      // Utility poles & streetlights running along the town main street
      if (z <= 42 && z >= -78 && i % 7 === 0) {
        const px = cx - rightX * (halfW + 1.2);
        const pz = z - rightZ * (halfW + 1.2);
        poles.push({ x: px, y: yRoad, z: pz, yaw });
      }
    }

    // Sagging catenary power wires linking consecutive utility poles
    for (let i = 0; i < poles.length - 1; i++) {
      const a = poles[i];
      const b = poles[i + 1];
      const pts = [];
      for (let k = 0; k <= 8; k++) {
        const f = k / 8;
        pts.push(
          new THREE.Vector3(
            THREE.MathUtils.lerp(a.x, b.x, f),
            THREE.MathUtils.lerp(a.y + 6.9, b.y + 6.9, f) - Math.sin(f * Math.PI) * 0.72,
            THREE.MathUtils.lerp(a.z, b.z, f)
          )
        );
      }
      wires.push(new THREE.BufferGeometry().setFromPoints(pts));
    }

    // Branching paved connecting road climbing from town center (z = -18) east into residential terrace
    const sidePos = [];
    const sideUv = [];
    const sideIdx = [];
    const startX = getJangRoadX(-18) + 6;
    for (let i = 0; i <= 18; i++) {
      const f = i / 18;
      const sx = startX + f * 48;
      const sz = -18 + Math.sin(f * Math.PI) * 8;
      const sy = getJangHeight(sx, sz) + 0.55;
      sidePos.push(sx, sy, sz - 3.0, sx, sy, sz + 3.0);
      sideUv.push(0, f * 3, 1, f * 3);
      if (i < 18) {
        const a = i * 2;
        sideIdx.push(a, a + 2, a + 1, a + 1, a + 2, a + 3);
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

    const srGeo = new THREE.BufferGeometry();
    srGeo.setAttribute('position', new THREE.Float32BufferAttribute(sidePos, 3));
    srGeo.setAttribute('uv', new THREE.Float32BufferAttribute(sideUv, 2));
    srGeo.setIndex(sideIdx);
    srGeo.computeVertexNormals();

    const signs = [
      {
        x: getJangRoadX(52) + 8.6,
        y: getJangRoadY(52) + 0.45,
        z: 52,
        yaw: getJangRoadYaw(52),
        label: 'JANG · 2,400 m',
        bg: '#1c5c3b',
        fg: '#f2f2eb',
      },
      {
        x: getJangRoadX(-88) + 8.6,
        y: getJangRoadY(-88) + 0.45,
        z: -88,
        yaw: getJangRoadYaw(-88),
        label: 'FALLS 2 KM ↑',
        bg: '#d9a429',
        fg: '#1a1b1c',
      },
    ];

    return {
      roadGeo: rGeo,
      skirtGeo: sGeo,
      sideRoadGeo: srGeo,
      wireGeos: wires,
      poleSpecs: poles,
      barrierSamples: samples,
      signSpecs: signs,
      asphalt: createAsphaltPBR(512),
    };
  }, []);

  useEffect(() => {
    return () => {
      roadGeo.dispose();
      skirtGeo.dispose();
      sideRoadGeo.dispose();
      wireGeos.forEach((w) => w.dispose());
      asphalt.dispose();
    };
  }, [roadGeo, skirtGeo, sideRoadGeo, wireGeos, asphalt]);

  const pulloffX = getJangRoadX(-20) - 10.5;
  const pulloffY = getJangRoadY(-20) + 0.52;

  return (
    <group name="jang-town-complete">
      {/* Dark-grey weathered asphalt NH-13 main highway */}
      <mesh geometry={roadGeo} material={asphalt.material} receiveShadow />
      <mesh geometry={skirtGeo} receiveShadow castShadow>
        <meshStandardMaterial color="#6e6b63" roughness={0.94} side={THREE.DoubleSide} />
      </mesh>

      {/* Connecting hillside paved side road */}
      <mesh geometry={sideRoadGeo} receiveShadow>
        <meshStandardMaterial color="#404347" roughness={0.94} polygonOffset polygonOffsetFactor={-1} />
      </mesh>

      {/* Roadside viewpoint parking pull-off apron with low concrete retaining parapet */}
      <mesh position={[pulloffX, pulloffY, -20]} receiveShadow>
        <boxGeometry args={[10.5, 0.4, 24.0]} />
        <meshStandardMaterial color="#3c4044" roughness={0.92} />
      </mesh>
      <mesh position={[pulloffX - 5.0, pulloffY + 0.45, -20]} castShadow receiveShadow>
        <boxGeometry args={[0.45, 0.65, 24.0]} />
        <meshStandardMaterial color="#858279" roughness={0.94} />
      </mesh>

      {/* Low stone terrace retaining walls anchoring upper eastern residential hillside rows */}
      <mesh position={[getJangRoadX(-16) + 21.8, getJangRoadY(-16) + 2.8, -16]} rotation={[0, getJangRoadYaw(-16), 0]} castShadow receiveShadow>
        <boxGeometry args={[1.1, 4.4, 72.0]} />
        <meshStandardMaterial color="#6e6b62" roughness={0.96} />
      </mesh>
      <mesh position={[getJangRoadX(-16) + 39.5, getJangRoadY(-16) + 6.4, -16]} rotation={[0, getJangRoadYaw(-16), 0]} castShadow receiveShadow>
        <boxGeometry args={[1.1, 4.8, 66.0]} />
        <meshStandardMaterial color="#6b685f" roughness={0.96} />
      </mesh>

      {/* Modest wooden benches & provision crates tucked neatly along shopfront sidewalk */}
      {[14, -2, -26].map((bz) => (
        <mesh
          key={bz}
          position={[getJangRoadX(bz) + 7.9, getJangRoadY(bz) + 0.85, bz]}
          rotation={[0, getJangRoadYaw(bz), 0]}
          castShadow
        >
          <boxGeometry args={[0.7, 0.55, 1.85]} />
          <meshStandardMaterial color="#59412e" roughness={0.88} />
        </mesh>
      ))}

      <RoadInfrastructure samples={barrierSamples} signSpecs={signSpecs} />

      {/* Utility poles & streetlights along Jang main street */}
      {poleSpecs.map((p, i) => (
        <group key={i} position={[p.x, p.y, p.z]} rotation={[0, p.yaw, 0]}>
          <mesh position={[0, 3.6, 0]} castShadow>
            <cylinderGeometry args={[0.11, 0.16, 7.2, 7]} />
            <meshStandardMaterial color="#4a4844" roughness={0.78} metalness={0.35} />
          </mesh>
          <mesh position={[0, 6.8, 0]}>
            <boxGeometry args={[1.4, 0.14, 0.14]} />
            <meshStandardMaterial color="#3c3c3c" roughness={0.6} />
          </mesh>
          <mesh position={[0.65, 6.5, 0]}>
            <sphereGeometry args={[0.18, 8, 8]} />
            <meshStandardMaterial color="#fff1d2" emissive="#ffd99a" emissiveIntensity={0.4} />
          </mesh>
        </group>
      ))}
      {wireGeos.map((g, i) => (
        <line key={i} geometry={g}>
          <lineBasicMaterial color="#232528" />
        </line>
      ))}

      {/* Individually varied hillside town buildings */}
      <JangBuildings />

      {/* Distant atmospheric Nuranang waterfall hint far down-gorge (foreshadows next chapter!) */}
      <group position={[getJangRoadX(-260) - 24, 28, -320]}>
        <mesh>
          <planeGeometry args={[28, 56]} />
          <meshBasicMaterial color="#d8e6ed" transparent opacity={0.42} side={THREE.DoubleSide} fog />
        </mesh>
      </group>
    </group>
  );
}
