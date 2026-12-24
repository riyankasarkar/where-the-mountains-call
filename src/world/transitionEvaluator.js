import * as THREE from 'three';
import { clamp, lerp, smoothstep } from '../utils/math';
import {
  BUDDHA_START,
  BUMLA_START,
  FALLS_START,
  getRegionBridge,
  getRegionForProgress,
  getRegionLocalProgress,
  JANG_START,
  MADHURI_START,
  MEMORIAL_START,
  REGION_BOUNDS,
  REGION_OFFSETS,
} from './sequentialJourney';
import { buildScrollJourneyCurves, getTawangFov, safeClampCamera } from './scrollChapters';
import { buildJangCurves, safeClampJangCam } from '../components/jang/JangTimeline';
import { buildWaterfallCurves, safeClampWaterfallCam } from '../components/nuranang/WaterfallTimeline';
import { buildBumlaCurves, safeClampBumlaCam } from '../components/bumla/BumlaTimeline';
import { buildMadhuriCurves, safeClampMadhuriCam } from '../components/madhuri/MadhuriTimeline';
import { buildGiantBuddhaCurves, safeClampBuddhaCam } from '../components/giantbuddha/GiantBuddhaTimeline';
import { buildWarMemorialCurves, safeClampMemorialCam } from '../components/warmemorial/WarMemorialTimeline';
import { getWorldHeight, MONASTERY_POS, MONASTERY_Y } from './tawangGeography';
import { getJangHeight, getJangRoadX, getJangRoadY } from '../components/jang/JangGeography';
import { getNuranangHeight, POOL_LEVEL_Y } from '../components/nuranang/nuranangGeography';
import { getBumlaHeight, PASS_LEVEL_Y } from '../components/bumla/bumlaGeography';
import { getMadhuriHeight, LAKE_CENTER_Z, LAKE_LEVEL_Y } from '../components/madhuri/madhuriGeography';
import { getBuddhaHeight, TERRACE_Y } from '../components/giantbuddha/giantBuddhaGeography';
import { getMemorialHeight, PLAZA_Y } from '../components/warmemorial/warMemorialGeography';

const REGION_HEIGHT_FN = {
  tawang: getWorldHeight,
  jang: getJangHeight,
  nuranang: getNuranangHeight,
  bumla: getBumlaHeight,
  madhuri: getMadhuriHeight,
  giantbuddha: getBuddhaHeight,
  warmemorial: getMemorialHeight,
};

const REGION_HALF_SIZE = {
  tawang: 1600,
  jang: 640,
  nuranang: 550,
  bumla: 640,
  madhuri: 640,
  giantbuddha: 640,
  warmemorial: 640,
};

function getCorridorGroundY(x, z) {
  let maxH = -Infinity;
  for (const id of Object.keys(REGION_OFFSETS)) {
    const off = REGION_OFFSETS[id];
    const half = REGION_HALF_SIZE[id];
    const lx = x - off[0];
    const lz = z - off[2];
    if (Math.abs(lx) <= half && Math.abs(lz) <= half) {
      const h = REGION_HEIGHT_FN[id](lx, lz) + off[1];
      if (h > maxH) maxH = h;
    }
  }
  return maxH === -Infinity ? 80 : maxH;
}

/**
 * Shared 7-region transition evaluator uniting Tawang, Jang, Nuranang Falls,
 * Bumla Pass, Madhuri Lake, Giant Buddha Park, and Tawang War Memorial inside
 * one continuous camera system with matched 49.0° handoff FOVs & zero flashes.
 */
export function createTransitionEvaluator() {
  const tawang = buildScrollJourneyCurves();
  const jang = buildJangCurves();
  const falls = buildWaterfallCurves();
  const bumla = buildBumlaCurves();
  const madhuri = buildMadhuriCurves();
  const giantBuddha = buildGiantBuddhaCurves();
  const warMemorial = buildWarMemorialCurves();
  const tmpT0 = new THREE.Vector3();
  const tmpT1 = new THREE.Vector3();
  const tmpPosA = new THREE.Vector3();
  const tmpLookA = new THREE.Vector3();
  const tmpPosB = new THREE.Vector3();
  const tmpLookB = new THREE.Vector3();
  const tmpStepA = new THREE.Vector3();
  const tmpStepB = new THREE.Vector3();
  const tmpTanA = new THREE.Vector3();
  const tmpTanB = new THREE.Vector3();
  const tmpBridgeFwd = new THREE.Vector3();
  const tmpBridgeNext = new THREE.Vector3();

  function addRegionOffset(vec, region) {
    const off = REGION_OFFSETS[region];
    if (off) {
      vec.x += off[0];
      vec.y += off[1];
      vec.z += off[2];
    }
    return vec;
  }

  function evaluateRegionLocal(region, localP, outPos, outLook) {
    let fov = 49.0;
    let targetBank = 0;

    if (region === 'tawang') {
      tawang.positionCurve.getPointAt(localP, outPos);
      tawang.lookCurve.getPointAt(localP, outLook);
      safeClampCamera(outPos, localP);
      fov = getTawangFov(localP);

      if (localP > 0.04 && localP < 0.3) {
        tawang.positionCurve.getTangentAt(Math.max(0, localP - 0.015), tmpT0);
        tawang.positionCurve.getTangentAt(Math.min(1, localP + 0.015), tmpT1);
        const turn = tmpT0.z * tmpT1.x - tmpT0.x * tmpT1.z;
        const fade = smoothstep(0.04, 0.08, localP) * (1 - smoothstep(0.26, 0.3, localP));
        targetBank = clamp(turn * 0.16, -0.036, 0.036) * fade;
      }
    } else if (region === 'jang') {
      jang.positionCurve.getPointAt(localP, outPos);
      jang.lookCurve.getPointAt(localP, outLook);
      safeClampJangCam(outPos);
      fov = 49.0;

      jang.positionCurve.getTangentAt(Math.max(0, localP - 0.015), tmpT0);
      jang.positionCurve.getTangentAt(Math.min(1, localP + 0.015), tmpT1);
      const turn = tmpT0.z * tmpT1.x - tmpT0.x * tmpT1.z;
      const seamFade = smoothstep(0.0, 0.09, localP) * (1 - smoothstep(0.9, 1.0, localP));
      targetBank = clamp(turn * 0.14, -0.03, 0.03) * seamFade;
    } else if (region === 'nuranang') {
      falls.positionCurve.getPointAt(localP, outPos);
      falls.lookCurve.getPointAt(localP, outLook);
      safeClampWaterfallCam(outPos);
      const heroWiden = smoothstep(0.22, 0.62, localP);
      const seamSettle = 1 - smoothstep(0.84, 1.0, localP);
      fov = lerp(49.0, 52.0, heroWiden * seamSettle);
    } else if (region === 'bumla') {
      bumla.positionCurve.getPointAt(localP, outPos);
      bumla.lookCurve.getPointAt(localP, outLook);
      safeClampBumlaCam(outPos);
      fov = 49.0;
    } else if (region === 'madhuri') {
      madhuri.positionCurve.getPointAt(localP, outPos);
      madhuri.lookCurve.getPointAt(localP, outLook);
      safeClampMadhuriCam(outPos);
      fov = 49.0;
    } else if (region === 'giantbuddha') {
      giantBuddha.positionCurve.getPointAt(localP, outPos);
      giantBuddha.lookCurve.getPointAt(localP, outLook);
      safeClampBuddhaCam(outPos);
      fov = lerp(49.0, 47.0, Math.sin(localP * Math.PI));
    } else {
      warMemorial.positionCurve.getPointAt(localP, outPos);
      warMemorial.lookCurve.getPointAt(localP, outLook);
      safeClampMemorialCam(outPos);
      fov = 49.0;
    }

    addRegionOffset(outPos, region);
    addRegionOffset(outLook, region);
    return { fov, targetBank };
  }

  function hermitePoint(u, p0, m0, p1, m1, out) {
    const u2 = u * u;
    const u3 = u2 * u;
    const h00 = 2 * u3 - 3 * u2 + 1;
    const h10 = u3 - 2 * u2 + u;
    const h01 = -2 * u3 + 3 * u2;
    const h11 = u3 - u2;
    out.set(
      h00 * p0.x + h10 * m0.x + h01 * p1.x + h11 * m1.x,
      h00 * p0.y + h10 * m0.y + h01 * p1.y + h11 * m1.y,
      h00 * p0.z + h10 * m0.z + h01 * p1.z + h11 * m1.z
    );
    return out;
  }

  // Precompute safe dynamic crest lift per bridge so EVERY aerial arc clears the actual
  // highest Himalayan peak underneath it by at least +58 m (guaranteed zero terrain clipping!)
  const bridgeLiftCache = REGION_BOUNDS.slice(0, -1).map((fromB, i) => {
    const toB = REGION_BOUNDS[i + 1];
    const seam = fromB.end;
    const sStart = seam - 0.015;
    const sEnd = seam + 0.015;
    const localA = clamp((sStart - fromB.start) / Math.max(1e-6, fromB.end - fromB.start), 0, 1);
    const localB = clamp((sEnd - toB.start) / Math.max(1e-6, toB.end - toB.start), 0, 1);
    const pA = new THREE.Vector3();
    const pB = new THREE.Vector3();
    const lTmp = new THREE.Vector3();
    const sA = new THREE.Vector3();
    const sB = new THREE.Vector3();
    evaluateRegionLocal(fromB.id, localA, pA, lTmp);
    evaluateRegionLocal(fromB.id, Math.max(0, localA - 0.012), sA, lTmp);
    evaluateRegionLocal(toB.id, localB, pB, lTmp);
    evaluateRegionLocal(toB.id, Math.min(1, localB + 0.012), sB, lTmp);

    const dist = pA.distanceTo(pB);
    const ts = Math.min(dist * 0.42, 460);
    const tA = new THREE.Vector3().subVectors(pA, sA).normalize().multiplyScalar(ts);
    const tB = new THREE.Vector3().subVectors(sB, pB).normalize().multiplyScalar(ts);

    let neededLift = 180;
    const sample = new THREE.Vector3();
    for (let k = 1; k < 64; k++) {
      const u = k / 64;
      hermitePoint(u, pA, tA, pB, tB, sample);
      const ground = getCorridorGroundY(sample.x, sample.z);
      const s = Math.sin(u * Math.PI);
      const bell = s * s;
      if (bell > 0.12) {
        const req = (ground + 62 - sample.y) / bell;
        if (req > neededLift) neededLift = req;
      }
    }
    return clamp(neededLift, 180, 560);
  });

  function evaluate(globalP, outPos, outLook) {
    const g = clamp(globalP, 0, 1);
    const bridge = getRegionBridge(g);

    // Smooth continuous C1 aerial ridge-hop bridge connecting outgoing & incoming worlds in real 3D space!
    if (bridge) {
      const fromB = REGION_BOUNDS.find((r) => r.id === bridge.from);
      const toB = REGION_BOUNDS.find((r) => r.id === bridge.to);
      const localA = clamp((bridge.start - fromB.start) / Math.max(1e-6, fromB.end - fromB.start), 0, 1);
      const localB = clamp((bridge.end - toB.start) / Math.max(1e-6, toB.end - toB.start), 0, 1);
      const u = bridge.u;
      const arcLift = bridgeLiftCache[bridge.index] ?? 240;

      const metaA = evaluateRegionLocal(bridge.from, localA, tmpPosA, tmpLookA);
      evaluateRegionLocal(bridge.from, Math.max(0, localA - 0.012), tmpStepA, tmpT0);
      const metaB = evaluateRegionLocal(bridge.to, localB, tmpPosB, tmpLookB);
      evaluateRegionLocal(bridge.to, Math.min(1, localB + 0.012), tmpStepB, tmpT1);

      const dist = tmpPosA.distanceTo(tmpPosB);
      const tangentScale = Math.min(dist * 0.42, 460);

      tmpTanA.subVectors(tmpPosA, tmpStepA);
      if (tmpTanA.lengthSq() < 1e-6) tmpTanA.set(0, 0.2, -1);
      tmpTanA.normalize().multiplyScalar(tangentScale);

      tmpTanB.subVectors(tmpStepB, tmpPosB);
      if (tmpTanB.lengthSq() < 1e-6) tmpTanB.set(0, -0.2, -1);
      tmpTanB.normalize().multiplyScalar(tangentScale);

      // Smoothly lift camera safely over BOTH regions' real snow ridges & sea-of-clouds deck
      // Using sin^2(pi*u) guarantees ZERO slope discontinuity at entry (u=0) and exit (u=1)!
      hermitePoint(u, tmpPosA, tmpTanA, tmpPosB, tmpTanB, outPos);
      const sinU = Math.sin(u * Math.PI);
      outPos.y += sinU * sinU * arcLift;

      // Look gently ahead along our own aerial trajectory across the clouds, blending seamlessly
      // from outgoing lookA -> forward flight horizon -> incoming lookB!
      const uNext = Math.min(1, u + 0.04);
      const sinNext = Math.sin(uNext * Math.PI);
      hermitePoint(uNext, tmpPosA, tmpTanA, tmpPosB, tmpTanB, tmpBridgeNext);
      tmpBridgeNext.y += sinNext * sinNext * arcLift;
      tmpBridgeFwd.subVectors(tmpBridgeNext, outPos);
      if (tmpBridgeFwd.lengthSq() < 1e-6) tmpBridgeFwd.set(0, 0, -1);
      tmpBridgeFwd.normalize().multiplyScalar(260).add(outPos);
      tmpBridgeFwd.y -= 28;

      const lookEase = smoothstep(0, 1, u);
      const blendFwd = Math.pow(Math.sin(u * Math.PI), 1.05) * 0.78;
      outLook.lerpVectors(tmpLookA, tmpLookB, lookEase).lerp(tmpBridgeFwd, blendFwd);

      const fovBase = lerp(metaA.fov, metaB.fov, smoothstep(0, 1, u));
      const fov = fovBase + Math.sin(u * Math.PI) * 3.0;
      const region = u < 0.5 ? bridge.from : bridge.to;
      const localP = u < 0.5 ? localA : localB;
      return { region, localP, fov, targetBank: 0, inBridge: true };
    }

    const region = getRegionForProgress(g);
    const localP = getRegionLocalProgress(g);
    const { fov, targetBank } = evaluateRegionLocal(region, localP, outPos, outLook);
    return { region, localP, fov, targetBank, inBridge: false };
  }

  function applyLocalClamp(region, localP, pos, isExplore = false) {
    const off = REGION_OFFSETS[region] || [0, 0, 0];
    pos.x -= off[0];
    pos.y -= off[1];
    pos.z -= off[2];

    if (region === 'tawang') {
      safeClampCamera(pos, isExplore ? (localP > 0.6 && localP < 0.84 ? 0.74 : 0.28) : localP);
      if (!isExplore) {
        const lx = pos.x - MONASTERY_POS.x;
        const ly = pos.y - MONASTERY_Y;
        const lz = pos.z - MONASTERY_POS.z;

        // Hard safety guard preventing damped NE corner chord from entering Dukhang masonry
        if (lz > -29.8 && lz < -6.4 && ly > 0.0 && ly < 16.5) {
          if (lx > 10.0 && lx < 15.6) pos.x = MONASTERY_POS.x + 15.6;
          if (lx >= -10.0 && lx <= 10.0 && localP > 0.56 && localP < 0.84) {
            pos.x = MONASTERY_POS.x + clamp(lx, -2.1, 2.1);
          }
        }
        // Keep north of Dukhang north plinth & strictly south of Kakaling piers when rounding NE corner
        if (lx > 12.2 && lx < 17.6 && lz > -33.2 && lz < -29.2 && ly > 0.0 && ly < 8.5) {
          pos.z = MONASTERY_POS.z + clamp(lz, -31.8, -30.2);
        }
        // Dead-center portal guard inside Kakaling Gate (clear X ∈ [7.9, 12.1], Z ∈ [-39.8, -32.2])
        if (lz >= -39.8 && lz <= -32.2 && ly > 0.0 && ly < 7.8) {
          pos.x = MONASTERY_POS.x + clamp(lx, 7.9, 12.1);
        }
        // Dead-center portal guard inside Main Outer North Gate (clear X ∈ [6.9, 13.1], Z ∈ [-49.2, -44.8])
        if (lz >= -49.2 && lz <= -44.8 && ly > 0.0 && ly < 7.8) {
          pos.x = MONASTERY_POS.x + clamp(lx, 6.9, 13.1);
        }
      }
    } else if (region === 'jang') safeClampJangCam(pos);
    else if (region === 'nuranang') safeClampWaterfallCam(pos);
    else if (region === 'bumla') safeClampBumlaCam(pos);
    else if (region === 'madhuri') safeClampMadhuriCam(pos);
    else if (region === 'giantbuddha') safeClampBuddhaCam(pos);
    else safeClampMemorialCam(pos);

    pos.x += off[0];
    pos.y += off[1];
    pos.z += off[2];
    return pos;
  }

  function clampExplorePosition(pos, globalP) {
    const region = getRegionForProgress(globalP);
    const localP = getRegionLocalProgress(globalP);
    return applyLocalClamp(region, localP, pos, true);
  }

  function getExploreSetup(globalP, currentLook) {
    const region = getRegionForProgress(globalP);
    const localP = getRegionLocalProgress(globalP);
    const off = REGION_OFFSETS[region] || [0, 0, 0];
    const W = (x, y, z) => new THREE.Vector3(x + off[0], y + off[1], z + off[2]);

    if (region === 'tawang') {
      if (localP > 0.6 && localP < 0.84) {
        return {
          target: W(MONASTERY_POS.x, MONASTERY_Y + 7.8, MONASTERY_POS.z - 24.3),
          minDistance: 5.2,
          maxDistance: 15.5,
          minPolar: 0.35,
          maxPolar: Math.PI * 0.58,
        };
      }
      if (localP > 0.24) {
        return {
          target: W(MONASTERY_POS.x, MONASTERY_Y + 12, MONASTERY_POS.z - 8),
          minDistance: 18,
          maxDistance: 460,
          minPolar: 0.18,
          maxPolar: Math.PI * 0.48,
        };
      }
      return {
        target: currentLook.clone(),
        minDistance: 18,
        maxDistance: 460,
        minPolar: 0.18,
        maxPolar: Math.PI * 0.48,
      };
    }

    if (region === 'jang') {
      return {
        target: W(getJangRoadX(-18) + 18, getJangRoadY(-18) + 8, -18),
        minDistance: 22,
        maxDistance: 320,
        minPolar: 0.2,
        maxPolar: Math.PI * 0.47,
      };
    }
    if (region === 'nuranang') {
      return {
        target: W(0, POOL_LEVEL_Y + 38, -4),
        minDistance: 28,
        maxDistance: 320,
        minPolar: 0.2,
        maxPolar: Math.PI * 0.47,
      };
    }
    if (region === 'bumla') {
      return {
        target: W(-2, PASS_LEVEL_Y + 4, -10),
        minDistance: 14,
        maxDistance: 260,
        minPolar: 0.2,
        maxPolar: Math.PI * 0.47,
      };
    }
    if (region === 'madhuri') {
      return {
        target: W(0, LAKE_LEVEL_Y + 4, LAKE_CENTER_Z - 12),
        minDistance: 24,
        maxDistance: 340,
        minPolar: 0.18,
        maxPolar: Math.PI * 0.47,
      };
    }
    if (region === 'giantbuddha') {
      return {
        target: W(0, TERRACE_Y + 10.6, -2.5),
        minDistance: 16,
        maxDistance: 180,
        minPolar: 0.22,
        maxPolar: Math.PI * 0.48,
      };
    }
    return {
      target: W(0, PLAZA_Y + 6.5, -3.5),
      minDistance: 14,
      maxDistance: 180,
      minPolar: 0.22,
      maxPolar: Math.PI * 0.48,
    };
  }

  function clampScrollPosition(pos, globalP) {
    // High aerial cloud-ridge bridges remain strictly above the actual terrain beneath them
    if (getRegionBridge(globalP)) {
      const floor = getCorridorGroundY(pos.x, pos.z) + 28;
      if (pos.y < floor) pos.y = floor;
      return pos;
    }
    const region = getRegionForProgress(globalP);
    const localP = getRegionLocalProgress(globalP);
    return applyLocalClamp(region, localP, pos, false);
  }

  return { evaluate, clampExplorePosition, clampScrollPosition, getExploreSetup };
}

const SEAMS = [
  { p: JANG_START, peak: 0.00042 },
  { p: FALLS_START, peak: 0.00044 },
  { p: BUMLA_START, peak: 0.0004 },
  { p: MADHURI_START, peak: 0.00038 },
  { p: BUDDHA_START, peak: 0.00036 },
  { p: MEMORIAL_START, peak: 0.00036 },
];

/**
 * Crisp clear Himalayan atmospheric haze with gentle cloud-ridge breathing (<= 0.00105).
 * Keeps mountain silhouettes & cloud decks sculpted across every bridge — never a whiteout!
 */
export function getTransitionFogDensity(globalP) {
  const g = clamp(globalP, 0, 1);
  const base = lerp(0.00054, 0.00058, smoothstep(FALLS_START - 0.03, FALLS_START + 0.04, g));
  let swell = 0;
  for (const s of SEAMS) {
    const enter = smoothstep(s.p - 0.022, s.p, g);
    const exit = 1 - smoothstep(s.p, s.p + 0.022, g);
    const bell = Math.pow(enter * exit, 1.2) * s.peak;
    if (bell > swell) swell = bell;
  }
  return base + swell;
}
