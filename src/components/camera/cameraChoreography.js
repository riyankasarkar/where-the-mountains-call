import * as THREE from 'three';
import { clamp, lerp, smoothstep } from '../../utils/math';
import { getTerrainHeight, getValleyCenterX } from '../../terrain/elevation';

export const CINEMATIC_DURATION = 34.0; // Total multi-act documentary flight duration in seconds

/**
 * Five-act aerial documentary sequence definition.
 */
export const CAMERA_ACTS = [
  {
    id: 'act-1',
    roman: 'ACT I',
    title: 'Above the Clouds',
    subtitle: 'First light across the Eastern Himalaya',
    start: 0.0,
    end: 0.2,
  },
  {
    id: 'act-2',
    roman: 'ACT II',
    title: 'The Descent',
    subtitle: 'Passing through the morning cloud deck',
    start: 0.2,
    end: 0.4,
  },
  {
    id: 'act-3',
    roman: 'ACT III',
    title: 'The Mountain Reveal',
    subtitle: 'Interlocking ridges & emerald conifer slopes',
    start: 0.4,
    end: 0.62,
  },
  {
    id: 'act-4',
    roman: 'ACT IV',
    title: 'The Valley Flight',
    subtitle: 'Following the glacial river corridor',
    start: 0.62,
    end: 0.82,
  },
  {
    id: 'act-5',
    roman: 'ACT V',
    title: 'The Final Establishing Shot',
    subtitle: 'Tawang Valley · 3,048 m',
    start: 0.82,
    end: 1.0,
  },
];

export function getActForProgress(progress) {
  const p = clamp(progress, 0, 1);
  for (let i = CAMERA_ACTS.length - 1; i >= 0; i--) {
    if (p >= CAMERA_ACTS[i].start) {
      return { ...CAMERA_ACTS[i], index: i };
    }
  }
  return { ...CAMERA_ACTS[0], index: 0 };
}

/**
 * Ensures the camera stays safely above the heightfield with generous terrain clearance.
 */
export function clampAboveTerrain(vec, minClearance = 22) {
  const ground = getTerrainHeight(vec.x, vec.z);
  if (vec.y < ground + minClearance) {
    vec.y = ground + minClearance;
  }
  return vec;
}

/**
 * Custom smooth time-warping curve providing unhurried acceleration out of Act 1,
 * poised glide through clouds, subtle sweeping momentum into the valley, and a
 * silky deceleration into the final establishing panorama.
 */
export function easeChoreographyProgress(rawT) {
  const t = clamp(rawT, 0, 1);
  // Blend linear flow with gentle cubic S-curve so middle acts keep majestic momentum
  const s = t * t * (3 - 2 * t);
  return lerp(t, s, 0.42);
}

/**
 * Constructs synchronized centripetal Catmull-Rom curves for camera position,
 * look target, and subtle field-of-view breathing across all 5 acts.
 */
export function buildChoreographyCurves() {
  const posPoints = [
    // ACT 1 — ABOVE THE CLOUDS (high altitude, expansive sky)
    new THREE.Vector3(getValleyCenterX(410) + 18, 214, 410),
    new THREE.Vector3(getValleyCenterX(355) + 28, 202, 355),
    new THREE.Vector3(getValleyCenterX(305) + 16, 188, 305),

    // ACT 2 — THE DESCENT (descending smoothly through multi-depth cloud strata)
    new THREE.Vector3(getValleyCenterX(255) - 6, 165, 255),
    new THREE.Vector3(getValleyCenterX(205) - 34, 140, 205),

    // ACT 3 — THE MOUNTAIN REVEAL (sweeping banked arc revealing ranges & forests)
    new THREE.Vector3(getValleyCenterX(158) - 66, 118, 158),
    new THREE.Vector3(getValleyCenterX(108) - 58, 96, 108),

    // ACT 4 — THE VALLEY FLIGHT (gliding over terrain toward central river gorge)
    new THREE.Vector3(getValleyCenterX(62) - 24, 70, 62),
    new THREE.Vector3(getValleyCenterX(18) + 8, 59, 18),
    new THREE.Vector3(getValleyCenterX(-26) + 32, 66, -26),

    // ACT 5 — THE FINAL ESTABLISHING SHOT (sweeping panoramic rise & hold)
    new THREE.Vector3(getValleyCenterX(-16) + 64, 84, -16),
    new THREE.Vector3(getValleyCenterX(22) + 52, 92, 22),
  ];

  // Safe terrain clearance on every control node
  posPoints.forEach((p, idx) => {
    const clearance = idx >= 7 && idx <= 9 ? 24 : 28;
    clampAboveTerrain(p, clearance);
  });

  const lookPoints = [
    // ACT 1 — Expansive sky & warm distant horizon cloud deck
    new THREE.Vector3(getValleyCenterX(180) + 10, 158, 180),
    new THREE.Vector3(getValleyCenterX(110) + 12, 134, 110),
    new THREE.Vector3(getValleyCenterX(35), 110, 35),

    // ACT 2 — Emerging distant mountain silhouettes through haze
    new THREE.Vector3(getValleyCenterX(-45) - 10, 92, -45),
    new THREE.Vector3(getValleyCenterX(-115) + 16, 78, -115),

    // ACT 3 — Sweeping pan across sunlit eastern flank ridges & forest cover
    new THREE.Vector3(getValleyCenterX(-135) + 56, 72, -135),
    new THREE.Vector3(getValleyCenterX(-155) + 24, 62, -155),

    // ACT 4 — Looking down the winding glacial river corridor
    new THREE.Vector3(getValleyCenterX(-140) - 6, 40, -140),
    new THREE.Vector3(getValleyCenterX(-185) - 12, 46, -185),
    new THREE.Vector3(getValleyCenterX(-225) - 4, 54, -225),

    // ACT 5 — Wide balanced panoramic vista across the valley toward northern massif
    new THREE.Vector3(getValleyCenterX(-215) - 18, 60, -215),
    new THREE.Vector3(getValleyCenterX(-245) - 8, 66, -245),
  ];

  const positionCurve = new THREE.CatmullRomCurve3(posPoints, false, 'centripetal', 0.5);
  const lookCurve = new THREE.CatmullRomCurve3(lookPoints, false, 'centripetal', 0.5);

  return {
    positionCurve,
    lookCurve,
    establishingPos: posPoints[posPoints.length - 1].clone(),
    establishingLook: lookPoints[lookPoints.length - 1].clone(),
  };
}

/**
 * Computes natural cinematic camera FOV breathing across the 5 acts.
 */
export function getChoreographyFov(t) {
  // Act 1: expansive sky (48°) -> Act 2-3: balanced (46°) -> Act 4: intimate valley (44.5°) -> Act 5: panoramic (49.5°)
  const descendTighten = smoothstep(0.18, 0.55, t) * 2.5;
  const valleyIntimacy = smoothstep(0.58, 0.74, t) * 1.4;
  const panoramaOpen = smoothstep(0.78, 1.0, t) * 5.2;
  return clamp(48.2 - descendTighten - valleyIntimacy + panoramaOpen, 43.5, 51.0);
}

/**
 * Computes subtle natural roll/banking angle from path horizontal curvature.
 * Strictly capped around ±3.2° for comfortable, documentary-grade motion.
 */
export function computeBankAngle(positionCurve, t) {
  const eps = 0.015;
  const t0 = clamp(t - eps, 0, 1);
  const t1 = clamp(t + eps, 0, 1);
  if (t1 - t0 < 0.002) return 0;

  const tan0 = positionCurve.getTangentAt(t0);
  const tan1 = positionCurve.getTangentAt(t1);
  // Signed horizontal turn rate (cross product Y component)
  const turnRate = tan0.z * tan1.x - tan0.x * tan1.z;
  // Fade bank gently out at very start & final establishing hold
  const envelope = smoothstep(0.06, 0.22, t) * (1 - smoothstep(0.86, 0.99, t));
  return clamp(turnRate * 0.24 * envelope, -0.056, 0.056);
}
