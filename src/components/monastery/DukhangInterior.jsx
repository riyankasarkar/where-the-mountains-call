import React, { useMemo } from 'react';
import * as THREE from 'three';

/**
 * Respectful architectural interior of the Dukhang Assembly Hall:
 * - Colossal gilded seated Buddha statue on a tiered lotus pedestal against the northern wall
 * - Tall red-lacquered sanctuary columns with gold capitals
 * - Soft hanging thangka banners & warm butter-lamp shrine glow
 *
 * Proportioned to sit cleanly inside the ground-floor assembly hall behind the open portico.
 */
export function DukhangInterior({ materials }) {
  const thangkaTex = useMemo(() => {
    const canvas = document.createElement('canvas');
    canvas.width = 128;
    canvas.height = 256;
    const ctx = canvas.getContext('2d');
    ctx.fillStyle = '#5e1a18';
    ctx.fillRect(0, 0, 128, 256);
    ctx.strokeStyle = '#d4a632';
    ctx.lineWidth = 6;
    ctx.strokeRect(10, 10, 108, 236);
    ctx.fillStyle = '#1f446b';
    ctx.fillRect(22, 34, 84, 168);
    // Stylized peaceful golden halo motif
    ctx.beginPath();
    ctx.arc(64, 104, 28, 0, Math.PI * 2);
    ctx.fillStyle = '#d8ae42';
    ctx.fill();
    ctx.beginPath();
    ctx.arc(64, 104, 18, 0, Math.PI * 2);
    ctx.fillStyle = '#9c2c24';
    ctx.fill();
    ctx.fillStyle = '#e5c158';
    ctx.fillRect(42, 134, 44, 46);
    const tex = new THREE.CanvasTexture(canvas);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.needsUpdate = true;
    return tex;
  }, []);

  const lampPositions = [-2.2, -1.1, 0, 1.1, 2.2];

  return (
    <group name="dukhang-sanctuary-interior" position={[0, 2.2, 1.5]}>
      {/* Warm dark wooden sanctuary floor & back alcove */}
      <mesh position={[0, 0.08, 0]} receiveShadow>
        <boxGeometry args={[17.2, 0.16, 15.8]} />
        <meshStandardMaterial color="#3c261c" roughness={0.86} />
      </mesh>
      <mesh position={[0, 4.6, -7.6]}>
        <boxGeometry args={[17.2, 9.2, 0.4]} />
        <meshStandardMaterial color="#4c1916" roughness={0.88} />
      </mesh>
      {/* Side interior walls lined with deep maroon lacquer */}
      {[-8.4, 8.4].map((sx) => (
        <mesh key={sx} position={[sx, 4.6, 0]}>
          <boxGeometry args={[0.4, 9.2, 15.8]} />
          <meshStandardMaterial color="#4c1916" roughness={0.88} />
        </mesh>
      ))}
      {/* Sanctuary ceiling */}
      <mesh position={[0, 8.8, 0]}>
        <boxGeometry args={[17.2, 0.35, 15.8]} />
        <meshStandardMaterial color="#2f1c16" roughness={0.9} />
      </mesh>

      {/* Warm subtle golden ambient light illuminating the statue respectfully */}
      <pointLight position={[0, 5.2, -2.5]} intensity={32} distance={22} decay={2} color="#ffd58c" />
      <pointLight position={[0, 2.2, 1.8]} intensity={14} distance={14} decay={2} color="#ffba63" />

      {/* Tall interior red-lacquered sanctuary columns flanking the aisle */}
      {[-3.8, 3.8].map((cx) =>
        [-2.8, 2.0, 5.8].map((cz) => (
          <group key={`${cx}-${cz}`} position={[cx, 0, cz]}>
            <mesh position={[0, 4.3, 0]} castShadow>
              <cylinderGeometry args={[0.28, 0.33, 8.6, 10]} />
              <primitive object={materials.redAccent} attach="material" />
            </mesh>
            <mesh position={[0, 8.2, 0]}>
              <boxGeometry args={[1.05, 0.36, 0.82]} />
              <primitive object={materials.gildedBronze} attach="material" />
            </mesh>
          </group>
        ))
      )}

      {/* Flanking hanging traditional thangka scroll banners */}
      {[-5.6, -2.6, 2.6, 5.6].map((tx, i) => (
        <mesh key={i} position={[tx, 5.2, -7.25]}>
          <planeGeometry args={[1.35, 2.7]} />
          <meshStandardMaterial map={thangkaTex} roughness={0.78} />
        </mesh>
      ))}

      {/* Colossal Gilded Seated Buddha Statue (proportional to ~18 ft Tawang Buddha) */}
      <group name="golden-buddha-shrine" position={[0, 0.16, -4.7]}>
        {/* Multi-tiered crimson & gold throne base */}
        <mesh position={[0, 0.55, 0]} castShadow receiveShadow>
          <boxGeometry args={[5.4, 1.1, 3.8]} />
          <primitive object={materials.redAccent} attach="material" />
        </mesh>
        <mesh position={[0, 1.28, 0]}>
          <boxGeometry args={[4.6, 0.38, 3.2]} />
          <primitive object={materials.gildedBronze} attach="material" />
        </mesh>
        {/* Sculpted golden lotus seat cushion */}
        <mesh position={[0, 1.72, 0.05]}>
          <cylinderGeometry args={[2.05, 1.75, 0.55, 18]} />
          <primitive object={materials.gildedBronze} attach="material" />
        </mesh>

        {/* Cross-legged padmasana base silhouette */}
        <mesh position={[0, 2.28, 0.25]} scale={[1.35, 0.52, 0.92]}>
          <sphereGeometry args={[1.45, 18, 12]} />
          <primitive object={materials.gildedBronze} attach="material" />
        </mesh>
        {/* Broad serene torso in draped monastic robes */}
        <mesh position={[0, 3.55, 0]} castShadow>
          <cylinderGeometry args={[0.92, 1.25, 2.2, 16]} />
          <primitive object={materials.gildedBronze} attach="material" />
        </mesh>
        {/* Shoulders & folded meditative arms */}
        <mesh position={[0, 4.45, 0]} scale={[1.32, 0.65, 0.72]}>
          <sphereGeometry args={[0.98, 16, 12]} />
          <primitive object={materials.gildedBronze} attach="material" />
        </mesh>
        {/* Head & traditional ushnisha crown */}
        <mesh position={[0, 5.42, 0.08]}>
          <sphereGeometry args={[0.64, 16, 16]} />
          <primitive object={materials.gildedBronze} attach="material" />
        </mesh>
        <mesh position={[0, 6.08, 0.06]}>
          <sphereGeometry args={[0.3, 12, 12]} />
          <primitive object={materials.gildedBronze} attach="material" />
        </mesh>
        {/* Ornate golden circular nimbus / aureole halo backdrop */}
        <mesh position={[0, 4.95, -1.05]}>
          <torusGeometry args={[2.05, 0.14, 10, 32]} />
          <primitive object={materials.gildedBronze} attach="material" />
        </mesh>
        <mesh position={[0, 4.95, -1.1]}>
          <circleGeometry args={[1.95, 28]} />
          <meshStandardMaterial color="#8c6821" roughness={0.55} metalness={0.55} />
        </mesh>
      </group>

      {/* Subtle warm butter-lamp offering table before the shrine */}
      <group position={[0, 0.16, -1.45]}>
        <mesh position={[0, 0.42, 0]}>
          <boxGeometry args={[6.4, 0.84, 1.2]} />
          <primitive object={materials.redAccent} attach="material" />
        </mesh>
        {lampPositions.map((lx, idx) => (
          <group key={idx} position={[lx, 0.92, 0]}>
            <mesh>
              <cylinderGeometry args={[0.14, 0.1, 0.18, 10]} />
              <primitive object={materials.gildedBronze} attach="material" />
            </mesh>
            <mesh position={[0, 0.16, 0]}>
              <sphereGeometry args={[0.065, 8, 8]} />
              <meshBasicMaterial color="#ffe2a3" />
            </mesh>
          </group>
        ))}
      </group>
    </group>
  );
}
