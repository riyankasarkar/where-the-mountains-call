import * as THREE from 'three';
import { clamp, lerp } from '../../utils/math';
import { getMonasteryTerrainHeight, MONASTERY_Y } from './monasteryTerrainData';

export const MONASTERY_DURATION = 32.0;

export const MONASTERY_SHOTS = [
  {
    id: 'shot-1',
    label: 'SHOT 01',
    title: 'Distant Reveal',
    subtitle: 'High ridge approach above the valley mist',
    start: 0.0,
    end: 0.2,
  },
  {
    id: 'shot-2',
    label: 'SHOT 02',
    title: 'Monastery Reveal',
    subtitle: 'Emerging atop the Tawang mountain spur',
    start: 0.2,
    end: 0.4,
  },
  {
    id: 'shot-3',
    label: 'SHOT 03',
    title: 'Architectural Orbit',
    subtitle: 'The Dukhang hall & defensive dzong walls',
    start: 0.4,
    end: 0.65,
  },
  {
    id: 'shot-4',
    label: 'SHOT 04',
    title: 'Courtyard Approach',
    subtitle: 'Descending past the Kakaling gate',
    start: 0.65,
    end: 0.84,
  },
  {
    id: 'shot-5',
    label: 'SHOT 05',
    title: 'Establishing View',
    subtitle: 'Galden Namgey Lhatse · 3,048 m',
    start: 0.84,
    end: 1.0,
  },
];

export function getShotForProgress(progress) {
  const p = clamp(progress, 0, 1);
  for (let i = MONASTERY_SHOTS.length - 1; i >= 0; i--) {
    if (p >= MONASTERY_SHOTS[i].start) return MONASTERY_SHOTS[i];
  }
  return MONASTERY_SHOTS[0];
}

export function easeMonasteryProgress(rawT) {
  const t = clamp(rawT, 0, 1);
  const s = t * t * (3 - 2 * t);
  return lerp(t, s, 0.36);
}

export function clampAboveMonasteryGround(vec, minClearance = 10) {
  const ground = getMonasteryTerrainHeight(vec.x, vec.z);
  const floor = Math.max(ground, MONASTERY_Y + 2) + minClearance;
  if (vec.y < floor) vec.y = floor;
  return vec;
}

export function buildMonasteryCurves() {
  const y0 = MONASTERY_Y;

  const posPoints = [
    // SHOT 1 — DISTANT REVEAL (high above mountain landscape)
    new THREE.Vector3(-125, y0 + 102, 205),
    new THREE.Vector3(-76, y0 + 78, 148),

    // SHOT 2 — MONASTERY REVEAL (monastery emerges through morning haze)
    new THREE.Vector3(-34, y0 + 52, 108),
    new THREE.Vector3(38, y0 + 44, 92),

    // SHOT 3 — ARCHITECTURAL ORBIT (slow elegant sweep showcasing Dukhang & golden roof)
    new THREE.Vector3(82, y0 + 36, 26),
    new THREE.Vector3(76, y0 + 40, -48),
    new THREE.Vector3(18, y0 + 44, -84),

    // SHOT 4 — COURTYARD APPROACH (curves south past Kakaling into main plaza)
    new THREE.Vector3(-42, y0 + 28, -22),
    new THREE.Vector3(-24, y0 + 16, 48),
    new THREE.Vector3(-4, y0 + 11.5, 29),

    // SHOT 5 — ESTABLISHING VIEW (wide balanced panoramic framing)
    new THREE.Vector3(-36, y0 + 32, 86),
    new THREE.Vector3(-48, y0 + 38, 108),
  ];

  const lookPoints = [
    new THREE.Vector3(0, y0 + 16, -6),
    new THREE.Vector3(0, y0 + 14, -8),
    new THREE.Vector3(0, y0 + 13, -10),
    new THREE.Vector3(0, y0 + 14, -14),
    new THREE.Vector3(0, y0 + 14, -16),
    new THREE.Vector3(0, y0 + 15, -18),
    new THREE.Vector3(0, y0 + 12, -8),
    new THREE.Vector3(0, y0 + 11, -12),
    new THREE.Vector3(0, y0 + 8, -10),
    new THREE.Vector3(0, y0 + 10.5, -18),
    new THREE.Vector3(0, y0 + 13, -6),
    new THREE.Vector3(0, y0 + 12, -8),
  ];

  return {
    positionCurve: new THREE.CatmullRomCurve3(posPoints, false, 'centripetal', 0.5),
    lookCurve: new THREE.CatmullRomCurve3(lookPoints, false, 'centripetal', 0.5),
    establishingPos: posPoints[posPoints.length - 1].clone(),
    establishingLook: lookPoints[lookPoints.length - 1].clone(),
  };
}
