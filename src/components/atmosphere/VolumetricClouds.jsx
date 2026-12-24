import React, { useEffect, useMemo, useRef } from 'react';
import * as THREE from 'three';
import { useFrame } from '@react-three/fiber';
import { createRng } from '../../utils/math';
import { createCloudTexture } from '../../terrain/textures';
import { getValleyCenterX } from '../../terrain/elevation';

/**
 * Layered volumetric-style Himalayan cloud decks:
 * - Uses 3 distinct procedural puff textures (billow, stratus, wisp) to avoid repetition
 * - Composes hero & midground cloud banks from multi-puff depth clusters
 * - Directional shading tints (subtle sunlit rim, cool slate underside)
 * - Drift vector (+X, -Z) matched directly to terrain cloud shadows
 */
export function VolumetricClouds({ count = 56 }) {
  const groupRef = useRef();
  const materialsRef = useRef([]);

  const textures = useMemo(
    () => ({
      billow: createCloudTexture(256, 'billow'),
      stratus: createCloudTexture(256, 'stratus'),
      wisp: createCloudTexture(256, 'wisp'),
    }),
    []
  );

  const puffs = useMemo(() => {
    const rng = createRng(55812);
    const items = [];

    const pushCluster = (idPrefix, cx, cy, cz, baseW, baseH, opacity, speed, tint, variant) => {
      // Main sculpted puff
      items.push({
        id: `${idPrefix}-main`,
        x: cx,
        y: cy,
        z: cz,
        sx: baseW,
        sy: baseH,
        rotZ: (rng() - 0.5) * 0.16,
        speedX: speed,
        speedZ: -speed * 0.36,
        baseOpacity: opacity,
        phase: rng() * Math.PI * 2,
        tint,
        variant,
      });

      // Lower cool shadowed belly puff slightly behind for layered thickness
      items.push({
        id: `${idPrefix}-base`,
        x: cx + (rng() - 0.5) * baseW * 0.24,
        y: cy - baseH * 0.14,
        z: cz - 6 - rng() * 12,
        sx: baseW * 0.86,
        sy: baseH * 0.78,
        rotZ: (rng() - 0.5) * 0.2,
        speedX: speed,
        speedZ: -speed * 0.36,
        baseOpacity: opacity * 0.72,
        phase: rng() * Math.PI * 2,
        tint: '#becbd5',
        variant: 'stratus',
      });
    };

    // Choreographed ACT 1 -> ACT 2 multi-depth cloud corridor (preserved camera timing)
    const corridor = [
      { x: getValleyCenterX(345) - 96, y: 185, z: 342, w: 220, h: 78, op: 0.4, spd: 1.2, tint: '#ebe9e4', v: 'stratus' },
      { x: getValleyCenterX(332) + 88, y: 180, z: 328, w: 230, h: 80, op: 0.38, spd: 1.38, tint: '#e9eaeb', v: 'billow' },
      { x: getValleyCenterX(312) + 4, y: 174, z: 310, w: 186, h: 60, op: 0.28, spd: 1.5, tint: '#eef0f0', v: 'wisp' },
      { x: getValleyCenterX(278) - 66, y: 168, z: 278, w: 162, h: 64, op: 0.36, spd: 1.65, tint: '#e6ecef', v: 'billow' },
      { x: getValleyCenterX(264) + 72, y: 160, z: 262, w: 172, h: 66, op: 0.35, spd: 1.45, tint: '#eae9e5', v: 'stratus' },
      { x: getValleyCenterX(234) - 42, y: 150, z: 234, w: 150, h: 56, op: 0.28, spd: 1.85, tint: '#e2eaef', v: 'wisp' },
      { x: getValleyCenterX(218) + 64, y: 146, z: 218, w: 166, h: 62, op: 0.32, spd: 1.4, tint: '#e9ecec', v: 'billow' },
      { x: getValleyCenterX(188) - 86, y: 136, z: 188, w: 178, h: 70, op: 0.3, spd: 1.25, tint: '#dfe8ee', v: 'stratus' },
      { x: getValleyCenterX(166) + 84, y: 134, z: 166, w: 168, h: 64, op: 0.29, spd: 1.55, tint: '#e9e8e3', v: 'wisp' },
    ];

    corridor.forEach((c, idx) => pushCluster(`corridor-${idx}`, c.x, c.y, c.z, c.w, c.h, c.op, c.spd, c.tint, c.v));

    // Basin & distant horizon cloud strata
    const variantCycle = ['billow', 'stratus', 'wisp'];
    for (let i = 0; i < count; i++) {
      const isDistant = i > count * 0.48;
      const x = isDistant ? (rng() * 2 - 1) * 1080 : (rng() * 2 - 1) * 580;
      const z = isDistant ? -290 - rng() * 760 : -390 + rng() * 720;
      const y = isDistant ? 168 + rng() * 98 : 134 + rng() * 74;

      const scaleX = isDistant ? 235 + rng() * 255 : 135 + rng() * 155;
      const scaleY = scaleX * (0.29 + rng() * 0.14);
      const speed = 0.9 + rng() * 1.65;
      const variant = variantCycle[i % 3];
      const tint = rng() > 0.42 ? '#e1e9ee' : '#ece9e2';
      const op = isDistant ? 0.28 + rng() * 0.16 : 0.2 + rng() * 0.15;

      if (isDistant && i % 2 === 0) {
        pushCluster(`cloud-${i}`, x, y, z, scaleX, scaleY, op, speed, tint, variant);
      } else {
        items.push({
          id: `cloud-${i}`,
          x,
          y,
          z,
          sx: scaleX,
          sy: scaleY,
          rotZ: (rng() - 0.5) * 0.22,
          speedX: speed,
          speedZ: -speed * 0.36,
          baseOpacity: op,
          phase: rng() * Math.PI * 2,
          tint,
          variant,
        });
      }
    }

    return items;
  }, [count]);

  const tempWorldPos = useMemo(() => new THREE.Vector3(), []);

  useFrame((state, delta) => {
    const dt = Math.min(delta, 0.05);
    const camPos = state.camera.position;
    const group = groupRef.current;
    if (!group) return;

    const children = group.children;
    for (let i = 0; i < children.length; i++) {
      const sprite = children[i];
      const data = puffs[i];
      if (!data) continue;

      sprite.position.x += data.speedX * dt;
      sprite.position.z += data.speedZ * dt;
      // Wrap continuously around the moving camera across the entire 9 km Himalayan corridor
      const dx = sprite.position.x - camPos.x;
      const dz = sprite.position.z - camPos.z;
      if (dx > 960) sprite.position.x -= 1920;
      else if (dx < -960) sprite.position.x += 1920;
      if (dz > 780) sprite.position.z -= 1560;
      else if (dz < -780) sprite.position.z += 1560;

      sprite.position.y = data.y + Math.sin(state.clock.elapsedTime * 0.16 + data.phase) * 1.8;

      // Soft dissolve near the camera lens to eliminate hard popping during Act II descent
      sprite.getWorldPosition(tempWorldPos);
      const dist = tempWorldPos.distanceTo(camPos);
      const nearFade = THREE.MathUtils.smoothstep(dist, 26, 98);
      const mat = materialsRef.current[i];
      if (mat) {
        mat.opacity = data.baseOpacity * nearFade;
      }
    }
  });

  useEffect(() => {
    return () => {
      textures.billow.dispose();
      textures.stratus.dispose();
      textures.wisp.dispose();
    };
  }, [textures]);

  return (
    <group ref={groupRef} name="volumetric-clouds">
      {puffs.map((c, idx) => (
        <sprite key={c.id} position={[c.x, c.y, c.z]} scale={[c.sx, c.sy, 1]}>
          <spriteMaterial
            ref={(el) => {
              materialsRef.current[idx] = el;
            }}
            map={textures[c.variant]}
            color={c.tint}
            transparent
            opacity={c.baseOpacity}
            depthWrite={false}
            fog
            rotation={c.rotZ}
          />
        </sprite>
      ))}
    </group>
  );
}
