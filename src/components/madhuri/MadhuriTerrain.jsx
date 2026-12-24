import React, { useEffect, useMemo } from 'react';
import * as THREE from 'three';
import { clamp, lerp, smoothstep } from '../../utils/math';
import { fbm } from '../../utils/noise';
import { getMadhuriHeight, getMadhuriNormal, LAKE_LEVEL_Y, MADHURI_WORLD_SIZE } from './madhuriGeography';

/**
 * Rocky talus amphitheater surrounding Sangetsar Tso:
 *  - Dark wet pebble shoreline (never a white snowfield!)
 *  - Muted olive-green alpine moss & dark slate mountain flanks
 *  - Snow confined strictly to high upper peak ridges (y > 106 m)
 */
export function MadhuriTerrain({ segments = 216 }) {
  const geo = useMemo(() => {
    const g = new THREE.PlaneGeometry(MADHURI_WORLD_SIZE, MADHURI_WORLD_SIZE, segments, segments);
    g.rotateX(-Math.PI / 2);
    const pos = g.attributes.position;
    const colors = new Float32Array(pos.count * 3);

    const cWetShore = new THREE.Color('#2c3233');
    const cGravel = new THREE.Color('#5a5850');
    const cMoss = new THREE.Color('#344a2a');
    const cRock = new THREE.Color('#474d54');
    const cSnow = new THREE.Color('#ced8df');
    const out = new THREE.Color();

    for (let i = 0; i < pos.count; i++) {
      const x = pos.getX(i);
      const z = pos.getZ(i);
      const y = getMadhuriHeight(x, z);
      pos.setY(i, y);

      const { slope } = getMadhuriNormal(x, z, 2.0);
      const patch = fbm(x * 0.017 + 1.4, z * 0.017 - 2.9, 3) * 0.5 + 0.5;
      const micro = fbm(x * 0.055, z * 0.055, 3) * 0.5 + 0.5;

      out.copy(cGravel).lerp(cRock, smoothstep(0.22, 0.52, slope) * 0.82);
      if (y > LAKE_LEVEL_Y + 1.5 && y < 78 && slope < 0.36) {
        out.lerp(cMoss, (1 - smoothstep(42, 78, y)) * patch * 0.72);
      }
      if (y <= LAKE_LEVEL_Y + 2.8) {
        out.lerp(cWetShore, 1 - smoothstep(LAKE_LEVEL_Y - 1.0, LAKE_LEVEL_Y + 2.8, y));
      }

      // Snow ONLY on distant high peak crests — lake & surrounding rocky banks stay rich dark slate/green!
      const snowAlt = smoothstep(106, 152, y + (patch - 0.5) * 20);
      const snowSlope = 1 - smoothstep(0.32, 0.6, slope);
      out.lerp(cSnow, clamp(snowAlt * snowSlope * smoothstep(0.38, 0.72, patch) * 0.84, 0, 0.8));

      const shade = lerp(0.84, 1.08, micro);
      colors[i * 3] = out.r * shade;
      colors[i * 3 + 1] = out.g * shade;
      colors[i * 3 + 2] = out.b * shade;
    }

    g.setAttribute('color', new THREE.BufferAttribute(colors, 3));
    g.computeVertexNormals();
    return g;
  }, [segments]);

  useEffect(() => () => geo.dispose(), [geo]);

  return (
    <mesh geometry={geo} receiveShadow castShadow name="madhuri-terrain">
      <meshStandardMaterial vertexColors roughness={0.94} metalness={0.02} />
    </mesh>
  );
}
