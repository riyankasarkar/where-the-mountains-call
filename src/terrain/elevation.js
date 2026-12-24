import { clamp, smoothstep } from '../utils/math';
import { fbm, ridgedFbm, warpedFbm } from '../utils/noise';

export const MAIN_TERRAIN_SIZE = 960;
export const OUTER_TERRAIN_SIZE = 2800;
export const WATER_LEVEL = 12.4;

/**
 * S-curved centerline of the primary Tawang valley gorge along the Z axis.
 */
export function getValleyCenterX(z) {
  return Math.sin(z * 0.0049) * 76 + Math.sin(z * 0.00205 + 0.75) * 44;
}

/**
 * Natural meandering half-width of the carved valley corridor at coordinate z.
 */
export function getValleyHalfWidth(z) {
  const amphitheater = Math.exp(-Math.pow((z + 55) / 195, 2)) * 30;
  return 43 + amphitheater + Math.sin(z * 0.0085 + 1.1) * 9 + Math.cos(z * 0.0155 - 0.6) * 5;
}

/**
 * Natural organic river surface half-width (narrows through rocky gorges, widens in gravelly pools).
 */
export function getRiverHalfWidth(z) {
  const meander = Math.sin(z * 0.0165 + 0.4) * 3.8 + Math.cos(z * 0.0092 - 1.1) * 2.6;
  const micro = fbm(z * 0.032, 3.7, 2) * 3.2;
  return clamp(13.2 + meander + micro, 7.8, 21.5);
}

/**
 * Subtle organic river slope along Z.
 */
export function getRiverElevation(z) {
  const riverSlopeZ = clamp((260 - z) * 0.011, -3.5, 11.5);
  return WATER_LEVEL - 0.35 + riverSlopeZ * 0.22;
}

/**
 * Core deterministic Eastern Himalayan heightfield refined for Milestone 3:
 * - Anisotropic multi-angle ridged folds prevent repetitive noise symmetry
 * - Secondary eroded couloirs & descending flank spurs break flat walls
 * - Multi-layered distant mountain ranges create convincing aerial parallax
 */
export function getTerrainHeight(x, z) {
  const vx = getValleyCenterX(z);
  const dx = x - vx;
  const absDx = Math.abs(dx);
  const halfW = getValleyHalfWidth(z);

  // Rotate sampling coordinates slightly per octave to break grid/axis alignment
  const rx = x * 0.866 - z * 0.5;
  const rz = x * 0.5 + z * 0.866;

  // Broad tectonic folding warp
  const tectonic = warpedFbm(x * 0.00165 + 3.1, z * 0.00165 - 1.7, 3, 0.48);
  const warpB = fbm(rx * 0.0024 - 6.2, rz * 0.0024 + 4.4, 2) * 0.32;

  // Primary sharp Himalayan ridgelines
  const ridgePrimary = ridgedFbm(
    x * 0.00242 + tectonic * 0.6 + 11.4,
    z * 0.00242 + tectonic * 0.48 - 6.2,
    6,
    2.14,
    0.53
  );

  // Secondary cross-angled ridges to create interlocking triangular spurs
  const ridgeCross = ridgedFbm(
    rx * 0.0035 + warpB * 0.65 - 2.3,
    rz * 0.0029 - tectonic * 0.38 + 5.7,
    5,
    2.07,
    0.49
  );

  // Erosion gullies carving ribs down steep flanks
  const gullySample = Math.abs(fbm(rx * 0.0092 + tectonic * 0.9, rz * 0.0076 - warpB, 3));
  const gullyCarve = Math.pow(clamp(gullySample * 1.4, 0, 1), 1.35);

  // Fine rock & soil micro-relief
  const crags = ridgedFbm(x * 0.0102 - 7.3, z * 0.0102 + 3.9, 3, 2.1, 0.45);
  const detail = fbm(x * 0.019 + 4.1, z * 0.019 - 8.6, 3, 2.12, 0.46);

  // Broad alpine massing variation (prevents uniform peak heights)
  const massing = fbm(x * 0.00105 - 1.8, z * 0.00105 + 2.4, 3) * 0.5 + 0.5;
  const peakVariety = smoothstep(0.18, 0.88, massing);

  // Base flank height with asymmetric ridge drama
  let height =
    14 +
    ridgePrimary * (108 + peakVariety * 28) +
    ridgeCross * 38 * (0.4 + 0.6 * massing) +
    crags * 14 +
    detail * 4.2;

  // Apply natural gully ribs mostly on mid-to-high slopes
  const slopeZone = smoothstep(32, 92, height);
  height -= gullyCarve * 12.5 * slopeZone;

  // Gentle layered bowl rise outward for 3 distinct overlapping horizon silhouettes
  const distFromCenter = Math.hypot(x, z);
  const midRing = smoothstep(230, 560, distFromCenter) * 44;
  const farRing = smoothstep(520, 1080, distFromCenter) * 68;
  height += (midRing + farRing) * (0.45 + 0.72 * ridgePrimary);

  // Monumental northern Himalayan backdrop massif (curving wall past z < -280)
  const northMassif = smoothstep(-165, -700, z);
  const massifPeaks = ridgedFbm(rx * 0.00168 + 5.2, rz * 0.00148 - 3.4, 5, 2.12, 0.54);
  const farEastHorn = Math.exp(-Math.pow((x - 285) / 185, 2) - Math.pow((z + 560) / 180, 2)) * 52;
  const farWestPeak = Math.exp(-Math.pow((x + 340) / 210, 2) - Math.pow((z + 490) / 175, 2)) * 46;
  height += northMassif * (68 + massifPeaks * 138) + farEastHorn + farWestPeak;

  // Flank curtains framing the S-curved valley
  const sideRise = smoothstep(halfW * 0.52, halfW + 220, absDx);
  height *= 0.27 + 0.73 * sideRise;

  // Carve the sinuous glacial river valley floor cleanly with organic bank shoulders
  const valleyMask = 1.0 - smoothstep(halfW * 0.22, halfW * 1.52, absDx);
  const riverY = getRiverElevation(z);
  const riverW = getRiverHalfWidth(z);
  const floorBank = smoothstep(riverW * 0.68, halfW * 0.96, absDx) * 15.8;
  const riverTerrace = Math.sin(clamp((absDx - riverW) / 28, 0, Math.PI)) * 1.15;
  const riverMicro = fbm(x * 0.031, z * 0.031, 2) * 1.4;

  const valleyFadeNorth = 1.0 - smoothstep(-290, -560, z);
  const carveStrength = valleyMask * valleyFadeNorth;

  const targetFloor = riverY - 1.75 + floorBank + riverTerrace + riverMicro;
  height = height * (1.0 - carveStrength) + Math.min(height, targetFloor) * carveStrength;

  // Carve the precise dynamic-width river channel matching getRiverHalfWidth(z)
  const channelMask = (1.0 - smoothstep(riverW * 0.35, riverW * 1.18, absDx)) * valleyFadeNorth;
  const channelBed = riverY - 2.25 + fbm(x * 0.045, z * 0.045, 2) * 0.55;
  height = height * (1.0 - channelMask * 0.94) + channelBed * (channelMask * 0.94);

  // Subtle natural side-valley saddle on the east flank for atmospheric light shafts & mist
  const sideNotch = Math.exp(-Math.pow((x - (vx + 205)) / 96, 2) - Math.pow((z + 95) / 115, 2));
  height -= sideNotch * 28;

  // Keep far south clearance gentle behind Act I–II camera start
  const southClear = smoothstep(160, 445, z) * (1.0 - smoothstep(26, 225, absDx));
  height -= southClear * 32;

  return Math.max(4.2, height);
}

/**
 * Finite-difference surface normal at world (x, z).
 * Returns { nx, ny, nz, slope } where slope is 0 (flat) to 1 (vertical cliff).
 */
export function getTerrainNormal(x, z, eps = 1.6) {
  const hL = getTerrainHeight(x - eps, z);
  const hR = getTerrainHeight(x + eps, z);
  const hD = getTerrainHeight(x, z - eps);
  const hU = getTerrainHeight(x, z + eps);

  let nx = hL - hR;
  let ny = 2.0 * eps;
  let nz = hD - hU;
  const len = Math.hypot(nx, ny, nz) || 1;
  nx /= len;
  ny /= len;
  nz /= len;

  const slope = clamp(1.0 - ny, 0, 1);
  return { nx, ny, nz, slope };
}
