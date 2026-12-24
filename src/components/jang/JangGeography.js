import { clamp, lerp, smoothstep } from '../../utils/math';
import { fbm, ridgedFbm, warpedFbm } from '../../utils/noise';

export const JANG_WORLD_SIZE = 1280;

/**
 * Winding NH-13 mountain highway centerline from high Tawang ridge (z = +265)
 * curving naturally through Jang town main street (z = +15 .. -70)
 * and descending into the Nuranang gorge corridor (z = -245).
 */
export function getJangRoadX(z) {
  const approachCurve = Math.sin((z - 25) * 0.0115) * 44;
  const townStraight = Math.exp(-Math.pow((z + 25) / 68, 2));
  const townLine = 6 + (z + 25) * -0.06;
  return lerp(approachCurve, townLine, townStraight * 0.72);
}

/**
 * Smooth descending highway elevation gradient (northbound -Z):
 *   - High mountain road above Jang (z = +265): y ≈ 84 m
 *   - Jang town main street (z = +15..-70):    y ≈ 52..46 m (gentle town grade)
 *   - Gorge approach toward Nuranang (-245):   y ≈ 34 m
 */
export function getJangRoadY(z) {
  const drop = smoothstep(265, -245, z);
  const base = lerp(84, 34, drop);
  // Subtle level-out through the town center so shops & parking sit naturally
  const townEase = Math.exp(-Math.pow((z + 25) / 72, 2)) * 2.2;
  return base + townEase;
}

export function getJangRoadYaw(z) {
  const dx = getJangRoadX(z - 4) - getJangRoadX(z + 4);
  return Math.atan2(dx, -8);
}

/**
 * Natural sloping Himalayan terrain heightfield for Jang:
 *  - Steep rocky rising mountain slope behind town on the EAST (+X)
 *  - Deep sweeping forest-clad valley dropping steeply on the WEST (-X)
 *  - Towering snow-dusted background peaks far behind (x > 260, z < -220)
 *  - Smooth road shelf carved cleanly beneath NH-13
 */
export function getJangHeight(x, z) {
  const warp = warpedFbm(x * 0.0018 + 3.2, z * 0.0018 - 1.4, 3, 0.42);
  const ridge = ridgedFbm(x * 0.0024 + warp * 0.48 + 5.1, z * 0.0024 - warp * 0.35 - 2.2, 5, 2.1, 0.52);
  const crags = ridgedFbm(x * 0.0095 - 4.2, z * 0.0095 + 3.7, 3, 2.08, 0.45);
  const micro = fbm(x * 0.018 + 1.1, z * 0.018 - 4.9, 3) * 3.4;

  const rx = getJangRoadX(clamp(z, -245, 265));
  const ry = getJangRoadY(clamp(z, -245, 265));
  const dx = x - rx;

  // Dramatic asymmetric mountain-pass hillside:
  // EAST (+dx): rising mountain slope where Jang terraced town sits
  // WEST (-dx): deep sweeping valley plunging down toward misty distant ridges
  let slopeProfile;
  if (dx >= 0) {
    const eastRise = smoothstep(10, 260, dx) * (108 + ridge * 78);
    slopeProfile = ry + eastRise + crags * 8;
  } else {
    const westDrop = smoothstep(-10, -185, dx) * (36 + (1 - ridge) * 18);
    const farWestRise = smoothstep(-210, -480, dx) * (95 + ridge * 110);
    slopeProfile = Math.max(10, ry - westDrop + farWestRise + crags * 7);
  }

  let height = slopeProfile + micro;

  // Gentle town hillside terrace right beside Jang main street (EAST side, dx = +8..+62)
  const townZMask = Math.exp(-Math.pow((z + 25) / 68, 2));
  const townEastMask = smoothstep(6, 16, dx) * (1 - smoothstep(52, 92, dx));
  const townBenchY = ry + smoothstep(12, 62, dx) * 12.5;
  height = lerp(height, townBenchY, townZMask * townEastMask * 0.85);

  // Towering snow-dusted distant mountain backdrop behind Jang & far north gorge
  const distBackdrop = smoothstep(260, 560, Math.hypot(x, z + 60));
  const farNorth = smoothstep(-180, -520, z);
  height += distBackdrop * (58 + ridge * 82) + farNorth * (62 + ridge * 72);

  // Carve smooth highway shelf directly beneath NH-13
  if (z > -255 && z < 275) {
    const dRoad = Math.abs(x - rx);
    const roadBlend = 1 - smoothstep(7.8, 26, dRoad);
    height = lerp(height, ry - 0.16, roadBlend * 0.94);
  }

  // Slight parking pull-off flat shoulder on west overlook at town center (z ≈ -20)
  const pulloffMask = (1 - smoothstep(10, 22, Math.abs(dx + 10))) * (1 - smoothstep(16, 28, Math.abs(z + 20)));
  height = lerp(height, ry - 0.1, pulloffMask * 0.88);

  return Math.max(8, height);
}

export function getJangNormal(x, z, eps = 1.9) {
  const hL = getJangHeight(x - eps, z);
  const hR = getJangHeight(x + eps, z);
  const hD = getJangHeight(x, z - eps);
  const hU = getJangHeight(x, z + eps);

  let nx = hL - hR;
  let ny = 2.0 * eps;
  let nz = hD - hU;
  const len = Math.hypot(nx, ny, nz) || 1;
  return { nx: nx / len, ny: ny / len, nz: nz / len, slope: clamp(1 - ny / len, 0, 1) };
}
