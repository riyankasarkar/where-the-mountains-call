import * as THREE from 'three';
import { clamp } from '../../utils/math';
import { createSegmentedCurve, makeSplineSeg } from '../../utils/cameraCurves';
import {
  getGorgeRiverX,
  getNuranangHeight,
  POOL_CENTER_Z,
  POOL_LEVEL_Y,
  WATERFALL_TOP_Y,
} from './nuranangGeography';

/**
 * 4-shot gradual documentary reveal for the broad 68m x 100m Nuranang Falls:
 *  - SHOT A (0.00 -> 0.28): Emerges gently from the misty valley corridor at exact handoff pitch
 *                           (-7.6°, fov 49.0°, 0° bank), revealing the waterfall gradually ahead.
 *  - SHOT B (0.28 -> 0.48): Approach building vertical scale & rock-face anticipation.
 *  - SHOT C (0.48 -> 0.72): Full waterfall hero composition with generous dwell.
 *  - SHOT D (0.72 -> 1.00): Waterfall base, churning plunge pool, spray & spectral rainbow arc.
 */
export function buildWaterfallCurves() {
  const midY = (WATERFALL_TOP_Y + POOL_LEVEL_Y) * 0.47;

  const posSegments = [
    // SHOT A — DISTANT MISTY REVEAL
    makeSplineSeg(0.0, 0.28, [
      new THREE.Vector3(getGorgeRiverX(218) + 18, 78, 218),
      new THREE.Vector3(getGorgeRiverX(188) + 22, 82, 188),
      new THREE.Vector3(24, 78, 152),
    ], 0.36),

    // SHOT B — APPROACH (shifted slightly east over the open gorge channel for airy clearance)
    makeSplineSeg(0.28, 0.48, [
      new THREE.Vector3(24, 78, 152),
      new THREE.Vector3(14, 72, 138),
      new THREE.Vector3(6, 68, 128),
    ], 0.34),

    // SHOT C — FULL WATERFALL HERO COMPOSITION (upper cliff, falling water, pool, forest & rainbow all framed)
    makeSplineSeg(0.48, 0.72, [
      new THREE.Vector3(6, 68, 128),
      new THREE.Vector3(-4, 63, 118),
      new THREE.Vector3(5, 60, 112),
    ], 0.32),

    // SHOT D — WIDE LOWER-TERRACE, PLUNGE POOL & RAINBOW (zero extreme close-up, smooth gradual departure)
    makeSplineSeg(0.72, 1.0, [
      new THREE.Vector3(5, 60, 112),
      new THREE.Vector3(14, 52, 114),
      new THREE.Vector3(-10, 50, 118),
      new THREE.Vector3(-18, 66, 148),
    ], 0.36),
  ];

  const lookSegments = [
    // Matches Jang departure gaze pitch (-7.6°!) cleanly through the gorge notch
    makeSplineSeg(0.0, 0.28, [
      new THREE.Vector3(2, 54, 48),
      new THREE.Vector3(1, 58, 18),
      new THREE.Vector3(0, 58, -6),
    ], 0.36),

    makeSplineSeg(0.28, 0.48, [
      new THREE.Vector3(0, 58, -6),
      new THREE.Vector3(0, 57, -6),
      new THREE.Vector3(0, 56, -6),
    ], 0.34),

    makeSplineSeg(0.48, 0.72, [
      new THREE.Vector3(0, 56, -6),
      new THREE.Vector3(0, midY, -6),
      new THREE.Vector3(0, midY - 1.2, -6),
    ], 0.32),

    makeSplineSeg(0.72, 1.0, [
      new THREE.Vector3(0, midY - 1.2, -6),
      new THREE.Vector3(0, POOL_LEVEL_Y + 38, -6),
      new THREE.Vector3(-2, POOL_LEVEL_Y + 38, -6),
      new THREE.Vector3(0, 56, -4),
    ], 0.36),
  ];

  return {
    positionCurve: createSegmentedCurve(posSegments),
    lookCurve: createSegmentedCurve(lookSegments),
  };
}

export function safeClampWaterfallCam(vec) {
  const ground = getNuranangHeight(vec.x, vec.z);
  const floor = Math.max(ground + 5.0, POOL_LEVEL_Y + 4.5);
  if (vec.y < floor) vec.y = floor;
  if (vec.z < -6 && Math.abs(vec.x) < 48 && vec.y < WATERFALL_TOP_Y + 8) {
    vec.z = -6;
  }
  return vec;
}

export function getNuranangChapter(progress) {
  return clamp(progress, 0, 1);
}
