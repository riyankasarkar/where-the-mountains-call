import * as THREE from 'three';
import { clamp } from '../../utils/math';
import { fbm, ridgedFbm } from '../../utils/noise';

/**
 * Generates high-detail fractured basalt/slate cliff PBR maps (albedo, Sobel normal, roughness)
 * with vertical & diagonal geological joints, lichen mottling, and wet sheen variance.
 */
export function createCliffRockTextures(size = 512) {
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
      const ax = Math.cos(u * twoPi) * 2.1 + 3.4;
      const ay = Math.sin(u * twoPi) * 2.1 + 3.4;
      const bx = Math.cos(v * twoPi) * 2.1 + 7.9;
      const by = Math.sin(v * twoPi) * 2.1 + 7.9;

      // Vertical & diagonal tectonic fractures characteristic of Nuranang gorge rock
      const vCrack = ridgedFbm(ax * 2.6 + by * 0.6, ay * 1.1 + bx * 1.8, 3);
      const strata = Math.sin(v * twoPi * 14 + fbm(ax, by, 3) * 3.8) * 0.5 + 0.5;
      const grit = fbm(ax * 5.2 - by * 3.1, ay * 5.2 + bx * 3.1, 3) * 0.5 + 0.5;
      const h = clamp(vCrack * 0.45 + strata * 0.25 + grit * 0.3, 0, 1);

      const idx = y * size + x;
      heights[idx] = h;

      // Natural dark cool basalt-slate with subtle mossy/earthy variation
      const baseLum = clamp(66 + h * 72 + (grit - 0.5) * 22, 38, 152);
      const mossHint = Math.max(0, fbm(ax * 2.4 + 4.1, bx * 2.4 - 1.2, 2)) * 0.45;

      const p = idx * 4;
      albedoImg.data[p] = Math.round(clamp(baseLum * (0.96 - mossHint * 0.18), 32, 160));
      albedoImg.data[p + 1] = Math.round(clamp(baseLum * (1.0 + mossHint * 0.24), 36, 170));
      albedoImg.data[p + 2] = Math.round(clamp(baseLum * (1.04 - mossHint * 0.22), 38, 172));
      albedoImg.data[p + 3] = 255;

      // Roughness variance: fractures rough matte, flat wet planes glossier
      const roughVal = Math.round(clamp(135 + (1 - h) * 95 + (1 - mossHint) * 18, 70, 240));
      roughImg.data[p] = roughVal;
      roughImg.data[p + 1] = roughVal;
      roughImg.data[p + 2] = roughVal;
      roughImg.data[p + 3] = 255;
    }
  }
  albedoCtx.putImageData(albedoImg, 0, 0);
  roughCtx.putImageData(roughImg, 0, 0);

  // Sobel normal map with deep sharp fracture relief
  const normalCanvas = document.createElement('canvas');
  normalCanvas.width = size;
  normalCanvas.height = size;
  const normalCtx = normalCanvas.getContext('2d');
  const normalImg = normalCtx.createImageData(size, size);
  const strength = 6.8;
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
      const inv = 1 / Math.hypot(dx, dy, 1);
      const p = (y * size + x) * 4;
      normalImg.data[p] = Math.round((dx * inv * 0.5 + 0.5) * 255);
      normalImg.data[p + 1] = Math.round((dy * inv * 0.5 + 0.5) * 255);
      normalImg.data[p + 2] = Math.round((inv * 0.5 + 0.5) * 255);
      normalImg.data[p + 3] = 255;
    }
  }
  normalCtx.putImageData(normalImg, 0, 0);

  const wrap = (canvas, repeat, isColor) => {
    const tex = new THREE.CanvasTexture(canvas);
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(repeat, repeat);
    tex.anisotropy = 4;
    if (isColor) tex.colorSpace = THREE.SRGBColorSpace;
    tex.needsUpdate = true;
    return tex;
  };

  return {
    map: wrap(albedoCanvas, 2.5, true),
    normalMap: wrap(normalCanvas, 2.5, false),
    roughnessMap: wrap(roughCanvas, 2.5, false),
  };
}
