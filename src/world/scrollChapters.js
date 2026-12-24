import * as THREE from 'three';
import { clamp, lerp, smoothstep } from '../utils/math';
import { createSegmentedCurve, makeLinearSeg, makeSplineSeg } from '../utils/cameraCurves';
import {
  getRoadCenterX,
  getRoadElevation,
  getWorldHeight,
  MONASTERY_POS,
  MONASTERY_Y,
  WELCOME_GATE_Z,
} from './tawangGeography';

/**
 * Exact measured Tawang Monastery architecture coordinates (local to MONASTERY_POS):
 *   - Main Outer North Gate: center (10, 0, -47.0), clear X ∈ [5.8, 14.2], Y ∈ [0, 5.57]
 *   - Kakaling Gate (in north wall gap X ∈ [3, 17]): center (10, 0, -36.0), clear X ∈ [7.13, 12.87], Y ∈ [0, 5.45]
 *   - Dukhang plinth north face: Z = -29.4, east wall face: X = 14.4 (plinth 15.25)
 *   - NE Chapel west face: X = 21.0, East Dormitory west face: X = 20.85 -> clear east corridor X ≈ 18.0
 *   - East darchog mast: (15.5, 1.5) -> courtyard sweep stays strictly south of Z = +4.5
 *   - Dukhang South Portico pillars: X = ±2.5 (inner gap X ∈ [-2.04, +2.04]), valance bottom Y = 7.24
 *   - Dukhang South Header bottom: Y = 9.4; Interior clear aisle between monk benches: X ∈ [-2.4, +2.4]
 *   - Shakyamuni Buddha: (0, 2.78, -24.35), serene face Y ≈ 9.3, offering table front Z = -20.37
 */
export function buildScrollJourneyCurves() {
  const gateX = getRoadCenterX(WELCOME_GATE_Z);
  const gateY = getRoadElevation(WELCOME_GATE_Z);
  const m = MONASTERY_POS;
  const L = (lx, ly, lz) => new THREE.Vector3(m.x + lx, MONASTERY_Y + ly, m.z + lz);

  // Clean northbound exit pose soaring smoothly over the northern monastery ridge toward Jang (-Z)
  const exitRidgePos = new THREE.Vector3(m.x + 12.0, MONASTERY_Y + 62.0, m.z - 165.0);
  const exitRidgeLook = new THREE.Vector3(m.x + 10.0, MONASTERY_Y + 46.0, m.z - 340.0);

  const posSegments = [
    // A. OPENING AERIAL VALLEY VISTA -> WELCOME TO TAWANG GATE (0.000 -> 0.195)
    // Begins high and wide over the green Himalayan ranges & misty valley, drifting gently into the highway approach
    makeSplineSeg(0.0, 0.195, [
      new THREE.Vector3(getRoadCenterX(375) + 52, 152, 375),
      new THREE.Vector3(getRoadCenterX(332) + 42, 128, 332),
      new THREE.Vector3(getRoadCenterX(265) + 18, 86, 265),
      new THREE.Vector3(getRoadCenterX(212) + 2, getRoadElevation(212) + 7.2, 212),
      new THREE.Vector3(gateX, gateY + 5.8, WELCOME_GATE_Z + 14),
      new THREE.Vector3(gateX, gateY + 5.4, WELCOME_GATE_Z - 14),
    ], 0.42),

    // SHOT 01 — MONASTERY ESTABLISHING AERIAL VIEW (0.195 -> 0.325) — extra scroll room eliminates rush!
    makeSplineSeg(0.195, 0.325, [
      new THREE.Vector3(gateX, gateY + 5.4, WELCOME_GATE_Z - 14),
      new THREE.Vector3(getRoadCenterX(110) + 6, getRoadElevation(110) + 18, 110),
      new THREE.Vector3(getRoadCenterX(60) + 18, getRoadElevation(60) + 34, 60),
      new THREE.Vector3(-68, 130, -138),
      new THREE.Vector3(-106, 132, -258),
      L(-72, 42, -62),
      L(-22, 27, -76),
      L(10, 12.5, -66),
    ], 0.38),

    // SHOT 02 — APPROACHING THE MAIN ENTRANCE (0.325 -> 0.370)
    makeLinearSeg(0.325, 0.37, L(10, 12.5, -66), L(10, 3.65, -52.5)),

    // SHOT 03 — ENTERING THE MONASTERY: MAIN GATE -> FORECOURT -> KAKALING (0.370 -> 0.455)
    makeLinearSeg(0.37, 0.455, L(10, 3.65, -52.5), L(10, 3.35, -31.0)),

    // SHOT 04a — NORTH-EAST PASSAGE AROUND DUKHANG (clears Kakaling south pier face Z=-32.75 & Dukhang plinth Z=-29.4!)
    makeSplineSeg(0.455, 0.495, [
      L(10.0, 3.35, -31.0),
      L(15.2, 3.5, -30.9),
      L(18.0, 3.8, -30.8),
      L(18.0, 4.0, -24.5),
    ], 0.16),

    // SHOT 04b — EAST FLAGSTONE CORRIDOR TO COURTYARD (0.495 -> 0.530)
    makeLinearSeg(0.495, 0.53, L(18.0, 4.0, -24.5), L(18.0, 4.8, 6.2)),

    // SHOT 04c — CHAM DANCE COURTYARD EXPLORATION (0.530 -> 0.562)
    makeSplineSeg(0.53, 0.562, [
      L(18.0, 4.8, 6.2),
      L(11.5, 5.4, 11.4),
      L(4.0, 5.65, 11.0),
      L(0.0, 5.55, 9.6),
    ], 0.28),

    // SHOT 05a — APPROACHING & PASSING DUKHANG SOUTH PORTICO DOORWAY (0.562 -> 0.618)
    makeLinearSeg(0.562, 0.618, L(0.0, 5.55, 9.6), L(0.0, 5.25, -8.8)),

    // SHOT 05b — OPEN CENTRAL PRAYER HALL AISLE (0.618 -> 0.680)
    makeLinearSeg(0.618, 0.68, L(0.0, 5.25, -8.8), L(0.0, 6.0, -15.0)),

    // SHOT 06a — SHAKYAMUNI BUDDHA APPROACH (0.680 -> 0.722)
    makeLinearSeg(0.68, 0.722, L(0.0, 6.0, -15.0), L(0.0, 6.4, -16.4)),

    // SHOT 06b — SERENE FRONTAL BUDDHA HOLD (0.722 -> 0.780)
    makeLinearSeg(0.722, 0.78, L(0.0, 6.4, -16.4), L(0.0, 6.38, -16.05)),

    // SHOT 07a — EXIT DUKHANG AISLE & SOUTH PORTICO DOORWAY (0.780 -> 0.826)
    makeLinearSeg(0.78, 0.826, L(0.0, 6.38, -16.05), L(0.0, 5.45, 7.2)),

    // SHOT 07b — RETURN ACROSS COURTYARD (0.826 -> 0.844)
    makeSplineSeg(0.826, 0.844, [
      L(0.0, 5.45, 7.2),
      L(7.5, 5.3, 10.6),
      L(15.2, 4.95, 9.4),
      L(18.0, 4.75, 5.8),
    ], 0.28),

    // SHOT 07c — RETURN UP EAST CORRIDOR (0.844 -> 0.862)
    makeLinearSeg(0.844, 0.862, L(18.0, 4.75, 5.8), L(18.0, 3.95, -24.5)),

    // SHOT 07d — ROUND DUKHANG NE CORNER TO DEAD-CENTER SOUTH OF KAKALING (0.862 -> 0.880)
    makeSplineSeg(0.862, 0.88, [
      L(18.0, 3.95, -24.5),
      L(18.0, 3.75, -30.8),
      L(14.6, 3.5, -30.9),
      L(10.0, 3.35, -30.9),
    ], 0.14),

    // SHOT 07e — STRAIGHT DEAD-CENTER PHYSICAL EXIT THROUGH KAKALING & MAIN OUTER NORTH GATE (0.880 -> 0.935)
    makeLinearSeg(0.88, 0.935, L(10.0, 3.35, -30.9), L(10.0, 3.75, -54.5)),

    // SHOT 07f — CONTINUOUS DRONE EXIT -> RISE NORTH OVER MONASTERY RIDGE TOWARD JANG (0.935 -> 1.000)
    makeSplineSeg(0.935, 1.0, [
      L(10.0, 3.75, -54.5),
      L(10.0, 12.5, -72.0),
      L(11.0, 32.0, -108.0),
      exitRidgePos,
    ], 0.34),
  ];

  const lookSegments = [
    // A. Opening panoramic mountain horizon -> Valley & Welcome Gate
    makeSplineSeg(0.0, 0.195, [
      new THREE.Vector3(getRoadCenterX(200) - 10, gateY + 34, 196),
      new THREE.Vector3(gateX - 6, gateY + 26, WELCOME_GATE_Z - 55),
      new THREE.Vector3(gateX, gateY + 13, WELCOME_GATE_Z),
      new THREE.Vector3(gateX, gateY + 10.5, WELCOME_GATE_Z),
      new THREE.Vector3(gateX, gateY + 7.8, WELCOME_GATE_Z - 32),
      new THREE.Vector3(getRoadCenterX(86), getRoadElevation(86) + 14, 86),
    ], 0.42),

    // SHOT 01 — Full monastery complex reveal -> align toward north gate
    makeSplineSeg(0.195, 0.325, [
      new THREE.Vector3(getRoadCenterX(86), getRoadElevation(86) + 14, 86),
      L(0, 12, 0),
      L(0, 12, 0),
      L(0, 14, -4),
      L(0, 13, -12),
      L(4, 10, -24),
      L(10, 6.2, -38),
      L(10, 4.4, -46),
    ], 0.38),

    // SHOT 02 — Frame Main Outer Gate architecture & Kakaling roof beyond
    makeLinearSeg(0.325, 0.37, L(10, 4.4, -46), L(10, 4.1, -36)),

    // SHOT 03 — Glide under Main Gate, peek up toward mandala ceiling inside Kakaling
    makeSplineSeg(0.37, 0.455, [
      L(10, 4.1, -36),
      L(10, 4.6, -36),
      L(10, 4.5, -26),
      L(12.2, 4.0, -28),
    ], 0.3),

    // SHOT 04a — Round the Dukhang NE corner
    makeSplineSeg(0.455, 0.495, [
      L(12.2, 4.0, -28),
      L(18.0, 4.6, -27),
      L(18.0, 5.2, -16),
      L(18.0, 5.6, -6),
    ], 0.3),

    // SHOT 04b — Walk south looking toward courtyard flags, wings & daylight
    makeLinearSeg(0.495, 0.53, L(18.0, 5.6, -6), L(8.5, 6.8, 12)),

    // SHOT 04c — Courtyard sweep unveiling the monumental Dukhang south portico
    makeSplineSeg(0.53, 0.562, [
      L(8.5, 6.8, 12),
      L(-6.0, 8.2, -6),
      L(-2.0, 9.5, -16),
      L(0.0, 6.8, -18),
    ], 0.3),

    // SHOT 05a — Focus straight through crimson portico pillars into open Dukhang hall
    makeLinearSeg(0.562, 0.618, L(0.0, 6.8, -18), L(0.0, 7.6, -22.5)),

    // SHOT 05b — Tilt subtly upward to reveal coffered ceiling, 2nd/3rd floor balconies & altar
    makeSplineSeg(0.618, 0.68, [
      L(0.0, 7.6, -22.5),
      L(0.0, 10.2, -23.6),
      L(0.0, 9.2, -24.2),
      L(0.0, 8.2, -24.35),
    ], 0.3),

    // SHOT 06a — Settle serenely onto Shakyamuni Buddha & flanking disciples
    makeLinearSeg(0.68, 0.722, L(0.0, 8.2, -24.35), L(0.0, 8.25, -24.35)),

    // SHOT 06b — Hold calmly on the sacred altar composition
    makeLinearSeg(0.722, 0.78, L(0.0, 8.25, -24.35), L(0.0, 8.2, -24.35)),

    // SHOT 07a — Back out smoothly while looking warmly at the receding sanctuary -> sunlit courtyard
    makeSplineSeg(0.78, 0.826, [
      L(0.0, 8.2, -24.35),
      L(0.0, 7.4, -22.0),
      L(0.0, 6.6, -15.0),
      L(10.0, 6.4, 8.0),
    ], 0.3),

    // SHOT 07b — Sweep back toward east corridor
    makeSplineSeg(0.826, 0.844, [
      L(10.0, 6.4, 8.0),
      L(18.0, 5.8, -4.0),
      L(18.0, 5.0, -16.0),
    ], 0.3),

    // SHOT 07c — North along east corridor toward NE corner
    makeLinearSeg(0.844, 0.862, L(18.0, 5.0, -16.0), L(16.0, 4.4, -30.8)),

    // SHOT 07d — Align gaze west along south apron, then dead-north straight through Kakaling portal
    makeSplineSeg(0.862, 0.88, [
      L(16.0, 4.4, -30.8),
      L(10.2, 3.7, -30.9),
      L(10.0, 3.9, -40.0),
    ], 0.2),

    // SHOT 07e — Pass straight out under Kakaling & Main Outer North Gate into northern ridge air
    makeLinearSeg(0.88, 0.935, L(10.0, 3.9, -40.0), L(10.0, 5.2, -74.0)),

    // SHOT 07f — Lift gaze gracefully north across the Himalayan ridge horizon toward Jang
    makeSplineSeg(0.935, 1.0, [
      L(10.0, 5.2, -74.0),
      L(10.0, 18.0, -118.0),
      L(10.0, 34.0, -210.0),
      exitRidgeLook,
    ], 0.34),
  ];

  return {
    positionCurve: createSegmentedCurve(posSegments),
    lookCurve: createSegmentedCurve(lookSegments),
  };
}

export function getTawangFov(p) {
  // Smooth continuous lens curve: 50° valley -> 44° serene Buddha hold -> EXACT 49.0° at NH-13 handoff!
  const toBuddha = smoothstep(0.54, 0.71, p);
  const toExit = smoothstep(0.79, 0.96, p);
  const base = lerp(50.0, 44.0, toBuddha);
  return clamp(lerp(base, 49.0, toExit), 43.5, 50.5);
}

export function safeClampCamera(vec, progress) {
  const insidePortalOrHall =
    (progress > 0.1 && progress < 0.24) ||
    (progress > 0.31 && progress < 0.935);
  const minClearance = insidePortalOrHall ? 1.85 : 7.5;
  const ground = getWorldHeight(vec.x, vec.z);
  if (vec.y < ground + minClearance) {
    vec.y = ground + minClearance;
  }
  return vec;
}
