import { clamp, smoothstep } from '../../utils/math';
import { fbm, ridgedFbm, warpedFbm } from '../../utils/noise';

export const MONASTERY_Y = 64.0; // Elevation of the flattened stone plateau spur
export const MONASTERY_TERRAIN_SIZE = 1100;
export const PLATEAU_HALF_W = 54.0; // East-West plateau radius before dropping steeply into valley
export const PLATEAU_HALF_D = 48.0; // North-South plateau depth

/**
 * Dedicated mountain spur heightfield for Destination 01: Tawang Monastery.
 * Sculpted to place the fortified monastic complex atop a dramatic promontory
 * ridge (y = 64) dropping steeply into lush emerald valleys on three sides,
 * framed by soaring distant Eastern Himalayan peaks.
 */
export function getMonasteryTerrainHeight(x, z) {
  const distFromCenter = Math.hypot(x, z);

  // Anisotropic Himalayan ridges framing the valley far behind and flanking the spur
  const warp = warpedFbm(x * 0.0017 + 2.4, z * 0.0017 - 3.1, 3, 0.42);
  const ridge = ridgedFbm(
    x * 0.00235 + warp * 0.48 + 7.2,
    z * 0.00235 + warp * 0.35 - 4.1,
    5,
    2.1,
    0.53
  );
  const crags = ridgedFbm(x * 0.009 - 3.8, z * 0.009 + 6.4, 3, 2.08, 0.45);
  const detail = fbm(x * 0.018 + 5.2, z * 0.018 - 2.3, 3) * 3.5;

  // Deep dramatic valley basin wrapping around the promontory
  let base = 10 + ridge * 78 + crags * 12 + detail;

  // Monumental northern & far flanking peaks framing Tawang behind the Dukhang
  const northWall = smoothstep(-95, -460, z) * (128 + ridge * 92);
  const eastPeak = Math.exp(-Math.pow((x - 320) / 160, 2) - Math.pow((z + 180) / 180, 2)) * 88;
  const westPeak = Math.exp(-Math.pow((x + 340) / 165, 2) - Math.pow((z + 150) / 185, 2)) * 82;
  const ringRise = smoothstep(180, 540, distFromCenter) * (54 + ridge * 58);

  base += northWall + eastPeak + westPeak + ringRise;

  // Sculpt a broad, defensible mountain spur promontory sloping gently down toward the south (+Z)
  const spurWidth = 52 + smoothstep(-25, 165, z) * 28;
  const spurRidge = Math.exp(-Math.pow(x / spurWidth, 2.2));
  const spurSouthSlope = 1.0 - smoothstep(42, 225, z);
  const spurNorthDrop = 1.0 - smoothstep(-38, -118, z); // Steep cliff behind northern wall
  const spurMask = clamp(spurRidge * spurSouthSlope * spurNorthDrop, 0, 1);

  // Southern winding ridge crest supporting the approach pathway
  const pathCenterX = Math.sin(clamp((z - 42) * 0.022, 0, 4)) * 18;
  const approachRidge =
    Math.exp(-Math.pow((x - pathCenterX) / 28, 2)) *
    smoothstep(32, 52, z) *
    (1.0 - smoothstep(115, 240, z));

  let height = Math.max(base * (1.0 - spurMask * 0.72), 12);
  height = height * (1.0 - spurMask) + (MONASTERY_Y - 1.5 - Math.max(0, z - 44) * 0.14) * spurMask;
  height += approachRidge * 18;

  // Flatten the exact fortified monastery terrace cleanly (rounded rectangle)
  const nx = Math.max(0, Math.abs(x) - (PLATEAU_HALF_W - 14)) / 24;
  const nz = Math.max(0, Math.abs(z) - (PLATEAU_HALF_D - 14)) / 24;
  const terraceDist = Math.hypot(nx, nz);
  const terraceBlend = 1.0 - smoothstep(0.58, 1.32, terraceDist);

  height = height * (1.0 - terraceBlend) + MONASTERY_Y * terraceBlend;

  // Gentle lower terrace apron right south of Kakaling entrance
  const southApron =
    (1.0 - smoothstep(18, 42, Math.abs(x))) *
    smoothstep(36, 48, z) *
    (1.0 - smoothstep(66, 86, z));
  height = height * (1.0 - southApron * 0.65) + (MONASTERY_Y - 2.6) * (southApron * 0.65);

  return Math.max(6.0, height);
}

export function getMonasteryTerrainNormal(x, z, eps = 1.5) {
  const hL = getMonasteryTerrainHeight(x - eps, z);
  const hR = getMonasteryTerrainHeight(x + eps, z);
  const hD = getMonasteryTerrainHeight(x, z - eps);
  const hU = getMonasteryTerrainHeight(x, z + eps);

  let nx = hL - hR;
  let ny = 2.0 * eps;
  let nz = hD - hU;
  const len = Math.hypot(nx, ny, nz) || 1;
  nx /= len;
  ny /= len;
  nz /= len;
  return { nx, ny, nz, slope: clamp(1.0 - ny, 0, 1) };
}
