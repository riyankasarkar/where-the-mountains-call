import * as THREE from 'three';
import { clamp } from '../../utils/math';
import { fbm } from '../../utils/noise';

/**
 * Generates dedicated dark-grey weathered asphalt PBR textures (albedo, Sobel normal,
 * roughness) completely isolated from any global terrain snow shader.
 *
 * Designed for 1:1 physical tiling along mountain highways (single V tile ≈ 24m).
 */
export function createAsphaltPBR(size = 512) {
  const heights = new Float32Array(size * size);

  const albedoCanvas = document.createElement('canvas');
  albedoCanvas.width = size;
  albedoCanvas.height = size;
  const aCtx = albedoCanvas.getContext('2d');
  const aImg = aCtx.createImageData(size, size);

  const roughCanvas = document.createElement('canvas');
  roughCanvas.width = size;
  roughCanvas.height = size;
  const rCtx = roughCanvas.getContext('2d');
  const rImg = rCtx.createImageData(size, size);

  for (let y = 0; y < size; y++) {
    const v = y / size;
    for (let x = 0; x < size; x++) {
      const u = x / size;
      const idx = y * size + x;
      const p = idx * 4;

      // Fine mineral aggregate + subtle asphalt patch repair variation
      const grit = fbm(u * 48 + 1.2, v * 48 - 2.3, 2) * 0.5 + 0.5;
      const wear = fbm(u * 8.0 + 4.1, v * 6.0 - 1.7, 3) * 0.5 + 0.5;
      const patch = Math.sin(v * Math.PI * 2 + wear * 2.2) > 0.65 && Math.abs(u - 0.34) < 0.16 ? 1 : 0;

      // Slight darkening inside dual tire-track lanes
      const laneL = Math.exp(-Math.pow((u - 0.28) / 0.08, 2));
      const laneR = Math.exp(-Math.pow((u - 0.72) / 0.08, 2));
      const tireWear = (laneL + laneR) * 0.18;

      const h = clamp(0.45 + grit * 0.4 + wear * 0.15, 0, 1);
      heights[idx] = h;

      // Rich realistic dark charcoal-grey mountain tarmac (NEVER white!)
      let lum = 44 + grit * 24 + (wear - 0.5) * 16 - tireWear * 14;
      if (patch) lum -= 9;

      // Subtle dusty gravel shoulders on extreme outer edges only (u < 0.08 or u > 0.92)
      const edgeDist = Math.min(u, 1 - u);
      const shoulderMask = edgeDist < 0.085 ? 1 - edgeDist / 0.085 : 0;

      const rCol = lum * (1 - shoulderMask) + (108 + grit * 24) * shoulderMask;
      const gCol = lum * (1 - shoulderMask) + (100 + grit * 22) * shoulderMask;
      const bCol = (lum + 3) * (1 - shoulderMask) + (88 + grit * 18) * shoulderMask;

      aImg.data[p] = Math.round(clamp(rCol, 28, 165));
      aImg.data[p + 1] = Math.round(clamp(gCol, 28, 160));
      aImg.data[p + 2] = Math.round(clamp(bCol, 30, 150));
      aImg.data[p + 3] = 255;

      // Matte mineral aggregate roughness (slightly smoother in worn tire tracks)
      const roughVal = Math.round(clamp(206 + (0.5 - h) * 34 - tireWear * 48 - patch * 22, 140, 248));
      rImg.data[p] = roughVal;
      rImg.data[p + 1] = roughVal;
      rImg.data[p + 2] = roughVal;
      rImg.data[p + 3] = 255;
    }
  }

  aCtx.putImageData(aImg, 0, 0);
  rCtx.putImageData(rImg, 0, 0);

  // Crisp weathered Himalayan road markings (drawn OVER asphalt so they stay readable)
  // Solid off-white outer edge lines
  aCtx.fillStyle = 'rgba(222, 224, 218, 0.78)';
  aCtx.fillRect(size * 0.095, 0, size * 0.018, size);
  aCtx.fillRect(size * 0.887, 0, size * 0.018, size);

  // Weathered dashed saffron-yellow highway center line
  aCtx.fillStyle = 'rgba(214, 174, 72, 0.88)';
  aCtx.fillRect(size * 0.488, size * 0.08, size * 0.024, size * 0.34);
  aCtx.fillRect(size * 0.488, size * 0.58, size * 0.024, size * 0.34);

  // Subtle dark drainage curb crease inside outer margin
  aCtx.fillStyle = 'rgba(24, 26, 28, 0.55)';
  aCtx.fillRect(size * 0.072, 0, size * 0.012, size);
  aCtx.fillRect(size * 0.916, 0, size * 0.012, size);

  // Sobel normal map for authentic tarmac grain under sunlight
  const normalCanvas = document.createElement('canvas');
  normalCanvas.width = size;
  normalCanvas.height = size;
  const nCtx = normalCanvas.getContext('2d');
  const nImg = nCtx.createImageData(size, size);
  const strength = 2.6;
  const sample = (sx, sy) => heights[((sy + size) % size) * size + ((sx + size) % size)];

  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const dx = (sample(x + 1, y) - sample(x - 1, y)) * strength;
      const dy = (sample(x, y + 1) - sample(x, y - 1)) * strength;
      const inv = 1 / Math.hypot(dx, dy, 1);
      const p = (y * size + x) * 4;
      nImg.data[p] = Math.round((dx * inv * 0.5 + 0.5) * 255);
      nImg.data[p + 1] = Math.round((dy * inv * 0.5 + 0.5) * 255);
      nImg.data[p + 2] = Math.round((inv * 0.5 + 0.5) * 255);
      nImg.data[p + 3] = 255;
    }
  }
  nCtx.putImageData(nImg, 0, 0);

  const makeTex = (canvas, isColor) => {
    const tex = new THREE.CanvasTexture(canvas);
    tex.wrapS = THREE.ClampToEdgeWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    tex.anisotropy = 8;
    if (isColor) tex.colorSpace = THREE.SRGBColorSpace;
    tex.needsUpdate = true;
    return tex;
  };

  const map = makeTex(albedoCanvas, true);
  const normalMap = makeTex(normalCanvas, false);
  const roughnessMap = makeTex(roughCanvas, false);

  const material = new THREE.MeshStandardMaterial({
    map,
    normalMap,
    normalScale: new THREE.Vector2(0.85, 0.85),
    roughnessMap,
    roughness: 0.9,
    metalness: 0.04,
    polygonOffset: true,
    polygonOffsetFactor: -2,
    polygonOffsetUnits: -2,
  });

  return {
    material,
    dispose() {
      map.dispose();
      normalMap.dispose();
      roughnessMap.dispose();
      material.dispose();
    },
  };
}
