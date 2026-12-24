import * as THREE from 'three';
import { clamp } from './math';

/**
 * Shared segmented camera path evaluator used across Tawang, Jang, and Nuranang.
 * Guarantees exact scroll-progress budgets per shot, zero overshoot across linear
 * portal passages, and identical tangent math for banking and handoff verification.
 */
export function createSegmentedCurve(segments) {
  const tmpA = new THREE.Vector3();
  const tmpB = new THREE.Vector3();

  function getPointAt(rawP, optionalTarget = new THREE.Vector3()) {
    const p = clamp(rawP, 0, 1);
    let seg = segments[segments.length - 1];
    for (let i = 0; i < segments.length; i++) {
      if (p <= segments[i].end) {
        seg = segments[i];
        break;
      }
    }
    const span = Math.max(1e-6, seg.end - seg.start);
    const u = clamp((p - seg.start) / span, 0, 1);
    if (seg.linear) {
      return optionalTarget.lerpVectors(seg.a, seg.b, u);
    }
    return seg.curve.getPoint(u, optionalTarget);
  }

  function getTangentAt(rawP, optionalTarget = new THREE.Vector3()) {
    const eps = 0.002;
    const p0 = clamp(rawP - eps, 0, 1);
    const p1 = clamp(rawP + eps, 0, 1);
    getPointAt(p0, tmpA);
    getPointAt(p1, tmpB);
    optionalTarget.subVectors(tmpB, tmpA);
    const len = optionalTarget.length();
    if (len > 1e-6) optionalTarget.divideScalar(len);
    else optionalTarget.set(0, 0, -1);
    return optionalTarget;
  }

  return { getPointAt, getTangentAt };
}

export function makeSplineSeg(start, end, points, tension = 0.34) {
  return {
    start,
    end,
    linear: false,
    curve: new THREE.CatmullRomCurve3(points, false, 'centripetal', tension),
  };
}

export function makeLinearSeg(start, end, a, b) {
  return { start, end, linear: true, a, b };
}
