import * as THREE from 'three';
import { createSegmentedCurve, makeSplineSeg } from '../../utils/cameraCurves';
import { getMemorialHeight, PLAZA_Y } from './warMemorialGeography';

/**
 * Tawang War Memorial (Namgyal Chorten) quiet dignified finale sequence:
 *   - Wide sweeping approach over the Tawang-Chu valley rim framing the 40-ft stupa
 *   - Graceful courtyard reveal showing arched gate, flags, black granite plaques & stupa
 *   - Serene final establishing panoramic hold celebrating the entire memorial & Himalayan backdrop!
 */
export function buildWarMemorialCurves() {
  const posSegments = [
    // 1. Wide establishing view of memorial grounds & Tawang-Chu valley
    makeSplineSeg(0.0, 0.28, [
      new THREE.Vector3(-28, PLAZA_Y + 24, 56),
      new THREE.Vector3(-12, PLAZA_Y + 12, 39),
      new THREE.Vector3(0, PLAZA_Y + 6.8, 30),
    ], 0.36),

    // 2. Lower-angle frontal hero shot showcasing true 40-ft chorten height, niche & spire!
    makeSplineSeg(0.28, 0.58, [
      new THREE.Vector3(0, PLAZA_Y + 6.8, 30),
      new THREE.Vector3(0.5, PLAZA_Y + 4.8, 18.5),
      new THREE.Vector3(5.2, PLAZA_Y + 5.2, 16.5),
    ], 0.34),

    // 3. Clean unobstructed side arc revealing all 32 black granite plaques & regimental flags
    //    (strictly clear of stupa plinth ±6.8, prayer-wheel rows ±11.4, museum x>=13.9 & flagpole 0,10.6!)
    makeSplineSeg(0.58, 0.82, [
      new THREE.Vector3(5.2, PLAZA_Y + 5.2, 16.5),
      new THREE.Vector3(8.2, PLAZA_Y + 5.6, 15.2),
      new THREE.Vector3(0.4, PLAZA_Y + 6.4, 16.8),
      new THREE.Vector3(-8.6, PLAZA_Y + 5.6, 13.5),
    ], 0.36),

    // 4. Respectful composed wide closing panorama
    makeSplineSeg(0.82, 1.0, [
      new THREE.Vector3(-8.6, PLAZA_Y + 5.6, 13.5),
      new THREE.Vector3(-10.5, PLAZA_Y + 12, 24),
      new THREE.Vector3(-4, PLAZA_Y + 19, 38),
    ], 0.36),
  ];

  const lookSegments = [
    makeSplineSeg(0.0, 0.28, [
      new THREE.Vector3(0, PLAZA_Y + 7.2, -3),
      new THREE.Vector3(0, PLAZA_Y + 7.0, -3.5),
      new THREE.Vector3(0, PLAZA_Y + 7.2, -3.5),
    ], 0.36),

    makeSplineSeg(0.28, 0.58, [
      new THREE.Vector3(0, PLAZA_Y + 7.2, -3.5),
      new THREE.Vector3(0, PLAZA_Y + 7.8, -3.5),
      new THREE.Vector3(0, PLAZA_Y + 7.2, -3.5),
    ], 0.34),

    makeSplineSeg(0.58, 0.82, [
      new THREE.Vector3(0, PLAZA_Y + 7.2, -3.5),
      new THREE.Vector3(-6.5, PLAZA_Y + 4.4, -8.5),
      new THREE.Vector3(1.5, PLAZA_Y + 5.8, -4.5),
    ], 0.36),

    makeSplineSeg(0.82, 1.0, [
      new THREE.Vector3(1.5, PLAZA_Y + 5.8, -4.5),
      new THREE.Vector3(0, PLAZA_Y + 7.0, -3.5),
      new THREE.Vector3(0, PLAZA_Y + 7.5, -5.0),
    ], 0.36),
  ];

  return {
    positionCurve: createSegmentedCurve(posSegments),
    lookCurve: createSegmentedCurve(lookSegments),
  };
}

export function safeClampMemorialCam(vec) {
  const ground = getMemorialHeight(vec.x, vec.z);
  if (vec.y < ground + 4.0) vec.y = ground + 4.0;
  return vec;
}
