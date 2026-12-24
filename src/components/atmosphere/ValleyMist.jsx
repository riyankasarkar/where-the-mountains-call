import React, { useEffect, useMemo, useRef } from 'react';
import * as THREE from 'three';
import { useFrame } from '@react-three/fiber';
import { createRng } from '../../utils/math';
import { createMistTexture } from '../../terrain/textures';
import { getValleyCenterX, WATER_LEVEL } from '../../terrain/elevation';

/**
 * Restrained drifting mist woven delicately between mountain ridges and gorge pockets.
 * Kept translucent (0.08–0.18) so sharp ridge silhouettes and green forest detail remain crisp.
 */
export function ValleyMist({ count = 30 }) {
  const groupRef = useRef();
  const mistTexture = useMemo(() => createMistTexture(256), []);
  const materialsRef = useRef([]);

  const banks = useMemo(() => {
    const rng = createRng(77213);
    const items = [];

    for (let i = 0; i < count; i++) {
      const t = i / count;
      const isRidgeMist = i % 3 === 0;
      const z = 270 - t * 680 + (rng() - 0.5) * 44;
      const vx = getValleyCenterX(z);
      const x = isRidgeMist
        ? vx + (rng() > 0.5 ? 1 : -1) * (115 + rng() * 145)
        : vx + (rng() - 0.5) * 125;
      const y = isRidgeMist
        ? 44 + rng() * 34 // Tucked in saddles between mountain flanks
        : WATER_LEVEL + 6 + rng() * 24;

      const scaleX = isRidgeMist ? 165 + rng() * 170 : 120 + rng() * 145;
      const scaleY = isRidgeMist ? 44 + rng() * 34 : 34 + rng() * 32;

      items.push({
        id: `mist-${i}`,
        baseX: x,
        baseY: y,
        z,
        sx: scaleX,
        sy: scaleY,
        driftSpeed: 0.12 + rng() * 0.18,
        driftAmp: 12 + rng() * 22,
        phase: rng() * Math.PI * 2,
        baseOpacity: isRidgeMist ? 0.09 + rng() * 0.08 : 0.11 + rng() * 0.08,
        color: isRidgeMist ? '#9cb2c2' : '#a4b8c4',
      });
    }

    return items;
  }, [count]);

  const tempPos = useMemo(() => new THREE.Vector3(), []);

  useFrame((state) => {
    const time = state.clock.elapsedTime;
    const camPos = state.camera.position;
    const group = groupRef.current;
    if (!group) return;

    for (let i = 0; i < group.children.length; i++) {
      const sprite = group.children[i];
      const data = banks[i];
      if (!data) continue;

      sprite.position.x = data.baseX + Math.sin(time * data.driftSpeed + data.phase) * data.driftAmp;
      sprite.position.y = data.baseY + Math.cos(time * data.driftSpeed * 0.65 + data.phase) * 1.9;

      sprite.getWorldPosition(tempPos);
      const dist = tempPos.distanceTo(camPos);
      const nearFade = THREE.MathUtils.smoothstep(dist, 22, 74);
      const mat = materialsRef.current[i];
      if (mat) {
        mat.opacity = data.baseOpacity * nearFade;
      }
    }
  });

  useEffect(() => {
    return () => {
      mistTexture.dispose();
    };
  }, [mistTexture]);

  return (
    <group ref={groupRef} name="valley-mist">
      {banks.map((b, idx) => (
        <sprite key={b.id} position={[b.baseX, b.baseY, b.z]} scale={[b.sx, b.sy, 1]}>
          <spriteMaterial
            ref={(el) => {
              materialsRef.current[idx] = el;
            }}
            map={mistTexture}
            color={b.color}
            transparent
            opacity={b.baseOpacity}
            depthWrite={false}
            fog
          />
        </sprite>
      ))}
    </group>
  );
}
