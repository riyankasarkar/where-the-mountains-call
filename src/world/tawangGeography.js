import { clamp, lerp, smoothstep } from '../utils/math';
import { fbm, ridgedFbm, warpedFbm } from '../utils/noise';

/**
 * Unified Geographical Coordinate System for the Continuous Tawang Arrival Experience.
 *
 * Compass alignment:
 *   - North: -Z   |   South: +Z   |   East: +X   |   West: -X
 *
 * Landmark placement:
 *   - Scene 01 Valley Overlook: south highway corridor (z ≈ +380..+240)
 *   - Scene 02 Welcome to Tawang Gate: spanning the winding highway at z = +160
 *   - Scene 03 Entering Tawang / Distant Settlement: gradual eastern hillsides (x ≈ +145..+290, z ≈ -80..-280)
 *   - Scene 04–06 Tawang Monastery Spur: centered at (0, MONASTERY_Y = 92, -310)
 *       * Deep ravine to the SOUTH (z > -265)
 *       * Deep ravine to the WEST  (x < -55)
 *       * Narrow approach ridge to the NORTH (z < -350)
 *       * Gradual descending slope to the EAST (x > +55)
 *   - Distant valley floor river (NEVER adjacent to the monastery): far southwest basin (x ≈ -340..-440)
 */

export const WORLD_SIZE = 1560;
export const OUTER_WORLD_SIZE = 3200;

export const MONASTERY_POS = { x: 0, y: 92, z: -310 };
export const MONASTERY_Y = 92;
export const WELCOME_GATE_Z = 160;
export const PLATEAU_HALF_W = 54;
export const PLATEAU_HALF_D = 46;

/**
 * Winding mountain highway centerline running north from z = +480 up to z = -460
 * (passes cleanly under the Welcome to Tawang Gate at z = +160, curves east of the
 * southern ravine, and ascends along the narrow northern ridge to the monastery!).
 */
export function getRoadCenterX(z) {
  // Smooth S-curve along the southern pass approaching the Welcome Gate
  const southCurve = Math.sin((z - 160) * 0.0082) * 32;

  // After passing the gate (z < 120), swing gently EAST around the deep southern ravine
  const swingEast =
    smoothstep(130, -40, z) *
    (1 - smoothstep(-290, -440, z)) *
    126;

  // Curve back west onto the narrow northern approach ridge north of the monastery (z < -385)
  const northRidgeBlend = smoothstep(-345, -455, z);
  const targetNorthX = 10;

  // Keep Welcome Gate section straight & ceremonial around z = +160
  const gateStraighten = Math.exp(-Math.pow((z - WELCOME_GATE_Z) / 48, 2));
  const rawX = southCurve * (1 - gateStraighten) + swingEast * (1 - northRidgeBlend);
  return lerp(rawX, targetNorthX, northRidgeBlend);
}

/**
 * Road elevation smoothly climbing from the southern pass (y ≈ 50)
 * through the Welcome Gate (y ≈ 58) up toward the monastery ridge spur (y ≈ 91.5).
 */
export function getRoadElevation(z) {
  // South valley highway climbing steadily north
  const climb = smoothstep(460, -395, z);
  const base = lerp(46, MONASTERY_Y - 0.3, climb);
  // Subtle crest dip near z = 120 so entering Tawang feels like crossing a pass!
  const passRoll = Math.sin((z - 160) * 0.011) * 2.2 * (1 - smoothstep(-240, -390, z));
  return base + passRoll;
}

/**
 * Tangent yaw angle (radians around Y) of the highway pointing northbound (-Z direction).
 */
export function getRoadYaw(z) {
  const dx = getRoadCenterX(z - 4) - getRoadCenterX(z + 4);
  const dz = -8;
  return Math.atan2(dx, dz);
}

/**
 * Continuous heightfield modeling:
 * - Expansive multi-range Eastern Himalayan valley
 * - Mountain highway shelf cut realistically into slopes
 * - Geographically accurate Tawang Monastery spur:
 *     * Deep southern ravine (+Z from monastery)
 *     * Deep western ravine (-X from monastery)
 *     * Narrow northern approach ridge (-Z from monastery)
 *     * Gradual eastern descending slope (+X from monastery)
 * - Distant wide southwest valley basin (where any distant river lies far away)
 */
export function getWorldHeight(x, z) {
  const rx = x * 0.866 - z * 0.5;
  const rz = x * 0.5 + z * 0.866;

  // Multi-scale tectonic Himalayan folding
  const warp = warpedFbm(x * 0.00145 + 3.1, z * 0.00145 - 1.7, 3, 0.44);
  const primaryRidge = ridgedFbm(
    x * 0.00215 + warp * 0.52 + 8.4,
    z * 0.00215 + warp * 0.38 - 5.2,
    6,
    2.12,
    0.53
  );
  const crossRidge = ridgedFbm(
    rx * 0.0031 - warp * 0.4 - 2.1,
    rz * 0.0027 + warp * 0.3 + 4.9,
    4,
    2.06,
    0.49
  );
  const crags = ridgedFbm(x * 0.009 - 6.4, z * 0.009 + 3.2, 3, 2.08, 0.45);
  const detail = fbm(x * 0.017 + 2.8, z * 0.017 - 7.1, 3) * 3.8;

  // Base Eastern Himalayan terrain relief
  let height = 14 + primaryRidge * 92 + crossRidge * 32 + crags * 12 + detail;

  // Sweeping outer high mountain wall rings framing every vista
  const distCenter = Math.hypot(x, z + 60);
  const outerRing = smoothstep(380, 1280, distCenter) * (72 + primaryRidge * 126);
  const farNorthMassif = smoothstep(-480, -1080, z) * (105 + primaryRidge * 135);
  height += outerRing + farNorthMassif;

  // Keep far southwest wide basin depressed (distant wide river valley, far from monastery)
  const distantBasin = Math.exp(-Math.pow((x + 390) / 240, 2) - Math.pow((z + 180) / 310, 2));
  height -= distantBasin * 52;

  // --- MONASTERY SPUR TOPOGRAPHY centered at (0, -310) ---
  const mx = x - MONASTERY_POS.x;
  const mz = z - MONASTERY_POS.z;

  // Deep ravine to the SOUTH (+mz)
  const southRavine =
    Math.exp(-Math.pow((mz - 135) / 88, 2)) *
    Math.exp(-Math.pow((mx + 22) / 145, 2));
  height = lerp(height, 14 + crags * 8, southRavine * 0.88);

  // Deep ravine to the WEST (-mx)
  const westRavine =
    Math.exp(-Math.pow((mx + 148) / 86, 2)) *
    Math.exp(-Math.pow(mz / 165, 2));
  height = lerp(height, 12 + crags * 8, westRavine * 0.9);

  // Gradual descending slope to the EAST (+mx) supporting Tawang settlement terraces
  const eastSlopeZone =
    smoothstep(32, 82, mx) *
    (1 - smoothstep(280, 440, mx)) *
    Math.exp(-Math.pow((mz + 35) / 230, 2));
  const eastSlopeTarget = clamp(MONASTERY_Y - (mx - 38) * 0.16 + fbm(x * 0.015, z * 0.015, 2) * 5.2, 34, MONASTERY_Y);
  height = lerp(height, eastSlopeTarget, eastSlopeZone * 0.82);

  // Narrow approach ridge extending NORTH (-mz) from monastery
  const northRidgeMask =
    Math.exp(-Math.pow((mx - 6) / 34, 2)) *
    smoothstep(-28, -68, mz) *
    (1 - smoothstep(-215, -340, mz));
  const northRidgeTarget = MONASTERY_Y - 0.8 - smoothstep(-60, -260, mz) * 8 + detail * 0.35;
  height = lerp(height, northRidgeTarget, northRidgeMask * 0.92);

  // Elevated monastery promontory spur plateau (rounded perimeter dropping steeply on S & W)
  const px = Math.max(0, Math.abs(mx) - (PLATEAU_HALF_W - 10)) / 24;
  const pz = Math.max(0, Math.abs(mz) - (PLATEAU_HALF_D - 10)) / 22;
  const pDist = Math.hypot(px, pz);
  const spurShoulder = 1 - smoothstep(0.4, 1.55, pDist);
  const plateauFlat = 1 - smoothstep(0.32, 0.92, pDist);

  // Blend surrounding rocky spur base first, then crisp elevated compound terrace
  height = lerp(height, MONASTERY_Y - 8 - pDist * 14, spurShoulder * 0.86);
  height = lerp(height, MONASTERY_Y, plateauFlat);

  // --- HIGHWAY CORRIDOR CUT / EMBANKMENT ---
  if (z > -465 && z < 490) {
    const roadX = getRoadCenterX(z);
    const roadY = getRoadElevation(z);
    const dRoad = Math.abs(x - roadX);
    const roadBlend = 1 - smoothstep(8.2, 34, dRoad);
    // Do not disturb monastery interior courtyard flat terrace
    const insidePlateau = plateauFlat > 0.72 ? 1 : 0;
    if (!insidePlateau) {
      height = lerp(height, roadY - 0.12, roadBlend * 0.94);
    }
  }

  // Flat ceremonial apron directly under the Welcome to Tawang Gate (z = 160)
  const gateApronX = Math.abs(x - getRoadCenterX(WELCOME_GATE_Z));
  const gateApronZ = Math.abs(z - WELCOME_GATE_Z);
  const gateMask = (1 - smoothstep(14, 34, gateApronX)) * (1 - smoothstep(10, 26, gateApronZ));
  height = lerp(height, getRoadElevation(WELCOME_GATE_Z) - 0.08, gateMask);

  // Keep the southern valley overlook corridor open so Scene 01 feels expansive
  const southValleyOpen =
    smoothstep(180, 440, z) *
    (1 - smoothstep(32, 195, Math.abs(x - getRoadCenterX(z))));
  height -= southValleyOpen * 10;

  return Math.max(8, height);
}

export function getWorldNormal(x, z, eps = 1.9) {
  const hL = getWorldHeight(x - eps, z);
  const hR = getWorldHeight(x + eps, z);
  const hD = getWorldHeight(x, z - eps);
  const hU = getWorldHeight(x, z + eps);

  let nx = hL - hR;
  let ny = 2.0 * eps;
  let nz = hD - hU;
  const len = Math.hypot(nx, ny, nz) || 1;
  nx /= len;
  ny /= len;
  nz /= len;
  return { nx, ny, nz, slope: clamp(1 - ny, 0, 1) };
}
