import { clamp, lerp, smoothstep } from '../../utils/math';
import { fbm, ridgedFbm, warpedFbm } from '../../utils/noise';

/**
 * Hillside memorial grounds overlooking the Tawang-Chu valley
 * (Tawang War Memorial / Namgyal Chorten).
 */
export const MEMORIAL_WORLD_SIZE = 1280;
export const PLAZA_Y = 66.0;

export function getMemorialHeight(x, z) {
  const warp = warpedFbm(x * 0.0018 - 2.1, z * 0.0018 + 1.5, 3, 0.42);
  const ridge = ridgedFbm(x * 0.0024 + warp * 0.44 + 3.2, z * 0.0024 - warp * 0.36 - 2.8, 5, 2.08, 0.52);
  const detail = fbm(x * 0.017 + 1.9, z * 0.017 - 3.6, 3) * 3.0;

  const d = Math.hypot(x, z);
  const valleyDrop = smoothstep(42, 230, z) * 40;
  const farRange = smoothstep(235, 560, d) * (88 + ridge * 104);
  const backRidge = smoothstep(-85, -360, z) * (58 + ridge * 76);

  const plat = 1 - smoothstep(32, 74, d);
  const slopeBase = PLAZA_Y - 10 - smoothstep(36, 175, d) * 24 + farRange + backRidge - valleyDrop + detail;
  return Math.max(12, lerp(slopeBase, PLAZA_Y, plat * 0.96));
}

export function getMemorialNormal(x, z, eps = 1.8) {
  const hL = getMemorialHeight(x - eps, z);
  const hR = getMemorialHeight(x + eps, z);
  const hD = getMemorialHeight(x, z - eps);
  const hU = getMemorialHeight(x, z + eps);
  const nx = hL - hR;
  const ny = 2.0 * eps;
  const nz = hD - hU;
  const len = Math.hypot(nx, ny, nz) || 1;
  return { nx: nx / len, ny: ny / len, nz: nz / len, slope: clamp(1 - ny / len, 0, 1) };
}
