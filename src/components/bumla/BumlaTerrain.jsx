import React, { useEffect, useMemo } from 'react';
import * as THREE from 'three';
import { clamp, lerp, smoothstep } from '../../utils/math';
import { fbm } from '../../utils/noise';
import { createAsphaltPBR } from '../road/RoadSurface';
import {
  BUMLA_WORLD_SIZE,
  getBumlaHeight,
  getBumlaNormal,
  getBumlaRoadX,
  getBumlaRoadY,
  getBumlaRoadYaw,
} from './bumlaGeography';

function createRockyBumpTex(size = 256) {
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  const img = ctx.createImageData(size, size);
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const n1 = fbm((x / size) * 10 + 1.2, (y / size) * 10 - 2.3, 4) * 0.5 + 0.5;
      const n2 = fbm((x / size) * 28 - 4.1, (y / size) * 28 + 1.8, 3) * 0.5 + 0.5;
      const v = Math.round(clamp(75 + (n1 * 0.65 + n2 * 0.35) * 165, 0, 255));
      const p = (y * size + x) * 4;
      img.data[p] = v;
      img.data[p + 1] = v;
      img.data[p + 2] = v;
      img.data[p + 3] = 255;
    }
  }
  ctx.putImageData(img, 0, 0);
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(16, 16);
  tex.needsUpdate = true;
  return tex;
}

/**
 * High-detail rugged rocky Bumla Pass terrain:
 *  - Dense 216x216 subdivision with micro-bump rock relief
 *  - Dark weathered scree, wet mountain mud/gravel & iron-brown alpine earth
 *  - Restrained patchy high-elevation snow (never uniform white sheet!)
 *  - Dark-grey asphalt approach road cleanly elevated above terrain
 */
export function BumlaTerrain({ segments = 216 }) {
  const { terrainGeo, bumpTex, roadGeo, skirtGeo, asphalt } = useMemo(() => {
    const geo = new THREE.PlaneGeometry(BUMLA_WORLD_SIZE, BUMLA_WORLD_SIZE, segments, segments);
    geo.rotateX(-Math.PI / 2);

    const pos = geo.attributes.position;
    const colors = new Float32Array(pos.count * 3);
    const cDarkSlate = new THREE.Color('#3b3e42');
    const cScree = new THREE.Color('#666259');
    const cRustEarth = new THREE.Color('#5c5141');
    const cOliveTundra = new THREE.Color('#4c4f38');
    const cSnow = new THREE.Color('#ced8de');
    const out = new THREE.Color();

    for (let i = 0; i < pos.count; i++) {
      const x = pos.getX(i);
      const z = pos.getZ(i);
      const y = getBumlaHeight(x, z);
      pos.setY(i, y);

      const { slope } = getBumlaNormal(x, z, 2.0);
      const patch = fbm(x * 0.017 + 3.2, z * 0.017 - 1.4, 3) * 0.5 + 0.5;
      const micro = fbm(x * 0.055, z * 0.055, 3) * 0.5 + 0.5;

      out.copy(cScree).lerp(cRustEarth, patch * 0.52);
      out.lerp(cDarkSlate, smoothstep(0.22, 0.54, slope) * 0.8);
      if (y < 64 && slope < 0.32) {
        out.lerp(cOliveTundra, (1 - smoothstep(46, 64, y)) * patch * 0.38);
      }

      // Keep pass plaza & immediate rocky foreground visibly dark earth/stone; snow collects on higher flanks
      const plazaKeepClear = smoothstep(28, 66, Math.hypot(x, z + 6));
      const altSnow = smoothstep(64, 108, y + (patch - 0.5) * 26);
      const slopeMask = 1 - smoothstep(0.3, 0.6, slope);
      const drift = smoothstep(0.42, 0.78, patch * 0.72 + micro * 0.28);
      out.lerp(cSnow, clamp(altSnow * slopeMask * drift * plazaKeepClear * 0.86, 0, 0.8));

      const shade = lerp(0.84, 1.08, micro);
      colors[i * 3] = out.r * shade;
      colors[i * 3 + 1] = out.g * shade;
      colors[i * 3 + 2] = out.b * shade;
    }

    geo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
    geo.computeVertexNormals();

    // Winding dark-grey asphalt approach road cresting right onto the rocky pass ground
    const lenSegs = 120;
    const zStart = 230;
    const zEnd = -24;
    const hw = 5.2;
    const rPos = [];
    const rUv = [];
    const rIdx = [];
    const sPos = [];
    const sIdx = [];
    let arcLen = 0;
    let prevX = getBumlaRoadX(zStart);
    let prevZ = zStart;

    for (let i = 0; i <= lenSegs; i++) {
      const z = zStart + (zEnd - zStart) * (i / lenSegs);
      const cx = getBumlaRoadX(z);
      const yaw = getBumlaRoadYaw(z);
      const rightX = Math.cos(yaw);
      const rightZ = -Math.sin(yaw);
      arcLen += Math.hypot(cx - prevX, z - prevZ);
      prevX = cx;
      prevZ = z;

      const lx = cx - rightX * hw;
      const lz = z - rightZ * hw;
      const rx = cx + rightX * hw;
      const rz = z + rightZ * hw;
      const yR = Math.max(getBumlaRoadY(z), getBumlaHeight(cx, z), getBumlaHeight(lx, lz), getBumlaHeight(rx, rz)) + 0.45;

      rPos.push(lx, yR, lz, rx, yR, rz);
      rUv.push(0, arcLen / 22.0, 1, arcLen / 22.0);
      sPos.push(lx, yR - 0.05, lz, lx, yR - 4.0, lz, rx, yR - 0.05, rz, rx, yR - 4.0, rz);

      if (i < lenSegs) {
        const a = i * 2;
        rIdx.push(a, a + 2, a + 1, a + 1, a + 2, a + 3);
        const s = i * 4;
        sIdx.push(s, s + 4, s + 1, s + 1, s + 4, s + 5, s + 2, s + 3, s + 6, s + 3, s + 7, s + 6);
      }
    }

    const rGeo = new THREE.BufferGeometry();
    rGeo.setAttribute('position', new THREE.Float32BufferAttribute(rPos, 3));
    rGeo.setAttribute('uv', new THREE.Float32BufferAttribute(rUv, 2));
    rGeo.setIndex(rIdx);
    rGeo.computeVertexNormals();

    const skGeo = new THREE.BufferGeometry();
    skGeo.setAttribute('position', new THREE.Float32BufferAttribute(sPos, 3));
    skGeo.setIndex(sIdx);
    skGeo.computeVertexNormals();

    return {
      terrainGeo: geo,
      bumpTex: createRockyBumpTex(256),
      roadGeo: rGeo,
      skirtGeo: skGeo,
      asphalt: createAsphaltPBR(512),
    };
  }, [segments]);

  useEffect(() => {
    return () => {
      terrainGeo.dispose();
      bumpTex.dispose();
      roadGeo.dispose();
      skirtGeo.dispose();
      asphalt.dispose();
    };
  }, [terrainGeo, bumpTex, roadGeo, skirtGeo, asphalt]);

  return (
    <group name="bumla-terrain-and-road">
      <mesh geometry={terrainGeo} receiveShadow castShadow>
        <meshStandardMaterial vertexColors bumpMap={bumpTex} bumpScale={0.28} roughness={0.95} metalness={0.02} />
      </mesh>
      <mesh geometry={roadGeo} material={asphalt.material} receiveShadow />
      <mesh geometry={skirtGeo} receiveShadow>
        <meshStandardMaterial color="#626058" roughness={0.96} side={THREE.DoubleSide} />
      </mesh>
    </group>
  );
}
