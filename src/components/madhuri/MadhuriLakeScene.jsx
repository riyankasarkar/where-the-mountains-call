import React, { useEffect, useMemo, useRef } from 'react';
import * as THREE from 'three';
import { useFrame } from '@react-three/fiber';
import { createRng } from '../../utils/math';
import { fbm } from '../../utils/noise';
import { SUN_DIRECTION } from '../lighting/MountainLighting';
import { createBroadleafGeometry, createCedarGeometry } from '../shared/RealisticTrees';
import {
  getLakeNormDist,
  getMadhuriHeight,
  getMadhuriNormal,
  LAKE_CENTER_Z,
  LAKE_LEVEL_Y,
  LAKE_RX,
  LAKE_RZ,
} from './madhuriGeography';

const lakeVert = /* glsl */ `
  varying vec2 vUv;
  varying vec3 vWorldPos;
  #include <fog_pars_vertex>
  void main() {
    vUv = uv;
    vec4 wp = modelMatrix * vec4(position, 1.0);
    vWorldPos = wp.xyz;
    vec4 mvPosition = viewMatrix * wp;
    gl_Position = projectionMatrix * mvPosition;
    #include <fog_vertex>
  }
`;

/**
 * Rich, unmistakably LIQUID cold blue-grey glacial lake water shader
 * (zero blown-out white glare — deep slate-indigo water with crisp dark
 * reflected mountain bands, subtle sky sheen & fine rippled highlights!).
 */
const lakeFrag = /* glsl */ `
  uniform float uTime;
  uniform vec3 uSunDir;
  uniform float uIceCoverage; // 0.0 = open cold water, 0.45 = partial-ice margins, 1.0 = frozen
  varying vec2 vUv;
  varying vec3 vWorldPos;
  #include <fog_pars_fragment>

  float h21(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
  float n2(vec2 p) {
    vec2 i = floor(p); vec2 f = fract(p); f = f * f * (3.0 - 2.0 * f);
    return mix(mix(h21(i), h21(i + vec2(1, 0)), f.x), mix(h21(i + vec2(0, 1)), h21(i + vec2(1, 1)), f.x), f.y);
  }

  void main() {
    vec2 p1 = vWorldPos.xz * 0.11 + vec2(uTime * 0.06, -uTime * 0.04);
    vec2 p2 = vWorldPos.xz * 0.29 - vec2(uTime * 0.09, uTime * 0.06);
    float r1 = n2(p1);
    float r2 = n2(p2);
    vec3 norm = normalize(vec3((r1 - 0.5) * 0.12 + (r2 - 0.5) * 0.06, 1.0, (r2 - 0.5) * 0.12 - (r1 - 0.5) * 0.06));

    vec3 viewDir = normalize(cameraPosition - vWorldPos);
    float fresnel = pow(max(1.0 - max(dot(viewDir, norm), 0.0), 0.0001), 3.2);

    // Deep dark cold alpine teal-indigo water (clear liquid depth, zero whiteout!)
    vec3 abyssWater = vec3(0.02, 0.068, 0.105);
    vec3 midWater = vec3(0.055, 0.138, 0.186);
    vec3 ridgeRefl = vec3(0.045, 0.075, 0.088);
    vec3 skyRefl = vec3(0.19, 0.28, 0.36);

    // Crisp dark inverted mountain silhouette reflections across the far bay
    float mountainBand = smoothstep(0.16, 0.72, sin(vWorldPos.x * 0.028 + (r1 - 0.5) * 0.38) * 0.5 + 0.5);
    float northDark = smoothstep(80.0, -85.0, vWorldPos.z);
    vec3 reflCol = mix(skyRefl, ridgeRefl, clamp(mountainBand * 0.6 + northDark * 0.34, 0.0, 0.88));

    vec3 col = mix(abyssWater, midWater, r1 * 0.58 + r2 * 0.42);
    col = mix(col, reflCol, clamp(0.2 + fresnel * 0.48, 0.0, 0.66));

    // Restrained crisp wind-ripple highlights
    vec3 halfVec = normalize(viewDir + normalize(uSunDir));
    float spec = pow(max(dot(norm, halfVec), 0.0001), 150.0);
    col += vec3(0.76, 0.82, 0.86) * spec * 0.62;

    // Dark wet shore shadow edge
    float edgeR = length(vUv - 0.5) * 2.0;
    col *= mix(1.0, 0.66, smoothstep(0.68, 0.98, edgeR));

    // Optional configurable seasonal ice margins (default 0.0 = open water!)
    if (uIceCoverage > 0.01) {
      float iceMask = smoothstep(1.0 - uIceCoverage * 1.1, 1.0 - uIceCoverage * 0.45, edgeR + (r1 - 0.5) * 0.28);
      vec3 iceCol = vec3(0.66, 0.74, 0.8);
      col = mix(col, iceCol, clamp(iceMask, 0.0, 0.92));
    }

    gl_FragColor = vec4(col, 0.96);
    #include <fog_fragment>
  }
`;

function makeDriftwoodBarkTex(size = 256) {
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  const img = ctx.createImageData(size, size);
  for (let y = 0; y < size; y++) {
    const v = y / size;
    // Wet dark charcoal lower bark grading up to weathered silver-grey driftwood
    const wetDark = 1 - Math.pow(Math.max(0, 1 - v * 2.4), 1.6) * 0.52;
    for (let x = 0; x < size; x++) {
      const u = x / size;
      const crack = fbm(u * 26.0, v * 3.5, 3) * 0.5 + 0.5;
      const grain = fbm(u * 64.0 + 3.1, v * 7.0, 2) * 0.5 + 0.5;
      const base = (88 + (crack * 0.65 + grain * 0.35) * 74) * wetDark;
      const p = (y * size + x) * 4;
      img.data[p] = Math.round(Math.min(255, base + 4));
      img.data[p + 1] = Math.round(Math.min(255, base + 1));
      img.data[p + 2] = Math.round(Math.min(255, base - 4));
      img.data[p + 3] = 255;
    }
  }
  ctx.putImageData(img, 0, 0);
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.ClampToEdgeWrapping;
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

function createGnarledTrunkGeo(height, baseRadius, seed) {
  const geo = new THREE.CylinderGeometry(baseRadius * 0.28, baseRadius * 1.18, height, 8, 8);
  geo.translate(0, height / 2, 0);
  const pos = geo.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const t = pos.getY(i) / height;
    const swell = t < 0.14 ? 1 + (0.14 - t) * 2.2 : 1.0;
    const rough = 0.84 + (fbm(pos.getX(i) * 2.4 + seed, t * 5.2, 2) * 0.5 + 0.5) * 0.32;
    const bendX = Math.sin(t * Math.PI * 1.5 + seed) * 0.52 * t;
    const bendZ = Math.cos(t * Math.PI * 1.3 + seed * 1.4) * 0.44 * t;
    pos.setX(i, pos.getX(i) * swell * rough + bendX);
    pos.setZ(i, pos.getZ(i) * swell * rough + bendZ);
  }
  geo.computeVertexNormals();
  return geo;
}

function createShoreBoulderGeo(seed) {
  const geo = new THREE.DodecahedronGeometry(1, 2);
  const pos = geo.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const y = pos.getY(i);
    const z = pos.getZ(i);
    const f = 0.8 + (fbm(x * 2.1 + seed, y * 2.3 - z * 1.8, 3) * 0.5 + 0.5) * 0.42;
    pos.setXYZ(i, x * f, y * f * 0.62, z * f);
  }
  geo.computeVertexNormals();
  return geo;
}

/**
 * Unmistakable Sangetsar Tso (Madhuri Lake):
 *  - Rich deep blue-grey cold mountain lake water (zero whiteout glare!)
 *  - 62 naturally clustered gnarled submerged dead tree trunks, broken stumps & jagged limbs
 *    (mixed 1.5m stumps to 13.5m skeletal giants, wet dark waterline shading, leaning organically!)
 *  - Jagged wet rocky shoreline boulders ringing the entire water margin
 *  - Dense dark alpine conifers & stunted broadleafs stepping up rocky banks
 */
function createIrregularLakeGeo(rx, rz, radialSegs = 72) {
  const positions = [0, 0, 0];
  const uvs = [0.5, 0.5];
  const indices = [];

  for (let i = 0; i <= radialSegs; i++) {
    const a = (i / radialSegs) * Math.PI * 2;
    // Organic landslide-dammed coves & headlands matching real Sangetsar Tso outline (NOT a plain oval!)
    const warp =
      1.0 +
      Math.sin(a * 3.0 + 0.4) * 0.14 +
      Math.cos(a * 5.0 - 0.8) * 0.08 +
      Math.sin(a * 7.0 + 1.5) * 0.04;
    const vx = Math.cos(a) * rx * warp;
    const vz = Math.sin(a) * rz * warp;
    positions.push(vx, 0, vz);
    uvs.push(0.5 + Math.cos(a) * 0.48, 0.5 + Math.sin(a) * 0.48);
    if (i > 0) {
      indices.push(0, i + 1, i);
    }
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return geo;
}

export function MadhuriLakeScene({ waterState = 'open' }) {
  const lakeMatRef = useRef();
  const cedarRef = useRef();
  const broadRef = useRef();

  const iceLevel = waterState === 'frozen' ? 1.0 : waterState === 'partial-ice' ? 0.42 : 0.0;

  const { lakeGeo, lakeUniforms, barkTex, snags, fallenLogs, shoreRocks, shoreRockGeo, cGeo, bGeo, vegMat, cedars, broadleafs } = useMemo(() => {
    const uniforms = THREE.UniformsUtils.merge([
      THREE.UniformsLib.fog,
      {
        uTime: { value: 0 },
        uSunDir: { value: SUN_DIRECTION.clone().normalize() },
        uIceCoverage: { value: iceLevel },
      },
    ]);

    const rng = createRng(74219);
    // Natural earthquake-drowned grove clusters (NOT evenly spaced identical poles!)
    const groves = [
      { cx: -28, cz: 32, r: 34, n: 16 },
      { cx: 34, cz: -4, r: 36, n: 15 },
      { cx: -14, cz: -52, r: 38, n: 14 },
      { cx: 22, cz: 58, r: 28, n: 9 },
      { cx: -52, cz: -14, r: 26, n: 8 },
    ];

    const deadTrees = [];
    let idx = 0;
    groves.forEach((g) => {
      for (let i = 0; i < g.n; i++) {
        const a = rng() * Math.PI * 2;
        const rr = Math.pow(rng(), 0.72) * g.r;
        const tx = g.cx + Math.cos(a) * rr;
        const tz = g.cz + Math.sin(a) * rr;
        const heightRoll = rng();
        const h = heightRoll < 0.28 ? 1.8 + rng() * 2.5 : heightRoll < 0.72 ? 4.8 + rng() * 4.4 : 9.4 + rng() * 4.2;
        const r = 0.28 + rng() * 0.42;

        const branches = [];
        const bCount = h < 3.4 ? 1 : 2 + Math.floor(rng() * 4);
        for (let b = 0; b < bCount; b++) {
          branches.push({
            y: h * (0.38 + rng() * 0.5),
            len: 1.1 + rng() * (h * 0.34),
            rotY: rng() * Math.PI * 2,
            tilt: 0.45 + rng() * 0.72,
          });
        }

        const shade = 0.36 + rng() * 0.28; // Weathered charcoal-grey to pale silver driftwood
        deadTrees.push({
          id: `snag-${idx}`,
          x: tx,
          z: tz,
          y: LAKE_LEVEL_Y - 1.4,
          h,
          tiltX: (rng() - 0.5) * 0.24,
          tiltZ: (rng() - 0.5) * 0.24,
          rotY: rng() * Math.PI * 2,
          color: new THREE.Color(shade, shade * 0.96, shade * 0.9),
          geo: createGnarledTrunkGeo(h, r, idx * 1.9 + 2.3),
          branches,
        });
        idx++;
      }
    });

    // Partially submerged fallen deadwood logs breaking the water surface
    const logs = [];
    for (let i = 0; i < 10; i++) {
      const a = rng() * Math.PI * 2;
      const rr = 0.38 + rng() * 0.45;
      logs.push({
        x: Math.cos(a) * LAKE_RX * rr,
        z: LAKE_CENTER_Z + Math.sin(a) * LAKE_RZ * rr,
        len: 4.5 + rng() * 5.2,
        rotY: rng() * Math.PI,
        tiltZ: 1.42 + (rng() - 0.5) * 0.22,
      });
    }

    // Jagged dark wet boulders hugging the entire natural shoreline edge
    const rocks = [];
    for (let i = 0; i < 42; i++) {
      const a = (i / 42) * Math.PI * 2 + (rng() - 0.5) * 0.08;
      const rScale = 0.92 + rng() * 0.16;
      const rx = Math.cos(a) * LAKE_RX * rScale;
      const rz = LAKE_CENTER_Z + Math.sin(a) * LAKE_RZ * rScale;
      const ry = Math.max(LAKE_LEVEL_Y - 0.6, getMadhuriHeight(rx, rz) - 0.5);
      rocks.push({
        x: rx,
        y: ry,
        z: rz,
        sx: 2.2 + rng() * 3.8,
        sy: 1.3 + rng() * 2.1,
        sz: 2.0 + rng() * 3.4,
        rotY: rng() * Math.PI,
      });
    }

    // Denser natural dark-green alpine conifers hugging outer banks
    const cList = [];
    const bList = [];
    const cPal = [new THREE.Color('#1f3b24'), new THREE.Color('#28492c'), new THREE.Color('#305432')];
    const bPal = [new THREE.Color('#344e29'), new THREE.Color('#425e31')];
    let tries = 0;
    while (cList.length < 780 && tries < 9500) {
      tries++;
      const x = (rng() * 2 - 1) * 340;
      const z = -270 + rng() * 540;
      if (getLakeNormDist(x, z) < 1.05) continue;
      if (Math.abs(x + 12) < 18 && Math.abs(z - 144) < 18) continue;
      const y = getMadhuriHeight(x, z);
      if (y < LAKE_LEVEL_Y + 1.4 || y > 96) continue;
      const { slope } = getMadhuriNormal(x, z, 2.0);
      if (slope > 0.44) continue;
      const s = 0.68 + rng() * 0.9;
      if (rng() > 0.28) {
        cList.push({ x, y: y - 0.5, z, sXZ: s, sY: s * (0.9 + rng() * 0.36), rotY: rng() * Math.PI * 2, color: cPal[cList.length % cPal.length].clone().multiplyScalar(0.86 + rng() * 0.26) });
      } else {
        bList.push({ x, y: y - 0.4, z, sXZ: s * 0.9, sY: s * 0.8, rotY: rng() * Math.PI * 2, color: bPal[bList.length % bPal.length].clone().multiplyScalar(0.86 + rng() * 0.26) });
      }
    }

    return {
      lakeGeo: createIrregularLakeGeo(LAKE_RX * 1.18, LAKE_RZ * 1.16, 72),
      lakeUniforms: uniforms,
      barkTex: makeDriftwoodBarkTex(256),
      snags: deadTrees,
      fallenLogs: logs,
      shoreRocks: rocks,
      shoreRockGeo: createShoreBoulderGeo(31.4),
      cGeo: createCedarGeometry(),
      bGeo: createBroadleafGeometry(),
      vegMat: new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.92 }),
      cedars: cList,
      broadleafs: bList,
    };
  }, [iceLevel]);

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

  useFrame((_, delta) => {
    if (lakeMatRef.current) {
      lakeMatRef.current.uniforms.uTime.value += Math.min(delta, 0.05);
    }
  });

  useEffect(() => {
    return () => {
      lakeGeo.dispose();
      barkTex.dispose();
      snags.forEach((s) => s.geo.dispose());
      shoreRockGeo.dispose();
      cGeo.dispose();
      bGeo.dispose();
      vegMat.dispose();
    };
  }, [lakeGeo, barkTex, snags, shoreRockGeo, cGeo, bGeo, vegMat]);

  return (
    <group name="madhuri-lake-elements">
      {/* Cold dark blue-grey reflective alpine water surface with organic irregular shoreline */}
      <mesh
        geometry={lakeGeo}
        position={[0, LAKE_LEVEL_Y, LAKE_CENTER_Z]}
      >
        <shaderMaterial
          ref={lakeMatRef}
          vertexShader={lakeVert}
          fragmentShader={lakeFrag}
          uniforms={lakeUniforms}
          transparent
          side={THREE.DoubleSide}
          fog
        />
      </mesh>

      {/* Clustered gnarled deadwood trunks rising directly from Sangetsar Tso */}
      {snags.map((s) => (
        <group key={s.id} position={[s.x, s.y, s.z]} rotation={[s.tiltX, s.rotY, s.tiltZ]}>
          <mesh geometry={s.geo} castShadow receiveShadow>
            <meshStandardMaterial map={barkTex} bumpMap={barkTex} bumpScale={0.14} color={s.color} roughness={0.94} metalness={0.01} />
          </mesh>
          {/* Jagged splintered top spike silhouettes perched cleanly at trunk crown */}
          {[0, 1].map((sp) => (
            <mesh key={`sp-${sp}`} position={[(sp === 0 ? -1 : 1) * 0.12, s.h - 0.15, 0]} rotation={[0.14 * (sp === 0 ? 1 : -1), sp * 2.1, 0.2 * (sp === 0 ? 1 : -1)]}>
              <coneGeometry args={[0.12, 1.05, 5]} />
              <meshStandardMaterial map={barkTex} color={s.color} roughness={0.94} />
            </mesh>
          ))}
          {/* Dark wet waterline collar band */}
          <mesh position={[0, 1.35, 0]}>
            <cylinderGeometry args={[0.38, 0.44, 0.65, 8]} />
            <meshStandardMaterial color="#212220" roughness={0.42} />
          </mesh>
          {s.branches.map((b, j) => (
            <mesh key={j} position={[0, b.y, 0]} rotation={[0, b.rotY, b.tilt]} castShadow>
              <cylinderGeometry args={[0.035, 0.14, b.len, 6]} />
              <meshStandardMaterial color={s.color} roughness={0.94} />
            </mesh>
          ))}
        </group>
      ))}

      {/* Half-submerged fallen timber logs */}
      {fallenLogs.map((l, i) => (
        <mesh key={i} position={[l.x, LAKE_LEVEL_Y - 0.1, l.z]} rotation={[0, l.rotY, l.tiltZ]} castShadow receiveShadow>
          <cylinderGeometry args={[0.18, 0.28, l.len, 7]} />
          <meshStandardMaterial color="#3c3a35" roughness={0.82} />
        </mesh>
      ))}

      {/* Wet dark rocky shoreline boulders */}
      {shoreRocks.map((r, i) => (
        <mesh key={i} geometry={shoreRockGeo} position={[r.x, r.y, r.z]} rotation={[0.06, r.rotY, 0.08]} scale={[r.sx, r.sy, r.sz]} castShadow receiveShadow>
          <meshStandardMaterial color="#3f4448" roughness={0.58} metalness={0.08} />
        </mesh>
      ))}

      {/* Alpine conifer & broadleaf flanks */}
      <instancedMesh ref={cedarRef} args={[cGeo, vegMat, cedars.length]} castShadow receiveShadow frustumCulled={false} />
      <instancedMesh ref={broadRef} args={[bGeo, vegMat, broadleafs.length]} castShadow receiveShadow frustumCulled={false} />

      {/* Modest wooden lakeside overlook rail along southern shore */}
      <group position={[-12, LAKE_LEVEL_Y + 2.2, 144]}>
        {[-6, -3, 0, 3, 6].map((px) => (
          <mesh key={px} position={[px, 0.65, 0]} castShadow>
            <boxGeometry args={[0.16, 1.3, 0.16]} />
            <meshStandardMaterial color="#4e3d2d" roughness={0.9} />
          </mesh>
        ))}
        <mesh position={[0, 1.15, 0]} castShadow>
          <boxGeometry args={[12.8, 0.14, 0.14]} />
          <meshStandardMaterial color="#5c4734" roughness={0.9} />
        </mesh>
        <mesh position={[0, 0.68, 0]}>
          <boxGeometry args={[12.8, 0.1, 0.1]} />
          <meshStandardMaterial color="#5c4734" roughness={0.9} />
        </mesh>
      </group>
    </group>
  );
}
