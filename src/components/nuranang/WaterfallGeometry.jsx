import React, { useEffect, useMemo, useRef } from 'react';
import * as THREE from 'three';
import { useFrame } from '@react-three/fiber';
import { createRng } from '../../utils/math';
import { SUN_DIRECTION } from '../lighting/MountainLighting';
import {
  CLIFF_LIP_Z,
  getGorgeRiverX,
  POOL_LEVEL_Y,
  WATERFALL_TOP_Y,
} from './nuranangGeography';
import {
  createBaseUniforms,
  waterfallFragmentShader,
  waterfallVertexShader,
} from './WaterfallShader';

function buildCascadeSheet({
  topY,
  bottomY,
  widthTop,
  widthBottom,
  xOffset = 0,
  zStartOffset = 0,
  forwardThrow = 14,
  segX = 18,
  segY = 26,
}) {
  const drop = topY - bottomY;
  const positions = [];
  const uvs = [];
  const indices = [];

  for (let iy = 0; iy <= segY; iy++) {
    const v = iy / segY;
    const fall = 1.0 - v;
    const y = bottomY + v * drop;
    const width = widthTop + (widthBottom - widthTop) * Math.pow(fall, 0.85);
    const zArch = CLIFF_LIP_Z + zStartOffset + Math.pow(fall, 0.72) * forwardThrow;

    for (let ix = 0; ix <= segX; ix++) {
      const u = ix / segX;
      const x = xOffset + (u - 0.5) * width;
      const bow = Math.sin(u * Math.PI) * (1.8 + fall * 2.4);
      positions.push(x, y, zArch + bow);
      uvs.push(u, v);
    }
  }

  const stride = segX + 1;
  for (let iy = 0; iy < segY; iy++) {
    for (let ix = 0; ix < segX; ix++) {
      const a = iy * stride + ix;
      indices.push(a, a + 1, a + stride, a + 1, a + stride + 1, a + stride);
    }
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return geo;
}

function createSoftDotTexture(size = 64) {
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  const g = ctx.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2);
  g.addColorStop(0, 'rgba(255,255,255,1)');
  g.addColorStop(0.45, 'rgba(240,248,252,0.72)');
  g.addColorStop(1, 'rgba(220,238,248,0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, size, size);
  const tex = new THREE.CanvasTexture(canvas);
  tex.needsUpdate = true;
  return tex;
}

/**
 * Rebuilt broad multi-stage Nuranang Falls (~68 m wide across rock ledges, 100 m drop):
 *  - Upper river feed emerging over irregular jagged rock shelves
 *  - 5 distinct upper rock-split streams spilling onto mid ledges
 *  - Broad powerful main central chute + inner split ribbon streams (NOT a narrow glowing tube!)
 *  - Asymmetric left & right stepped side cascades breaking over mossy rock shelves
 *  - Outer feathered spray veil & soft radial falling water droplets
 */
export function WaterfallGeometry({ particleCount = 620 }) {
  const matRefs = useRef([]);
  const dropletsRef = useRef();

  const { upperGeo, cascades, dropletGeo, dropletSeeds, dropletTex } = useMemo(() => {
    const uPos = [];
    const uUv = [];
    const uIdx = [];
    const lenSeg = 42;
    for (let i = 0; i <= lenSeg; i++) {
      const t = i / lenSeg;
      const z = -195 + t * (CLIFF_LIP_Z + 195 + 2.0);
      const cx = getGorgeRiverX(z);
      const hw = 18.0 + t * 14.0; // Wide sweeping river crest!
      uPos.push(cx - hw, WATERFALL_TOP_Y - 0.15, z);
      uPos.push(cx + hw, WATERFALL_TOP_Y - 0.15, z);
      uUv.push(0, t * 8);
      uUv.push(1, t * 8);
      if (i < lenSeg) {
        const a = i * 2;
        uIdx.push(a, a + 2, a + 1, a + 1, a + 2, a + 3);
      }
    }
    const uGeo = new THREE.BufferGeometry();
    uGeo.setAttribute('position', new THREE.Float32BufferAttribute(uPos, 3));
    uGeo.setAttribute('uv', new THREE.Float32BufferAttribute(uUv, 2));
    uGeo.setIndex(uIdx);
    uGeo.computeVertexNormals();

    const list = [
      // Broad powerful main central plunge
      {
        geo: buildCascadeSheet({ topY: WATERFALL_TOP_Y, bottomY: POOL_LEVEL_Y - 1.5, widthTop: 26, widthBottom: 38, xOffset: -2.0, zStartOffset: 0.4, forwardThrow: 17.5, segX: 28, segY: 40 }),
        uniforms: createBaseUniforms(SUN_DIRECTION, { uOpacity: { value: 0.92 }, uSpeed: { value: 1.52 }, uSeed: { value: 1.2 } }),
      },
      // Outer feathered mist veil around main chute
      {
        geo: buildCascadeSheet({ topY: WATERFALL_TOP_Y, bottomY: POOL_LEVEL_Y - 1.5, widthTop: 34, widthBottom: 48, xOffset: -1.5, zStartOffset: 1.6, forwardThrow: 21.0, segX: 22, segY: 32 }),
        uniforms: createBaseUniforms(SUN_DIRECTION, { uOpacity: { value: 0.36 }, uSpeed: { value: 1.22 }, uSeed: { value: 4.5 } }),
      },
      // Left stepped stream flowing continuously down into lower pool apron (no mid-cliff cutoff)
      {
        geo: buildCascadeSheet({ topY: WATERFALL_TOP_Y, bottomY: POOL_LEVEL_Y - 1.5, widthTop: 11.5, widthBottom: 17.5, xOffset: -22.5, zStartOffset: -0.6, forwardThrow: 17.0, segX: 14, segY: 28 }),
        uniforms: createBaseUniforms(SUN_DIRECTION, { uOpacity: { value: 0.85 }, uSpeed: { value: 1.38 }, uSeed: { value: 7.1 } }),
      },
      // Lower left cascading curtain resuming off rock ledge into pool
      {
        geo: buildCascadeSheet({ topY: 68, bottomY: POOL_LEVEL_Y - 1.0, widthTop: 14.5, widthBottom: 20.5, xOffset: -21.0, zStartOffset: 7.8, forwardThrow: 11.5, segX: 16, segY: 24 }),
        uniforms: createBaseUniforms(SUN_DIRECTION, { uOpacity: { value: 0.82 }, uSpeed: { value: 1.48 }, uSeed: { value: 9.4 } }),
      },
      // Far left delicate veil cascade
      {
        geo: buildCascadeSheet({ topY: WATERFALL_TOP_Y - 6, bottomY: POOL_LEVEL_Y - 1.0, widthTop: 6.5, widthBottom: 11.0, xOffset: -31.5, zStartOffset: 1.2, forwardThrow: 16.5, segX: 10, segY: 22 }),
        uniforms: createBaseUniforms(SUN_DIRECTION, { uOpacity: { value: 0.62 }, uSpeed: { value: 1.28 }, uSeed: { value: 12.2 } }),
      },
      // Right stepped stream flowing continuously down into eastern pool apron (no mid-cliff cutoff)
      {
        geo: buildCascadeSheet({ topY: WATERFALL_TOP_Y, bottomY: POOL_LEVEL_Y - 1.5, widthTop: 13.0, widthBottom: 19.5, xOffset: 19.5, zStartOffset: -0.2, forwardThrow: 17.6, segX: 14, segY: 28 }),
        uniforms: createBaseUniforms(SUN_DIRECTION, { uOpacity: { value: 0.86 }, uSpeed: { value: 1.42 }, uSeed: { value: 15.6 } }),
      },
      // Lower right wide frothy break dropping into eastern pool apron
      {
        geo: buildCascadeSheet({ topY: 60, bottomY: POOL_LEVEL_Y - 1.0, widthTop: 16.0, widthBottom: 22.0, xOffset: 22.0, zStartOffset: 8.6, forwardThrow: 11.2, segX: 16, segY: 22 }),
        uniforms: createBaseUniforms(SUN_DIRECTION, { uOpacity: { value: 0.8 }, uSpeed: { value: 1.54 }, uSeed: { value: 18.8 } }),
      },
      // Far right secondary rocky trickle
      {
        geo: buildCascadeSheet({ topY: WATERFALL_TOP_Y - 12, bottomY: POOL_LEVEL_Y - 1.0, widthTop: 6.0, widthBottom: 10.5, xOffset: 33.0, zStartOffset: 1.8, forwardThrow: 16.8, segX: 10, segY: 20 }),
        uniforms: createBaseUniforms(SUN_DIRECTION, { uOpacity: { value: 0.56 }, uSpeed: { value: 1.3 }, uSeed: { value: 21.3 } }),
      },
      // Delicate inner rock-split ribbon streams adding authentic Nuranang layering
      {
        geo: buildCascadeSheet({ topY: WATERFALL_TOP_Y - 4, bottomY: POOL_LEVEL_Y - 1.0, widthTop: 7.5, widthBottom: 12.5, xOffset: -12.0, zStartOffset: 1.9, forwardThrow: 18.8, segX: 12, segY: 26 }),
        uniforms: createBaseUniforms(SUN_DIRECTION, { uOpacity: { value: 0.72 }, uSpeed: { value: 1.66 }, uSeed: { value: 24.9 } }),
      },
      {
        geo: buildCascadeSheet({ topY: WATERFALL_TOP_Y - 2, bottomY: POOL_LEVEL_Y - 1.0, widthTop: 8.0, widthBottom: 13.0, xOffset: 10.5, zStartOffset: 1.6, forwardThrow: 18.4, segX: 12, segY: 26 }),
        uniforms: createBaseUniforms(SUN_DIRECTION, { uOpacity: { value: 0.74 }, uSpeed: { value: 1.62 }, uSeed: { value: 28.4 } }),
      },
    ];

    const rng = createRng(99411);
    const positions = new Float32Array(particleCount * 3);
    const seeds = [];
    const drop = WATERFALL_TOP_Y - POOL_LEVEL_Y;
    for (let i = 0; i < particleCount; i++) {
      const phase = rng();
      const xBase = (rng() - 0.5) * 66;
      const zOff = rng() * 6.0;
      const speed = 0.25 + rng() * 0.16;
      seeds.push({ phase, xBase, zOff, speed });
      positions[i * 3] = xBase;
      positions[i * 3 + 1] = WATERFALL_TOP_Y - phase * drop;
      positions[i * 3 + 2] = CLIFF_LIP_Z + phase * 20 + zOff;
    }
    const dGeo = new THREE.BufferGeometry();
    dGeo.setAttribute('position', new THREE.BufferAttribute(positions, 3));

    return {
      upperGeo: uGeo,
      cascades: list,
      dropletGeo: dGeo,
      dropletSeeds: seeds,
      dropletTex: createSoftDotTexture(64),
    };
  }, [particleCount]);

  useFrame((state, delta) => {
    const dt = Math.min(delta, 0.05);
    matRefs.current.forEach((m) => {
      if (m) m.uniforms.uTime.value += dt;
    });

    if (dropletsRef.current) {
      const posAttr = dropletsRef.current.geometry.attributes.position;
      const drop = WATERFALL_TOP_Y - POOL_LEVEL_Y;
      const t = state.clock.elapsedTime;
      for (let i = 0; i < dropletSeeds.length; i++) {
        const s = dropletSeeds[i];
        const f = (s.phase + t * s.speed) % 1.0;
        const fall = f * f;
        posAttr.setXYZ(
          i,
          s.xBase * (1 + f * 0.16),
          WATERFALL_TOP_Y - fall * drop,
          CLIFF_LIP_Z + 2.0 + Math.pow(fall, 0.72) * 20.5 + s.zOff * (0.4 + f)
        );
      }
      posAttr.needsUpdate = true;
    }
  });

  useEffect(() => {
    return () => {
      upperGeo.dispose();
      cascades.forEach((c) => c.geo.dispose());
      dropletGeo.dispose();
      dropletTex.dispose();
    };
  }, [upperGeo, cascades, dropletGeo, dropletTex]);

  return (
    <group name="nuranang-multistage-waterfall">
      <mesh geometry={upperGeo}>
        <meshStandardMaterial color="#4e7482" roughness={0.22} metalness={0.32} transparent opacity={0.92} />
      </mesh>

      {cascades.map((c, idx) => (
        <mesh key={idx} geometry={c.geo}>
          <shaderMaterial
            ref={(el) => {
              matRefs.current[idx] = el;
            }}
            vertexShader={waterfallVertexShader}
            fragmentShader={waterfallFragmentShader}
            uniforms={c.uniforms}
            transparent
            depthWrite={false}
            side={THREE.DoubleSide}
            fog
          />
        </mesh>
      ))}

      <points ref={dropletsRef} geometry={dropletGeo}>
        <pointsMaterial
          map={dropletTex}
          color="#edf5f9"
          size={1.65}
          sizeAttenuation
          transparent
          opacity={0.62}
          depthWrite={false}
        />
      </points>
    </group>
  );
}
