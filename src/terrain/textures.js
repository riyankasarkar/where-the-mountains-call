import * as THREE from 'three';
import { clamp } from '../utils/math';
import { fbm, ridgedFbm } from '../utils/noise';

/**
 * Generates seamless periodic procedural PBR textures (albedo micro-detail,
 * Sobel normal map, roughness map) with layered rock strata and organic moss grain.
 */
export function createTerrainPBRTextures(size = 512) {
  const heights = new Float32Array(size * size);
  const albedoCanvas = document.createElement('canvas');
  albedoCanvas.width = size;
  albedoCanvas.height = size;
  const albedoCtx = albedoCanvas.getContext('2d');
  const albedoImg = albedoCtx.createImageData(size, size);

  const roughCanvas = document.createElement('canvas');
  roughCanvas.width = size;
  roughCanvas.height = size;
  const roughCtx = roughCanvas.getContext('2d');
  const roughImg = roughCtx.createImageData(size, size);

  const twoPi = Math.PI * 2;
  for (let y = 0; y < size; y++) {
    const v = y / size;
    for (let x = 0; x < size; x++) {
      const u = x / size;
      const ax = Math.cos(u * twoPi) * 2.3 + 5.1;
      const ay = Math.sin(u * twoPi) * 2.3 + 5.1;
      const bx = Math.cos(v * twoPi) * 2.3 + 9.4;
      const by = Math.sin(v * twoPi) * 2.3 + 9.4;

      const macro = fbm(ax + bx * 0.65, ay + by * 0.65, 4, 2.08, 0.5);
      const grain = fbm(ax * 3.8 - by * 2.9, ay * 3.8 + bx * 2.9, 3, 2.18, 0.48);
      const fineSpeck = fbm(ax * 6.5 + by * 5.2, ay * 6.5 - bx * 5.2, 2, 2.1, 0.5);
      const strata = Math.sin(v * twoPi * 11 + macro * 3.6) * 0.5 + 0.5;
      const microRidge = ridgedFbm(ax * 2.25 + bx * 1.45, ay * 2.25 - by * 1.45, 3);

      const h = clamp(
        0.5 + macro * 0.25 + grain * 0.14 + fineSpeck * 0.06 + (strata - 0.5) * 0.12 + (microRidge - 0.5) * 0.12,
        0,
        1
      );
      const idx = y * size + x;
      heights[idx] = h;

      // Balanced near-white modulation so vertex biome hues remain rich and authentic
      const lum = Math.round(clamp(232 + (h - 0.5) * 48 + grain * 14 + fineSpeck * 8, 194, 255));
      const warm = Math.round(clamp(lum + (strata - 0.5) * 11, 192, 255));
      const cool = Math.round(clamp(lum - (strata - 0.5) * 9, 190, 255));

      const p = idx * 4;
      albedoImg.data[p] = warm;
      albedoImg.data[p + 1] = lum;
      albedoImg.data[p + 2] = cool;
      albedoImg.data[p + 3] = 255;

      // Tactile roughness variance: deep forest crevices matte, exposed rock slightly smoother
      const roughVal = Math.round(clamp(204 + (0.5 - h) * 74 + grain * 20, 148, 250));
      roughImg.data[p] = roughVal;
      roughImg.data[p + 1] = roughVal;
      roughImg.data[p + 2] = roughVal;
      roughImg.data[p + 3] = 255;
    }
  }

  albedoCtx.putImageData(albedoImg, 0, 0);
  roughCtx.putImageData(roughImg, 0, 0);

  // Sobel normal map with stronger crisp relief for sunlit ridge facets
  const normalCanvas = document.createElement('canvas');
  normalCanvas.width = size;
  normalCanvas.height = size;
  const normalCtx = normalCanvas.getContext('2d');
  const normalImg = normalCtx.createImageData(size, size);
  const strength = 5.8;

  const sample = (sx, sy) => heights[((sy + size) % size) * size + ((sx + size) % size)];

  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const tl = sample(x - 1, y - 1);
      const t = sample(x, y - 1);
      const tr = sample(x + 1, y - 1);
      const l = sample(x - 1, y);
      const r = sample(x + 1, y);
      const bl = sample(x - 1, y + 1);
      const b = sample(x, y + 1);
      const br = sample(x + 1, y + 1);

      const dx = (tr + 2 * r + br - (tl + 2 * l + bl)) * strength;
      const dy = (bl + 2 * b + br - (tl + 2 * t + tr)) * strength;
      const dz = 1.0;
      const invLen = 1.0 / Math.hypot(dx, dy, dz);

      const p = (y * size + x) * 4;
      normalImg.data[p] = Math.round((dx * invLen * 0.5 + 0.5) * 255);
      normalImg.data[p + 1] = Math.round((dy * invLen * 0.5 + 0.5) * 255);
      normalImg.data[p + 2] = Math.round((dz * invLen * 0.5 + 0.5) * 255);
      normalImg.data[p + 3] = 255;
    }
  }
  normalCtx.putImageData(normalImg, 0, 0);

  const configure = (canvas, repeat, isColor) => {
    const tex = new THREE.CanvasTexture(canvas);
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(repeat, repeat);
    tex.anisotropy = 4;
    if (isColor) {
      tex.colorSpace = THREE.SRGBColorSpace;
    }
    tex.needsUpdate = true;
    return tex;
  };

  return {
    map: configure(albedoCanvas, 20, true),
    normalMap: configure(normalCanvas, 20, false),
    roughnessMap: configure(roughCanvas, 20, false),
  };
}

/**
 * Generates three distinct organic cloud puff textures so layered cloud decks
 * show realistic volumetric lighting, shape variety, and zero repetitive tiling.
 * variant: 'billow' | 'stratus' | 'wisp'
 */
export function createCloudTexture(size = 256, variant = 'billow') {
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  const img = ctx.createImageData(size, size);

  const seedX = variant === 'billow' ? 3.7 : variant === 'stratus' ? 11.4 : -6.8;
  const seedY = variant === 'billow' ? -1.4 : variant === 'stratus' ? 5.9 : 8.2;
  const stretchX = variant === 'stratus' ? 0.84 : variant === 'wisp' ? 0.78 : 0.96;
  const stretchY = variant === 'stratus' ? 1.48 : variant === 'wisp' ? 1.56 : 1.16;

  // Sub-lobes create authentic sculpted cumulus silhouettes
  const lobes =
    variant === 'billow'
      ? [
          { cx: 0.0, cy: -0.05, r: 0.62, w: 0.95 },
          { cx: -0.34, cy: 0.08, r: 0.48, w: 0.78 },
          { cx: 0.36, cy: 0.06, r: 0.5, w: 0.82 },
          { cx: 0.14, cy: -0.22, r: 0.4, w: 0.7 },
        ]
      : variant === 'stratus'
        ? [
            { cx: -0.3, cy: 0.0, r: 0.56, w: 0.82 },
            { cx: 0.06, cy: -0.04, r: 0.62, w: 0.9 },
            { cx: 0.38, cy: 0.04, r: 0.48, w: 0.72 },
          ]
        : [
            { cx: -0.24, cy: 0.06, r: 0.5, w: 0.68 },
            { cx: 0.22, cy: -0.06, r: 0.52, w: 0.66 },
          ];

  for (let y = 0; y < size; y++) {
    const ny = (y / size) * 2 - 1;
    for (let x = 0; x < size; x++) {
      const nx = (x / size) * 2 - 1;

      let lobeMax = 0;
      for (const l of lobes) {
        const d = Math.hypot((nx - l.cx) * stretchX, (ny - l.cy) * stretchY) / l.r;
        const val = Math.pow(clamp(1.0 - d, 0, 1), 1.55) * l.w;
        if (val > lobeMax) lobeMax = val;
      }

      const n1 = fbm(nx * 2.3 + seedX, ny * 2.3 + seedY, 4, 2.05, 0.52) * 0.5 + 0.5;
      const n2 = fbm(nx * 4.8 - seedY, ny * 4.6 + seedX, 3, 2.12, 0.5) * 0.5 + 0.5;

      // Soft outer edge mask guarantees zero visible rectangle border
      const edgeMask = Math.pow(clamp(1.0 - Math.hypot(nx * 0.98, ny * 1.04), 0, 1), 1.25);

      const rawDensity = lobeMax * (0.44 + n1 * 0.62 + (n2 - 0.5) * 0.26) * edgeMask;
      const alpha = Math.pow(clamp(rawDensity, 0, 1), variant === 'wisp' ? 1.55 : 1.32);

      // Realistic directional self-shadowing: subtle sunlit top-right rim, muted slate-blue base
      const topRightLight = clamp(0.54 - ny * 0.42 + nx * 0.14 + (n1 - 0.5) * 0.24, 0.16, 1.0);
      const thicknessShade = clamp(1.0 - rawDensity * 0.26, 0.72, 1.0);

      const r = Math.round(clamp(158 + topRightLight * 86 * thicknessShade, 148, 246));
      const g = Math.round(clamp(171 + topRightLight * 74 * thicknessShade, 160, 244));
      const b = Math.round(clamp(185 + topRightLight * 60 * thicknessShade, 174, 242));

      const p = (y * size + x) * 4;
      img.data[p] = r;
      img.data[p + 1] = g;
      img.data[p + 2] = b;
      img.data[p + 3] = Math.round(alpha * 255);
    }
  }

  ctx.putImageData(img, 0, 0);
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.needsUpdate = true;
  return texture;
}

/**
 * Generates a delicate wispy horizontal fog band texture for inter-ridge & valley mist.
 */
export function createMistTexture(size = 256) {
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  const img = ctx.createImageData(size, size);

  for (let y = 0; y < size; y++) {
    const ny = (y / size) * 2 - 1;
    for (let x = 0; x < size; x++) {
      const nx = (x / size) * 2 - 1;
      const dist = Math.hypot(nx * 0.9, ny * 1.44);
      const falloff = Math.pow(clamp(1.0 - dist, 0, 1), 2.05);
      const wispA = fbm(nx * 2.4 + 8.1, ny * 1.85 + 4.3, 4, 2.02, 0.5) * 0.5 + 0.5;
      const wispB = fbm(nx * 4.2 - 3.4, ny * 3.1 + 1.9, 3, 2.1, 0.48) * 0.5 + 0.5;
      const alpha = Math.pow(clamp(falloff * (0.34 + wispA * 0.58 + wispB * 0.2), 0, 1), 1.52);

      const p = (y * size + x) * 4;
      img.data[p] = 192;
      img.data[p + 1] = 205;
      img.data[p + 2] = 216;
      img.data[p + 3] = Math.round(alpha * 255);
    }
  }

  ctx.putImageData(img, 0, 0);
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.needsUpdate = true;
  return texture;
}
