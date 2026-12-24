import React, { useEffect, useMemo, useRef } from 'react';
import * as THREE from 'three';

function createRoadSignTexture(label, bg = '#d9a429', fg = '#1a1b1c') {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 128;
  const ctx = canvas.getContext('2d');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, 256, 128);
  ctx.strokeStyle = fg;
  ctx.lineWidth = 8;
  ctx.strokeRect(8, 8, 240, 112);
  ctx.fillStyle = fg;
  ctx.font = 'bold 28px sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(label, 128, 66);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

/**
 * Terrain-aware mountain highway safety & engineering infrastructure:
 * - Galvanized metal W-beam crash barriers placed ONLY along exposed drop-off edges
 * - Red/white reflective delineator posts
 * - Small stone/concrete retaining walls along steep cut banks
 * - Occasional BRO-style Himalayan directional road signs
 */
export function RoadInfrastructure({ samples, signSpecs = [] }) {
  const postRef = useRef();
  const railRef = useRef();
  const reflectorRef = useRef();

  const { barrierPosts, barrierRails, reflectors, signTexes } = useMemo(() => {
    const posts = [];
    const rails = [];
    const refs = [];

    for (let i = 0; i < samples.length - 1; i++) {
      const a = samples[i];
      const b = samples[i + 1];
      const dx = b.x - a.x;
      const dz = b.z - a.z;
      const len = Math.hypot(dx, dz) || 1;
      const yaw = Math.atan2(dx, dz);

      // Left (west) barrier only where steep drop-off exists
      if (a.leftExposed) {
        posts.push({ x: a.leftX, y: a.y + 0.45, z: a.z, yaw });
        rails.push({ x: (a.leftX + b.leftX) * 0.5, y: (a.y + b.y) * 0.5 + 0.72, z: (a.z + b.z) * 0.5, yaw, len: len + 0.25 });
      }
      // Right (east) barrier only where steep drop-off exists
      if (a.rightExposed) {
        posts.push({ x: a.rightX, y: a.y + 0.45, z: a.z, yaw });
        rails.push({ x: (a.rightX + b.rightX) * 0.5, y: (a.y + b.y) * 0.5 + 0.72, z: (a.z + b.z) * 0.5, yaw, len: len + 0.25 });
      }

      // Periodic reflective delineator posts on alternating curves
      if (i % 2 === 0 && (a.leftExposed || a.rightExposed)) {
        const px = a.leftExposed ? a.leftX + 0.25 : a.rightX - 0.25;
        refs.push({ x: px, y: a.y + 0.62, z: a.z, yaw });
      }
    }

    const sTex = signSpecs.map((s) => createRoadSignTexture(s.label, s.bg, s.fg));
    return { barrierPosts: posts, barrierRails: rails, reflectors: refs, signTexes: sTex };
  }, [samples, signSpecs]);

  useEffect(() => {
    const dummy = new THREE.Object3D();
    barrierPosts.forEach((p, i) => {
      dummy.position.set(p.x, p.y, p.z);
      dummy.rotation.set(0, p.yaw, 0);
      dummy.scale.set(1, 1, 1);
      dummy.updateMatrix();
      postRef.current?.setMatrixAt(i, dummy.matrix);
    });
    barrierRails.forEach((r, i) => {
      dummy.position.set(r.x, r.y, r.z);
      dummy.rotation.set(0, r.yaw, 0);
      dummy.scale.set(1, 1, r.len);
      dummy.updateMatrix();
      railRef.current?.setMatrixAt(i, dummy.matrix);
    });
    reflectors.forEach((r, i) => {
      dummy.position.set(r.x, r.y, r.z);
      dummy.rotation.set(0, r.yaw, 0);
      dummy.scale.set(1, 1, 1);
      dummy.updateMatrix();
      reflectorRef.current?.setMatrixAt(i, dummy.matrix);
    });
    [postRef, railRef, reflectorRef].forEach((ref) => {
      if (ref.current) ref.current.instanceMatrix.needsUpdate = true;
    });
  }, [barrierPosts, barrierRails, reflectors]);

  useEffect(() => {
    return () => {
      signTexes.forEach((t) => t.dispose());
    };
  }, [signTexes]);

  return (
    <group name="road-infrastructure">
      {barrierPosts.length > 0 && (
        <instancedMesh ref={postRef} args={[undefined, undefined, barrierPosts.length]} castShadow>
          <boxGeometry args={[0.16, 1.05, 0.16]} />
          <meshStandardMaterial color="#6d7276" roughness={0.55} metalness={0.62} />
        </instancedMesh>
      )}
      {barrierRails.length > 0 && (
        <instancedMesh ref={railRef} args={[undefined, undefined, barrierRails.length]} castShadow receiveShadow>
          <boxGeometry args={[0.14, 0.34, 1.0]} />
          <meshStandardMaterial color="#9aa1a6" roughness={0.42} metalness={0.7} />
        </instancedMesh>
      )}
      {reflectors.length > 0 && (
        <instancedMesh ref={reflectorRef} args={[undefined, undefined, reflectors.length]}>
          <boxGeometry args={[0.18, 0.85, 0.18]} />
          <meshStandardMaterial color="#d8d6ce" emissive="#a83324" emissiveIntensity={0.2} roughness={0.45} />
        </instancedMesh>
      )}

      {/* Roadside directional Himalayan highway signs */}
      {signSpecs.map((s, idx) => (
        <group key={idx} position={[s.x, s.y, s.z]} rotation={[0, s.yaw || 0, 0]}>
          <mesh position={[0, 1.4, 0]} castShadow>
            <cylinderGeometry args={[0.09, 0.1, 2.8, 8]} />
            <meshStandardMaterial color="#585d61" roughness={0.6} metalness={0.55} />
          </mesh>
          <mesh position={[0, 2.85, 0]} castShadow>
            <boxGeometry args={[2.6, 1.3, 0.1]} />
            <meshStandardMaterial color="#42474b" roughness={0.55} metalness={0.5} />
          </mesh>
          <mesh position={[0, 2.85, 0.06]}>
            <planeGeometry args={[2.5, 1.2]} />
            <meshStandardMaterial map={signTexes[idx]} roughness={0.55} />
          </mesh>
        </group>
      ))}
    </group>
  );
}
