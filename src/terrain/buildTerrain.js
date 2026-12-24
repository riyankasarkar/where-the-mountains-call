import * as THREE from 'three';
import { clamp, smoothstep } from '../utils/math';
import { fbm } from '../utils/noise';
import {
  getRiverElevation,
  getTerrainHeight,
  getTerrainNormal,
  MAIN_TERRAIN_SIZE,
  OUTER_TERRAIN_SIZE,
} from './elevation';

// Natural Eastern Himalayan (Tawang) earthy & atmospheric palette
// Restrained highlights keep peaks tactile & photographic rather than overexposed white
const COL_RIVER_BED = new THREE.Color('#27312f');
const COL_WET_SHORE = new THREE.Color('#343c32');
const COL_DEEP_FOREST = new THREE.Color('#182f1f');
const COL_MOSS_FOREST = new THREE.Color('#274128');
const COL_WARM_MEADOW = new THREE.Color('#475734');
const COL_SHADE_MEADOW = new THREE.Color('#2d4330');
const COL_ALPINE_OCHRE = new THREE.Color('#5a583b');
const COL_TALUS_SCREE = new THREE.Color('#4e4e46');
const COL_SLATE_ROCK = new THREE.Color('#434a4d');
const COL_WARM_GRANITE = new THREE.Color('#615a50');
const COL_LICHEN_CRAG = new THREE.Color('#4d5443');
const COL_HIGH_FROST = new THREE.Color('#c3ced6'); // Cool natural high-altitude snow, never glowing white

/**
 * Computes photorealistic vertex biome color from elevation, slope, aspect,
 * and multi-scale geological/botanical noise variation.
 */
function computeBiomeColor(x, y, z, slope, normalX, normalY, normalZ, outColor) {
  const nMacro = fbm(x * 0.0076 + 2.3, z * 0.0076 - 1.9, 3) * 0.5 + 0.5;
  const nMid = fbm(x * 0.0185 - 5.1, z * 0.0185 + 4.7, 3) * 0.5 + 0.5;
  const nFine = fbm(x * 0.042 + 7.2, z * 0.042 - 3.4, 2) * 0.5 + 0.5;

  // Aspect warmth: east/south-facing slopes slightly warmer olive-ochre, north/west cooler deep moss
  const sunAspect = clamp(normalX * 0.55 + normalZ * 0.35 + 0.5, 0, 1);

  // Lower valley forest base shifting naturally upward
  const forestMix = smoothstep(14, 54, y + (nMacro - 0.5) * 16);
  outColor.copy(COL_DEEP_FOREST).lerp(COL_MOSS_FOREST, forestMix);

  // Organic alpine meadow openings & grassy ridge benches
  const meadowTone = COL_SHADE_MEADOW.clone().lerp(COL_WARM_MEADOW, sunAspect * 0.72 + nMid * 0.28);
  const meadowMask =
    smoothstep(38, 70, y + (nMacro - 0.5) * 18) *
    (1.0 - smoothstep(0.28, 0.54, slope));
  outColor.lerp(meadowTone, meadowMask * (0.42 + 0.45 * nMacro));

  // Sub-alpine ochre & windswept ridge heather
  const alpineMask =
    smoothstep(68, 102, y + (nMacro - 0.5) * 18) *
    (1.0 - smoothstep(0.32, 0.58, slope));
  outColor.lerp(COL_ALPINE_OCHRE, alpineMask * (0.45 + 0.25 * sunAspect));

  // Damp river gravel shorelines & submerged riverbed stones
  const localRiverY = getRiverElevation(z);
  const shoreMask = 1.0 - smoothstep(localRiverY - 0.4, localRiverY + 5.8, y + (nFine - 0.5) * 2.2);
  outColor.lerp(COL_WET_SHORE, shoreMask * 0.76);
  const bedMask = 1.0 - smoothstep(localRiverY - 2.0, localRiverY + 0.9, y);
  outColor.lerp(COL_RIVER_BED, bedMask * 0.88);

  // Talus / scree transitional aprons between grass and cliff rock
  const screeBand =
    smoothstep(0.18, 0.34, slope + (nFine - 0.5) * 0.08) *
    (1.0 - smoothstep(0.38, 0.54, slope)) *
    smoothstep(32, 74, y);
  outColor.lerp(COL_TALUS_SCREE, screeBand * 0.55);

  // Exposed stratified rock on steep cliffs & high rocky crags
  const rockBySlope = smoothstep(0.25, 0.49, slope + (nFine - 0.5) * 0.08);
  const rockByHeight = smoothstep(82, 122, y + (nMacro - 0.5) * 18);
  const rockMask = clamp(Math.max(rockBySlope, rockByHeight * 0.86), 0, 1);

  const rockTint = COL_SLATE_ROCK.clone().lerp(
    COL_WARM_GRANITE,
    clamp(nMacro * 0.55 + sunAspect * 0.35, 0, 1)
  );
  if (y < 98 && nMid > 0.54) {
    rockTint.lerp(COL_LICHEN_CRAG, 0.45);
  }
  outColor.lerp(rockTint, rockMask);

  // Subtle restrained snow/frost dusting ONLY on tallest ridges & cooler high couloirs
  const snowAlt = smoothstep(126, 174, y + (nMacro - 0.5) * 18 + (1 - sunAspect) * 12);
  const snowLedge = 1.0 - smoothstep(0.28, 0.62, slope);
  const snowMask = clamp(snowAlt * (0.24 + 0.72 * snowLedge), 0, 0.78);
  outColor.lerp(COL_HIGH_FROST, snowMask);

  // Ambient crease darkening in low hollows & micro-organic variation
  const ao = 0.84 + 0.16 * smoothstep(11, 66, y);
  const microVar = 0.9 + nFine * 0.2;
  outColor.multiplyScalar(ao * microVar * (0.94 + normalY * 0.08));
}

/**
 * Generates the high-resolution foreground & midground Himalayan valley terrain mesh.
 */
export function buildMainTerrainGeometry(segments = 224) {
  const geometry = new THREE.PlaneGeometry(MAIN_TERRAIN_SIZE, MAIN_TERRAIN_SIZE, segments, segments);
  geometry.rotateX(-Math.PI / 2);

  const positions = geometry.attributes.position;
  const count = positions.count;
  const colors = new Float32Array(count * 3);
  const tempColor = new THREE.Color();

  for (let i = 0; i < count; i++) {
    const x = positions.getX(i);
    const z = positions.getZ(i);
    const y = getTerrainHeight(x, z);
    positions.setY(i, y);

    const { nx, ny, nz, slope } = getTerrainNormal(x, z, 1.85);
    computeBiomeColor(x, y, z, slope, nx, ny, nz, tempColor);
    colors[i * 3] = tempColor.r;
    colors[i * 3 + 1] = tempColor.g;
    colors[i * 3 + 2] = tempColor.b;
  }

  geometry.setAttribute('color', new THREE.BufferAttribute(colors, 3));
  geometry.computeVertexNormals();
  geometry.computeBoundingSphere();
  return geometry;
}

/**
 * Generates expansive layered outer mountain ranges so distant horizons fade through
 * distinct atmospheric blue-grey planes with zero cut-off world edges.
 */
export function buildOuterTerrainGeometry(segments = 128) {
  const geometry = new THREE.PlaneGeometry(OUTER_TERRAIN_SIZE, OUTER_TERRAIN_SIZE, segments, segments);
  geometry.rotateX(-Math.PI / 2);

  const positions = geometry.attributes.position;
  const count = positions.count;
  const colors = new Float32Array(count * 3);
  const tempColor = new THREE.Color();
  const halfInner = MAIN_TERRAIN_SIZE * 0.485;

  for (let i = 0; i < count; i++) {
    const x = positions.getX(i);
    const z = positions.getZ(i);
    let y = getTerrainHeight(x, z);

    const maxAxis = Math.max(Math.abs(x), Math.abs(z));
    if (maxAxis < halfInner) {
      const tuck = 1.0 - smoothstep(halfInner - 55, halfInner, maxAxis);
      y -= tuck * 8.5;
    }

    positions.setY(i, y);

    const { nx, ny, nz, slope } = getTerrainNormal(x, z, 5.5);
    computeBiomeColor(x, y, z, slope, nx, ny, nz, tempColor);

    // Three-plane aerial desaturation for layered distant Himalayan silhouettes
    const dist = Math.hypot(x, z);
    tempColor.lerp(new THREE.Color('#4a5f69'), smoothstep(460, 880, dist) * 0.36);
    tempColor.lerp(new THREE.Color('#637b88'), smoothstep(820, 1340, dist) * 0.48);

    colors[i * 3] = tempColor.r;
    colors[i * 3 + 1] = tempColor.g;
    colors[i * 3 + 2] = tempColor.b;
  }

  geometry.setAttribute('color', new THREE.BufferAttribute(colors, 3));
  geometry.computeVertexNormals();
  geometry.computeBoundingSphere();
  return geometry;
}
