import * as THREE from 'three';
import { clamp, smoothstep } from '../utils/math';
import { fbm } from '../utils/noise';
import {
  getRoadCenterX,
  getWorldHeight,
  getWorldNormal,
  MONASTERY_POS,
  MONASTERY_Y,
  OUTER_WORLD_SIZE,
  WORLD_SIZE,
} from './tawangGeography';

// Natural bright Himalayan palette with realistic alpine snow-dusted upper ridges
const COL_DEEP_VALLEY = new THREE.Color('#233f2b');
const COL_MOSS_FOREST = new THREE.Color('#345435');
const COL_WARM_MEADOW = new THREE.Color('#5a6a42');
const COL_ALPINE_OCHRE = new THREE.Color('#746c4c');
const COL_ROAD_SHOULDER = new THREE.Color('#7a705f');
const COL_SCREE = new THREE.Color('#66655c');
const COL_SLATE = new THREE.Color('#586268');
const COL_GRANITE = new THREE.Color('#7c766c');
const COL_SNOW_PATCH = new THREE.Color('#dde6ee');
const COL_SNOW_CREST = new THREE.Color('#edf3f7');

function computeWorldColor(x, y, z, nx, ny, nz, slope, outColor) {
  const nMacro = fbm(x * 0.0068 + 2.3, z * 0.0068 - 1.9, 3) * 0.5 + 0.5;
  const nMid = fbm(x * 0.017 - 5.1, z * 0.017 + 4.7, 3) * 0.5 + 0.5;
  const nFine = fbm(x * 0.038 + 7.2, z * 0.038 - 3.4, 2) * 0.5 + 0.5;
  const sunAspect = clamp(nx * 0.55 + nz * 0.35 + 0.5, 0, 1);

  outColor.copy(COL_DEEP_VALLEY).lerp(COL_MOSS_FOREST, smoothstep(16, 60, y + (nMacro - 0.5) * 16));

  const meadowMask = smoothstep(46, 84, y + (nMacro - 0.5) * 16) * (1 - smoothstep(0.28, 0.54, slope));
  outColor.lerp(COL_WARM_MEADOW, meadowMask * (0.48 + 0.34 * sunAspect));

  const alpineMask = smoothstep(78, 114, y + (nMacro - 0.5) * 18) * (1 - smoothstep(0.3, 0.58, slope));
  outColor.lerp(COL_ALPINE_OCHRE, alpineMask * (0.5 + 0.25 * nMid));

  // Rocky exposed ravines and steep spurs (no dark muddy black)
  const screeMask = smoothstep(0.19, 0.34, slope) * (1 - smoothstep(0.38, 0.56, slope)) * smoothstep(26, 72, y);
  outColor.lerp(COL_SCREE, screeMask * 0.58);

  const rockMask = clamp(
    Math.max(smoothstep(0.25, 0.48, slope + (nFine - 0.5) * 0.1), smoothstep(92, 132, y + (nMacro - 0.5) * 16) * 0.85),
    0,
    1
  );
  const rockTone = COL_SLATE.clone().lerp(COL_GRANITE, clamp(nMacro * 0.55 + sunAspect * 0.35, 0, 1));
  outColor.lerp(rockTone, rockMask);

  // Subtle earthy embankment shoulders along the mountain highway
  if (z > -465 && z < 490) {
    const dRoad = Math.abs(x - getRoadCenterX(z));
    const shoulder = 1 - smoothstep(6.5, 16, dRoad);
    outColor.lerp(COL_ROAD_SHOULDER, shoulder * 0.58);
  }

  // Earthy worn rock crown around the elevated monastery spur edge
  const spurDist = Math.hypot((x - MONASTERY_POS.x) / 62, (z - MONASTERY_POS.z) / 54);
  if (spurDist < 1.25 && y > MONASTERY_Y - 12) {
    outColor.lerp(COL_ROAD_SHOULDER, (1 - smoothstep(0.6, 1.25, spurDist)) * 0.45);
  }

  // Realistic patchy high-altitude snow across upper peaks & ridgelines
  // Leaves lower forested valleys lush green while exposing dark rock ribs through snow
  const patchNoise = fbm(x * 0.011 + 8.4, z * 0.011 - 4.7, 3) * 0.5 + 0.5;
  const snowAlt = smoothstep(98, 152, y + (nMacro - 0.5) * 24 + (1 - sunAspect) * 14);
  const snowSlope = 1 - smoothstep(0.32, 0.62, slope);
  const snowPatchMask = clamp(snowAlt * snowSlope * smoothstep(0.26, 0.72, patchNoise + snowAlt * 0.35), 0, 0.92);
  const snowColor = COL_SNOW_PATCH.clone().lerp(COL_SNOW_CREST, smoothstep(126, 180, y));
  outColor.lerp(snowColor, snowPatchMask);

  const ao = 0.88 + 0.12 * smoothstep(12, 74, y);
  outColor.multiplyScalar(ao * (0.93 + nFine * 0.14) * (0.95 + ny * 0.06));
}

export function buildWorldMainTerrain(segments = 236) {
  const geo = new THREE.PlaneGeometry(WORLD_SIZE, WORLD_SIZE, segments, segments);
  geo.rotateX(-Math.PI / 2);

  const pos = geo.attributes.position;
  const colors = new Float32Array(pos.count * 3);
  const col = new THREE.Color();

  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const z = pos.getZ(i);
    const y = getWorldHeight(x, z);
    pos.setY(i, y);

    const { nx, ny, nz, slope } = getWorldNormal(x, z, 2.2);
    computeWorldColor(x, y, z, nx, ny, nz, slope, col);
    colors[i * 3] = col.r;
    colors[i * 3 + 1] = col.g;
    colors[i * 3 + 2] = col.b;
  }

  geo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
  geo.computeVertexNormals();
  geo.computeBoundingSphere();
  return geo;
}

export function buildWorldOuterTerrain(segments = 112) {
  const geo = new THREE.PlaneGeometry(OUTER_WORLD_SIZE, OUTER_WORLD_SIZE, segments, segments);
  geo.rotateX(-Math.PI / 2);

  const pos = geo.attributes.position;
  const colors = new Float32Array(pos.count * 3);
  const col = new THREE.Color();
  const innerHalf = WORLD_SIZE * 0.485;

  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const z = pos.getZ(i);
    let y = getWorldHeight(x, z);

    const maxAxis = Math.max(Math.abs(x), Math.abs(z));
    if (maxAxis < innerHalf) {
      y -= (1 - smoothstep(innerHalf - 65, innerHalf, maxAxis)) * 10;
    }
    pos.setY(i, y);

    const { nx, ny, nz, slope } = getWorldNormal(x, z, 6.5);
    computeWorldColor(x, y, z, nx, ny, nz, slope, col);

    const dist = Math.hypot(x, z);
    col.lerp(new THREE.Color('#6f8594'), smoothstep(700, 1180, dist) * 0.36);
    col.lerp(new THREE.Color('#8da3b2'), smoothstep(1100, 1600, dist) * 0.45);

    colors[i * 3] = col.r;
    colors[i * 3 + 1] = col.g;
    colors[i * 3 + 2] = col.b;
  }

  geo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
  geo.computeVertexNormals();
  geo.computeBoundingSphere();
  return geo;
}
