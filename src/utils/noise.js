import { createRng } from './math';

// Deterministic gradient lookup table for fast, smooth 2D Simplex noise
const GRAD2 = [
  [1, 1], [-1, 1], [1, -1], [-1, -1],
  [1, 0], [-1, 0], [0, 1], [0, -1],
];

const F2 = 0.5 * (Math.sqrt(3) - 1);
const G2 = (3 - Math.sqrt(3)) / 6;

const PERM = new Uint8Array(512);
const PERM_MOD8 = new Uint8Array(512);

(function initPermutation() {
  const rng = createRng(202607);
  const p = new Uint8Array(256);
  for (let i = 0; i < 256; i++) p[i] = i;
  for (let i = 255; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    const tmp = p[i];
    p[i] = p[j];
    p[j] = tmp;
  }
  for (let i = 0; i < 512; i++) {
    PERM[i] = p[i & 255];
    PERM_MOD8[i] = PERM[i] & 7;
  }
})();

/**
 * 2D Simplex noise returning roughly [-1, 1].
 */
export function simplex2D(xin, yin) {
  let n0 = 0;
  let n1 = 0;
  let n2 = 0;

  const s = (xin + yin) * F2;
  const i = Math.floor(xin + s);
  const j = Math.floor(yin + s);
  const t = (i + j) * G2;

  const x0 = xin - (i - t);
  const y0 = yin - (j - t);

  const i1 = x0 > y0 ? 1 : 0;
  const j1 = x0 > y0 ? 0 : 1;

  const x1 = x0 - i1 + G2;
  const y1 = y0 - j1 + G2;
  const x2 = x0 - 1 + 2 * G2;
  const y2 = y0 - 1 + 2 * G2;

  const ii = i & 255;
  const jj = j & 255;

  let t0 = 0.5 - x0 * x0 - y0 * y0;
  if (t0 >= 0) {
    const g = GRAD2[PERM_MOD8[ii + PERM[jj]]];
    t0 *= t0;
    n0 = t0 * t0 * (g[0] * x0 + g[1] * y0);
  }

  let t1 = 0.5 - x1 * x1 - y1 * y1;
  if (t1 >= 0) {
    const g = GRAD2[PERM_MOD8[ii + i1 + PERM[jj + j1]]];
    t1 *= t1;
    n1 = t1 * t1 * (g[0] * x1 + g[1] * y1);
  }

  let t2 = 0.5 - x2 * x2 - y2 * y2;
  if (t2 >= 0) {
    const g = GRAD2[PERM_MOD8[ii + 1 + PERM[jj + 1]]];
    t2 *= t2;
    n2 = t2 * t2 * (g[0] * x2 + g[1] * y2);
  }

  return 45.23065 * (n0 + n1 + n2);
}

/**
 * Standard fractional Brownian motion returning roughly [-1, 1].
 */
export function fbm(x, y, octaves = 5, lacunarity = 2.04, gain = 0.5) {
  let sum = 0;
  let amp = 0.5;
  let freq = 1.0;
  let norm = 0;
  for (let i = 0; i < octaves; i++) {
    sum += amp * simplex2D(x * freq, y * freq);
    norm += amp;
    freq *= lacunarity;
    amp *= gain;
  }
  return sum / norm;
}

/**
 * Ridged multifractal noise producing sharp, erosion-carved Himalayan crests.
 * Returns [0, 1].
 */
export function ridgedFbm(x, y, octaves = 6, lacunarity = 2.12, gain = 0.52) {
  let sum = 0;
  let freq = 1.0;
  let amp = 0.5;
  let weight = 1.0;
  let norm = 0;

  for (let i = 0; i < octaves; i++) {
    let signal = 1.0 - Math.abs(simplex2D(x * freq, y * freq));
    signal *= signal;
    signal *= weight;
    weight = Math.min(1.0, Math.max(0.15, signal * 1.85));

    sum += signal * amp;
    norm += amp;
    freq *= lacunarity;
    amp *= gain;
  }
  return sum / norm;
}

/**
 * Subtle domain warping to mimic tectonic folding across mountain ranges.
 */
export function warpedFbm(x, y, octaves = 4, warpStrength = 0.35) {
  const qx = fbm(x + 1.7, y + 9.2, 2);
  const qy = fbm(x + 8.3, y + 2.8, 2);
  return fbm(x + qx * warpStrength, y + qy * warpStrength, octaves);
}
