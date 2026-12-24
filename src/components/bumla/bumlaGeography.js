import { clamp, lerp, smoothstep } from '../../utils/math';
import { fbm, ridgedFbm, warpedFbm } from '../../utils/noise';

/**
 * High-altitude barren rocky border pass geography modeling Bumla Pass
 * (15,200 ft / 4,633 m, ~37 km north of Tawang along the LAC):
 *   - Stark windswept scree & dark slate mountain bowl
 *   - Irregular snow patches & snow-capped perimeter massifs
 *   - Winding high-mountain approach road cresting onto the stone border plaza
 *   - Zero lower-valley trees (true alpine tundra above treeline!)
 */
export const BUMLA_WORLD_SIZE = 1280;
export const PASS_LEVEL_Y = 58.0;

export function getBumlaRoadX(z) {
  const approach = Math.sin((z - 15) * 0.013) * 28;
  const flatten = Math.exp(-Math.pow(z / 42, 2));
  return lerp(approach, 0, flatten * 0.85);
}

export function getBumlaRoadY(z) {
  const southClimb = smoothstep(230, 12, z);
  const northHold = smoothstep(-25, -180, z) * 4.5;
  return lerp(26, PASS_LEVEL_Y, southClimb) + northHold;
}

export function getBumlaRoadYaw(z) {
  const dx = getBumlaRoadX(z - 4) - getBumlaRoadX(z + 4);
  return Math.atan2(dx, -8);
}

export function getBumlaHeight(x, z) {
  const warp = warpedFbm(x * 0.002 + 2.4, z * 0.002 - 1.9, 3, 0.44);
  const ridge = ridgedFbm(x * 0.0028 + warp * 0.45 + 3.1, z * 0.0028 - warp * 0.4 + 4.7, 5, 2.08, 0.54);
  const scree = ridgedFbm(x * 0.011 - 2.3, z * 0.011 + 6.1, 3, 2.1, 0.46);
  const micro = fbm(x * 0.025 + 1.1, z * 0.025 - 3.4, 3) * 2.8;

  // Saddle-shaped mountain pass flanked by towering rugged E & W snow-patched ridges
  const distFromCenterX = Math.abs(x);
  const flankRise = smoothstep(32, 240, distFromCenterX) * (72 + ridge * 96);
  const farNorthWall = smoothstep(-85, -420, z) * (68 + ridge * 112);
  const farSouthDrop = smoothstep(95, 360, z) * 28;
  const distRing = smoothstep(260, 560, Math.hypot(x, z)) * (48 + ridge * 64);

  let h = PASS_LEVEL_Y - 1.8 + flankRise + farNorthWall - farSouthDrop + distRing + scree * 9.5 + micro;

  // Level saddle apron around the Heap of Stones & BPM ceremonial pass plaza
  const plazaMask =
    (1 - smoothstep(18, 44, Math.abs(x))) *
    (1 - smoothstep(22, 48, Math.abs(z)));
  h = lerp(h, PASS_LEVEL_Y - 0.15, plazaMask * 0.94);

  // Carve winding approach road shelf cleanly from south (+Z)
  if (z > -160 && z < 240) {
    const rx = getBumlaRoadX(z);
    const ry = getBumlaRoadY(z);
    const dRoad = Math.abs(x - rx);
    const roadMask = 1 - smoothstep(6.2, 22, dRoad);
    h = lerp(h, ry - 0.12, roadMask * 0.92);
  }

  return Math.max(12, h);
}

export function getBumlaNormal(x, z, eps = 1.8) {
  const hL = getBumlaHeight(x - eps, z);
  const hR = getBumlaHeight(x + eps, z);
  const hD = getBumlaHeight(x, z - eps);
  const hU = getBumlaHeight(x, z + eps);
  const nx = hL - hR;
  const ny = 2.0 * eps;
  const nz = hD - hU;
  const len = Math.hypot(nx, ny, nz) || 1;
  return { nx: nx / len, ny: ny / len, nz: nz / len, slope: clamp(1 - ny / len, 0, 1) };
}
