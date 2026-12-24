import * as THREE from 'three';
import { createSegmentedCurve, makeSplineSeg } from '../../utils/cameraCurves';
import { getMadhuriHeight, LAKE_CENTER_Z, LAKE_LEVEL_Y } from './madhuriGeography';

/**
 * Sangetsar Tso (Madhuri Lake) serene low-gliding cinematography:
 *   - Wide amphitheater reveal over southern rocky shore
 *   - Slow glide RIGHT ACROSS the cold mirror water between skeletal submerged tree trunks
 *   - Lingering reflection shot framing snow-dusted peaks behind the deadwood forest
 *   - Gentle rise eastward toward Tawang valley & Buddha Park!
 */
export function buildMadhuriCurves() {
  const posSegments = [
    makeSplineSeg(0.0, 0.32, [
      new THREE.Vector3(-42, LAKE_LEVEL_Y + 34, 178),
      new THREE.Vector3(-22, LAKE_LEVEL_Y + 18, 138),
      new THREE.Vector3(-12, LAKE_LEVEL_Y + 7.2, 102),
    ], 0.36),

    // Low water-skimming glide between gnarled driftwood groves revealing ripple reflections!
    makeSplineSeg(0.32, 0.74, [
      new THREE.Vector3(-12, LAKE_LEVEL_Y + 7.2, 102),
      new THREE.Vector3(-22, LAKE_LEVEL_Y + 5.2, 58),
      new THREE.Vector3(-8, LAKE_LEVEL_Y + 4.8, 18),
      new THREE.Vector3(16, LAKE_LEVEL_Y + 6.4, -18),
    ], 0.34),

    makeSplineSeg(0.74, 1.0, [
      new THREE.Vector3(16, LAKE_LEVEL_Y + 6.4, -18),
      new THREE.Vector3(38, LAKE_LEVEL_Y + 19, -4),
      new THREE.Vector3(62, LAKE_LEVEL_Y + 36, 40),
    ], 0.36),
  ];

  const lookSegments = [
    makeSplineSeg(0.0, 0.34, [
      new THREE.Vector3(0, LAKE_LEVEL_Y + 10, LAKE_CENTER_Z + 10),
      new THREE.Vector3(0, LAKE_LEVEL_Y + 7, LAKE_CENTER_Z),
      new THREE.Vector3(0, LAKE_LEVEL_Y + 4.8, LAKE_CENTER_Z - 14),
    ], 0.36),

    makeSplineSeg(0.34, 0.72, [
      new THREE.Vector3(0, LAKE_LEVEL_Y + 4.8, LAKE_CENTER_Z - 14),
      new THREE.Vector3(2, LAKE_LEVEL_Y + 4.0, LAKE_CENTER_Z - 26),
      new THREE.Vector3(-4, LAKE_LEVEL_Y + 5.2, LAKE_CENTER_Z - 42),
      new THREE.Vector3(-8, LAKE_LEVEL_Y + 8.0, LAKE_CENTER_Z - 72),
    ], 0.36),

    makeSplineSeg(0.72, 1.0, [
      new THREE.Vector3(-8, LAKE_LEVEL_Y + 8.0, LAKE_CENTER_Z - 72),
      new THREE.Vector3(-4, LAKE_LEVEL_Y + 12, LAKE_CENTER_Z - 32),
      new THREE.Vector3(2, LAKE_LEVEL_Y + 10, 48),
    ], 0.36),
  ];

  return {
    positionCurve: createSegmentedCurve(posSegments),
    lookCurve: createSegmentedCurve(lookSegments),
  };
}

export function safeClampMadhuriCam(vec) {
  const ground = Math.max(getMadhuriHeight(vec.x, vec.z), LAKE_LEVEL_Y);
  if (vec.y < ground + 3.8) vec.y = ground + 3.8;
  return vec;
}
