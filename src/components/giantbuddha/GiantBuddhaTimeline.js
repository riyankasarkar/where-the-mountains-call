import * as THREE from 'three';
import { createSegmentedCurve, makeSplineSeg } from '../../utils/cameraCurves';
import { getBuddhaHeight, TERRACE_Y } from './giantBuddhaGeography';

/**
 * Giant Buddha (Buddha Park Tawang) heroic commanding composition:
 *   - Wide establishing hilltop view revealing the radiant ~19.5 m monument
 *   - Close sweeping arc past pavilions & prayer wheels
 *   - Commanding frontal hero shot where the golden statue & white lotus throne fill the frame!
 *   - Graceful departure toward Tawang War Memorial.
 */
export function buildGiantBuddhaCurves() {
  const posSegments = [
    // 1. Frontal landscape approach (always showing the Buddha's sunlit FACE, never the back!)
    makeSplineSeg(0.0, 0.3, [
      new THREE.Vector3(-18, TERRACE_Y + 20, 46),
      new THREE.Vector3(-8, TERRACE_Y + 11.5, 30),
      new THREE.Vector3(-2, TERRACE_Y + 9.8, 21),
    ], 0.36),

    // 2. Close frontal portrait revealing eyes, brows, nose, lips, urna & robe folds clearly!
    makeSplineSeg(0.3, 0.66, [
      new THREE.Vector3(-2, TERRACE_Y + 9.8, 21),
      new THREE.Vector3(0.4, TERRACE_Y + 11.2, 11.2),
      new THREE.Vector3(1.2, TERRACE_Y + 11.4, 10.6),
    ], 0.32),

    // 3. Smooth pullback revealing full monumental ~30 ft statue, white lotus & valley backdrop
    makeSplineSeg(0.66, 1.0, [
      new THREE.Vector3(1.2, TERRACE_Y + 11.4, 10.6),
      new THREE.Vector3(4.5, TERRACE_Y + 11.8, 22),
      new THREE.Vector3(16, TERRACE_Y + 18, 36),
    ], 0.36),
  ];

  const lookSegments = [
    makeSplineSeg(0.0, 0.3, [
      new THREE.Vector3(0, TERRACE_Y + 8.4, -2.5),
      new THREE.Vector3(0, TERRACE_Y + 9.0, -2.5),
      new THREE.Vector3(0, TERRACE_Y + 9.6, -2.5),
    ], 0.36),

    makeSplineSeg(0.3, 0.66, [
      new THREE.Vector3(0, TERRACE_Y + 9.6, -2.5),
      new THREE.Vector3(0, TERRACE_Y + 11.4, -2.5),
      new THREE.Vector3(0, TERRACE_Y + 11.5, -2.5),
    ], 0.32),

    makeSplineSeg(0.66, 1.0, [
      new THREE.Vector3(0, TERRACE_Y + 11.5, -2.5),
      new THREE.Vector3(0, TERRACE_Y + 8.5, -2.5),
      new THREE.Vector3(4, TERRACE_Y + 5.0, -18),
    ], 0.36),
  ];

  return {
    positionCurve: createSegmentedCurve(posSegments),
    lookCurve: createSegmentedCurve(lookSegments),
  };
}

export function safeClampBuddhaCam(vec) {
  const ground = getBuddhaHeight(vec.x, vec.z);
  if (vec.y < ground + 4.0) vec.y = ground + 4.0;
  return vec;
}
