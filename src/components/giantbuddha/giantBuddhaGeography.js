import { clamp, lerp, smoothstep } from '../../utils/math';
import { fbm, ridgedFbm, warpedFbm } from '../../utils/noise';

/**
 * Hilltop park terrain overlooking the sweeping green Tawang Chu valley
 * (Buddha Park, near Circuit House road, Tawang).
 */
export const BUDDHA_WORLD_SIZE = 1280;
export const TERRACE_Y = 74.0;

export function getBuddhaHeight(x, z) {
  const warp = warpedFbm(x * 0.0017 + 1.8, z * 0.0017 - 2.3, 3, 0.42);
  const ridge = ridgedFbm(x * 0.0024 + warp * 0.42 + 6.1, z * 0.0024 - warp * 0.35 - 1.4, 5, 2.08, 0.52);
  const detail = fbm(x * 0.018 + 3.1, z * 0.018 - 4.2, 3) * 3.2;

  const d = Math.hypot(x, z);
  // Sweeping deep green valley dropping dramatically to the south & west (+Z / -X)
  const valleyDrop = smoothstep(38, 220, z) * 44;
  const farRange = smoothstep(230, 560, d) * (92 + ridge * 108);
  const backRidge = smoothstep(-75, -360, z) * (64 + ridge * 82);

  // Hilltop promontory plateau supporting Buddha Park terrace
  const plat = 1 - smoothstep(26, 72, d);
  const slopeBase = TERRACE_Y - 12 - smoothstep(32, 165, d) * 28 + farRange + backRidge - valleyDrop + detail;
  return Math.max(12, lerp(slopeBase, TERRACE_Y, plat * 0.96));
}

export function getBuddhaNormal(x, z, eps = 1.8) {
  const hL = getBuddhaHeight(x - eps, z);
  const hR = getBuddhaHeight(x + eps, z);
  const hD = getBuddhaHeight(x, z - eps);
  const hU = getBuddhaHeight(x, z + eps);
  const nx = hL - hR;
  const ny = 2.0 * eps;
  const nz = hD - hU;
  const len = Math.hypot(nx, ny, nz) || 1;
  return { nx: nx / len, ny: ny / len, nz: nz / len, slope: clamp(1 - ny / len, 0, 1) };
}
