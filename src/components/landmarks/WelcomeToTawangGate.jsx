import React, { useEffect, useMemo } from 'react';
import * as THREE from 'three';
import { getRoadCenterX, getRoadElevation, getRoadYaw, WELCOME_GATE_Z } from '../../world/tawangGeography';

function createWelcomeSignTexture() {
  const canvas = document.createElement('canvas');
  canvas.width = 1024;
  canvas.height = 220;
  const ctx = canvas.getContext('2d');

  // Deep royal Tibetan crimson signboard base
  ctx.fillStyle = '#6c1614';
  ctx.fillRect(0, 0, 1024, 220);

  // Ornamental inner border stripes (gold, green, white)
  ctx.strokeStyle = '#e2b644';
  ctx.lineWidth = 12;
  ctx.strokeRect(12, 12, 1000, 196);
  ctx.strokeStyle = '#2b7347';
  ctx.lineWidth = 6;
  ctx.strokeRect(26, 26, 972, 168);
  ctx.strokeStyle = '#f2efe6';
  ctx.lineWidth = 3;
  ctx.strokeRect(36, 36, 952, 148);

  // Subtle decorative lotus corner medallions
  [[72, 110], [952, 110]].forEach(([cx, cy]) => {
    ctx.beginPath();
    ctx.arc(cx, cy, 34, 0, Math.PI * 2);
    ctx.fillStyle = '#d8a632';
    ctx.fill();
    ctx.beginPath();
    ctx.arc(cx, cy, 22, 0, Math.PI * 2);
    ctx.fillStyle = '#1e4b7a';
    ctx.fill();
    ctx.beginPath();
    ctx.arc(cx, cy, 10, 0, Math.PI * 2);
    ctx.fillStyle = '#f2efe6';
    ctx.fill();
  });

  // Prominent crisp gold-white inscription
  ctx.fillStyle = '#f8df89';
  ctx.font = 'bold 58px Georgia, serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.shadowColor = 'rgba(0,0,0,0.65)';
  ctx.shadowBlur = 8;
  ctx.fillText('WELCOME TO TAWANG', 512, 98);

  ctx.fillStyle = '#e9f0ea';
  ctx.font = '500 22px sans-serif';
  ctx.shadowBlur = 4;
  ctx.fillText('ARUNACHAL PRADESH  ·  EASTERN HIMALAYA', 512, 154);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  tex.needsUpdate = true;
  return tex;
}

function createPaintedFriezeTexture() {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 96;
  const ctx = canvas.getContext('2d');

  // Traditional Tibetan multi-band ornamental beam paint
  const bands = [
    { y: 0, h: 16, col: '#e2b644' },
    { y: 16, h: 20, col: '#1f4f7f' },
    { y: 36, h: 24, col: '#2b7347' },
    { y: 60, h: 20, col: '#a82924' },
    { y: 80, h: 16, col: '#f2efe6' },
  ];
  bands.forEach((b) => {
    ctx.fillStyle = b.col;
    ctx.fillRect(0, b.y, 512, b.h);
  });

  // Repeating lotus & endless-knot dot motif across green/red bands
  for (let x = 16; x < 512; x += 32) {
    ctx.beginPath();
    ctx.arc(x, 48, 7, 0, Math.PI * 2);
    ctx.fillStyle = '#f1d36b';
    ctx.fill();
    ctx.beginPath();
    ctx.arc(x, 48, 3, 0, Math.PI * 2);
    ctx.fillStyle = '#a82924';
    ctx.fill();
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.repeat.set(3, 1);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

function createPillarMotifTexture() {
  const canvas = document.createElement('canvas');
  canvas.width = 128;
  canvas.height = 512;
  const ctx = canvas.getContext('2d');

  ctx.fillStyle = '#7e1e1a';
  ctx.fillRect(0, 0, 128, 512);

  // Ornamental gold, green, white, and blue collar rings
  const rings = [
    [28, '#e2b644'], [46, '#2b7347'], [62, '#f2efe6'],
    [220, '#e2b644'], [246, '#1f4f7f'], [272, '#e2b644'],
    [420, '#2b7347'], [440, '#e2b644'], [462, '#f2efe6'],
  ];
  rings.forEach(([y, col]) => {
    ctx.fillStyle = col;
    ctx.fillRect(0, y, 128, 16);
  });

  // Vertical golden trim panel
  ctx.strokeStyle = '#e5bd52';
  ctx.lineWidth = 4;
  ctx.strokeRect(22, 84, 84, 316);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

/**
 * Scene 02 Landmark: Authentic roadside "WELCOME TO TAWANG" Gateway arch
 * spanning directly across the winding mountain highway (inspired by the
 * Tawang welcome gate & Sela district gateway).
 *
 * Distinct from the monastery's Kakaling (which is a hut-shaped stone portal
 * located at the northern approach ridge of Tawang Monastery).
 */
export function WelcomeToTawangGate() {
  const posX = getRoadCenterX(WELCOME_GATE_Z);
  const posY = getRoadElevation(WELCOME_GATE_Z);
  const yaw = getRoadYaw(WELCOME_GATE_Z);

  const { signTex, friezeTex, pillarTex } = useMemo(
    () => ({
      signTex: createWelcomeSignTexture(),
      friezeTex: createPaintedFriezeTexture(),
      pillarTex: createPillarMotifTexture(),
    }),
    []
  );

  useEffect(() => {
    return () => {
      signTex.dispose();
      friezeTex.dispose();
      pillarTex.dispose();
    };
  }, [signTex, friezeTex, pillarTex]);

  const goldMat = <meshStandardMaterial color="#e0b543" roughness={0.28} metalness={0.82} />;
  const whiteMat = <meshStandardMaterial color="#ece8df" roughness={0.88} />;
  const redMat = <meshStandardMaterial color="#7b1e1a" roughness={0.78} />;
  const greenMat = <meshStandardMaterial color="#256841" roughness={0.78} />;
  const roofGoldMat = <meshStandardMaterial color="#cfa032" roughness={0.38} metalness={0.62} />;

  return (
    <group
      name="welcome-to-tawang-gate"
      position={[posX, posY, WELCOME_GATE_Z]}
      rotation={[0, yaw, 0]}
    >
      {/* Left & Right ornate roadside structural pillars spanning across both lanes */}
      {[-8.4, 8.4].map((px) => (
        <group key={px} position={[px, 0, 0]}>
          {/* Dressed whitewashed masonry plinth */}
          <mesh position={[0, 1.15, 0]} castShadow receiveShadow>
            <boxGeometry args={[3.4, 2.3, 3.4]} />
            {whiteMat}
          </mesh>
          <mesh position={[0, 2.42, 0]} castShadow>
            <boxGeometry args={[3.6, 0.36, 3.6]} />
            {redMat}
          </mesh>

          {/* Main painted deep-red structural column pier */}
          <mesh position={[0, 6.2, 0]} castShadow receiveShadow>
            <boxGeometry args={[2.1, 7.6, 2.1]} />
            <meshStandardMaterial map={pillarTex} roughness={0.72} />
          </mesh>

          {/* Decorative twin front/rear round timber side columns */}
          {[-1.15, 1.15].map((dz) => (
            <mesh key={dz} position={[0, 6.2, dz]} castShadow>
              <cylinderGeometry args={[0.28, 0.34, 7.4, 10]} />
              {redMat}
            </mesh>
          ))}

          {/* Green & gold stepped bracket capital */}
          <mesh position={[0, 10.1, 0]} castShadow>
            <boxGeometry args={[3.2, 0.72, 3.2]} />
            {greenMat}
          </mesh>
          <mesh position={[0, 10.65, 0]} castShadow>
            <boxGeometry args={[3.7, 0.42, 3.7]} />
            {goldMat}
          </mesh>

          {/* Side projecting lower eaves wing */}
          <mesh position={[px > 0 ? 1.85 : -1.85, 11.1, 0]} rotation={[0, 0, px > 0 ? -0.18 : 0.18]} castShadow>
            <boxGeometry args={[2.8, 0.48, 4.6]} />
            {roofGoldMat}
          </mesh>

          {/* Side fluttering vertical prayer-flag poles framing the pass */}
          <group position={[px > 0 ? 3.8 : -3.8, 0, 1.8]}>
            <mesh position={[0, 5.2, 0]} castShadow>
              <cylinderGeometry args={[0.07, 0.12, 10.4, 7]} />
              <meshStandardMaterial color="#3c2b21" roughness={0.9} />
            </mesh>
            <mesh position={[0.65, 6.8, 0]}>
              <boxGeometry args={[1.2, 5.6, 0.05]} />
              <meshStandardMaterial
                color={px > 0 ? '#d8a62c' : '#2b619e'}
                roughness={0.92}
                side={THREE.DoubleSide}
              />
            </mesh>
          </group>
        </group>
      ))}

      {/* Lower rich multi-band painted lintel beam spanning across highway */}
      <mesh position={[0, 9.75, 0]} castShadow receiveShadow>
        <boxGeometry args={[19.2, 1.65, 2.55]} />
        <meshStandardMaterial map={friezeTex} roughness={0.72} />
      </mesh>

      {/* Main white & crimson framed WELCOME TO TAWANG signboard box */}
      <mesh position={[0, 11.45, 0]} castShadow receiveShadow>
        <boxGeometry args={[18.8, 2.55, 2.85]} />
        {whiteMat}
      </mesh>
      {/* South-facing inscription (visible as visitor approaches heading north) */}
      <mesh position={[0, 11.45, 1.46]}>
        <planeGeometry args={[15.8, 2.15]} />
        <meshStandardMaterial map={signTex} roughness={0.55} />
      </mesh>
      {/* North-facing inscription (visible looking back after passing through) */}
      <mesh position={[0, 11.45, -1.46]} rotation={[0, Math.PI, 0]}>
        <planeGeometry args={[15.8, 2.15]} />
        <meshStandardMaterial map={signTex} roughness={0.55} />
      </mesh>

      {/* Decorative green & red bracket frieze directly beneath roof */}
      <mesh position={[0, 12.95, 0]} castShadow>
        <boxGeometry args={[20.6, 0.82, 3.6]} />
        <meshStandardMaterial map={friezeTex} roughness={0.72} />
      </mesh>

      {/* Broad golden-yellow traditional Tibetan lower pitched roof tier */}
      <mesh position={[0, 13.9, 0]} castShadow receiveShadow>
        <boxGeometry args={[23.2, 0.95, 6.2]} />
        {roofGoldMat}
      </mesh>
      {/* Upturned decorative eave wings on left & right */}
      {[-11.8, 11.8].map((ex) => (
        <mesh
          key={ex}
          position={[ex, 14.32, 0]}
          rotation={[0, 0, ex > 0 ? 0.34 : -0.34]}
          castShadow
        >
          <boxGeometry args={[2.2, 0.42, 6.4]} />
          {goldMat}
        </mesh>
      ))}

      {/* Upper central sanctuary pavilion tier */}
      <mesh position={[0, 15.15, 0]} castShadow receiveShadow>
        <boxGeometry args={[10.8, 1.7, 3.6]} />
        {redMat}
      </mesh>
      <mesh position={[0, 15.15, 1.84]}>
        <planeGeometry args={[7.8, 1.05]} />
        <meshStandardMaterial map={friezeTex} roughness={0.65} />
      </mesh>
      <mesh position={[0, 15.15, -1.84]} rotation={[0, Math.PI, 0]}>
        <planeGeometry args={[7.8, 1.05]} />
        <meshStandardMaterial map={friezeTex} roughness={0.65} />
      </mesh>

      {/* Upper golden hipped crown roof */}
      <mesh position={[0, 16.45, 0]} castShadow receiveShadow>
        <boxGeometry args={[13.2, 0.9, 5.2]} />
        {roofGoldMat}
      </mesh>
      <mesh position={[0, 17.2, 0]} castShadow>
        <boxGeometry args={[8.4, 0.72, 2.2]} />
        {goldMat}
      </mesh>

      {/* Central ornamental gilded Dharmachakra emblem & twin roof finials */}
      <group position={[0, 18.4, 0]}>
        <mesh castShadow>
          <torusGeometry args={[0.78, 0.11, 10, 24]} />
          {goldMat}
        </mesh>
        {[0, 1, 2, 3].map((i) => (
          <mesh key={i} rotation={[0, 0, (i * Math.PI) / 4]}>
            <boxGeometry args={[0.08, 1.48, 0.08]} />
            {goldMat}
          </mesh>
        ))}
      </group>
      {[-4.2, 4.2, -10.8, 10.8].map((fx, i) => (
        <mesh key={i} position={[fx, fx === -4.2 || fx === 4.2 ? 17.9 : 14.9, 0]} castShadow>
          <coneGeometry args={[0.26, 0.95, 10]} />
          {goldMat}
        </mesh>
      ))}
    </group>
  );
}
