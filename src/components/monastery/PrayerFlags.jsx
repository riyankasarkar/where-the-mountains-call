import React, { useEffect, useMemo, useRef } from 'react';
import * as THREE from 'three';
import { useFrame } from '@react-three/fiber';

// Authentic five-element Tibetan prayer flag order: Blue, White, Red, Green, Yellow
const FLAG_COLORS = ['#2b5f9e', '#e7e4dc', '#ab2f28', '#2a7047', '#d8a62c'];

/**
 * Draped catenary strings of fluttering Himalayan prayer flags (lungta)
 * strung naturally across the monastery courtyard, chorten, and Kakaling overlook.
 */
export function PrayerFlags() {
  const timeRef = useRef({ value: 0 });

  const strings = useMemo(
    () => [
      { a: new THREE.Vector3(-12.5, 6.2, 24.5), b: new THREE.Vector3(-15.5, 11.2, 1.5), sag: 2.3, count: 22 },
      { a: new THREE.Vector3(15.5, 11.2, 1.5), b: new THREE.Vector3(11.2, 4.8, 21.5), sag: 2.1, count: 20 },
      { a: new THREE.Vector3(-12.5, 6.2, 24.5), b: new THREE.Vector3(-5.0, 6.8, 36.5), sag: 1.4, count: 16 },
      { a: new THREE.Vector3(11.2, 4.8, 21.5), b: new THREE.Vector3(5.0, 6.8, 36.5), sag: 1.5, count: 16 },
      { a: new THREE.Vector3(-15.5, 12.2, 1.5), b: new THREE.Vector3(15.5, 12.2, 1.5), sag: 3.1, count: 28 },
    ],
    []
  );

  const { flagGeo, cordGeos, totalFlags } = useMemo(() => {
    const fGeo = new THREE.PlaneGeometry(0.68, 0.86, 2, 2);
    fGeo.translate(0, -0.43, 0);

    const cords = strings.map((s) => {
      const pts = [];
      for (let i = 0; i <= 14; i++) {
        const t = i / 14;
        const p = new THREE.Vector3().lerpVectors(s.a, s.b, t);
        p.y -= Math.sin(t * Math.PI) * s.sag;
        pts.push(p);
      }
      return new THREE.BufferGeometry().setFromPoints(pts);
    });

    const total = strings.reduce((acc, s) => acc + s.count, 0);
    return { flagGeo: fGeo, cordGeos: cords, totalFlags: total };
  }, [strings]);

  const instRef = useRef();

  useEffect(() => {
    if (!instRef.current) return;
    const dummy = new THREE.Object3D();
    const color = new THREE.Color();
    let idx = 0;

    strings.forEach((s) => {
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
        instRef.current.setMatrixAt(idx, dummy.matrix);

        color.set(FLAG_COLORS[(i - 1) % FLAG_COLORS.length]);
        instRef.current.setColorAt(idx, color);
        idx++;
      }
    });

    instRef.current.instanceMatrix.needsUpdate = true;
    if (instRef.current.instanceColor) instRef.current.instanceColor.needsUpdate = true;
  }, [strings]);

  const material = useMemo(() => {
    const m = new THREE.MeshStandardMaterial({
      roughness: 0.92,
      metalness: 0.0,
      side: THREE.DoubleSide,
    });
    m.onBeforeCompile = (shader) => {
      shader.uniforms.uFlagTime = timeRef.current;
      shader.vertexShader = shader.vertexShader
        .replace(
          '#include <common>',
          `#include <common>
           uniform float uFlagTime;`
        )
        .replace(
          '#include <begin_vertex>',
          `#include <begin_vertex>
           #ifdef USE_INSTANCING
             vec3 ip = vec3(instanceMatrix[3][0], instanceMatrix[3][1], instanceMatrix[3][2]);
             float flutter = clamp(-position.y / 0.86, 0.0, 1.0);
             float wave = sin(uFlagTime * 4.4 + ip.x * 0.65 + ip.z * 0.45) * 0.22;
             transformed.z += wave * flutter;
             transformed.x += cos(uFlagTime * 3.1 + ip.z * 0.5) * 0.05 * flutter;
           #endif`
        );
    };
    m.customProgramCacheKey = () => 'himalayan-prayer-flags-v1';
    return m;
  }, []);

  useFrame((_, delta) => {
    timeRef.current.value += Math.min(delta, 0.05);
  });

  useEffect(() => {
    return () => {
      flagGeo.dispose();
      cordGeos.forEach((c) => c.dispose());
      material.dispose();
    };
  }, [flagGeo, cordGeos, material]);

  return (
    <group name="prayer-flags">
      {cordGeos.map((geo, i) => (
        <line key={i} geometry={geo}>
          <lineBasicMaterial color="#3c3a36" />
        </line>
      ))}
      <instancedMesh ref={instRef} args={[flagGeo, material, totalFlags]} castShadow />
    </group>
  );
}
