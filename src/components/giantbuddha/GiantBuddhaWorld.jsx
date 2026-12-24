import React, { useEffect, useMemo, useRef } from 'react';
import * as THREE from 'three';
import { clamp, createRng, lerp, smoothstep } from '../../utils/math';
import { fbm } from '../../utils/noise';
import { createBroadleafGeometry, createCedarGeometry } from '../shared/RealisticTrees';
import { BUDDHA_WORLD_SIZE, getBuddhaHeight, getBuddhaNormal, TERRACE_Y } from './giantBuddhaGeography';

function makeHammeredGoldBump(size = 256) {
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  const img = ctx.createImageData(size, size);
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const h = fbm((x / size) * 14 + 2.1, (y / size) * 14 - 1.3, 3) * 0.5 + 0.5;
      const v = Math.round(clamp(130 + (h - 0.5) * 90, 80, 230));
      const p = (y * size + x) * 4;
      img.data[p] = v;
      img.data[p + 1] = v;
      img.data[p + 2] = v;
      img.data[p + 3] = 255;
    }
  }
  ctx.putImageData(img, 0, 0);
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(4, 4);
  tex.needsUpdate = true;
  return tex;
}

/**
 * Rebuilt monumental outdoor Giant Buddha of Buddha Park, Tawang (~19.5 m total apex):
 *  - Commanding ~14.5 m sculpted gilded bronze figure (NOT a tiny distant object!)
 *  - Elevated multi-tier octagonal white stone plinth + sculpted double-ring WHITE LOTUS THRONE
 *  - Layered robe fold draping, expressive meditative face, brow, eyelids, elongated earlobes,
 *    urna jewel, curled hair cap & ushnisha
 *  - Flanking slate-roofed traditional rest pavilions, crimson/gold balustrades, curving brass
 *    mani prayer wheels & grand front approach stairs overlooking the deep Tawang Chu valley!
 *
 * Completely distinct model from the interior Shakyamuni Buddha inside Tawang Monastery.
 */
function MonumentalOutdoorBuddha({ goldMat, antiqueGoldMat, whiteLotusMat, hairMat, crimsonMat }) {
  const lowerPetals = useMemo(() => Array.from({ length: 18 }, (_, i) => (i / 18) * Math.PI * 2), []);
  const upperPetals = useMemo(() => Array.from({ length: 16 }, (_, i) => ((i + 0.5) / 16) * Math.PI * 2), []);
  const hairCurls = useMemo(() => {
    const pts = [];
    for (let ring = 0; ring < 3; ring++) {
      const y = 0.42 + ring * 0.2;
      const r = 0.68 - ring * 0.14;
      const n = 10 - ring * 2;
      for (let i = 0; i < n; i++) {
        // Keep curls strictly across crown/back/temples (z <= 0.44) so forehead & face stay 100% sunlit!
        const a = (i / n) * Math.PI * 2 + ring * 0.35;
        const cz = Math.sin(a) * r * 0.92 - 0.14;
        if (ring === 0 && cz > 0.38) continue;
        pts.push([Math.cos(a) * r, y, cz]);
      }
    }
    return pts;
  }, []);

  return (
    <group name="monumental-outdoor-buddha" position={[0, 0.5, -2.5]} scale={[1.44, 1.44, 1.44]}>
      {/* Elevated stepped octagonal stone & gold sanctuary pedestal */}
      <mesh position={[0, 0.75, 0]} castShadow receiveShadow material={whiteLotusMat}>
        <cylinderGeometry args={[4.45, 5.0, 1.5, 8]} />
      </mesh>
      <mesh position={[0, 1.62, 0]} castShadow material={crimsonMat}>
        <cylinderGeometry args={[4.2, 4.35, 0.34, 8]} />
      </mesh>
      <mesh position={[0, 1.92, 0]} castShadow material={antiqueGoldMat}>
        <cylinderGeometry args={[3.95, 4.05, 0.24, 16]} />
      </mesh>
      <mesh position={[0, 2.48, 0]} castShadow receiveShadow material={whiteLotusMat}>
        <cylinderGeometry args={[3.5, 3.85, 0.96, 28]} />
      </mesh>

      {/* Two concentric rings of sculpted crisp WHITE LOTUS PETALS */}
      {lowerPetals.map((ang, i) => (
        <mesh
          key={`lp-${i}`}
          position={[Math.cos(ang) * 3.55, 2.52, Math.sin(ang) * 3.55]}
          rotation={[0.45, -ang + Math.PI / 2, 0]}
          scale={[0.84, 1.05, 0.34]}
          castShadow
          material={whiteLotusMat}
        >
          <sphereGeometry args={[0.7, 12, 10]} />
        </mesh>
      ))}
      {upperPetals.map((ang, i) => (
        <mesh
          key={`up-${i}`}
          position={[Math.cos(ang) * 3.16, 2.98, Math.sin(ang) * 3.16]}
          rotation={[-0.36, -ang + Math.PI / 2, 0]}
          scale={[0.78, 1.1, 0.32]}
          castShadow
          material={whiteLotusMat}
        >
          <sphereGeometry args={[0.65, 12, 10]} />
        </mesh>
      ))}

      {/* Sculpted Golden Padmasana Seated Figure */}
      <group position={[0, 3.16, 0]}>
        <mesh scale={[2.68, 0.72, 1.9]} castShadow receiveShadow material={goldMat}>
          <sphereGeometry args={[1.0, 28, 20]} />
        </mesh>
        {[-1.78, 1.78].map((kx) => (
          <mesh key={kx} position={[kx, 0.08, 0.35]} scale={[0.92, 0.62, 1.15]} castShadow material={goldMat}>
            <sphereGeometry args={[0.88, 20, 14]} />
          </mesh>
        ))}

        {/* Dignified broad upright torso with sculpted golden robe fold ribs */}
        <mesh position={[0, 2.2, -0.15]} scale={[1.52, 1.92, 1.06]} castShadow receiveShadow material={goldMat}>
          <sphereGeometry args={[1.0, 28, 22]} />
        </mesh>
        {/* Layered sanghati robe drape across chest */}
        {[-0.22, 0.0, 0.22].map((off, i) => (
          <mesh key={i} position={[-0.28 + off, 2.38 - i * 0.08, 0.8 + i * 0.025]} rotation={[0.1, 0, -0.52]} castShadow material={i === 0 ? crimsonMat : antiqueGoldMat}>
            <boxGeometry args={[0.16, 2.55, 0.12]} />
          </mesh>
        ))}

        {/* Relaxed sloped shoulders & upper arms */}
        {[-1.44, 1.44].map((ax, idx) => (
          <group key={ax} position={[ax, 2.75, -0.06]} rotation={[0.12, 0, idx === 0 ? 0.24 : -0.24]}>
            <mesh position={[0, -0.84, 0.12]} castShadow material={goldMat}>
              <cylinderGeometry args={[0.42, 0.36, 1.88, 16]} />
            </mesh>
          </group>
        ))}
        {/* Folded forearms meeting seamlessly across lap in Dhyana Mudra */}
        {[-0.68, 0.68].map((fx, idx) => (
          <mesh
            key={fx}
            position={[fx, 0.88, 0.9]}
            rotation={[0, 0, idx === 0 ? -1.36 : 1.36]}
            castShadow
            material={goldMat}
          >
            <cylinderGeometry args={[0.28, 0.32, 1.45, 14]} />
          </mesh>
        ))}
        <mesh position={[0, 0.78, 1.18]} scale={[0.92, 0.24, 0.56]} castShadow material={goldMat}>
          <sphereGeometry args={[0.68, 16, 12]} />
        </mesh>
        {/* Small gilded alms bowl resting gently in cupped meditation hands */}
        <mesh position={[0, 1.02, 1.15]} castShadow material={antiqueGoldMat}>
          <sphereGeometry args={[0.38, 16, 10, 0, Math.PI * 2, Math.PI * 0.42, Math.PI * 0.58]} />
        </mesh>

        {/* Neck & serene contemplative sculpted head */}
        <mesh position={[0, 3.92, -0.04]} castShadow material={goldMat}>
          <cylinderGeometry args={[0.46, 0.56, 0.58, 16]} />
        </mesh>
        <group position={[0, 4.86, 0.04]}>
          <mesh scale={[0.78, 0.94, 0.82]} castShadow receiveShadow material={goldMat}>
            <sphereGeometry args={[1.0, 28, 22]} />
          </mesh>
          {/* Brow arches, calm closed meditative eyes & nose */}
          {[-0.28, 0.28].map((ex) => (
            <React.Fragment key={ex}>
              <mesh position={[ex, 0.16, 0.76]} rotation={[0, 0, ex < 0 ? -0.1 : 0.1]} material={antiqueGoldMat}>
                <boxGeometry args={[0.28, 0.055, 0.06]} />
              </mesh>
              <mesh position={[ex, 0.02, 0.77]} rotation={[0, 0, ex < 0 ? 0.06 : -0.06]} material={antiqueGoldMat}>
                <boxGeometry args={[0.24, 0.04, 0.05]} />
              </mesh>
            </React.Fragment>
          ))}
          <mesh position={[0, -0.06, 0.8]} rotation={[-0.18, 0, 0]} castShadow material={goldMat}>
            <boxGeometry args={[0.14, 0.34, 0.18]} />
          </mesh>
          {/* Gentle serene mouth curve */}
          <mesh position={[0, -0.34, 0.76]} material={antiqueGoldMat}>
            <boxGeometry args={[0.26, 0.045, 0.05]} />
          </mesh>
          {/* Elongated meditative earlobes */}
          {[-0.79, 0.79].map((ex) => (
            <mesh key={ex} position={[ex, -0.22, -0.04]} scale={[0.14, 0.58, 0.24]} castShadow material={goldMat}>
              <sphereGeometry args={[1.0, 12, 10]} />
            </mesh>
          ))}
          {/* Forehead urna jewel */}
          <mesh position={[0, 0.28, 0.78]}>
            <sphereGeometry args={[0.055, 10, 10]} />
            <meshStandardMaterial color="#f5e7bf" metalness={0.85} roughness={0.18} />
          </mesh>
          {/* Deep indigo-black curled hair cap TILTED BACK off the sunlit golden forehead & face! */}
          <mesh position={[0, 0.34, -0.18]} rotation={[-0.36, 0, 0]} scale={[0.78, 0.7, 0.8]} castShadow material={hairMat}>
            <sphereGeometry args={[0.96, 22, 18, 0, Math.PI * 2, 0, Math.PI * 0.46]} />
          </mesh>
          <mesh position={[0, 1.02, -0.12]} scale={[0.38, 0.38, 0.38]} castShadow material={hairMat}>
            <sphereGeometry args={[1.0, 16, 12]} />
          </mesh>
          {hairCurls.map(([cx, cy, cz], i) => (
            <mesh key={i} position={[cx, cy + 0.16, cz]} material={hairMat}>
              <sphereGeometry args={[0.125, 8, 6]} />
            </mesh>
          ))}
        </group>
      </group>
      {/* Subtle warm frontal fill sculpting serene eyes, nose, lips & robe folds clearly */}
      <pointLight position={[0, 8.2, 6.2]} intensity={14} distance={18} decay={2} color="#ffebc9" />
    </group>
  );
}

function RestPavilion({ position, rotY = 0, slateMat, crimsonMat, goldMat, stoneMat }) {
  return (
    <group position={position} rotation={[0, rotY, 0]}>
      <mesh position={[0, 0.25, 0]} castShadow receiveShadow material={stoneMat}>
        <boxGeometry args={[6.4, 0.5, 5.2]} />
      </mesh>
      {[[-2.4, -1.8], [2.4, -1.8], [-2.4, 1.8], [2.4, 1.8]].map(([px, pz], i) => (
        <mesh key={i} position={[px, 2.0, pz]} castShadow material={crimsonMat}>
          <cylinderGeometry args={[0.18, 0.22, 3.2, 10]} />
        </mesh>
      ))}
      <mesh position={[0, 3.85, 0]} castShadow material={slateMat}>
        <boxGeometry args={[7.4, 0.42, 6.2]} />
      </mesh>
      <mesh position={[0, 4.55, 0]} rotation={[0, Math.PI / 4, 0]} castShadow material={slateMat}>
        <coneGeometry args={[5.1, 1.45, 4]} />
      </mesh>
      <mesh position={[0, 5.45, 0]} material={goldMat}>
        <sphereGeometry args={[0.26, 10, 10]} />
      </mesh>
    </group>
  );
}

export function GiantBuddhaWorld({ profile }) {
  const cedarRef = useRef();
  const broadRef = useRef();

  const { terrainGeo, mats, goldBump, cGeo, bGeo, vegMat, cedars, broadleafs } = useMemo(() => {
    const segs = Math.min(profile.terrainSegments, 192);
    const geo = new THREE.PlaneGeometry(BUDDHA_WORLD_SIZE, BUDDHA_WORLD_SIZE, segs, segs);
    geo.rotateX(-Math.PI / 2);
    const pos = geo.attributes.position;
    const colors = new Float32Array(pos.count * 3);
    const cForest = new THREE.Color('#284629');
    const cGrass = new THREE.Color('#425e32');
    const cRock = new THREE.Color('#5f605a');
    const cSnow = new THREE.Color('#d4dee5');
    const out = new THREE.Color();

    for (let i = 0; i < pos.count; i++) {
      const x = pos.getX(i);
      const z = pos.getZ(i);
      const y = getBuddhaHeight(x, z);
      pos.setY(i, y);

      const { slope } = getBuddhaNormal(x, z, 2.0);
      const patch = fbm(x * 0.015 + 2.1, z * 0.015 - 1.3, 3) * 0.5 + 0.5;
      out.copy(cForest).lerp(cGrass, patch * 0.56);
      out.lerp(cRock, smoothstep(0.32, 0.56, slope) * 0.74);
      out.lerp(cSnow, clamp(smoothstep(110, 156, y + (patch - 0.5) * 18) * (1 - smoothstep(0.35, 0.62, slope)) * 0.84, 0, 0.82));

      colors[i * 3] = out.r;
      colors[i * 3 + 1] = out.g;
      colors[i * 3 + 2] = out.b;
    }
    geo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
    geo.computeVertexNormals();

    const bump = makeHammeredGoldBump(256);
    const materials = {
      gold: new THREE.MeshStandardMaterial({
        color: '#dfad3a',
        emissive: '#261803',
        emissiveIntensity: 0.1,
        bumpMap: bump,
        bumpScale: 0.045,
        roughness: 0.28,
        metalness: 0.7,
      }),
      antiqueGold: new THREE.MeshStandardMaterial({
        color: '#c2922a',
        bumpMap: bump,
        bumpScale: 0.04,
        roughness: 0.36,
        metalness: 0.62,
      }),
      whiteLotus: new THREE.MeshStandardMaterial({ color: '#ece8df', roughness: 0.84, metalness: 0.02 }),
      stone: new THREE.MeshStandardMaterial({ color: '#aca89c', roughness: 0.92 }),
      crimson: new THREE.MeshStandardMaterial({ color: '#78221e', roughness: 0.78 }),
      slate: new THREE.MeshStandardMaterial({ color: '#2e353a', roughness: 0.66, metalness: 0.28 }),
      hair: new THREE.MeshStandardMaterial({ color: '#1b2434', roughness: 0.65, metalness: 0.16 }),
    };

    const rng = createRng(91204);
    const cList = [];
    const bList = [];
    const cPal = [new THREE.Color('#213f27'), new THREE.Color('#2b4e2f')];
    const bPal = [new THREE.Color('#34542b'), new THREE.Color('#426232')];
    let tries = 0;
    while (cList.length < 880 && tries < 9500) {
      tries++;
      const x = (rng() * 2 - 1) * 340;
      const z = (rng() * 2 - 1) * 340;
      if (Math.hypot(x, z) < 33) continue;
      const y = getBuddhaHeight(x, z);
      if (y < 14 || y > 106) continue;
      const { slope } = getBuddhaNormal(x, z, 2.0);
      if (slope > 0.44) continue;
      const s = 0.72 + rng() * 0.92;
      if (rng() > 0.34) {
        cList.push({ x, y: y - 0.5, z, sXZ: s, sY: s * (0.9 + rng() * 0.36), rotY: rng() * Math.PI * 2, color: cPal[cList.length % cPal.length].clone().multiplyScalar(0.86 + rng() * 0.26) });
      } else {
        bList.push({ x, y: y - 0.4, z, sXZ: s * 0.9, sY: s * 0.82, rotY: rng() * Math.PI * 2, color: bPal[bList.length % bPal.length].clone().multiplyScalar(0.86 + rng() * 0.26) });
      }
    }

    return {
      terrainGeo: geo,
      mats: materials,
      goldBump: bump,
      cGeo: createCedarGeometry(),
      bGeo: createBroadleafGeometry(),
      vegMat: new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.92 }),
      cedars: cList,
      broadleafs: bList,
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
  }, [cedars, broadleafs]);

  useEffect(() => {
    return () => {
      terrainGeo.dispose();
      goldBump.dispose();
      Object.values(mats).forEach((m) => m.dispose());
      cGeo.dispose();
      bGeo.dispose();
      vegMat.dispose();
    };
  }, [terrainGeo, goldBump, mats, cGeo, bGeo, vegMat]);

  return (
    <group name="giant-buddha-park-world">
      <mesh geometry={terrainGeo} receiveShadow castShadow>
        <meshStandardMaterial vertexColors roughness={0.94} />
      </mesh>

      <group position={[0, TERRACE_Y, 0]}>
        <mesh position={[0, -2.8, 0]} castShadow receiveShadow material={mats.stone}>
          <cylinderGeometry args={[24.0, 26.2, 5.8, 28]} />
        </mesh>
        <mesh position={[0, 0.25, 0]} receiveShadow material={mats.whiteLotus}>
          <cylinderGeometry args={[23.2, 23.6, 0.52, 28]} />
        </mesh>

        {/* Grand southern entrance staircase & ornate crimson/gold balustrades */}
        {[0, 1, 2, 3, 4].map((st) => (
          <mesh key={st} position={[0, 0.12 - st * 0.36, 23.2 + st * 0.95]} castShadow receiveShadow material={mats.stone}>
            <boxGeometry args={[9.0 + st * 0.35, 0.4, 1.15]} />
          </mesh>
        ))}
        {[-4.9, 4.9].map((rx) => (
          <mesh key={rx} position={[rx, 0.42, 24.8]} rotation={[0.36, 0, 0]} castShadow material={mats.crimson}>
            <boxGeometry args={[0.5, 1.0, 5.4]} />
          </mesh>
        ))}

        {/* Flanking traditional slate-roofed viewing pavilions */}
        <RestPavilion position={[-17.2, 0.5, 12.2]} rotY={0.45} slateMat={mats.slate} crimsonMat={mats.crimson} goldMat={mats.gold} stoneMat={mats.stone} />
        <RestPavilion position={[17.2, 0.5, 12.2]} rotY={-0.45} slateMat={mats.slate} crimsonMat={mats.crimson} goldMat={mats.gold} stoneMat={mats.stone} />

        {/* Curving brass mani prayer-wheel galleries */}
        {[-1, 1].map((side) => (
          <group key={side} position={[side * 16.2, 0.52, -2.5]} rotation={[0, side * 0.2, 0]}>
            <mesh position={[0, 1.05, 0]} castShadow material={mats.crimson}>
              <boxGeometry args={[1.4, 2.1, 13.8]} />
            </mesh>
            <mesh position={[0, 2.2, 0]} castShadow material={mats.gold}>
              <boxGeometry args={[1.75, 0.22, 14.2]} />
            </mesh>
            {[-5.2, -3.4, -1.7, 0, 1.7, 3.4, 5.2].map((wz) => (
              <mesh key={wz} position={[-side * 0.72, 1.1, wz]} castShadow material={mats.gold}>
                <cylinderGeometry args={[0.29, 0.29, 0.96, 12]} />
              </mesh>
            ))}
          </group>
        ))}

        {/* Monumental golden Buddha statue commanding the entire park */}
        <MonumentalOutdoorBuddha
          goldMat={mats.gold}
          antiqueGoldMat={mats.antiqueGold}
          whiteLotusMat={mats.whiteLotus}
          hairMat={mats.hair}
          crimsonMat={mats.crimson}
        />
      </group>

      <instancedMesh ref={cedarRef} args={[cGeo, vegMat, cedars.length]} castShadow receiveShadow frustumCulled={false} />
      <instancedMesh ref={broadRef} args={[bGeo, vegMat, broadleafs.length]} castShadow receiveShadow frustumCulled={false} />
    </group>
  );
}
