import { clamp, lerp, smoothstep } from '../../utils/math';
import { fbm, ridgedFbm, warpedFbm } from '../../utils/noise';

/**
 * Exact 1:1 metre scale geography for DESTINATION 02: NURANANG FALLS (Jang Falls)
 *   - Upper River Lip Elevation: y = 114 m (emerging from Sela Pass northern slopes at -Z)
 *   - Plunge Pool Water Surface: y = 14 m
 *   - Vertical Waterfall Drop:   100 m exact!
 *   - Downstream Gorge River:    flows south (+Z) toward the Tawang River valley
 */
export const WATERFALL_TOP_Y = 114.0;
export const POOL_LEVEL_Y = 14.0;
export const WATERFALL_DROP_M = WATERFALL_TOP_Y - POOL_LEVEL_Y; // 100m
export const CLIFF_LIP_Z = -18.0;
export const POOL_CENTER_Z = 10.0;
export const GORGE_SIZE = 1100;

/**
 * Sinuous centerline of the upper Nuranang River (z < -18) and
 * downstream gorge river (z > +10) heading toward the Tawang River.
 */
export function getGorgeRiverX(z) {
  if (z < CLIFF_LIP_Z) {
    return Math.sin((z + 18) * 0.012) * 14;
  }
  const d = z - POOL_CENTER_Z;
  if (d <= 0) return 0;
  return Math.sin(d * 0.0115) * 34 + Math.sin(d * 0.0048 + 0.5) * 18;
}

/**
 * River surface elevation dropping smoothly from the plunge pool (y=14)
 * downstream along the gorge floor.
 */
export function getDownstreamRiverY(z) {
  const d = Math.max(0, z - POOL_CENTER_Z);
  return POOL_LEVEL_Y - smoothstep(0, 420, d) * 4.5;
}

/**
 * Natural organic gorge terrain heightfield featuring:
 *  - High northern plateau & upper river channel carved at y = 114 m
 *  - Sheer 100 m dark rock escarpment curving around z = -18 m
 *  - Deep rocky plunge pool basin carved directly below the waterfall (y = 8–12 m)
 *  - Towering steep forested & fractured canyon walls framing both east and west flanks
 *  - Slight rocky eastern terrace bench near the base hosting the small Jang Hydel Plant
 */
export function getNuranangHeight(x, z) {
  const warp = warpedFbm(x * 0.0022 + 4.1, z * 0.0022 - 2.3, 3, 0.42);
  const ridge = ridgedFbm(x * 0.0028 + warp * 0.45 + 6.2, z * 0.0028 - warp * 0.35 - 3.4, 5, 2.1, 0.52);
  const crags = ridgedFbm(x * 0.0105 - 5.1, z * 0.0105 + 4.4, 3, 2.08, 0.45);
  const micro = fbm(x * 0.024 + 1.8, z * 0.024 - 6.2, 3) * 3.8;

  // Dramatic curving amphitheater escarpment wall at z ≈ -18
  const wallCurveZ = CLIFF_LIP_Z - Math.pow(x * 0.024, 2) * 3.8 + fbm(x * 0.032, 2.1, 2) * 4.5;
  const cliffFactor = 1.0 - smoothstep(wallCurveZ - 14, wallCurveZ + 12, z);

  // Upper northern plateau rising toward Sela Pass (-Z)
  const upperRise = smoothstep(-28, -380, z) * (62 + ridge * 92);
  let upperHeight = WATERFALL_TOP_Y + 4 + ridge * 46 + crags * 12 + micro + upperRise;

  // Carve the upper Nuranang River channel cleanly right to the waterfall lip (x ≈ 0, z <= -18)
  const ux = getGorgeRiverX(Math.min(z, CLIFF_LIP_Z));
  const dUpper = Math.abs(x - ux);
  const upperChanMask = (1.0 - smoothstep(10.5, 26, dUpper)) * smoothstep(-220, -10, z);
  upperHeight = lerp(upperHeight, WATERFALL_TOP_Y - 1.2 + micro * 0.16, upperChanMask * 0.94);

  // Lower steep gorge canyon walls rising steeply on both sides of the river
  const rx = getGorgeRiverX(Math.max(z, POOL_CENTER_Z));
  const dRiver = Math.abs(x - rx);
  const canyonHalfW = z < 45 ? 36 : 26 + smoothstep(45, 380, z) * 32;
  const wallRise = smoothstep(canyonHalfW * 0.48, canyonHalfW + 125, dRiver);

  let lowerHeight =
    POOL_LEVEL_Y - 1.0 +
    wallRise * (118 + ridge * 88) +
    crags * (6 + wallRise * 18) +
    micro;

  // Carve circular rocky plunge pool basin right beneath the 100m cascade
  const poolDist = Math.hypot(x * 0.92, (z - POOL_CENTER_Z) * 1.05);
  const poolCarve = 1.0 - smoothstep(14, 34, poolDist);
  lowerHeight = lerp(lowerHeight, POOL_LEVEL_Y - 4.2, poolCarve * 0.95);

  // Carve winding downstream river bed seamlessly connected to plunge pool
  if (z > POOL_CENTER_Z - 6) {
    const riverY = getDownstreamRiverY(z);
    const rBedMask = 1.0 - smoothstep(9.5, 24, dRiver);
    lowerHeight = lerp(lowerHeight, riverY - 2.6 + micro * 0.25, rBedMask * 0.94);
  }

  // Gentle rocky eastern terrace bench near base for the small Jang Hydel facility
  const hydelMask =
    (1.0 - smoothstep(9, 22, Math.abs(x - 36))) *
    (1.0 - smoothstep(10, 24, Math.abs(z - 46)));
  lowerHeight = lerp(lowerHeight, POOL_LEVEL_Y + 3.2, hydelMask * 0.88);

  // Combine upper escarpment & lower gorge cleanly with crisp 100m drop
  let height = lerp(lowerHeight, upperHeight, cliffFactor);

  // Keep distant outer ranges soaring around the entire horizon
  const distCenter = Math.hypot(x, z);
  const horizonBoost = smoothstep(260, 560, distCenter) * (58 + ridge * 76);
  height += horizonBoost;

  return Math.max(4.5, height);
}

export function getNuranangNormal(x, z, eps = 1.8) {
  const hL = getNuranangHeight(x - eps, z);
  const hR = getNuranangHeight(x + eps, z);
  const hD = getNuranangHeight(x, z - eps);
  const hU = getNuranangHeight(x, z + eps);

  let nx = hL - hR;
  let ny = 2.0 * eps;
  let nz = hD - hU;
  const len = Math.hypot(nx, ny, nz) || 1;
  nx /= len;
  ny /= len;
  nz /= len;
  return { nx, ny, nz, slope: clamp(1 - ny, 0, 1) };
}
