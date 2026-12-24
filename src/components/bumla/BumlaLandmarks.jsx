import React, { useEffect, useMemo, useRef } from 'react';
import * as THREE from 'three';
import { useFrame } from '@react-three/fiber';
import { createRng } from '../../utils/math';
import { fbm } from '../../utils/noise';
import { getBumlaHeight, PASS_LEVEL_Y } from './bumlaGeography';

const FLAG_COLORS = ['#25579b', '#ece8df', '#b42e27', '#266f45', '#dfb02e'];
const PAINTED_ROCK_COLORS = ['#c43628', '#e3b22f', '#256fa8', '#2a7846', '#e6e1d4', '#d46b28', '#d9a429'];

function makeWeatheredPlasterTex(size = 256) {
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  const img = ctx.createImageData(size, size);
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const n = fbm((x / size) * 8 + 1.1, (y / size) * 8 - 2.2, 3) * 0.5 + 0.5;
      const damp = Math.pow(Math.max(0, y / size - 0.72) * 3.6, 1.5) * 36;
      const v = Math.round(Math.max(125, Math.min(242, 224 + (n - 0.5) * 26 - damp)));
      const p = (y * size + x) * 4;
      img.data[p] = v + 2;
      img.data[p + 1] = v;
      img.data[p + 2] = v - 5;
      img.data[p + 3] = 255;
    }
  }
  ctx.putImageData(img, 0, 0);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

function makeCorrugatedBump(size = 128) {
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  for (let x = 0; x < size; x++) {
    const val = Math.round(128 + Math.sin((x / size) * Math.PI * 26) * 95);
    ctx.fillStyle = `rgb(${val},${val},${val})`;
    ctx.fillRect(x, 0, 1, size);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(4, 2);
  tex.needsUpdate = true;
  return tex;
}

function makeBlackMarkerTexture() {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 384;
  const ctx = canvas.getContext('2d');

  // Polished dark-black granite stone background with subtle mineral flecks
  ctx.fillStyle = '#141619';
  ctx.fillRect(0, 0, 512, 384);
  for (let i = 0; i < 480; i++) {
    const x = (i * 173) % 512;
    const y = (i * 251) % 384;
    const lum = 28 + (i % 24);
    ctx.fillStyle = `rgba(${lum},${lum + 2},${lum + 4},0.35)`;
    ctx.fillRect(x, y, 2, 2);
  }

  // Crisp engraved border
  ctx.strokeStyle = '#d8d4c8';
  ctx.lineWidth = 10;
  ctx.strokeRect(20, 20, 472, 344);

  // Authentic inscription: BUM LA / 15200 FT
  ctx.fillStyle = '#f2ede0';
  ctx.font = 'bold 92px Georgia, serif';
  ctx.textAlign = 'center';
  ctx.fillText('BUM LA', 256, 178);

  ctx.fillStyle = '#e6c260';
  ctx.font = 'bold 64px sans-serif';
  ctx.fillText('15200 FT', 256, 278);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  tex.needsUpdate = true;
  return tex;
}

function createSculptedRockGeo(seed = 1) {
  const geo = new THREE.DodecahedronGeometry(1, 2);
  const pos = geo.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const y = pos.getY(i);
    const z = pos.getZ(i);
    const f = 0.78 + (fbm(x * 2.2 + seed, y * 2.4 - z * 1.9, 3) * 0.5 + 0.5) * 0.42;
    pos.setXYZ(i, x * f, y * f * 0.68, z * f);
  }
  geo.computeVertexNormals();
  return geo;
}

function BumlaBuilding({ pos, size, rotY = 0, roofColor, wallTex, roofBump, hasVeranda = false }) {
  const [w, h, d] = size;
  const winCount = Math.max(2, Math.floor(w / 4.2));

  return (
    <group position={pos} rotation={[0, rotY, 0]}>
      {/* Grounded rough stone foundation plinth */}
      <mesh position={[0, -0.4, 0]} castShadow receiveShadow>
        <boxGeometry args={[w + 0.8, 2.2, d + 0.8]} />
        <meshStandardMaterial color="#585751" roughness={0.96} />
      </mesh>
      {/* Weathered whitewashed building body */}
      <mesh position={[0, 0.7 + h / 2, 0]} castShadow receiveShadow>
        <boxGeometry args={[w, h, d]} />
        <meshStandardMaterial map={wallTex} color="#ebe7dc" roughness={0.89} />
      </mesh>
      {/* Subtle dark damp plinth trim band */}
      <mesh position={[0, 1.0, 0]}>
        <boxGeometry args={[w + 0.14, 0.65, d + 0.14]} />
        <meshStandardMaterial color="#4b4c4a" roughness={0.92} />
      </mesh>

      {/* Recessed front multi-pane windows & timber door */}
      {Array.from({ length: winCount }, (_, i) => {
        const wx = -w * 0.34 + (winCount === 1 ? 0 : (i / (winCount - 1)) * w * 0.68);
        return (
          <React.Fragment key={i}>
            <mesh position={[wx, 0.7 + h * 0.56, d / 2 + 0.05]}>
              <boxGeometry args={[1.45, 1.32, 0.14]} />
              <meshStandardMaterial color="#2b2622" roughness={0.78} />
            </mesh>
            <mesh position={[wx, 0.7 + h * 0.56, d / 2 + 0.1]}>
              <boxGeometry args={[1.1, 0.98, 0.08]} />
              <meshStandardMaterial color="#1d2c36" roughness={0.22} metalness={0.5} />
            </mesh>
            <mesh position={[wx, 0.7 + h * 0.56, d / 2 + 0.15]}>
              <boxGeometry args={[0.08, 1.0, 0.05]} />
              <meshStandardMaterial color="#dcd8cd" roughness={0.8} />
            </mesh>
          </React.Fragment>
        );
      })}
      {/* Recessed heavy paneled doorway */}
      <mesh position={[hasVeranda ? 0 : -w * 0.18, 0.7 + 1.15, d / 2 + 0.06]}>
        <boxGeometry args={[1.38, 2.3, 0.14]} />
        <meshStandardMaterial color="#3c2a1e" roughness={0.84} />
      </mesh>

      {/* Optional front timber awning / sheltered porch on main red-roofed building */}
      {hasVeranda && (
        <group position={[0, 0.7, d / 2 + 1.1]}>
          {[-w * 0.28, 0, w * 0.28].map((px) => (
            <mesh key={px} position={[px, 1.35, 0.85]} castShadow>
              <cylinderGeometry args={[0.1, 0.12, 2.7, 8]} />
              <meshStandardMaterial color="#382c24" roughness={0.84} />
            </mesh>
          ))}
          <mesh position={[0, 2.8, 0]} rotation={[0.16, 0, 0]} castShadow>
            <boxGeometry args={[w * 0.72, 0.16, 2.5]} />
            <meshStandardMaterial color={roofColor} bumpMap={roofBump} bumpScale={0.07} roughness={0.52} metalness={0.42} />
          </mesh>
        </group>
      )}

      {/* Sloping corrugated metal gable roof with overhanging eaves & ridge cap */}
      <mesh position={[0, 0.7 + h + 0.92, -d * 0.28]} rotation={[0.32, 0, 0]} castShadow receiveShadow>
        <boxGeometry args={[w + 1.8, 0.18, d * 0.68]} />
        <meshStandardMaterial color={roofColor} bumpMap={roofBump} bumpScale={0.09} roughness={0.52} metalness={0.44} />
      </mesh>
      <mesh position={[0, 0.7 + h + 0.92, d * 0.28]} rotation={[-0.32, 0, 0]} castShadow receiveShadow>
        <boxGeometry args={[w + 1.8, 0.18, d * 0.68]} />
        <meshStandardMaterial color={roofColor} bumpMap={roofBump} bumpScale={0.09} roughness={0.52} metalness={0.44} />
      </mesh>
      <mesh position={[0, 0.7 + h + 1.68, 0]} castShadow>
        <boxGeometry args={[w + 1.85, 0.24, 0.42]} />
        <meshStandardMaterial color={roofColor} roughness={0.46} metalness={0.5} />
      </mesh>
    </group>
  );
}

/**
 * Rebuilt authentic Bumla Pass landmark complex (NO fictional red-and-white border arch!):
 *  - Main whitewashed high-altitude building with sloping RED corrugated metal roof
 *  - Adjoining whitewashed flanking buildings with GREEN corrugated metal roofs
 *  - Foreground cluster of vivid weathered COLOURFUL PAINTED ROCKS
 *  - Iconic BLACK STONE MARKER reading "BUM LA / 15200 FT"
 *  - Tall multicoloured prayer-flag pole (darchog) + sweeping wind-whipped lungta lines
 *  - Natural scattered dark frost-cracked scree boulders
 */
function makePaintedRockTexture(baseHex, seed = 1) {
  const size = 128;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  ctx.fillStyle = baseHex;
  ctx.fillRect(0, 0, size, size);
  const img = ctx.getImageData(0, 0, size, size);
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      // Natural weathered paint flaking back into dark rocky slate
      const n = fbm((x / size) * 9 + seed * 1.7, (y / size) * 9 - seed, 3) * 0.5 + 0.5;
      const chip = n > 0.66 ? 1 : 0;
      const p = (y * size + x) * 4;
      if (chip) {
        img.data[p] = 74;
        img.data[p + 1] = 72;
        img.data[p + 2] = 68;
      } else {
        const shade = 0.8 + n * 0.3;
        img.data[p] = Math.round(Math.min(255, img.data[p] * shade));
        img.data[p + 1] = Math.round(Math.min(255, img.data[p + 1] * shade));
        img.data[p + 2] = Math.round(Math.min(255, img.data[p + 2] * shade));
      }
    }
  }
  ctx.putImageData(img, 0, 0);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

export function BumlaLandmarks() {
  const timeRef = useRef({ value: 0 });
  const flagsRef = useRef();
  const rockGeo = useMemo(() => createSculptedRockGeo(7.1), []);
  const paintedRockGeo = useMemo(() => createSculptedRockGeo(13.4), []);
  const paintedRockTexes = useMemo(
    () => PAINTED_ROCK_COLORS.map((hex, i) => makePaintedRockTexture(hex, i + 1)),
    []
  );

  const { wallTex, roofBump, markerTex, paintedRocks, screeRocks, spans, cordGeos, flagGeo, totalFlags } = useMemo(() => {
    const rng = createRng(41109);

    // Vivid weathered painted rocks arranged naturally in the rocky foreground beside the black marker
    const pRocks = [];
    for (let i = 0; i < 32; i++) {
      const rx = -14.5 + rng() * 29.0;
      const rz = -1.5 + rng() * 14.5;
      // Leave narrow clear walk path straight in front of marker stone
      if (Math.abs(rx + 2.2) < 2.2 && rz > 4.0 && rz < 9.5) continue;
      pRocks.push({
        x: rx,
        y: PASS_LEVEL_Y + 0.12 + rng() * 0.18,
        z: rz,
        sx: 0.55 + rng() * 0.72,
        sy: 0.42 + rng() * 0.55,
        sz: 0.5 + rng() * 0.68,
        rotY: rng() * Math.PI * 2,
        color: PAINTED_ROCK_COLORS[i % PAINTED_ROCK_COLORS.length],
      });
    }

    // Natural unpainted dark slate boulders scattered across pass flanks
    const sRocks = [];
    for (let i = 0; i < 38; i++) {
      const side = i % 2 === 0 ? 1 : -1;
      const bx = side * (17 + rng() * 68);
      const bz = -48 + rng() * 135;
      const by = getBumlaHeight(bx, bz);
      sRocks.push({ x: bx, y: by - 0.3, z: bz, s: 1.2 + rng() * 2.8, rotY: rng() * Math.PI });
    }

    // Prayer flag spans radiating from the tall central multicoloured pole (x = 9.5, z = 1.5)
    const poleTop = new THREE.Vector3(9.5, PASS_LEVEL_Y + 12.2, 1.5);
    const sp = [
      { a: poleTop, b: new THREE.Vector3(-12, PASS_LEVEL_Y + 4.8, -4.5), sag: 2.1, count: 24 },
      { a: poleTop, b: new THREE.Vector3(-6, PASS_LEVEL_Y + 4.6, 13.0), sag: 1.8, count: 20 },
      { a: poleTop, b: new THREE.Vector3(21, PASS_LEVEL_Y + 5.0, -5.0), sag: 1.7, count: 18 },
      { a: poleTop, b: new THREE.Vector3(19, PASS_LEVEL_Y + 4.4, 14.0), sag: 1.9, count: 18 },
    ];

    const fGeo = new THREE.PlaneGeometry(0.7, 0.9, 2, 2);
    fGeo.translate(0, -0.45, 0);
    const cGeos = sp.map((s) => {
      const pts = [];
      for (let i = 0; i <= 14; i++) {
        const t = i / 14;
        const p = new THREE.Vector3().lerpVectors(s.a, s.b, t);
        p.y -= Math.sin(t * Math.PI) * s.sag;
        pts.push(p);
      }
      return new THREE.BufferGeometry().setFromPoints(pts);
    });

    return {
      wallTex: makeWeatheredPlasterTex(256),
      roofBump: makeCorrugatedBump(128),
      markerTex: makeBlackMarkerTexture(),
      paintedRocks: pRocks,
      screeRocks: sRocks,
      spans: sp,
      cordGeos: cGeos,
      flagGeo: fGeo,
      totalFlags: sp.reduce((a, s) => a + s.count, 0),
    };
  }, []);

  const flagMat = useMemo(() => {
    const m = new THREE.MeshStandardMaterial({ roughness: 0.9, side: THREE.DoubleSide });
    m.onBeforeCompile = (shader) => {
      shader.uniforms.uWindTime = timeRef.current;
      shader.vertexShader = shader.vertexShader
        .replace('#include <common>', '#include <common>\nuniform float uWindTime;')
        .replace(
          '#include <begin_vertex>',
          `#include <begin_vertex>
           #ifdef USE_INSTANCING
             vec3 ip = vec3(instanceMatrix[3][0], instanceMatrix[3][1], instanceMatrix[3][2]);
             float f = clamp(-position.y / 0.9, 0.0, 1.0);
             transformed.z += sin(uWindTime * 8.4 + ip.x * 0.75 + ip.z * 0.5) * 0.34 * f;
             transformed.x += cos(uWindTime * 5.8 + ip.z * 0.6) * 0.09 * f;
           #endif`
        );
    };
    m.customProgramCacheKey = () => 'bumla-prayer-flags-v2';
    return m;
  }, []);

  useEffect(() => {
    if (!flagsRef.current) return;
    const dummy = new THREE.Object3D();
    const col = new THREE.Color();
    let idx = 0;
    spans.forEach((s) => {
      const dir = new THREE.Vector3().subVectors(s.b, s.a);
      const yaw = Math.atan2(dir.x, dir.z) + Math.PI / 2;
      for (let i = 1; i <= s.count; i++) {
        const t = i / (s.count + 1);
        const p = new THREE.Vector3().lerpVectors(s.a, s.b, t);
        p.y -= Math.sin(t * Math.PI) * s.sag;
        dummy.position.copy(p);
        dummy.rotation.set(0, yaw, 0);
        dummy.scale.set(1, 1, 1);
        dummy.updateMatrix();
        flagsRef.current.setMatrixAt(idx, dummy.matrix);
        col.set(FLAG_COLORS[(i - 1) % FLAG_COLORS.length]);
        flagsRef.current.setColorAt(idx, col);
        idx++;
      }
    });
    flagsRef.current.instanceMatrix.needsUpdate = true;
    if (flagsRef.current.instanceColor) flagsRef.current.instanceColor.needsUpdate = true;
  }, [spans]);

  useFrame((_, delta) => {
    timeRef.current.value += Math.min(delta, 0.05);
  });

  useEffect(() => {
    return () => {
      rockGeo.dispose();
      paintedRockGeo.dispose();
      wallTex.dispose();
      roofBump.dispose();
      markerTex.dispose();
      flagGeo.dispose();
      cordGeos.forEach((g) => g.dispose());
      paintedRockTexes.forEach((t) => t.dispose());
      flagMat.dispose();
    };
  }, [rockGeo, paintedRockGeo, wallTex, roofBump, markerTex, flagGeo, cordGeos, paintedRockTexes, flagMat]);

  return (
    <group name="bumla-real-landmarks">
      {/* Rough compacted stone-and-gravel rocky terrace apron */}
      <mesh position={[0, PASS_LEVEL_Y + 0.04, -5]} receiveShadow>
        <boxGeometry args={[48, 0.35, 42]} />
        <meshStandardMaterial color="#5b5952" roughness={0.97} />
      </mesh>

      {/* 1. Main WHITE building with sloping RED corrugated metal roof */}
      <BumlaBuilding
        pos={[0, PASS_LEVEL_Y, -14.5]}
        size={[17.2, 4.4, 8.6]}
        roofColor="#a32b24"
        wallTex={wallTex}
        roofBump={roofBump}
        hasVeranda
      />

      {/* 2. Adjoining WHITE flanking buildings with sloping GREEN corrugated metal roofs */}
      <BumlaBuilding
        pos={[-15.2, PASS_LEVEL_Y, -11.5]}
        size={[10.5, 3.6, 7.2]}
        rotY={0.18}
        roofColor="#266341"
        wallTex={wallTex}
        roofBump={roofBump}
      />
      <BumlaBuilding
        pos={[15.4, PASS_LEVEL_Y, -11.8]}
        size={[10.8, 3.5, 7.2]}
        rotY={-0.16}
        roofColor="#266341"
        wallTex={wallTex}
        roofBump={roofBump}
      />

      {/* 3. Iconic BLACK STONE MARKER reading "BUM LA / 15200 FT" */}
      <group name="bumla-black-stone-marker" position={[-2.2, PASS_LEVEL_Y, 4.2]}>
        {/* Stepped concrete & stone plinth */}
        <mesh position={[0, 0.35, 0]} castShadow receiveShadow>
          <boxGeometry args={[4.4, 0.7, 2.1]} />
          <meshStandardMaterial color="#75736c" roughness={0.94} />
        </mesh>
        <mesh position={[0, 0.85, 0]} castShadow>
          <boxGeometry args={[3.9, 0.35, 1.65]} />
          <meshStandardMaterial color="#505256" roughness={0.86} />
        </mesh>
        {/* Polished dark black granite upright slab */}
        <mesh position={[0, 2.35, 0]} castShadow receiveShadow>
          <boxGeometry args={[3.45, 2.75, 0.42]} />
          <meshStandardMaterial color="#181a1e" roughness={0.28} metalness={0.22} />
        </mesh>
        {/* Crisp engraved front plaque face */}
        <mesh position={[0, 2.35, 0.22]}>
          <planeGeometry args={[3.22, 2.48]} />
          <meshStandardMaterial map={markerTex} roughness={0.26} metalness={0.18} />
        </mesh>
      </group>

      {/* 4. Tall multicoloured vertical prayer-flag pole (darchog) */}
      <group name="bumla-tall-prayer-pole" position={[9.5, PASS_LEVEL_Y, 1.5]}>
        <mesh position={[0, 0.4, 0]} castShadow>
          <cylinderGeometry args={[0.9, 1.15, 0.8, 10]} />
          <meshStandardMaterial color="#68665f" roughness={0.94} />
        </mesh>
        <mesh position={[0, 6.4, 0]} castShadow>
          <cylinderGeometry args={[0.09, 0.16, 12.8, 10]} />
          <meshStandardMaterial color="#3c3026" roughness={0.86} />
        </mesh>
        <mesh position={[0, 13.0, 0]}>
          <coneGeometry args={[0.2, 0.65, 8]} />
          <meshStandardMaterial color="#dfb03e" roughness={0.32} metalness={0.62} />
        </mesh>
        {/* Multicoloured stacked banner cloth wrapped down the tall pole */}
        {FLAG_COLORS.map((c, idx) => (
          <mesh key={idx} position={[0.78, 10.6 - idx * 1.48, 0]}>
            <boxGeometry args={[1.45, 1.38, 0.05]} />
            <meshStandardMaterial color={c} roughness={0.9} side={THREE.DoubleSide} />
          </mesh>
        ))}
      </group>

      {/* 5. Colourful weathered hand-painted foreground rocks */}
      {paintedRocks.map((r, i) => (
        <mesh
          key={i}
          geometry={paintedRockGeo}
          position={[r.x, r.y, r.z]}
          rotation={[0.08, r.rotY, 0.06]}
          scale={[r.sx, r.sy, r.sz]}
          castShadow
          receiveShadow
        >
          <meshStandardMaterial
            map={paintedRockTexes[i % paintedRockTexes.length]}
            roughness={0.86}
            metalness={0.02}
          />
        </mesh>
      ))}

      {/* Frost-cracked natural dark boulders across surrounding slopes */}
      {screeRocks.map((r, i) => (
        <mesh
          key={i}
          geometry={rockGeo}
          position={[r.x, r.y, r.z]}
          rotation={[0.1, r.rotY, 0.12]}
          scale={[r.s, r.s * 0.72, r.s * 0.92]}
          castShadow
          receiveShadow
        >
          <meshStandardMaterial color="#4e5054" roughness={0.95} />
        </mesh>
      ))}

      {/* Supporting low timber masts for prayer-flag cords */}
      {[[-12, -4.5], [-6, 13.0], [21, -5.0], [19, 14.0]].map(([mx, mz], i) => (
        <mesh key={i} position={[mx, PASS_LEVEL_Y + 2.5, mz]} castShadow>
          <cylinderGeometry args={[0.06, 0.09, 5.0, 7]} />
          <meshStandardMaterial color="#3c3026" roughness={0.88} />
        </mesh>
      ))}

      {/* Briskly fluttering high-altitude prayer flags */}
      {cordGeos.map((geo, i) => (
        <line key={i} geometry={geo}>
          <lineBasicMaterial color="#353430" />
        </line>
      ))}
      <instancedMesh ref={flagsRef} args={[flagGeo, flagMat, totalFlags]} castShadow />
    </group>
  );
}
