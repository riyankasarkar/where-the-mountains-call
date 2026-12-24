import * as THREE from 'three';
import { createRng, lerp, smoothstep } from '../utils/math';
import { fbm } from '../utils/noise';
import {
  getRiverElevation,
  getRiverHalfWidth,
  getTerrainHeight,
  getTerrainNormal,
  getValleyCenterX,
  MAIN_TERRAIN_SIZE,
} from './elevation';

/**
 * Generates deterministic ecological forest placement for three distinct Himalayan species:
 *  - fir: tall narrow sub-alpine silver fir & spruce favoring higher ridges and cooler aspects
 *  - pine: broader layered blue pine / deodar dominating mid-altitude valley slopes
 *  - broadleaf: mossy rhododendron & mountain oak clusters in sheltered valley hollows
 *
 * Includes natural meadow glades/clearings, treeline krummholz height tapering,
 * and dynamic river-width shoreline clearance.
 */
export function generateForestInstances(coniferTarget = 6000, broadleafTarget = 1800) {
  const rng = createRng(90421);
  const halfExtent = MAIN_TERRAIN_SIZE * 0.445;

  const firs = [];
  const pines = [];
  const broadleaf = [];

  const firTarget = Math.floor(coniferTarget * 0.56);
  const pineTarget = coniferTarget - firTarget;

  const firPalette = [
    new THREE.Color('#172d22'),
    new THREE.Color('#1b3527'),
    new THREE.Color('#15291e'),
    new THREE.Color('#223f2f'),
    new THREE.Color('#1d382c'),
  ];

  const pinePalette = [
    new THREE.Color('#1e3823'),
    new THREE.Color('#274429'),
    new THREE.Color('#2f4c2c'),
    new THREE.Color('#233f25'),
    new THREE.Color('#35532f'),
  ];

  const broadleafPalette = [
    new THREE.Color('#2d4726'),
    new THREE.Color('#3a562c'),
    new THREE.Color('#475c2e'),
    new THREE.Color('#314b2c'),
    new THREE.Color('#4f542d'), // Rare warm olive-ochre rhododendron note
  ];

  const isInsideMeadowGlade = (x, z) => {
    const gladeNoise = fbm(x * 0.0085 - 4.1, z * 0.0085 + 2.7, 3) * 0.5 + 0.5;
    return gladeNoise < 0.34;
  };

  let attempts = 0;
  const maxConiferAttempts = coniferTarget * 8;

  while ((firs.length < firTarget || pines.length < pineTarget) && attempts < maxConiferAttempts) {
    attempts++;
    const x = (rng() * 2 - 1) * halfExtent;
    const z = (rng() * 2 - 1) * halfExtent;

    const distZ = Math.abs(z + 25);
    if (distZ > 360 && rng() < 0.38) continue;

    // Respect exact dynamic river channel width + gravel shoreline
    const vx = getValleyCenterX(z);
    const riverClear = getRiverHalfWidth(z) + 3.2;
    if (Math.abs(x - vx) < riverClear) continue;

    const y = getTerrainHeight(x, z);
    const riverY = getRiverElevation(z);
    if (y < riverY + 2.6 || y > 81) continue;

    const { nx, nz, slope } = getTerrainNormal(x, z, 2.0);
    if (slope > 0.45) continue;

    // Create authentic sunlit meadow clearings & gaps in forest canopy
    if (isInsideMeadowGlade(x, z) && rng() < 0.86) continue;

    // Clumped organic groves + sparse wind-swept upper treeline transition
    const groveNoise = fbm(x * 0.0155 + 6.4, z * 0.0155 - 3.2, 3) * 0.5 + 0.5;
    const microGap = fbm(x * 0.042 - 1.3, z * 0.042 + 8.5, 2) * 0.5 + 0.5;
    const treelineFade = 1.0 - smoothstep(56, 81, y);
    if (rng() > (groveNoise * 0.78 + microGap * 0.32) * treelineFade + 0.04) continue;

    // Krummholz effect: trees naturally grow shorter and sturdier approaching treeline
    const altDwarf = lerp(1.0, 0.56, smoothstep(54, 80, y));
    const slopeLean = Math.min(0.08, slope * 0.14);

    // Choose species ecologically: fir favors higher/cooler slopes, pine prefers mid/warmer valley
    const sunAspect = nx * 0.5 + nz * 0.35;
    const firAffinity = smoothstep(34, 68, y) - sunAspect * 0.18 + (rng() - 0.5) * 0.25;
    const pickFir = firAffinity > 0.44;

    if (pickFir && firs.length < firTarget) {
      const scaleXZ = (0.64 + rng() * 0.86) * lerp(1.0, 0.78, smoothstep(58, 80, y));
      const scaleY = scaleXZ * (1.05 + rng() * 0.52) * altDwarf;
      const tint = firPalette[Math.floor(rng() * firPalette.length)].clone();
      tint.lerp(new THREE.Color('#1a3330'), smoothstep(38, 76, y) * 0.24);
      tint.multiplyScalar(0.84 + rng() * 0.34);

      firs.push({
        x,
        y: y - 0.65,
        z,
        scaleXZ,
        scaleY,
        rotY: rng() * Math.PI * 2,
        tiltX: (rng() - 0.5) * (0.07 + slopeLean),
        tiltZ: (rng() - 0.5) * (0.07 + slopeLean),
        color: tint,
      });
    } else if (pines.length < pineTarget) {
      const scaleXZ = (0.72 + rng() * 0.96) * lerp(1.0, 0.8, smoothstep(58, 80, y));
      const scaleY = scaleXZ * (0.86 + rng() * 0.44) * altDwarf;
      const tint = pinePalette[Math.floor(rng() * pinePalette.length)].clone();
      tint.multiplyScalar(0.82 + rng() * 0.36);

      pines.push({
        x,
        y: y - 0.65,
        z,
        scaleXZ,
        scaleY,
        rotY: rng() * Math.PI * 2,
        tiltX: (rng() - 0.5) * (0.09 + slopeLean),
        tiltZ: (rng() - 0.5) * (0.09 + slopeLean),
        color: tint,
      });
    }
  }

  attempts = 0;
  const maxBroadAttempts = broadleafTarget * 9;

  while (broadleaf.length < broadleafTarget && attempts < maxBroadAttempts) {
    attempts++;
    const x = (rng() * 2 - 1) * halfExtent * 0.92;
    const z = (rng() * 2 - 1) * halfExtent * 0.92;

    const vx = getValleyCenterX(z);
    const riverClear = getRiverHalfWidth(z) + 2.4;
    if (Math.abs(x - vx) < riverClear) continue;

    const y = getTerrainHeight(x, z);
    const riverY = getRiverElevation(z);
    if (y < riverY + 1.9 || y > 51) continue;

    const { slope } = getTerrainNormal(x, z, 2.0);
    if (slope > 0.38) continue;

    if (isInsideMeadowGlade(x, z) && rng() < 0.72) continue;

    const groveNoise = fbm(x * 0.021 - 2.2, z * 0.021 + 7.1, 3) * 0.5 + 0.5;
    if (rng() > groveNoise * 1.12) continue;

    const scaleXZ = 0.72 + rng() * 0.95;
    const scaleY = scaleXZ * (0.72 + rng() * 0.42);
    const tint = broadleafPalette[Math.floor(rng() * broadleafPalette.length)].clone();
    tint.multiplyScalar(0.84 + rng() * 0.34);

    broadleaf.push({
      x,
      y: y - 0.45,
      z,
      scaleXZ,
      scaleY,
      rotY: rng() * Math.PI * 2,
      tiltX: (rng() - 0.5) * 0.12,
      tiltZ: (rng() - 0.5) * 0.12,
      color: tint,
    });
  }

  return { firs, pines, broadleaf };
}
