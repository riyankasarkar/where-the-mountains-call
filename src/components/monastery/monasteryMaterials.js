import * as THREE from 'three';
import { clamp } from '../../utils/math';
import { fbm } from '../../utils/noise';

/**
 * Generates procedural architectural PBR CanvasTextures for Tawang Monastery:
 * - Whitewashed lime-plaster masonry (authentic subtle weathering & mortar variation)
 * - Dressed Himalayan flagstone courtyard paving
 * - Traditional maroon *penma* brushwood frieze
 * - Decorative mandala/mural ceiling accent panel for the Kakaling entrance gate
 * - Corrugated slate/metal roof texture
 */
function makeWhitewashTexture(size = 256) {
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  const img = ctx.createImageData(size, size);

  for (let y = 0; y < size; y++) {
    const v = y / size;
    for (let x = 0; x < size; x++) {
      const u = x / size;
      const n1 = fbm(u * 6.5 + 1.2, v * 6.5 - 2.3, 4) * 0.5 + 0.5;
      const streak = fbm(u * 14.0, v * 2.4 + 4.1, 3) * 0.5 + 0.5;
      // Subtle vertical weathering near base & top eaves
      const edgeWeather = Math.pow(Math.max(0, v - 0.78) * 4.5, 1.4) * 26;
      const base = 228 + (n1 - 0.5) * 24 - (1 - streak) * 14 - edgeWeather;
      const p = (y * size + x) * 4;
      img.data[p] = Math.round(clamp(base + 4, 155, 246));
      img.data[p + 1] = Math.round(clamp(base + 1, 152, 243));
      img.data[p + 2] = Math.round(clamp(base - 6, 142, 236));
      img.data[p + 3] = 255;
    }
  }
  ctx.putImageData(img, 0, 0);
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

function makeFlagstoneTexture(size = 512) {
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');

  // Mortar base
  ctx.fillStyle = '#4e4f4b';
  ctx.fillRect(0, 0, size, size);

  const rows = 10;
  const rowH = size / rows;
  for (let r = 0; r < rows; r++) {
    const cols = 6 + (r % 2);
    const colW = size / cols;
    const offsetX = r % 2 === 0 ? 0 : colW * 0.45;
    for (let c = -1; c <= cols; c++) {
      const seed = fbm(c * 1.9 + r * 3.1, r * 2.7, 2) * 0.5 + 0.5;
      const lum = Math.round(112 + seed * 38);
      const warm = Math.round(lum + (seed - 0.5) * 14);
      const cool = Math.round(lum - (seed - 0.5) * 8);
      ctx.fillStyle = `rgb(${warm}, ${lum}, ${cool})`;
      ctx.fillRect(c * colW + offsetX + 2, r * rowH + 2, colW - 4, rowH - 4);
    }
  }

  // Subtle dusty grit pass
  const img = ctx.getImageData(0, 0, size, size);
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const grit = fbm(x * 0.08, y * 0.08, 2) * 16;
      const p = (y * size + x) * 4;
      img.data[p] = clamp(img.data[p] + grit, 55, 195);
      img.data[p + 1] = clamp(img.data[p + 1] + grit, 55, 192);
      img.data[p + 2] = clamp(img.data[p + 2] + grit * 0.9, 52, 188);
    }
  }
  ctx.putImageData(img, 0, 0);

  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(6, 5);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  tex.needsUpdate = true;
  return tex;
}

function makePenmaFriezeTexture(size = 256) {
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');

  // Deep maroon-crimson brushed *penma* twig texture
  ctx.fillStyle = '#5e1a18';
  ctx.fillRect(0, 0, size, size);

  for (let y = 0; y < size; y += 3) {
    const shade = 70 + Math.round((fbm(y * 0.35, 1.4, 2) * 0.5 + 0.5) * 42);
    ctx.fillStyle = `rgb(${shade + 32}, ${Math.round(shade * 0.32)}, ${Math.round(shade * 0.28)})`;
    ctx.fillRect(0, y, size, 2);
  }

  // Subtle top gold & bottom ochre Tibetan trim lines
  ctx.fillStyle = '#c89b32';
  ctx.fillRect(0, 0, size, 12);
  ctx.fillStyle = '#241c17';
  ctx.fillRect(0, 12, size, 6);
  ctx.fillStyle = '#c89b32';
  ctx.fillRect(0, size - 14, size, 14);

  // Repeating circular brass/gold medallions
  const count = 4;
  for (let i = 0; i < count; i++) {
    const cx = (i + 0.5) * (size / count);
    const cy = size * 0.5;
    ctx.beginPath();
    ctx.arc(cx, cy, 18, 0, Math.PI * 2);
    ctx.fillStyle = '#c89d34';
    ctx.fill();
    ctx.beginPath();
    ctx.arc(cx, cy, 11, 0, Math.PI * 2);
    ctx.fillStyle = '#6f221d';
    ctx.fill();
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.ClampToEdgeWrapping;
  tex.repeat.set(4, 1);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

function makeRoofTexture(size = 256, colorBase = '#2f3539', ribHighlight = '#434b50') {
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  ctx.fillStyle = colorBase;
  ctx.fillRect(0, 0, size, size);

  const ribs = 16;
  const w = size / ribs;
  for (let i = 0; i < ribs; i++) {
    ctx.fillStyle = ribHighlight;
    ctx.fillRect(i * w, 0, w * 0.34, size);
    ctx.fillStyle = 'rgba(0,0,0,0.22)';
    ctx.fillRect(i * w + w * 0.72, 0, w * 0.28, size);
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(4, 2);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

function makeMandalaTexture(size = 256) {
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  const cx = size / 2;
  const cy = size / 2;

  ctx.fillStyle = '#5f1d1a';
  ctx.fillRect(0, 0, size, size);

  const rings = [
    { r: 108, col: '#1f3e66' },
    { r: 94, col: '#c99b2e' },
    { r: 78, col: '#2b6a46' },
    { r: 58, col: '#b33827' },
    { r: 38, col: '#d8aa3b' },
    { r: 18, col: '#1e3554' },
  ];
  rings.forEach(({ r, col }) => {
    ctx.beginPath();
    ctx.arc(cx, cy, r, 0, Math.PI * 2);
    ctx.fillStyle = col;
    ctx.fill();
  });

  // Eight-petal lotus rays
  ctx.strokeStyle = '#efe0b3';
  ctx.lineWidth = 3;
  for (let i = 0; i < 8; i++) {
    const a = (i * Math.PI) / 4;
    ctx.beginPath();
    ctx.moveTo(cx + Math.cos(a) * 18, cy + Math.sin(a) * 18);
    ctx.lineTo(cx + Math.cos(a) * 102, cy + Math.sin(a) * 102);
    ctx.stroke();
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

function makeRoughnessBump(size = 256, scale = 8.0, min = 110, max = 235) {
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  const img = ctx.createImageData(size, size);
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const n = fbm((x / size) * scale + 3.1, (y / size) * scale - 1.7, 3) * 0.5 + 0.5;
      const g = fbm((x / size) * scale * 2.8, (y / size) * scale * 2.8 + 4.4, 2) * 0.5 + 0.5;
      const val = Math.round(clamp(min + (n * 0.65 + g * 0.35) * (max - min), 0, 255));
      const p = (y * size + x) * 4;
      img.data[p] = val;
      img.data[p + 1] = val;
      img.data[p + 2] = val;
      img.data[p + 3] = 255;
    }
  }
  ctx.putImageData(img, 0, 0);
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.needsUpdate = true;
  return tex;
}

export function createMonasteryMaterials() {
  const whitewashTex = makeWhitewashTexture(256);
  const whitewashBump = makeRoughnessBump(256, 7.5, 95, 220);
  const flagstoneTex = makeFlagstoneTexture(512);
  const flagstoneBump = makeRoughnessBump(256, 12.0, 80, 235);
  const penmaTex = makePenmaFriezeTexture(256);
  const slateRoofTex = makeRoofTexture(256, '#2d3337', '#414a50');
  const goldRoofTex = makeRoofTexture(256, '#c4962c', '#e0b84b');
  const roofBump = makeRoughnessBump(256, 16.0, 115, 225);
  const mandalaTex = makeMandalaTexture(256);

  const materials = {
    whitewash: new THREE.MeshStandardMaterial({
      map: whitewashTex,
      bumpMap: whitewashBump,
      bumpScale: 0.08,
      color: '#ece7dc',
      roughness: 0.9,
      metalness: 0.02,
    }),
    stoneBase: new THREE.MeshStandardMaterial({
      map: flagstoneTex,
      bumpMap: flagstoneBump,
      bumpScale: 0.14,
      color: '#8f8e86',
      roughness: 0.95,
      metalness: 0.02,
    }),
    courtyardPaving: new THREE.MeshStandardMaterial({
      map: flagstoneTex,
      bumpMap: flagstoneBump,
      bumpScale: 0.1,
      color: '#b4b1a6',
      roughness: 0.92,
      metalness: 0.03,
    }),
    ochreWall: new THREE.MeshStandardMaterial({
      map: whitewashTex,
      bumpMap: whitewashBump,
      bumpScale: 0.06,
      color: '#c79739',
      roughness: 0.86,
      metalness: 0.04,
    }),
    redAccent: new THREE.MeshStandardMaterial({
      color: '#73211d',
      roughness: 0.78,
      metalness: 0.04,
    }),
    penmaFrieze: new THREE.MeshStandardMaterial({
      map: penmaTex,
      bumpMap: whitewashBump,
      bumpScale: 0.09,
      roughness: 0.86,
      metalness: 0.06,
    }),
    darkTimber: new THREE.MeshStandardMaterial({
      color: '#2c1f19',
      bumpMap: whitewashBump,
      bumpScale: 0.05,
      roughness: 0.84,
      metalness: 0.04,
    }),
    windowGlass: new THREE.MeshStandardMaterial({
      color: '#1b2226',
      roughness: 0.22,
      metalness: 0.5,
    }),
    slateRoof: new THREE.MeshStandardMaterial({
      map: slateRoofTex,
      bumpMap: roofBump,
      bumpScale: 0.09,
      roughness: 0.66,
      metalness: 0.28,
    }),
    goldenRoof: new THREE.MeshStandardMaterial({
      map: goldRoofTex,
      bumpMap: roofBump,
      bumpScale: 0.06,
      color: '#e3b544',
      emissive: '#291b06',
      emissiveIntensity: 0.14,
      roughness: 0.34,
      metalness: 0.56,
    }),
    gildedBronze: new THREE.MeshStandardMaterial({
      color: '#ebc04f',
      emissive: '#332208',
      emissiveIntensity: 0.16,
      roughness: 0.26,
      metalness: 0.68,
    }),
    mandalaPanel: new THREE.MeshStandardMaterial({
      map: mandalaTex,
      roughness: 0.72,
      metalness: 0.08,
    }),
  };

  const textures = [
    whitewashTex,
    whitewashBump,
    flagstoneTex,
    flagstoneBump,
    penmaTex,
    slateRoofTex,
    goldRoofTex,
    roofBump,
    mandalaTex,
  ];

  return {
    materials,
    dispose() {
      Object.values(materials).forEach((m) => m.dispose());
      textures.forEach((t) => t.dispose());
    },
  };
}
