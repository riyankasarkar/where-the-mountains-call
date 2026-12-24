import React, { useEffect, useMemo, useRef } from 'react';
import * as THREE from 'three';
import { useFrame } from '@react-three/fiber';
import { createRng } from '../../utils/math';

/**
 * Sparse, natural high-altitude Himalayan snowfall.
 * Follows the active camera softly with varied flake sizes, wind drift,
 * and falls cleanly to zero opacity inside the warm lush Nuranang Falls gorge.
 */
export function SnowfallParticles({ count = 460, intensityRef }) {
  const pointsRef = useRef();
  const matRef = useRef();

  const { geo, tex, seeds } = useMemo(() => {
    const rng = createRng(202612);
    const positions = new Float32Array(count * 3);
    const sList = [];

    for (let i = 0; i < count; i++) {
      const rx = (rng() - 0.5) * 180;
      const ry = (rng() - 0.5) * 110;
      const rz = (rng() - 0.5) * 180;
      positions[i * 3] = rx;
      positions[i * 3 + 1] = ry;
      positions[i * 3 + 2] = rz;
      sList.push({
        ox: rx,
        oy: ry,
        oz: rz,
        fallSpeed: 2.8 + rng() * 3.4,
        driftPhase: rng() * Math.PI * 2,
        driftAmp: 1.5 + rng() * 3.5,
      });
    }

    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3));

    // Soft feathered snowflake disc texture
    const canvas = document.createElement('canvas');
    canvas.width = 32;
    canvas.height = 32;
    const ctx = canvas.getContext('2d');
    const grad = ctx.createRadialGradient(16, 16, 0, 16, 16, 16);
    grad.addColorStop(0, 'rgba(255,255,255,0.95)');
    grad.addColorStop(0.5, 'rgba(240,246,252,0.48)');
    grad.addColorStop(1, 'rgba(240,246,252,0)');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 32, 32);

    const texture = new THREE.CanvasTexture(canvas);
    texture.needsUpdate = true;

    return { geo: geometry, tex: texture, seeds: sList };
  }, [count]);

  useFrame((state, delta) => {
    const dt = Math.min(delta, 0.05);
    const strength = intensityRef?.current ?? 0.5;
    if (matRef.current) {
      matRef.current.opacity = THREE.MathUtils.lerp(matRef.current.opacity, strength * 0.62, dt * 3.0);
    }
    if (!pointsRef.current || strength < 0.02) return;

    const cam = state.camera.position;
    pointsRef.current.position.set(cam.x, cam.y, cam.z);

    const posAttr = pointsRef.current.geometry.attributes.position;
    const t = state.clock.elapsedTime;
    for (let i = 0; i < seeds.length; i++) {
      const s = seeds[i];
      let y = posAttr.getY(i) - s.fallSpeed * dt;
      if (y < -55) y = 55;
      const x = s.ox + Math.sin(t * 0.5 + s.driftPhase) * s.driftAmp + ((t * 2.2) % 180) - 90;
      const wrapX = ((x + 90) % 180 + 180) % 180 - 90;
      posAttr.setXYZ(i, wrapX, y, s.oz);
    }
    posAttr.needsUpdate = true;
  });

  useEffect(() => {
    return () => {
      geo.dispose();
      tex.dispose();
    };
  }, [geo, tex]);

  return (
    <points ref={pointsRef} geometry={geo} frustumCulled={false}>
      <pointsMaterial
        ref={matRef}
        map={tex}
        color="#f2f7fc"
        size={0.78}
        sizeAttenuation
        transparent
        opacity={0.42}
        depthWrite={false}
      />
    </points>
  );
}
