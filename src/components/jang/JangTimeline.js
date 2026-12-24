import * as THREE from 'three';
import { createSegmentedCurve, makeSplineSeg } from '../../utils/cameraCurves';
import { getJangHeight, getJangRoadX, getJangRoadY } from './JangGeography';

/**
 * Continuous strictly-forward NH-13 highway & 3-shot Jang town cinematography:
 *   - ENTRY (0.00): Matches Tawang Shot 07f seam (+34 m above NH-13, -14.9° pitch, fov 49.0°, 0° bank),
 *                   then smoothly descends onto the dark-grey asphalt chase height.
 *   - ROAD -> JANG ESTABLISHING (0.28 -> 0.50): Lifts gradually up & slightly west over the valley rim,
 *                   revealing sloped Jang settlement cleanly with ZERO backtracking or corkscrew reversal!
 *   - JANG ROAD-LEVEL DRIVE (0.50 -> 0.74): Smooth forward descent right down Jang main street.
 *   - DEPARTURE -> GORGE (0.74 -> 1.00): Follows NH-13 north out of town, lifting gently toward the
 *                   misty valley notch matching Nuranang entry (-9.1° pitch, fov 49.0°, 0° bank).
 */
export function buildJangCurves() {
  const P = (z, dx = 0, dy = 8) =>
    new THREE.Vector3(getJangRoadX(z) + dx, getJangRoadY(z) + dy, z);

  const posSegments = [
    // 1. Aerial road handoff -> smooth descent onto dark-grey NH-13 asphalt (0.00 -> 0.30)
    makeSplineSeg(0.0, 0.3, [
      P(258, 0, 34.0),
      P(222, 0.5, 20.5),
      P(182, 1.2, 10.6),
      P(142, -0.8, 7.2),
      P(112, 0, 7.6),
    ], 0.36),

    // 2. Gradual lift into Jang wide establishing panorama (0.30 -> 0.52) — strictly forward in -Z!
    makeSplineSeg(0.3, 0.52, [
      P(112, 0, 7.6),
      P(86, -16, 20.0),
      P(56, -38, 35.5),
      P(36, -30, 29.0),
      P(18, -4, 7.8),
    ], 0.34),

    // 3. Smooth road-level glide through Jang main street (0.52 -> 0.74)
    makeSplineSeg(0.52, 0.74, [
      P(18, -4, 7.8),
      P(2, 0, 5.8),
      P(-18, 0, 5.3),
      P(-42, 0, 5.6),
      P(-64, 0, 6.4),
    ], 0.32),

    // 4. Road departure climbing gently into forested gorge corridor (0.74 -> 1.00)
    makeSplineSeg(0.74, 1.0, [
      P(-64, 0, 6.4),
      P(-98, -1.5, 9.8),
      P(-138, -4.0, 16.5),
      P(-176, -3.0, 23.0),
      P(-208, 0, 28.0),
    ], 0.36),
  ];

  const lookSegments = [
    // 1. Matches Tawang Shot 07f downward road look angle (-14.9° pitch!)
    makeSplineSeg(0.0, 0.3, [
      P(158, 0, 12.0),
      P(132, 0, 5.5),
      P(102, 0, 3.8),
      P(72, 2, 4.4),
      P(48, 8, 6.0),
    ], 0.36),

    // 2. Reveals entire terraced Jang hillside settlement, then locks down main street
    makeSplineSeg(0.3, 0.52, [
      P(48, 8, 6.0),
      P(16, 18, 8.2),
      P(-16, 22, 7.8),
      P(-18, 12, 5.8),
      P(-16, 1.5, 4.6),
    ], 0.34),

    // 3. Steady road-level sightline down main street shops, balconies & streetlights
    makeSplineSeg(0.52, 0.74, [
      P(-16, 1.5, 4.6),
      P(-34, 2.0, 4.4),
      P(-56, 2.0, 4.2),
      P(-84, 1.0, 4.2),
      P(-112, 0, 4.8),
    ], 0.32),

    // 4. Opens forward toward the misty valley notch ahead (-9.1° pitch matching Nuranang!)
    makeSplineSeg(0.74, 1.0, [
      P(-112, 0, 4.8),
      P(-152, 0, 6.0),
      P(-196, -2, 8.5),
      P(-248, -6, 10.5),
      new THREE.Vector3(getJangRoadX(-245) - 6, 46.0, -310),
    ], 0.36),
  ];

  return {
    positionCurve: createSegmentedCurve(posSegments),
    lookCurve: createSegmentedCurve(lookSegments),
  };
}

export function safeClampJangCam(vec) {
  const ground = getJangHeight(vec.x, vec.z);
  if (vec.y < ground + 4.2) vec.y = ground + 4.2;
  return vec;
}
