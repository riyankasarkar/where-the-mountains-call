import * as THREE from 'three';
import { clamp } from '../../../utils/math';
import { fbm } from '../../../utils/noise';

/**
 * Generates high-resolution procedural PBR CanvasTextures crafted specifically
 * for Tawang Monastery's Dukhang (Main Assembly Hall):
 *  - Hammered gilded gold leaf roughness & bump maps (real metallic sheen)
 *  - Aged dark Tibetan cedar floorboards
 *  - Lacquered crimson column paint with gold/green/blue lotus collar bands
 *  - Elaborate coffered Tibetan painted ceiling panels
 *  - Silk brocade balcony valance curtains with auspicious motifs
 *  - Rich traditional painted Buddhist wall murals & hanging thangkas
 *  - Woven maroon/saffron prayer cushion & aisle carpet runner
 */

function makeGoldLeafBump(size = 256) {
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  const img = ctx.createImageData(size, size);
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const hammer = fbm(x * 0.08, y * 0.08, 3) * 0.5 + 0.5;
      const micro = fbm(x * 0.24 + 5, y * 0.24 - 3, 2) * 0.5 + 0.5;
      const val = Math.round(clamp(165 + (hammer - 0.5) * 60 + (micro - 0.5) * 32, 110, 235));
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
  tex.repeat.set(3, 3);
  tex.needsUpdate = true;
  return tex;
}

function makeFloorPlankTexture(size = 512) {
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  ctx.fillStyle = '#332117';
  ctx.fillRect(0, 0, size, size);

  const planks = 12;
  const pw = size / planks;
  for (let i = 0; i < planks; i++) {
    const shade = (fbm(i * 1.7, 2.3, 2) * 0.5 + 0.5) * 26;
    ctx.fillStyle = `rgb(${Math.round(58 + shade)}, ${Math.round(37 + shade * 0.7)}, ${Math.round(25 + shade * 0.45)})`;
    ctx.fillRect(i * pw + 1, 0, pw - 2, size);

    // Subtle longitudinal wood grain lines
    for (let g = 0; g < 16; g++) {
      const gx = i * pw + 2 + ((g * 7.3) % (pw - 4));
      ctx.fillStyle = g % 2 === 0 ? 'rgba(20,10,6,0.22)' : 'rgba(112,74,48,0.14)';
      ctx.fillRect(gx, 0, 1.4, size);
    }
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(3, 3);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  tex.needsUpdate = true;
  return tex;
}

function makeColumnLacquerTexture(size = 256) {
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size * 2;
  const ctx = canvas.getContext('2d');
  const h = size * 2;

  ctx.fillStyle = '#6c1815';
  ctx.fillRect(0, 0, size, h);

  // Subtle vertical silk-lacquer sheen streaks
  for (let x = 0; x < size; x += 4) {
    const a = (fbm(x * 0.08, 1.2, 2) * 0.5 + 0.5) * 0.12;
    ctx.fillStyle = `rgba(210, 140, 62, ${a})`;
    ctx.fillRect(x, 0, 2, h);
  }

  // Painted collar bands at upper capital zone
  const bands = [
    { y: 24, bh: 18, col: '#d8ab3d' },
    { y: 42, bh: 22, col: '#1f4f7f' },
    { y: 64, bh: 26, col: '#266b43' },
    { y: 90, bh: 16, col: '#d8ab3d' },
    { y: h - 54, bh: 16, col: '#d8ab3d' },
    { y: h - 38, bh: 20, col: '#1f4f7f' },
  ];
  bands.forEach((b) => {
    ctx.fillStyle = b.col;
    ctx.fillRect(0, b.y, size, b.bh);
  });

  // Subtle golden lotus dots along green band
  for (let x = 16; x < size; x += 32) {
    ctx.beginPath();
    ctx.arc(x, 77, 6, 0, Math.PI * 2);
    ctx.fillStyle = '#f2d374';
    ctx.fill();
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

function makeCeilingCofferTexture(size = 512) {
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');

  ctx.fillStyle = '#3d1714';
  ctx.fillRect(0, 0, size, size);

  const cells = 4;
  const cs = size / cells;
  for (let r = 0; r < cells; r++) {
    for (let c = 0; c < cells; c++) {
      const x = c * cs;
      const y = r * cs;
      const cx = x + cs / 2;
      const cy = y + cs / 2;

      // Painted wood frame borders
      ctx.fillStyle = '#6c1e19';
      ctx.fillRect(x + 4, y + 4, cs - 8, cs - 8);
      ctx.strokeStyle = '#d4a63a';
      ctx.lineWidth = 4;
      ctx.strokeRect(x + 10, y + 10, cs - 20, cs - 20);
      ctx.strokeStyle = '#2b6b46';
      ctx.lineWidth = 3;
      ctx.strokeRect(x + 18, y + 18, cs - 36, cs - 36);

      // Central geometric lotus mandala rosette
      ctx.beginPath();
      ctx.arc(cx, cy, cs * 0.25, 0, Math.PI * 2);
      ctx.fillStyle = '#1e466f';
      ctx.fill();
      ctx.beginPath();
      ctx.arc(cx, cy, cs * 0.16, 0, Math.PI * 2);
      ctx.fillStyle = '#c89a2f';
      ctx.fill();
      ctx.beginPath();
      ctx.arc(cx, cy, cs * 0.08, 0, Math.PI * 2);
      ctx.fillStyle = '#8b241d';
      ctx.fill();

      // Radiating lotus petals
      ctx.strokeStyle = '#f0d788';
      ctx.lineWidth = 2;
      for (let i = 0; i < 8; i++) {
        const a = (i * Math.PI) / 4;
        ctx.beginPath();
        ctx.moveTo(cx + Math.cos(a) * cs * 0.09, cy + Math.sin(a) * cs * 0.09);
        ctx.lineTo(cx + Math.cos(a) * cs * 0.24, cy + Math.sin(a) * cs * 0.24);
        ctx.stroke();
      }
      // Corner auspicious gold rosette dots inside each painted coffer
      [
        [x + 28, y + 28],
        [x + cs - 28, y + 28],
        [x + 28, y + cs - 28],
        [x + cs - 28, y + cs - 28],
      ].forEach(([dx, dy]) => {
        ctx.beginPath();
        ctx.arc(dx, dy, 4.2, 0, Math.PI * 2);
        ctx.fillStyle = '#e5bd54';
        ctx.fill();
      });
    }
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(2, 2);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

function makeSilkValanceTexture(size = 512) {
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = 192;
  const ctx = canvas.getContext('2d');

  // Rich crimson, gold, blue & green silk brocade valance bands
  const stripes = [
    { y: 0, h: 24, col: '#d6a83a' },
    { y: 24, h: 28, col: '#1c446c' },
    { y: 52, h: 84, col: '#7a1c18' },
    { y: 136, h: 28, col: '#23663f' },
    { y: 164, h: 28, col: '#d6a83a' },
  ];
  stripes.forEach((s) => {
    ctx.fillStyle = s.col;
    ctx.fillRect(0, s.y, size, s.h);
  });

  // Golden repeating auspicious medallions
  for (let x = 42; x < size; x += 86) {
    ctx.strokeStyle = '#f2d478';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(x, 94, 24, 0, Math.PI * 2);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(x, 94, 12, 0, Math.PI * 2);
    ctx.fillStyle = '#e5bd50';
    ctx.fill();
  }

  // Hanging tassel border fringe line
  ctx.fillStyle = '#f2e8cf';
  for (let x = 4; x < size; x += 12) {
    ctx.fillRect(x, 180, 4, 12);
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.repeat.set(3, 1);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

function makeMuralWallTexture(size = 512) {
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');

  // Deep Himalayan mineral pigment wall base (warm ochre-maroon)
  ctx.fillStyle = '#4c1816';
  ctx.fillRect(0, 0, size, size);

  // Ornamental outer borders (gold / lapis / malachite green)
  ctx.strokeStyle = '#d1a336';
  ctx.lineWidth = 10;
  ctx.strokeRect(8, 8, size - 16, size - 16);
  ctx.strokeStyle = '#1f4972';
  ctx.lineWidth = 8;
  ctx.strokeRect(22, 22, size - 44, size - 44);
  ctx.strokeStyle = '#256942';
  ctx.lineWidth = 6;
  ctx.strokeRect(36, 36, size - 72, size - 72);

  // 3 traditional arched shrine mural niches across the panel
  const panels = [
    { cx: 120, bg: '#1e3e60' },
    { cx: 256, bg: '#264d36' },
    { cx: 392, bg: '#1e3e60' },
  ];
  panels.forEach(({ cx, bg }) => {
    ctx.fillStyle = bg;
    ctx.beginPath();
    ctx.roundRect(cx - 56, 78, 112, 340, [56, 56, 6, 6]);
    ctx.fill();
    ctx.strokeStyle = '#d9ad3f';
    ctx.lineWidth = 4;
    ctx.stroke();

    // Respectful stylized golden lotus seat & concentric nimbus halo (abstract sacred motif)
    ctx.beginPath();
    ctx.arc(cx, 185, 36, 0, Math.PI * 2);
    ctx.strokeStyle = '#e8c45e';
    ctx.lineWidth = 3;
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(cx, 185, 22, 0, Math.PI * 2);
    ctx.fillStyle = '#8b241d';
    ctx.fill();

    // Stylized cloud & lotus base scrollwork
    ctx.fillStyle = '#c89b32';
    ctx.beginPath();
    ctx.ellipse(cx, 355, 36, 12, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#e6c366';
    ctx.beginPath();
    ctx.ellipse(cx, 344, 24, 9, 0, 0, Math.PI * 2);
    ctx.fill();

    // Gentle auspicious gold dot border
    for (let a = 0; a < 12; a++) {
      const ang = (a / 12) * Math.PI * 2;
      ctx.beginPath();
      ctx.arc(cx + Math.cos(ang) * 44, 185 + Math.sin(ang) * 44, 2.5, 0, Math.PI * 2);
      ctx.fillStyle = '#f2d985';
      ctx.fill();
    }
  });

  // Lower horizontal floral lotus scroll border
  ctx.fillStyle = '#73211d';
  ctx.fillRect(36, 434, size - 72, 42);
  for (let x = 62; x < size - 48; x += 48) {
    ctx.beginPath();
    ctx.arc(x, 455, 11, 0, Math.PI * 2);
    ctx.fillStyle = '#d8aa38';
    ctx.fill();
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  tex.needsUpdate = true;
  return tex;
}

function makeThangkaTexture(variant = 0) {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 512;
  const ctx = canvas.getContext('2d');

  // Traditional silk brocade mounting frame
  ctx.fillStyle = variant % 2 === 0 ? '#691c18' : '#1b3f66';
  ctx.fillRect(0, 0, 256, 512);
  ctx.strokeStyle = '#d9ac3c';
  ctx.lineWidth = 10;
  ctx.strokeRect(18, 34, 220, 444);

  // Inner painted scroll field
  ctx.fillStyle = variant % 2 === 0 ? '#1b3957' : '#582019';
  ctx.fillRect(36, 56, 184, 380);

  // Radiant golden mandala & sacred halo geometry
  const cx = 128;
  const cy = 215;
  const rings = [
    { r: 74, c: '#c89b32' },
    { r: 62, c: '#236241' },
    { r: 46, c: '#b83226' },
    { r: 30, c: '#e3bb4a' },
    { r: 16, c: '#1c3e66' },
  ];
  rings.forEach((r) => {
    ctx.beginPath();
    ctx.arc(cx, cy, r.r, 0, Math.PI * 2);
    ctx.fillStyle = r.c;
    ctx.fill();
  });

  // Eight-spoke auspicious lotus rays
  ctx.strokeStyle = '#f3e1a6';
  ctx.lineWidth = 2.5;
  for (let i = 0; i < 8; i++) {
    const a = (i * Math.PI) / 4;
    ctx.beginPath();
    ctx.moveTo(cx + Math.cos(a) * 18, cy + Math.sin(a) * 18);
    ctx.lineTo(cx + Math.cos(a) * 70, cy + Math.sin(a) * 70);
    ctx.stroke();
  }

  // Stylized lotus pedestal below halo
  ctx.fillStyle = '#d8aa38';
  ctx.beginPath();
  ctx.ellipse(cx, 358, 56, 18, 0, 0, Math.PI * 2);
  ctx.fill();

  // Horizontal silk scroll wooden rod accents top & bottom
  ctx.fillStyle = '#8b6826';
  ctx.fillRect(10, 12, 236, 14);
  ctx.fillRect(10, 486, 236, 14);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

function makeCarpetTexture(size = 256) {
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  ctx.fillStyle = '#731e19';
  ctx.fillRect(0, 0, size, size);
  ctx.strokeStyle = '#cfa035';
  ctx.lineWidth = 14;
  ctx.strokeRect(10, 10, size - 20, size - 20);
  ctx.strokeStyle = '#245c3c';
  ctx.lineWidth = 6;
  ctx.strokeRect(26, 26, size - 52, size - 52);

  // Subtle woven diamond center medallion
  ctx.beginPath();
  ctx.moveTo(size / 2, 58);
  ctx.lineTo(size - 58, size / 2);
  ctx.lineTo(size / 2, size - 58);
  ctx.lineTo(58, size / 2);
  ctx.closePath();
  ctx.strokeStyle = '#d9ad3f';
  ctx.lineWidth = 4;
  ctx.stroke();

  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(1, 5);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

export function createDukhangMaterials() {
  const goldBump = makeGoldLeafBump(256);
  const floorTex = makeFloorPlankTexture(512);
  const columnTex = makeColumnLacquerTexture(256);
  const ceilingTex = makeCeilingCofferTexture(512);
  const valanceTex = makeSilkValanceTexture(512);
  const muralTex = makeMuralWallTexture(512);
  const thangkaA = makeThangkaTexture(0);
  const thangkaB = makeThangkaTexture(1);
  const carpetTex = makeCarpetTexture(256);

  const materials = {
    // Realistic hammered gilded gold leaf (rich warm bronze-gold highlights, zero washout)
    gildedGold: new THREE.MeshStandardMaterial({
      color: '#d9a838',
      emissive: '#211503',
      emissiveIntensity: 0.08,
      bumpMap: goldBump,
      bumpScale: 0.042,
      roughness: 0.3,
      metalness: 0.65,
      envMapIntensity: 1.0,
    }),
    antiqueGold: new THREE.MeshStandardMaterial({
      color: '#ba8c2b',
      emissive: '#1a1003',
      emissiveIntensity: 0.05,
      bumpMap: goldBump,
      bumpScale: 0.048,
      roughness: 0.38,
      metalness: 0.58,
    }),
    saffronRobe: new THREE.MeshStandardMaterial({
      color: '#c98822',
      emissive: '#160d02',
      emissiveIntensity: 0.04,
      bumpMap: goldBump,
      bumpScale: 0.032,
      roughness: 0.58,
      metalness: 0.2,
    }),
    crimsonRobe: new THREE.MeshStandardMaterial({
      color: '#731e18',
      roughness: 0.72,
      metalness: 0.08,
    }),
    hairLapis: new THREE.MeshStandardMaterial({
      color: '#1b2638',
      roughness: 0.62,
      metalness: 0.16,
    }),
    floorWood: new THREE.MeshStandardMaterial({
      map: floorTex,
      bumpMap: goldBump,
      bumpScale: 0.028,
      roughness: 0.8,
      metalness: 0.04,
    }),
    columnLacquer: new THREE.MeshStandardMaterial({
      map: columnTex,
      roughness: 0.56,
      metalness: 0.12,
    }),
    darkCedar: new THREE.MeshStandardMaterial({
      color: '#2c1c15',
      roughness: 0.84,
      metalness: 0.04,
    }),
    crimsonLacquer: new THREE.MeshStandardMaterial({
      color: '#6b1a16',
      roughness: 0.56,
      metalness: 0.08,
    }),
    lapisTrim: new THREE.MeshStandardMaterial({
      color: '#1e466e',
      roughness: 0.64,
      metalness: 0.06,
    }),
    malachiteTrim: new THREE.MeshStandardMaterial({
      color: '#22613e',
      roughness: 0.64,
      metalness: 0.06,
    }),
    ceilingCoffer: new THREE.MeshStandardMaterial({
      map: ceilingTex,
      bumpMap: goldBump,
      bumpScale: 0.022,
      roughness: 0.72,
      metalness: 0.08,
    }),
    silkValance: new THREE.MeshStandardMaterial({
      map: valanceTex,
      roughness: 0.82,
      metalness: 0.04,
      side: THREE.DoubleSide,
    }),
    muralWall: new THREE.MeshStandardMaterial({
      map: muralTex,
      bumpMap: goldBump,
      bumpScale: 0.02,
      roughness: 0.8,
      metalness: 0.04,
    }),
    thangkaA: new THREE.MeshStandardMaterial({
      map: thangkaA,
      roughness: 0.78,
      metalness: 0.05,
    }),
    thangkaB: new THREE.MeshStandardMaterial({
      map: thangkaB,
      roughness: 0.78,
      metalness: 0.05,
    }),
    carpet: new THREE.MeshStandardMaterial({
      map: carpetTex,
      roughness: 0.94,
      metalness: 0.01,
    }),
    brassLamp: new THREE.MeshStandardMaterial({
      color: '#d9b14b',
      roughness: 0.28,
      metalness: 0.88,
    }),
  };

  const textures = [
    goldBump,
    floorTex,
    columnTex,
    ceilingTex,
    valanceTex,
    muralTex,
    thangkaA,
    thangkaB,
    carpetTex,
  ];

  return {
    materials,
    dispose() {
      Object.values(materials).forEach((m) => m.dispose());
      textures.forEach((t) => t.dispose());
    },
  };
}
