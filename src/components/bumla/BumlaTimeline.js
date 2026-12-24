import * as THREE from 'three';
import { createSegmentedCurve, makeSplineSeg } from '../../utils/cameraCurves';
import { getBumlaHeight, PASS_LEVEL_Y } from './bumlaGeography';

/**
 * Bumla Pass framing built around the real landmark layout:
 *   - Wide establishing rocky high-altitude pass view
 *   - Approach along the dark-grey asphalt road revealing red-roofed main building & green flanking wings
 *   - Crisp hero composition framing the black "BUM LA / 15200 FT" stone marker, colourful painted
 *     foreground rocks, tall multicoloured prayer-flag pole, AND buildings behind!
 *   - Smooth natural rising departure toward Madhuri Lake.
 */
export function buildBumlaCurves() {
  const posSegments = [
    // Landmark-first establishing glide (minimizes road dominance, showcases pass buildings & peaks!)
    makeSplineSeg(0.0, 0.3, [
      new THREE.Vector3(-22, PASS_LEVEL_Y + 26, 56),
      new THREE.Vector3(-12, PASS_LEVEL_Y + 14, 34),
      new THREE.Vector3(-4, PASS_LEVEL_Y + 6.8, 21),
    ], 0.36),

    // Close hero framing: black BUM LA 15200 FT marker, painted foreground rocks,
    // tall prayer-flag pole, red-roofed main building & green-roofed flanking buildings!
    makeSplineSeg(0.3, 0.74, [
      new THREE.Vector3(-4, PASS_LEVEL_Y + 6.8, 21),
      new THREE.Vector3(-2.6, PASS_LEVEL_Y + 4.0, 14.5),
      new THREE.Vector3(0.4, PASS_LEVEL_Y + 3.8, 13.8),
      new THREE.Vector3(3.8, PASS_LEVEL_Y + 4.9, 15.8),
    ], 0.32),

    makeSplineSeg(0.74, 1.0, [
      new THREE.Vector3(3.8, PASS_LEVEL_Y + 4.9, 15.8),
      new THREE.Vector3(16, PASS_LEVEL_Y + 13, 22),
      new THREE.Vector3(38, PASS_LEVEL_Y + 26, 36),
    ], 0.36),
  ];

  const lookSegments = [
    makeSplineSeg(0.0, 0.3, [
      new THREE.Vector3(0, PASS_LEVEL_Y + 4.2, -8),
      new THREE.Vector3(0, PASS_LEVEL_Y + 3.6, -7),
      new THREE.Vector3(0, PASS_LEVEL_Y + 3.2, -5),
    ], 0.36),

    makeSplineSeg(0.3, 0.74, [
      new THREE.Vector3(0, PASS_LEVEL_Y + 3.2, -5),
      new THREE.Vector3(-0.8, PASS_LEVEL_Y + 2.8, -3),
      new THREE.Vector3(0.5, PASS_LEVEL_Y + 3.2, -4),
      new THREE.Vector3(1.8, PASS_LEVEL_Y + 3.8, -6),
    ], 0.32),

    makeSplineSeg(0.74, 1.0, [
      new THREE.Vector3(1.8, PASS_LEVEL_Y + 3.8, -6),
      new THREE.Vector3(-2, PASS_LEVEL_Y + 5.0, -14),
      new THREE.Vector3(-14, PASS_LEVEL_Y + 6.5, -48),
    ], 0.36),
  ];

  return {
    positionCurve: createSegmentedCurve(posSegments),
    lookCurve: createSegmentedCurve(lookSegments),
  };
}

export function safeClampBumlaCam(vec) {
  const ground = getBumlaHeight(vec.x, vec.z);
  if (vec.y < ground + 3.4) vec.y = ground + 3.4;
  return vec;
}
