import React, { useEffect, useMemo, useRef } from 'react';
import * as THREE from 'three';
import { useFrame } from '@react-three/fiber';
import { clamp, createRng, smoothstep } from '../../utils/math';
import { fbm } from '../../utils/noise';
import { createBroadleafGeometry, createCedarGeometry, createShrubGeometry } from '../shared/RealisticTrees';
import { getMemorialHeight, getMemorialNormal, MEMORIAL_WORLD_SIZE, PLAZA_Y } from './warMemorialGeography';

function makePlaqueTex(variant = 0) {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 384;
  const ctx = canvas.getContext('2d');
  // Deep polished black granite with subtle crystalline specks
  ctx.fillStyle = '#111417';
  ctx.fillRect(0, 0, 256, 384);
  for (let i = 0; i < 240; i++) {
    const lum = 24 + (i % 20);
    ctx.fillStyle = `rgba(${lum},${lum + 2},${lum + 4},0.32)`;
    ctx.fillRect((i * 97 + variant * 31) % 256, (i * 149 + variant * 17) % 384, 2, 2);
  }
  ctx.strokeStyle = '#d4a63a';
  ctx.lineWidth = 8;
  ctx.strokeRect(12, 12, 232, 360);
  // Subtle gold engraved name-line rows (respectful tribute, zero invented names)
  ctx.fillStyle = 'rgba(222, 182, 76, 0.72)';
  ctx.fillRect(48, 36, 160, 6);
  ctx.fillStyle = 'rgba(222, 182, 76, 0.56)';
  for (let row = 0; row < 20; row++) {
    const y = 66 + row * 14;
    const len = 148 - ((row * 37 + variant * 13) % 44);
    ctx.fillRect(32, y, len, 3.2);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  tex.needsUpdate = true;
  return tex;
}

function makeTricolorTexture() {
  const canvas = document.createElement('canvas');
  canvas.width = 192;
  canvas.height = 128;
  const ctx = canvas.getContext('2d');
  ctx.fillStyle = '#e67c2c';
  ctx.fillRect(0, 0, 192, 42);
  ctx.fillStyle = '#f2f0ea';
  ctx.fillRect(0, 42, 192, 44);
  ctx.fillStyle = '#1d7839';
  ctx.fillRect(0, 86, 192, 42);
  ctx.strokeStyle = '#1c3568';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.arc(96, 64, 15, 0, Math.PI * 2);
  ctx.stroke();
  for (let i = 0; i < 12; i++) {
    const a = (i * Math.PI) / 6;
    ctx.beginPath();
    ctx.moveTo(96, 64);
    ctx.lineTo(96 + Math.cos(a) * 14, 64 + Math.sin(a) * 14);
    ctx.stroke();
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

function makeStupaFriezeTexture() {
  const canvas = document.createElement('canvas');
  canvas.width = 1024;
  canvas.height = 256;
  const ctx = canvas.getContext('2d');
  ctx.fillStyle = '#6f1d18';
  ctx.fillRect(0, 0, 1024, 256);
  // Multi-hued traditional Buddhist horizontal bands (gold, lapis, malachite, ochre)
  ctx.fillStyle = '#e0b03b';
  ctx.fillRect(0, 0, 1024, 28);
  ctx.fillRect(0, 228, 1024, 28);
  ctx.fillStyle = '#1b4772';
  ctx.fillRect(0, 28, 1024, 30);
  ctx.fillStyle = '#22653e';
  ctx.fillRect(0, 198, 1024, 30);
  ctx.fillStyle = '#f2ede1';
  ctx.fillRect(0, 58, 1024, 10);
  ctx.fillRect(0, 188, 1024, 10);

  // Repeating Ashtamangala-inspired golden lotus medallions & scrollwork
  for (let i = 0; i < 8; i++) {
    const cx = 64 + i * 128;
    ctx.beginPath();
    ctx.arc(cx, 128, 44, 0, Math.PI * 2);
    ctx.fillStyle = '#dfb03a';
    ctx.fill();
    ctx.beginPath();
    ctx.arc(cx, 128, 32, 0, Math.PI * 2);
    ctx.fillStyle = '#1b4772';
    ctx.fill();
    ctx.beginPath();
    ctx.arc(cx, 128, 22, 0, Math.PI * 2);
    ctx.fillStyle = '#7a201b';
    ctx.fill();
    ctx.beginPath();
    ctx.arc(cx, 128, 10, 0, Math.PI * 2);
    ctx.fillStyle = '#f3dc84';
    ctx.fill();
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  tex.needsUpdate = true;
  return tex;
}

function makePlazaStoneTex(size = 512) {
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  ctx.fillStyle = '#5c5b55';
  ctx.fillRect(0, 0, size, size);
  const rows = 10;
  const cols = 8;
  const rh = size / rows;
  const cw = size / cols;
  for (let r = 0; r < rows; r++) {
    const off = (r % 2) * cw * 0.5;
    for (let c = -1; c <= cols; c++) {
      const s = fbm(c * 1.7 + r * 2.3, r * 3.1, 2) * 0.5 + 0.5;
      const lum = Math.round(146 + s * 36);
      ctx.fillStyle = `rgb(${lum + 4},${lum},${lum - 7})`;
      ctx.fillRect(c * cw + off + 2, r * rh + 2, cw - 4, rh - 4);
    }
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(5, 5);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

function createBumpaDomeGeo() {
  const pts = [
    new THREE.Vector2(0.0, 0.0),
    new THREE.Vector2(3.18, 0.0),
    new THREE.Vector2(3.52, 0.72),
    new THREE.Vector2(3.78, 1.95),
    new THREE.Vector2(3.7, 3.15),
    new THREE.Vector2(3.22, 4.18),
    new THREE.Vector2(2.38, 4.9),
    new THREE.Vector2(1.4, 5.32),
    new THREE.Vector2(0.0, 5.4),
  ];
  const geo = new THREE.LatheGeometry(pts, 36);
  geo.computeVertexNormals();
  return geo;
}

/**
 * Reconstructed authentic 40-ft (12.2 m+ finial) Tawang War Memorial (Namgyal Chorten):
 *  - Multicoloured stepped Buddhist stupa (white, crimson, saffron-yellow, lapis, malachite & gold)
 *  - Sculpted LatheGeometry white bumpa dome + golden lotus collar + front recessed shrine niche
 *  - Full 13-ring conical gilded spire with crescent moon & sun finial
 *  - ALL 32 individual polished black granite memorial plaque stelae ringing the parikrama courtyard
 *  - Indian National Flag + 12 respectful regimental pennants
 *  - Arched ceremonial entrance gate + flanking museum/auditorium pavilion + brass prayer wheels
 */
export function WarMemorialWorld({ profile }) {
  const cedarRef = useRef();
  const broadRef = useRef();
  const shrubRef = useRef();
  const flagRefs = useRef([]);

  const {
    terrainGeo,
    plaqueTexes,
    tricolorTex,
    friezeTex,
    plazaTex,
    bumpaGeo,
    plaques,
    regimentalFlags,
    cGeo,
    bGeo,
    sGeo,
    vegMat,
    cedars,
    broadleafs,
    shrubs,
  } = useMemo(() => {
    const segs = Math.min(profile.terrainSegments, 192);
    const geo = new THREE.PlaneGeometry(MEMORIAL_WORLD_SIZE, MEMORIAL_WORLD_SIZE, segs, segs);
    geo.rotateX(-Math.PI / 2);
    const pos = geo.attributes.position;
    const colors = new Float32Array(pos.count * 3);
    const cForest = new THREE.Color('#2b4a2c');
    const cGrass = new THREE.Color('#476435');
    const cRock = new THREE.Color('#666761');
    const cSnow = new THREE.Color('#d5dfe6');
    const out = new THREE.Color();

    for (let i = 0; i < pos.count; i++) {
      const x = pos.getX(i);
      const z = pos.getZ(i);
      const y = getMemorialHeight(x, z);
      pos.setY(i, y);

      const { slope } = getMemorialNormal(x, z, 2.2);
      const patch = fbm(x * 0.015 + 1.1, z * 0.015 - 2.2, 3) * 0.5 + 0.5;
      out.copy(cForest).lerp(cGrass, patch * 0.56);
      out.lerp(cRock, smoothstep(0.32, 0.56, slope) * 0.72);
      out.lerp(cSnow, clamp(smoothstep(106, 152, y + (patch - 0.5) * 18) * (1 - smoothstep(0.35, 0.64, slope)) * 0.84, 0, 0.8));

      colors[i * 3] = out.r;
      colors[i * 3 + 1] = out.g;
      colors[i * 3 + 2] = out.b;
    }
    geo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
    geo.computeVertexNormals();

    // ALL 32 individual black granite memorial plaque stelae arranged in a respectful U-shaped arc
    const plaqueList = [];
    for (let i = 0; i < 32; i++) {
      const t = i / 31;
      const angle = Math.PI * 0.14 + t * Math.PI * 0.72; // West -> North -> East semicircle facing chorten!
      const rx = 18.8;
      const rz = 16.5;
      const px = Math.cos(angle) * rx;
      const pz = -3.5 - Math.sin(angle) * rz;
      const yaw = Math.atan2(-px, -3.5 - pz);
      plaqueList.push({ x: px, z: pz, yaw, variant: i % 3 });
    }

    // 12 muted regimental flags symmetrically arranged flanking the Indian Tricolor
    const regPalette = ['#7b221d', '#1f456e', '#22593b', '#5e233e', '#b58826', '#2b3a4a'];
    const regList = [];
    for (let side of [-1, 1]) {
      for (let k = 0; k < 6; k++) {
        regList.push({
          x: side * (6.2 + k * 2.2),
          z: 13.8 - k * 0.5,
          h: 7.4 - k * 0.12,
          color: regPalette[k % regPalette.length],
        });
      }
    }

    const rng = createRng(55301);
    const cList = [];
    const bList = [];
    const sList = [];
    const cPal = [new THREE.Color('#224028'), new THREE.Color('#2b4d30')];
    const bPal = [new THREE.Color('#34542b'), new THREE.Color('#426232')];
    const sPal = [new THREE.Color('#355e2d'), new THREE.Color('#436c34')];
    let tries = 0;
    while (cList.length < 760 && tries < 8500) {
      tries++;
      const x = (rng() * 2 - 1) * 340;
      const z = (rng() * 2 - 1) * 340;
      if (Math.hypot(x, z) < 39) continue;
      const y = getMemorialHeight(x, z);
      if (y < 14 || y > 106) continue;
      const { slope } = getMemorialNormal(x, z, 2.0);
      if (slope > 0.44) continue;
      const s = 0.72 + rng() * 0.92;
      if (rng() > 0.35) {
        cList.push({ x, y: y - 0.5, z, sXZ: s, sY: s * (0.9 + rng() * 0.35), rotY: rng() * Math.PI * 2, color: cPal[cList.length % cPal.length].clone().multiplyScalar(0.86 + rng() * 0.26) });
      } else {
        bList.push({ x, y: y - 0.4, z, sXZ: s * 0.9, sY: s * 0.82, rotY: rng() * Math.PI * 2, color: bPal[bList.length % bPal.length].clone().multiplyScalar(0.86 + rng() * 0.26) });
      }
    }
    [-19, -15, -11, -7, 7, 11, 15, 19].forEach((sx, i) => {
      sList.push({ x: sx, y: PLAZA_Y + 0.25, z: 18.2, sXZ: 1.05, sY: 0.72, rotY: i * 0.9, color: sPal[i % sPal.length] });
    });

    return {
      terrainGeo: geo,
      plaqueTexes: [makePlaqueTex(0), makePlaqueTex(1), makePlaqueTex(2)],
      tricolorTex: makeTricolorTexture(),
      friezeTex: makeStupaFriezeTexture(),
      plazaTex: makePlazaStoneTex(512),
      bumpaGeo: createBumpaDomeGeo(),
      plaques: plaqueList,
      regimentalFlags: regList,
      cGeo: createCedarGeometry(),
      bGeo: createBroadleafGeometry(),
      sGeo: createShrubGeometry(),
      vegMat: new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.92 }),
      cedars: cList,
      broadleafs: bList,
      shrubs: sList,
    };
  }, [profile.terrainSegments]);

  useEffect(() => {
    const dummy = new THREE.Object3D();
    const fill = (mesh, list) => {
      if (!mesh || !list.length) return;
      list.forEach((item, i) => {
        dummy.position.set(item.x, item.y, item.z);
        dummy.rotation.set(0, item.rotY, 0);
        dummy.scale.set(item.sXZ, item.sY, item.sXZ);
        dummy.updateMatrix();
        mesh.setMatrixAt(i, dummy.matrix);
        mesh.setColorAt(i, item.color);
      });
      mesh.instanceMatrix.needsUpdate = true;
      if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
    };
    fill(cedarRef.current, cedars);
    fill(broadRef.current, broadleafs);
    fill(shrubRef.current, shrubs);
  }, [cedars, broadleafs, shrubs]);

  useFrame((state) => {
    const t = state.clock.elapsedTime;
    flagRefs.current.forEach((f, i) => {
      if (f) f.rotation.y = Math.sin(t * 2.1 + i * 0.85) * 0.16;
    });
  });

  useEffect(() => {
    return () => {
      terrainGeo.dispose();
      plaqueTexes.forEach((t) => t.dispose());
      tricolorTex.dispose();
      friezeTex.dispose();
      plazaTex.dispose();
      bumpaGeo.dispose();
      cGeo.dispose();
      bGeo.dispose();
      sGeo.dispose();
      vegMat.dispose();
    };
  }, [terrainGeo, plaqueTexes, tricolorTex, friezeTex, plazaTex, bumpaGeo, cGeo, bGeo, sGeo, vegMat]);

  return (
    <group name="tawang-war-memorial-world">
      <mesh geometry={terrainGeo} receiveShadow castShadow>
        <meshStandardMaterial vertexColors roughness={0.94} />
      </mesh>

      <group position={[0, PLAZA_Y, 0]}>
        {/* Stepped dressed-stone parikrama courtyard overlooking Tawang-Chu valley */}
        <mesh position={[0, -2.6, 1.0]} castShadow receiveShadow>
          <boxGeometry args={[56, 5.4, 50]} />
          <meshStandardMaterial color="#87857c" roughness={0.95} />
        </mesh>
        <mesh position={[0, 0.2, 1.0]} receiveShadow>
          <boxGeometry args={[53, 0.4, 47]} />
          <meshStandardMaterial map={plazaTex} roughness={0.91} />
        </mesh>

        {/* --- MONUMENTAL ~40 FT NAMGYAL CHORTEN STUPA --- */}
        <group name="namgyal-chorten-stupa" position={[0, 0.4, -3.5]}>
          {/* Stepped square lower plinth with projecting approach steps on all 4 sides */}
          <mesh position={[0, 0.68, 0]} castShadow receiveShadow>
            <boxGeometry args={[13.6, 1.36, 13.6]} />
            <meshStandardMaterial color="#ded9ce" roughness={0.86} />
          </mesh>
          <mesh position={[0, 1.98, 0]} castShadow receiveShadow>
            <boxGeometry args={[11.2, 1.32, 11.2]} />
            <meshStandardMaterial map={friezeTex} roughness={0.78} />
          </mesh>
          <mesh position={[0, 3.08, 0]} castShadow receiveShadow>
            <boxGeometry args={[9.4, 0.98, 9.4]} />
            <meshStandardMaterial color="#d4a334" roughness={0.74} />
          </mesh>
          <mesh position={[0, 3.88, 0]} castShadow receiveShadow>
            <boxGeometry args={[8.0, 0.72, 8.0]} />
            <meshStandardMaterial color="#efeae0" roughness={0.84} />
          </mesh>
          {/* Corner gilded accent caps on stepped terrace */}
          {[[-5.5, -5.5], [5.5, -5.5], [-5.5, 5.5], [5.5, 5.5]].map(([cx, cz], i) => (
            <mesh key={i} position={[cx, 2.75, cz]} castShadow>
              <coneGeometry args={[0.35, 0.85, 8]} />
              <meshStandardMaterial color="#dfa936" roughness={0.32} metalness={0.64} />
            </mesh>
          ))}

          {/* Sculpted white LatheGeometry bumpa dome with gilded lotus collar */}
          <mesh position={[0, 4.24, 0]} castShadow>
            <cylinderGeometry args={[3.5, 3.8, 0.34, 28]} />
            <meshStandardMaterial color="#d9a834" roughness={0.36} metalness={0.58} />
          </mesh>
          <mesh geometry={bumpaGeo} position={[0, 4.35, 0]} castShadow receiveShadow>
            <meshStandardMaterial color="#f2eee6" roughness={0.82} />
          </mesh>

          {/* Ornamental golden front shrine niche (khorlo) facing south courtyard */}
          <group position={[0, 6.75, 3.65]}>
            <mesh castShadow>
              <boxGeometry args={[1.85, 2.45, 0.5]} />
              <meshStandardMaterial color="#dfa936" roughness={0.34} metalness={0.6} />
            </mesh>
            <mesh position={[0, -0.08, 0.17]}>
              <boxGeometry args={[1.22, 1.8, 0.24]} />
              <meshStandardMaterial color="#5e1915" roughness={0.8} />
            </mesh>
            <mesh position={[0, -0.25, 0.32]}>
              <sphereGeometry args={[0.42, 14, 12]} />
              <meshStandardMaterial color="#e5ba48" roughness={0.28} metalness={0.68} />
            </mesh>
          </group>

          {/* Multicoloured harmika upper sanctuary & overhanging gilded cornice */}
          <mesh position={[0, 9.95, 0]} castShadow>
            <boxGeometry args={[2.55, 0.96, 2.55]} />
            <meshStandardMaterial map={friezeTex} roughness={0.72} />
          </mesh>
          <mesh position={[0, 10.58, 0]} castShadow>
            <boxGeometry args={[2.9, 0.28, 2.9]} />
            <meshStandardMaterial color="#e0b240" roughness={0.3} metalness={0.64} />
          </mesh>

          {/* Full 13-ring conical gilded spire & crescent/sun flame finial */}
          {Array.from({ length: 13 }, (_, ring) => (
            <mesh key={ring} position={[0, 10.85 + ring * 0.23, 0]} castShadow>
              <cylinderGeometry args={[0.96 - ring * 0.065, 1.02 - ring * 0.065, 0.18, 18]} />
              <meshStandardMaterial color="#dfb03e" roughness={0.28} metalness={0.68} />
            </mesh>
          ))}
          <mesh position={[0, 14.05, 0]} rotation={[0, 0, Math.PI]}>
            <torusGeometry args={[0.32, 0.07, 8, 16, Math.PI]} />
            <meshStandardMaterial color="#e9be4d" roughness={0.24} metalness={0.74} />
          </mesh>
          <mesh position={[0, 14.22, 0]}>
            <sphereGeometry args={[0.24, 12, 10]} />
            <meshStandardMaterial color="#e9be4d" roughness={0.24} metalness={0.74} />
          </mesh>
        </group>

        {/* --- ALL 32 INDIVIDUAL POLISHED BLACK GRANITE MEMORIAL PLAQUES --- */}
        <group name="thirty-two-granite-plaques">
          {plaques.map((p, i) => (
            <group key={i} position={[p.x, 0.4, p.z]} rotation={[0, p.yaw, 0]}>
              <mesh position={[0, 0.2, 0]} castShadow receiveShadow>
                <boxGeometry args={[1.45, 0.4, 0.56]} />
                <meshStandardMaterial color="#706e67" roughness={0.92} />
              </mesh>
              <mesh position={[0, 1.38, 0]} castShadow receiveShadow>
                <boxGeometry args={[1.28, 2.02, 0.24]} />
                <meshStandardMaterial color="#14171a" roughness={0.24} metalness={0.28} />
              </mesh>
              <mesh position={[0, 1.38, 0.13]}>
                <planeGeometry args={[1.18, 1.88]} />
                <meshStandardMaterial map={plaqueTexes[p.variant]} roughness={0.22} metalness={0.22} />
              </mesh>
            </group>
          ))}
        </group>

        {/* Flanking gleaming brass mani prayer-wheel rows */}
        {[-1, 1].map((side) => (
          <group key={side} position={[side * 11.4, 0.4, 5.2]}>
            <mesh position={[0, 0.95, 0]} castShadow>
              <boxGeometry args={[1.15, 1.9, 9.6]} />
              <meshStandardMaterial color="#731e19" roughness={0.8} />
            </mesh>
            {[-3.4, -1.7, 0, 1.7, 3.4].map((wz) => (
              <mesh key={wz} position={[-side * 0.6, 1.0, wz]} castShadow>
                <cylinderGeometry args={[0.25, 0.25, 0.88, 12]} />
                <meshStandardMaterial color="#e0b242" roughness={0.3} metalness={0.66} />
              </mesh>
            ))}
          </group>
        ))}

        {/* Flanking modest 1962 War Museum pavilion */}
        <group position={[19.5, 0.4, 6.2]} rotation={[0, -0.45, 0]}>
          <mesh position={[0, 1.95, 0]} castShadow receiveShadow>
            <boxGeometry args={[11.2, 3.9, 7.2]} />
            <meshStandardMaterial color="#e6e1d7" roughness={0.88} />
          </mesh>
          <mesh position={[0, 3.6, 0]}>
            <boxGeometry args={[11.4, 0.72, 7.4]} />
            <meshStandardMaterial map={friezeTex} roughness={0.78} />
          </mesh>
          <mesh position={[0, 4.3, 0]} castShadow>
            <boxGeometry args={[12.4, 0.55, 8.6]} />
            <meshStandardMaterial color="#2e3539" roughness={0.68} metalness={0.28} />
          </mesh>
        </group>

        {/* Traditional multicoloured southern arched entrance gateway with dragon-pillar finials */}
        <group position={[0, 0.4, 21.8]}>
          {[-4.4, 4.4].map((px) => (
            <group key={px} position={[px, 0, 0]}>
              <mesh position={[0, 2.75, 0]} castShadow>
                <boxGeometry args={[1.55, 5.5, 1.65]} />
                <meshStandardMaterial color="#ebe6dc" roughness={0.86} />
              </mesh>
              <mesh position={[0, 2.75, 0.86]}>
                <cylinderGeometry args={[0.24, 0.28, 4.4, 10]} />
                <meshStandardMaterial color="#8c231c" roughness={0.7} />
              </mesh>
              <mesh position={[0, 5.15, 0.86]}>
                <sphereGeometry args={[0.32, 10, 10]} />
                <meshStandardMaterial color="#e0b240" roughness={0.3} metalness={0.66} />
              </mesh>
            </group>
          ))}
          <mesh position={[0, 5.55, 0]} castShadow>
            <boxGeometry args={[11.0, 1.08, 2.0]} />
            <meshStandardMaterial map={friezeTex} roughness={0.74} />
          </mesh>
          <mesh position={[0, 6.32, 0]} castShadow>
            <boxGeometry args={[12.0, 0.52, 2.6]} />
            <meshStandardMaterial color="#d4a436" roughness={0.38} metalness={0.5} />
          </mesh>
        </group>

        {/* Central Indian National Flag + 12 symmetric regimental pennants */}
        <group position={[0, 0.4, 10.6]}>
          <mesh position={[0, 5.6, 0]} castShadow>
            <cylinderGeometry args={[0.07, 0.12, 11.2, 8]} />
            <meshStandardMaterial color="#dcdad4" roughness={0.42} metalness={0.55} />
          </mesh>
          <group ref={(el) => { flagRefs.current[0] = el; }} position={[0.07, 10.35, 0]}>
            <mesh position={[1.3, 0, 0]} castShadow>
              <planeGeometry args={[2.5, 1.6]} />
              <meshStandardMaterial map={tricolorTex} roughness={0.86} side={THREE.DoubleSide} />
            </mesh>
          </group>
        </group>
        {regimentalFlags.map((fp, idx) => (
          <group key={idx} position={[fp.x, 0.4, fp.z]}>
            <mesh position={[0, fp.h / 2, 0]} castShadow>
              <cylinderGeometry args={[0.05, 0.08, fp.h, 7]} />
              <meshStandardMaterial color="#cfcdc6" roughness={0.48} metalness={0.48} />
            </mesh>
            <group ref={(el) => { flagRefs.current[idx + 1] = el; }} position={[0.05, fp.h - 0.65, 0]}>
              <mesh position={[0.68, 0, 0]} castShadow>
                <planeGeometry args={[1.3, 0.84]} />
                <meshStandardMaterial color={fp.color} roughness={0.88} side={THREE.DoubleSide} />
              </mesh>
            </group>
          </group>
        ))}
      </group>

      <instancedMesh ref={cedarRef} args={[cGeo, vegMat, cedars.length]} castShadow receiveShadow frustumCulled={false} />
      <instancedMesh ref={broadRef} args={[bGeo, vegMat, broadleafs.length]} castShadow receiveShadow frustumCulled={false} />
      <instancedMesh ref={shrubRef} args={[sGeo, vegMat, shrubs.length]} receiveShadow />
    </group>
  );
}
