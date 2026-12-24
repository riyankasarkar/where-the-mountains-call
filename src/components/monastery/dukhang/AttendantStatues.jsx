import React from 'react';
import * as THREE from 'three';

/**
 * Standing principal Buddhist disciple statue representing Sariputra (wisdom)
 * or Maudgalyayana (spiritual power), positioned symmetrically beside the
 * central Shakyamuni Buddha inside the Dukhang.
 *
 * Each holds a traditional ringed monastic staff (khakkhara) and alms begging bowl.
 */
function DiscipleStatue({ position, mirror = false, robeMat, goldMat, bowlColor = '#212b36' }) {
  const side = mirror ? -1 : 1;

  return (
    <group position={position} rotation={[0, mirror ? -0.18 : 0.18, 0]}>
      {/* Carved lotus standing pedestal */}
      <mesh position={[0, 0.34, 0]} castShadow receiveShadow>
        <boxGeometry args={[1.9, 0.68, 1.75]} />
        <meshStandardMaterial color="#6a1a16" roughness={0.62} />
      </mesh>
      <mesh position={[0, 0.8, 0]} castShadow>
        <cylinderGeometry args={[0.88, 0.72, 0.42, 20]} />
        <primitive object={goldMat} attach="material" />
      </mesh>

      {/* Flowing pleated standing monastic robe (outer kasaya) */}
      <mesh position={[0, 2.38, 0]} castShadow receiveShadow>
        <cylinderGeometry args={[0.48, 0.78, 2.75, 18]} />
        <primitive object={robeMat} attach="material" />
      </mesh>
      {/* Draped saffron diagonal shawl accent */}
      <mesh position={[side * -0.04, 3.02, 0.06]} rotation={[0.05, 0, side * 0.25]}>
        <cylinderGeometry args={[0.5, 0.56, 1.28, 16, 1, false, -0.8, Math.PI * 1.4]} />
        <primitive object={goldMat} attach="material" />
      </mesh>

      {/* Serene shoulders & arms */}
      <mesh position={[0, 3.55, 0]} scale={[1.18, 0.62, 0.68]}>
        <sphereGeometry args={[0.52, 16, 10]} />
        <primitive object={robeMat} attach="material" />
      </mesh>

      {/* Neck & serene shaved monastic head with elongated ears */}
      <mesh position={[0, 4.04, 0]}>
        <cylinderGeometry args={[0.16, 0.2, 0.36, 12]} />
        <primitive object={goldMat} attach="material" />
      </mesh>
      <group position={[0, 4.46, 0.02]}>
        <mesh scale={[0.92, 1.06, 0.96]} castShadow>
          <sphereGeometry args={[0.36, 18, 14]} />
          <primitive object={goldMat} attach="material" />
        </mesh>
        {/* Subtle downcast eyes */}
        {[-0.12, 0.12].map((ex) => (
          <mesh key={ex} position={[ex, 0.02, 0.32]} rotation={[Math.PI * 0.92, 0, 0]}>
            <torusGeometry args={[0.05, 0.012, 5, 10, Math.PI]} />
            <meshStandardMaterial color="#1d222b" roughness={0.5} />
          </mesh>
        ))}
        {/* Delicate elongated earlobes */}
        {[-0.33, 0.33].map((ex) => (
          <mesh key={ex} position={[ex, -0.06, -0.02]} scale={[0.35, 1.15, 0.5]}>
            <capsuleGeometry args={[0.08, 0.22, 5, 8]} />
            <primitive object={goldMat} attach="material" />
          </mesh>
        ))}
      </group>

      {/* Inner arm holding traditional alms begging bowl (patra) */}
      <group position={[side * -0.58, 3.12, 0.34]}>
        <mesh rotation={[0.55, 0, side * -0.25]}>
          <capsuleGeometry args={[0.13, 0.65, 6, 10]} />
          <primitive object={robeMat} attach="material" />
        </mesh>
        <mesh position={[side * 0.16, -0.22, 0.36]}>
          <sphereGeometry args={[0.28, 16, 12, 0, Math.PI * 2, Math.PI * 0.36, Math.PI * 0.64]} />
          <meshStandardMaterial color={bowlColor} roughness={0.28} metalness={0.8} side={THREE.DoubleSide} />
        </mesh>
      </group>

      {/* Outer arm holding the tall traditional ringed monastic staff (khakkhara) */}
      <group position={[side * 0.64, 3.1, 0.28]}>
        <mesh rotation={[0.3, 0, side * 0.18]}>
          <capsuleGeometry args={[0.13, 0.62, 6, 10]} />
          <primitive object={robeMat} attach="material" />
        </mesh>
        <group position={[side * 0.16, -0.35, 0.22]}>
          <mesh position={[0, 0.15, 0]} castShadow>
            <cylinderGeometry args={[0.042, 0.048, 3.9, 8]} />
            <primitive object={goldMat} attach="material" />
          </mesh>
          {/* Ringed khakkhara finial */}
          <mesh position={[0, 2.24, 0]}>
            <torusGeometry args={[0.22, 0.032, 8, 18]} />
            <primitive object={goldMat} attach="material" />
          </mesh>
          <mesh position={[0, 2.24, 0]}>
            <sphereGeometry args={[0.09, 8, 8]} />
            <primitive object={goldMat} attach="material" />
          </mesh>
        </group>
      </group>

      {/* Delicate golden head nimbus behind each attendant */}
      <mesh position={[0, 4.44, -0.45]}>
        <torusGeometry args={[0.68, 0.055, 8, 24]} />
        <primitive object={goldMat} attach="material" />
      </mesh>
    </group>
  );
}

export function AttendantStatues({ materials }) {
  return (
    <group name="principal-attendants-sariputra-maudgalyayana">
      {/* Sariputra (traditionally to the Buddha's right / viewer's left) */}
      <DiscipleStatue
        position={[-4.55, 0, -0.2]}
        mirror={false}
        robeMat={materials.saffronRobe}
        goldMat={materials.gildedGold}
      />
      {/* Maudgalyayana (traditionally to the Buddha's left / viewer's right) */}
      <DiscipleStatue
        position={[4.55, 0, -0.2]}
        mirror={true}
        robeMat={materials.crimsonRobe}
        goldMat={materials.gildedGold}
      />
    </group>
  );
}
