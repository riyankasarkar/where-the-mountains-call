import { clamp, smoothstep } from '../utils/math';

export const JANG_START = 0.31;
export const FALLS_START = 0.46;
export const BUMLA_START = 0.59;
export const MADHURI_START = 0.7;
export const BUDDHA_START = 0.81;
export const MEMORIAL_START = 0.91;

/**
 * Half-width of each continuous aerial ridge-hop bridge centered on every seam.
 * Both outgoing & incoming regions remain visible throughout [seam - b, seam + b].
 */
export const BRIDGE_HALF = 0.015;

export const REGION_BOUNDS = [
  { id: 'tawang', start: 0.0, end: JANG_START },
  { id: 'jang', start: JANG_START, end: FALLS_START },
  { id: 'nuranang', start: FALLS_START, end: BUMLA_START },
  { id: 'bumla', start: BUMLA_START, end: MADHURI_START },
  { id: 'madhuri', start: MADHURI_START, end: BUDDHA_START },
  { id: 'giantbuddha', start: BUDDHA_START, end: MEMORIAL_START },
  { id: 'warmemorial', start: MEMORIAL_START, end: 1.0 },
];

/**
 * Permanent non-overlapping world positions along a continuous northbound (-Z)
 * Eastern Himalayan flight corridor. Eliminates coordinate teleports completely.
 */
export const REGION_OFFSETS = {
  tawang: [0, 0, 0],
  jang: [0, 0, -2300],
  nuranang: [0, 0, -3560],
  bumla: [0, 0, -4820],
  madhuri: [0, 0, -6160],
  giantbuddha: [0, 0, -7500],
  warmemorial: [0, 0, -8840],
};

/**
 * Seam cloud-saddle Z centers sitting strictly over the narrow gaps between
 * adjacent terrain outer edges so bridges soar over real 3D drifting clouds.
 */
export const SEAM_BRIDGE_Z = [
  -1630, // tawang (-1600) <-> jang (-1660)
  -2975, // jang (-2940) <-> nuranang (-3010)
  -4145, // nuranang (-4110) <-> bumla (-4180)
  -5490, // bumla (-5460) <-> madhuri (-5520)
  -6830, // madhuri (-6800) <-> giantbuddha (-6860)
  -8170, // giantbuddha (-8140) <-> warmemorial (-8200)
];

/**
 * Minimal editorial stop titles synchronized strictly to the ACTUAL camera location.
 * Stops fade gracefully inside cloud-bridge crossings so labels never mismatch or overlap.
 */
export const STORY_STOPS = [
  {
    id: 'stop-01',
    code: '01',
    location: 'TAWANG',
    tagline: 'THE LAND ABOVE THE CLOUDS',
    meta: '27.5861° N · 91.8594° E · ~3,048 m',
    start: 0.0,
    end: 0.064,
  },
  {
    id: 'stop-02',
    code: '02',
    location: 'TAWANG MONASTERY',
    tagline: 'A SACRED LANDMARK',
    meta: '27.5861° N · 91.8576° E · ~3,048 m',
    start: 0.064,
    end: 0.174,
  },
  {
    id: 'stop-03',
    code: '03',
    location: 'DUKHANG',
    tagline: 'THE PRAYER HALL',
    meta: '27.5861° N · 91.8576° E',
    start: 0.174,
    end: 0.211,
  },
  {
    id: 'stop-04',
    code: '04',
    location: 'SHAKYAMUNI BUDDHA',
    tagline: '',
    meta: 'DUKHANG SANCTUARY',
    start: 0.211,
    end: 0.242,
  },
  {
    id: 'stop-02-exit',
    code: '02',
    location: 'TAWANG MONASTERY',
    tagline: 'A SACRED LANDMARK',
    meta: '27.5861° N · 91.8576° E · ~3,048 m',
    start: 0.242,
    end: 0.29,
  },
  {
    id: 'stop-05',
    code: '05',
    location: 'ROAD TO JANG',
    tagline: 'NH-13 · EASTERN HIMALAYA',
    meta: 'TAWANG DISTRICT',
    start: 0.29,
    end: 0.376,
  },
  {
    id: 'stop-06',
    code: '06',
    location: 'JANG',
    tagline: 'THE MOUNTAIN SETTLEMENT',
    meta: '27.5715° N · 91.9794° E · ~2,400 m',
    start: 0.376,
    end: 0.445,
  },
  {
    id: 'stop-07',
    code: '07',
    location: 'NURANANG FALLS',
    tagline: 'THE POWER OF THE HIMALAYAS',
    meta: 'JANG · ~100 m',
    start: 0.475,
    end: 0.575,
  },
  {
    id: 'stop-08',
    code: '08',
    location: 'BUMLA PASS',
    tagline: 'AT THE HIGH FRONTIER',
    meta: '27.7219° N · 91.8742° E · ~4,633 m',
    start: 0.605,
    end: 0.685,
  },
  {
    id: 'stop-09',
    code: '09',
    location: 'SANGETSAR TSO',
    tagline: 'MADHURI LAKE',
    meta: '27.6852° N · 91.8364° E · ~3,708 m',
    start: 0.715,
    end: 0.795,
  },
  {
    id: 'stop-10',
    code: '10',
    location: 'BUDDHA PARK',
    tagline: 'OVERLOOKING TAWANG VALLEY',
    meta: '27.5882° N · 91.8685° E',
    start: 0.825,
    end: 0.895,
  },
  {
    id: 'stop-11',
    code: '11',
    location: 'TAWANG WAR MEMORIAL',
    tagline: 'NAMGYAL CHORTEN',
    meta: '27.5833° N · 91.8669° E',
    start: 0.925,
    end: 1.0,
  },
];

// Right-edge progress indicator lists the 11 distinct documentary chapters (dedupes monastery exit)
export const PROGRESS_STOPS = STORY_STOPS.filter((s) => s.id !== 'stop-02-exit');

export const SEQUENTIAL_CHAPTERS = PROGRESS_STOPS;

export function getRegionBridge(globalP) {
  const g = clamp(globalP, 0, 1);
  for (let i = 0; i < REGION_BOUNDS.length - 1; i++) {
    const seam = REGION_BOUNDS[i].end;
    const sStart = seam - BRIDGE_HALF;
    const sEnd = seam + BRIDGE_HALF;
    if (g >= sStart && g <= sEnd) {
      return {
        index: i,
        seam,
        start: sStart,
        end: sEnd,
        from: REGION_BOUNDS[i].id,
        to: REGION_BOUNDS[i + 1].id,
        u: clamp((g - sStart) / (sEnd - sStart), 0, 1),
      };
    }
  }
  return null;
}

export function getSequentialChapter(progress) {
  const p = clamp(progress, 0, 1);
  for (let i = STORY_STOPS.length - 1; i >= 0; i--) {
    if (p >= STORY_STOPS[i].start) return STORY_STOPS[i];
  }
  return STORY_STOPS[0];
}

/**
 * Single source of truth for HUD title, tagline, coordinates, altitude, and opacity.
 * Guarantees bottom-left text & top-right coordinates ALWAYS match the exact camera location
 * and fade out cleanly together across aerial ridge transitions (never overlapping or desynced!).
 */
export function getStoryStopState(progress) {
  const p = clamp(progress, 0, 1);
  let active = STORY_STOPS[0];
  let inGap = false;

  for (let i = 0; i < STORY_STOPS.length; i++) {
    const s = STORY_STOPS[i];
    if (p >= s.start && p <= s.end) {
      active = s;
      inGap = false;
      break;
    }
    if (p > s.end) {
      active = s;
      inGap = true;
    }
  }

  // Keep '05 ROAD TO JANG' visible smoothly across the Tawang->Jang bridge (same continuous road departure!)
  if (inGap) {
    return { stop: active, indicatorId: active.id === 'stop-02-exit' ? 'stop-02' : active.id, opacity: 0 };
  }

  // Soft edge fade near inter-destination bridge boundaries (except opening & finale & monastery interior cuts)
  let opacity = 1;
  const isBridgeExit = ['stop-06', 'stop-07', 'stop-08', 'stop-09', 'stop-10'].includes(active.id);
  const isBridgeEntry = ['stop-07', 'stop-08', 'stop-09', 'stop-10', 'stop-11'].includes(active.id);
  const fadeW = 0.008;

  if (isBridgeEntry) {
    opacity = Math.min(opacity, smoothstep(active.start, active.start + fadeW, p));
  }
  if (isBridgeExit) {
    opacity = Math.min(opacity, 1 - smoothstep(active.end - fadeW, active.end, p));
  }

  return {
    stop: active,
    indicatorId: active.id === 'stop-02-exit' ? 'stop-02' : active.id,
    opacity,
  };
}

export function getRegionForProgress(globalP) {
  const p = clamp(globalP, 0, 1);
  for (let i = REGION_BOUNDS.length - 1; i >= 0; i--) {
    if (p >= REGION_BOUNDS[i].start) return REGION_BOUNDS[i].id;
  }
  return 'tawang';
}

export function getRegionLocalProgress(globalP) {
  const p = clamp(globalP, 0, 1);
  const id = getRegionForProgress(p);
  const b = REGION_BOUNDS.find((r) => r.id === id) || REGION_BOUNDS[0];
  return clamp((p - b.start) / Math.max(1e-6, b.end - b.start), 0, 1);
}

/**
 * Region seams dissolve smoothly inside 3D Himalayan fogExp2 mist — no HTML fades.
 */
export function getTransitionVeilOpacity() {
  return 0;
}

/**
 * Geographically faithful light snowfall intensity across all 7 destinations:
 *  - High ridges at Tawang arrival: light drift
 *  - Inside Dukhang / Jang / Nuranang Falls: 0 (preserves lush green waterfall!)
 *  - Bumla Pass (15,200 ft): crisp sparse wind-driven snow
 *  - Madhuri Lake (12,165 ft): delicate sparse alpine flurries
 *  - Buddha Park & War Memorial: clear mountain air
 */
export function getSnowfallIntensity(globalP) {
  if (globalP < 0.17) return 0.56;
  if (globalP < 0.31) return 0.0;
  if (globalP < 0.36) return 0.22 * (1 - smoothstep(0.31, 0.36, globalP));
  if (globalP < 0.585) return 0.0;
  if (globalP < 0.7) {
    return (
      smoothstep(0.585, 0.62, globalP) *
      (1 - smoothstep(0.685, 0.715, globalP)) *
      0.85
    );
  }
  if (globalP < 0.81) {
    return (1 - smoothstep(0.77, 0.81, globalP)) * 0.32;
  }
  return 0.0;
}
