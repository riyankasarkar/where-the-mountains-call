import React, { useEffect, useMemo, useRef } from 'react';
import * as THREE from 'three';
import { createRng } from '../../utils/math';
import { getRoadCenterX, getWorldHeight, getWorldNormal } from '../../world/tawangGeography';

/**
 * Scene 03 Context: Distant terraced Tawang hillside settlement clustered naturally
 * across the gradual eastern descending slope (never on the cliff ravines).
 * Instanced into just 2 draw calls (plaster walls + pitched tin/slate roofs).
 */
export function TawangSettlement() {
  const wallRef = useRef();
  const roofRef = useRef();

  const { wallGeo, roofGeo, houses } = useMemo(() => {
    const wGeo = new THREE.BoxGeometry(1, 1, 1);
    wGeo.translate(0, 0.5, 0);
    const rGeo = new THREE.ConeGeometry(0.84, 0.55, 4);
    rGeo.rotateY(Math.PI / 4);
    rGeo.translate(0, 0.25, 0);

    const rng = createRng(71204);
    const list = [];
    const wallPalette = [
      new THREE.Color('#dad6ca'),
      new THREE.Color('#cfc6b4'),
      new THREE.Color('#c8baa3'),
      new THREE.Color('#d2c29d'),
    ];
    const roofPalette = [
      new THREE.Color('#4a5c63'),
      new THREE.Color('#6a4c3e'),
      new THREE.Color('#3f5149'),
      new THREE.Color('#5a5a58'),
    ];

    let attempts = 0;
    while (list.length < 92 && attempts < 1400) {
      attempts++;
      const x = 110 + rng() * 195;
      const z = -60 - rng() * 265;
      // Keep highway corridor clear
      if (Math.abs(x - getRoadCenterX(z)) < 14) continue;
      // Keep monastery spur plateau clear
      if (x < 95 && z < -250 && z > -360) continue;

      const { slope } = getWorldNormal(x, z, 2.2);
      if (slope > 0.34) continue;

      const y = getWorldHeight(x, z);
      const sx = 4.2 + rng() * 4.8;
      const sz = 4.0 + rng() * 4.5;
      const sy = 2.8 + rng() * 3.4;

      list.push({
        x,
        y: y - 0.55,
        z,
        sx,
        sy,
        sz,
        rotY: rng() * Math.PI,
        wallColor: wallPalette[Math.floor(rng() * wallPalette.length)],
        roofColor: roofPalette[Math.floor(rng() * roofPalette.length)],
      });
    }

    return { wallGeo: wGeo, roofGeo: rGeo, houses: list };
  }, []);

  useEffect(() => {
    const dummy = new THREE.Object3D();
    houses.forEach((h, i) => {
      dummy.position.set(h.x, h.y, h.z);
      dummy.rotation.set(0, h.rotY, 0);
      dummy.scale.set(h.sx, h.sy, h.sz);
      dummy.updateMatrix();
      wallRef.current?.setMatrixAt(i, dummy.matrix);
      wallRef.current?.setColorAt(i, h.wallColor);

      dummy.position.set(h.x, h.y + h.sy - 0.05, h.z);
      dummy.scale.set(h.sx * 1.12, 2.2, h.sz * 1.12);
      dummy.updateMatrix();
      roofRef.current?.setMatrixAt(i, dummy.matrix);
      roofRef.current?.setColorAt(i, h.roofColor);
    });
    if (wallRef.current) {
      wallRef.current.instanceMatrix.needsUpdate = true;
      if (wallRef.current.instanceColor) wallRef.current.instanceColor.needsUpdate = true;
    }
    if (roofRef.current) {
      roofRef.current.instanceMatrix.needsUpdate = true;
      if (roofRef.current.instanceColor) roofRef.current.instanceColor.needsUpdate = true;
    }
  }, [houses]);

  useEffect(() => {
    return () => {
      wallGeo.dispose();
      roofGeo.dispose();
    };
  }, [wallGeo, roofGeo]);

  return (
    <group name="tawang-eastern-settlement">
      <instancedMesh ref={wallRef} args={[wallGeo, undefined, houses.length]} castShadow receiveShadow>
        <meshStandardMaterial roughness={0.92} />
      </instancedMesh>
      <instancedMesh ref={roofRef} args={[roofGeo, undefined, houses.length]} castShadow receiveShadow>
        <meshStandardMaterial roughness={0.72} metalness={0.22} />
      </instancedMesh>
    </group>
  );
}
