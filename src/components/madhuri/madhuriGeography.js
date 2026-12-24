import { clamp, lerp, smoothstep } from '../../utils/math';
import { fbm, ridgedFbm, warpedFbm } from '../../utils/noise';

/**
 * Landslide-dammed high-altitude alpine lake geography for Sangetsar Tso
 * (Madhuri Lake, 12,165 ft / 3,708 m):
 *   - Elliptical cold mountain lake centered at (0, LAKE_LEVEL_Y, -10)
 *   - Gently shelving rocky talus shoreline ringed by steep snow-dusted peaks
 *   - Sparsely forested rocky lower flanks framing the submerged deadwood forest
 */
export const MADHURI_WORLD_SIZE = 1280;
export const LAKE_LEVEL_Y = 34.0;
export const LAKE_CENTER_Z = -10.0;
export const LAKE_RX = 112.0;
export const LAKE_RZ = 148.0;

export function getLakeNormDist(x, z) {
  const warp = fbm(x * 0.012 + 2.1, z * 0.012 - 1.7, 3) * 0.16;
  const dx = x / LAKE_RX;
  const dz = (z - LAKE_CENTER_Z) / LAKE_RZ;
  return Math.hypot(dx, dz) + warp;
}

export function getMadhuriHeight(x, z) {
  const warp = warpedFbm(x * 0.0018 - 1.2, z * 0.0018 + 3.4, 3, 0.42);
  const ridge = ridgedFbm(x * 0.0026 + warp * 0.45 + 4.3, z * 0.0026 - warp * 0.35 - 2.1, 5, 2.08, 0.52);
  const crags = ridgedFbm(x * 0.01 + 1.9, z * 0.01 - 4.7, 3, 2.06, 0.46);
  const micro = fbm(x * 0.024, z * 0.024, 3) * 2.4;

  const d = getLakeNormDist(x, z);
  const basinMask = 1 - smoothstep(0.72, 1.18, d);
  const rimRise = smoothstep(0.95, 2.8, d) * (105 + ridge * 118);
  const northBackdrop = smoothstep(-95, -420, z) * (62 + ridge * 96);

  let shoreH = LAKE_LEVEL_Y + 0.6 + rimRise + northBackdrop + crags * 8.5 + micro;
  // Smooth shallow gravelly lake bed dropping below cold water surface
  const bedH = LAKE_LEVEL_Y - 3.6 - smoothstep(0.9, 0.15, d) * 3.8 + micro * 0.25;
  let h = lerp(shoreH, bedH, basinMask);

  // Subtle flat gravelly shoreline apron at south viewing bank (z ≈ +142)
  const viewMask = (1 - smoothstep(14, 34, Math.abs(x + 12))) * (1 - smoothstep(12, 26, Math.abs(z - 144)));
  h = lerp(h, LAKE_LEVEL_Y + 2.2, viewMask * 0.85);

  return Math.max(18, h);
}

export function getMadhuriNormal(x, z, eps = 1.8) {
  const hL = getMadhuriHeight(x - eps, z);
  const hR = getMadhuriHeight(x + eps, z);
  const hD = getMadhuriHeight(x, z - eps);
  const hU = getMadhuriHeight(x, z + eps);
  const nx = hL - hR;
  const ny = 2.0 * eps;
  const nz = hD - hU;
  const len = Math.hypot(nx, ny, nz) || 1;
  return { nx: nx / len, ny: ny / len, nz: nz / len, slope: clamp(1 - ny / len, 0, 1) };
}
