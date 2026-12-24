import React, { useEffect, useMemo, useRef } from 'react';
import * as THREE from 'three';

/**
 * Builds a traditional sculpted curled-petal shape for the double lotus throne.
 */
function createLotusPetalGeometry() {
  const shape = new THREE.Shape();
  shape.moveTo(0, 0);
  shape.quadraticCurveTo(0.22, 0.16, 0.18, 0.44);
  shape.quadraticCurveTo(0.08, 0.62, 0, 0.72);
  shape.quadraticCurveTo(-0.08, 0.62, -0.18, 0.44);
  shape.quadraticCurveTo(-0.22, 0.16, 0, 0);

  const geo = new THREE.ExtrudeGeometry(shape, {
    depth: 0.08,
    bevelEnabled: true,
    bevelThickness: 0.03,
    bevelSize: 0.025,
    bevelSegments: 2,
  });
  geo.center();
  return geo;
}

/**
 * Builds a dignified, anatomically harmonious LatheGeometry torso with
 * serene broad shoulders, subtle tapered waist, and natural monastic chest.
 */
function createTorsoGeometry() {
  const pts = [
    new THREE.Vector2(0.01, 0.0),
    new THREE.Vector2(1.02, 0.05),
    new THREE.Vector2(0.96, 0.45),
    new THREE.Vector2(0.76, 1.0), // Graceful narrow waist
    new THREE.Vector2(0.84, 1.48),
    new THREE.Vector2(1.08, 1.98), // Full serene chest
    new THREE.Vector2(1.18, 2.26), // Broad calm shoulders
    new THREE.Vector2(0.72, 2.52),
    new THREE.Vector2(0.38, 2.66), // Neck root
    new THREE.Vector2(0.01, 2.68),
  ];
  const geo = new THREE.LatheGeometry(pts, 28);
  geo.scale(1.06, 1.0, 0.68);
  geo.computeVertexNormals();
  return geo;
}

/**
 * Builds a classical oval Buddhist head profile (calm full cheeks, gentle jawline).
 */
function createBuddhaHeadGeometry() {
  const pts = [
    new THREE.Vector2(0.01, -0.58), // Chin base
    new THREE.Vector2(0.24, -0.52),
    new THREE.Vector2(0.42, -0.34),
    new THREE.Vector2(0.5, -0.05),
    new THREE.Vector2(0.52, 0.24), // Forehead
    new THREE.Vector2(0.44, 0.5),
    new THREE.Vector2(0.24, 0.66),
    new THREE.Vector2(0.01, 0.72),
  ];
  const geo = new THREE.LatheGeometry(pts, 28);
  geo.scale(0.94, 1.0, 0.98);
  geo.computeVertexNormals();
  return geo;
}

/**
 * Colossal ~25-foot proportional gilded seated Shakyamuni Buddha positioned
 * on a carved double lotus throne against the northern wall of the Dukhang.
 *
 * Posture: Padmasana (full lotus meditation posture)
 * Mudra: Bhumisparsha / Dhyana (left hand cradling alms bowl in lap, right hand
 *        gracefully reaching downward across right knee toward the earth).
 */
export function BuddhaStatue({ position = [0, 0, 0], materials }) {
  const upperPetalsRef = useRef();
  const lowerPetalsRef = useRef();
  const hairCurlsRef = useRef();

  const { petalGeo, torsoGeo, headGeo, rayGeo, robeDrapeGeo, curlGeo, curlPositions } = useMemo(() => {
    const pGeo = createLotusPetalGeometry();
    const tGeo = createTorsoGeometry();
    const hGeo = createBuddhaHeadGeometry();

    // Sunburst ray spike for carved aureole backdrop
    const rGeo = new THREE.BoxGeometry(0.11, 1.55, 0.08);
    rGeo.translate(0, 0.78, 0);

    // Sculpted cascading monastic robe hem falling gracefully over front lotus seat
    const drapeShape = new THREE.Shape();
    drapeShape.moveTo(-1.05, 0);
    drapeShape.quadraticCurveTo(-0.55, -0.88, 0, -0.96);
    drapeShape.quadraticCurveTo(0.55, -0.88, 1.05, 0);
    drapeShape.lineTo(0.85, 0.05);
    drapeShape.quadraticCurveTo(0, -0.18, -0.85, 0.05);
    const rdGeo = new THREE.ExtrudeGeometry(drapeShape, {
      depth: 0.14,
      bevelEnabled: true,
      bevelThickness: 0.04,
      bevelSize: 0.03,
      bevelSegments: 2,
    });
    rdGeo.computeVertexNormals();

    // Traditional spiral snail-shell hair curl instanced symmetrically across skull & ushnisha
    const cGeo = new THREE.SphereGeometry(0.068, 7, 6);
    const curls = [];
    const rings = [
      { y: 0.34, r: 0.49, count: 18, arcStart: -Math.PI * 0.16, arcEnd: Math.PI * 1.16 },
      { y: 0.47, r: 0.45, count: 16, arcStart: -Math.PI * 0.12, arcEnd: Math.PI * 1.12 },
      { y: 0.59, r: 0.36, count: 13, arcStart: 0, arcEnd: Math.PI * 2 },
      { y: 0.69, r: 0.24, count: 9, arcStart: 0, arcEnd: Math.PI * 2 },
      // Ushnisha crown curls
      { y: 0.84, r: 0.21, count: 8, arcStart: 0, arcEnd: Math.PI * 2 },
      { y: 0.96, r: 0.13, count: 5, arcStart: 0, arcEnd: Math.PI * 2 },
    ];
    rings.forEach(({ y, r, count, arcStart, arcEnd }) => {
      for (let i = 0; i < count; i++) {
        const a = arcStart + ((arcEnd - arcStart) * i) / (arcEnd - arcStart > Math.PI * 1.9 ? count : Math.max(1, count - 1));
        curls.push({
          x: Math.sin(a) * r * 0.94,
          y,
          z: Math.cos(a) * -r * 0.96,
        });
      }
    });

    return {
      petalGeo: pGeo,
      torsoGeo: tGeo,
      headGeo: hGeo,
      rayGeo: rGeo,
      robeDrapeGeo: rdGeo,
      curlGeo: cGeo,
      curlPositions: curls,
    };
  }, []);

  // Populate double-tier lotus petal rings & hair curls
  useEffect(() => {
    const dummy = new THREE.Object3D();
    const petalCount = 20;

    if (upperPetalsRef.current) {
      for (let i = 0; i < petalCount; i++) {
        const a = (i / petalCount) * Math.PI * 2;
        dummy.position.set(Math.cos(a) * 2.15, 2.02, Math.sin(a) * 1.56);
        dummy.rotation.set(0.45, -a + Math.PI / 2, 0);
        dummy.scale.set(1.18, 1.05, 1.0);
        dummy.updateMatrix();
        upperPetalsRef.current.setMatrixAt(i, dummy.matrix);
      }
      upperPetalsRef.current.instanceMatrix.needsUpdate = true;
    }

    if (lowerPetalsRef.current) {
      for (let i = 0; i < petalCount; i++) {
        const a = ((i + 0.5) / petalCount) * Math.PI * 2;
        dummy.position.set(Math.cos(a) * 2.22, 1.58, Math.sin(a) * 1.62);
        dummy.rotation.set(Math.PI - 0.45, -a + Math.PI / 2, 0);
        dummy.scale.set(1.22, 1.08, 1.0);
        dummy.updateMatrix();
        lowerPetalsRef.current.setMatrixAt(i, dummy.matrix);
      }
      lowerPetalsRef.current.instanceMatrix.needsUpdate = true;
    }

    if (hairCurlsRef.current) {
      curlPositions.forEach((c, i) => {
        dummy.position.set(c.x, c.y, c.z);
        dummy.rotation.set(0, 0, 0);
        dummy.scale.set(1, 1, 1);
        dummy.updateMatrix();
        hairCurlsRef.current.setMatrixAt(i, dummy.matrix);
      });
      hairCurlsRef.current.instanceMatrix.needsUpdate = true;
    }
  }, [curlPositions]);

  useEffect(() => {
    return () => {
      petalGeo.dispose();
      torsoGeo.dispose();
      headGeo.dispose();
      rayGeo.dispose();
      robeDrapeGeo.dispose();
      curlGeo.dispose();
    };
  }, [petalGeo, torsoGeo, headGeo, rayGeo, robeDrapeGeo, curlGeo]);

  return (
    <group name="shakyamuni-buddha-statue" position={position}>
      {/* --- CARVED LION THRONE BASE & DOUBLE LOTUS PEDESTAL --- */}
      <mesh position={[0, 0.36, 0]} castShadow receiveShadow>
        <boxGeometry args={[6.2, 0.72, 4.3]} />
        <primitive object={materials.crimsonLacquer} attach="material" />
      </mesh>
      <mesh position={[0, 0.84, 0]} castShadow>
        <boxGeometry args={[5.75, 0.24, 3.9]} />
        <primitive object={materials.antiqueGold} attach="material" />
      </mesh>
      <mesh position={[0, 1.18, 0]} castShadow receiveShadow>
        <boxGeometry args={[5.2, 0.44, 3.55]} />
        <primitive object={materials.lapisTrim} attach="material" />
      </mesh>
      {/* Decorative small relief niches on throne face */}
      {[-1.7, -0.85, 0, 0.85, 1.7].map((tx) => (
        <mesh key={tx} position={[tx, 0.36, 2.16]}>
          <boxGeometry args={[0.58, 0.42, 0.08]} />
          <primitive object={materials.gildedGold} attach="material" />
        </mesh>
      ))}

      {/* Double-tier oval lotus seat core */}
      <mesh position={[0, 1.82, 0]} scale={[1.38, 1.0, 1.0]} castShadow receiveShadow>
        <cylinderGeometry args={[1.65, 1.5, 0.76, 32]} />
        <primitive object={materials.antiqueGold} attach="material" />
      </mesh>
      <instancedMesh ref={upperPetalsRef} args={[petalGeo, materials.gildedGold, 20]} castShadow />
      <instancedMesh ref={lowerPetalsRef} args={[petalGeo, materials.antiqueGold, 20]} castShadow />

      {/* Top lotus cushion rim */}
      <mesh position={[0, 2.24, 0]} scale={[1.38, 0.34, 1.0]}>
        <torusGeometry args={[1.55, 0.16, 12, 32]} />
        <primitive object={materials.gildedGold} attach="material" />
      </mesh>

      {/* --- SEATED PADMASANA (FULL LOTUS POSTURE) --- */}
      <group position={[0, 2.36, 0.08]}>
        {/* Broad draped lap foundation */}
        <mesh position={[0, 0.36, 0.18]} scale={[1.45, 0.48, 0.96]} castShadow receiveShadow>
          <sphereGeometry args={[1.36, 28, 16]} />
          <primitive object={materials.saffronRobe} attach="material" />
        </mesh>

        {/* Left & Right folded thighs and knees */}
        <mesh position={[-1.02, 0.32, 0.56]} rotation={[0.12, -0.34, 0.08]} scale={[1.28, 0.62, 0.72]} castShadow>
          <capsuleGeometry args={[0.42, 1.05, 10, 16]} />
          <primitive object={materials.saffronRobe} attach="material" />
        </mesh>
        <mesh position={[1.02, 0.32, 0.56]} rotation={[0.12, 0.34, -0.08]} scale={[1.28, 0.62, 0.72]} castShadow>
          <capsuleGeometry args={[0.42, 1.05, 10, 16]} />
          <primitive object={materials.saffronRobe} attach="material" />
        </mesh>

        {/* Crossed ankles / upturned lotus feet */}
        <mesh position={[-0.28, 0.44, 0.88]} rotation={[0.18, 0.24, -0.2]} scale={[1.1, 0.42, 0.62]}>
          <sphereGeometry args={[0.38, 12, 10]} />
          <primitive object={materials.gildedGold} attach="material" />
        </mesh>
        <mesh position={[0.28, 0.46, 0.94]} rotation={[0.18, -0.24, 0.2]} scale={[1.1, 0.42, 0.62]}>
          <sphereGeometry args={[0.38, 12, 10]} />
          <primitive object={materials.gildedGold} attach="material" />
        </mesh>

        {/* Sculpted pleated robe drape spilling gracefully over throne front */}
        <mesh geometry={robeDrapeGeo} material={materials.saffronRobe} position={[0, 0.06, 1.38]} rotation={[0.22, 0, 0]} castShadow />
        {/* Delicate crimson robe hem accent */}
        <mesh position={[0, -0.78, 1.62]} rotation={[0.22, 0, 0]}>
          <torusGeometry args={[0.56, 0.055, 8, 22, Math.PI]} />
          <primitive object={materials.crimsonRobe} attach="material" />
        </mesh>

        {/* --- TORSO & DRAPED SAFFRON KASAYA ROBE --- */}
        <mesh geometry={torsoGeo} material={materials.gildedGold} position={[0, 0.56, -0.06]} castShadow receiveShadow />

        {/* Draped saffron outer robe swept diagonally across left shoulder (classic Shakyamuni style) */}
        <mesh position={[-0.22, 1.92, 0.08]} rotation={[0.04, 0.14, 0.44]} scale={[1.08, 0.96, 0.72]} castShadow>
          <cylinderGeometry args={[0.78, 1.06, 1.88, 22, 1, false, -Math.PI * 0.2, Math.PI * 1.4]} />
          <primitive object={materials.saffronRobe} attach="material" />
        </mesh>
        {/* Subtle sculptural diagonal fold ribs along the saffron robe */}
        {[0, 1, 2].map((i) => (
          <mesh
            key={i}
            position={[-0.18 + i * 0.24, 1.95 - i * 0.18, 0.66]}
            rotation={[0.08, 0, -0.62]}
          >
            <cylinderGeometry args={[0.055, 0.06, 1.45, 8]} />
            <primitive object={materials.antiqueGold} attach="material" />
          </mesh>
        ))}

        {/* --- SHOULDERS, ARMS & BHUMISPARSHA / DHYANA HANDS --- */}
        {/* Left arm resting gently down into lap (Dhyana meditation gesture holding alms bowl) */}
        <group>
          <mesh position={[-1.24, 2.18, 0.05]} rotation={[0.16, 0, 0.24]} castShadow>
            <capsuleGeometry args={[0.29, 1.15, 10, 14]} />
            <primitive object={materials.saffronRobe} attach="material" />
          </mesh>
          <mesh position={[-0.86, 1.16, 0.52]} rotation={[0.85, 0.55, 0.85]} castShadow>
            <capsuleGeometry args={[0.23, 0.96, 8, 12]} />
            <primitive object={materials.gildedGold} attach="material" />
          </mesh>
          {/* Left open palm facing upward in lap */}
          <mesh position={[-0.12, 0.8, 0.84]} scale={[1.2, 0.34, 0.92]}>
            <sphereGeometry args={[0.26, 12, 10]} />
            <primitive object={materials.gildedGold} attach="material" />
          </mesh>
          {/* Sacred alms bowl (patra) resting serenely on left palm */}
          <mesh position={[-0.08, 1.04, 0.84]}>
            <sphereGeometry args={[0.38, 18, 12, 0, Math.PI * 2, Math.PI * 0.36, Math.PI * 0.64]} />
            <meshStandardMaterial color="#1f2c3c" roughness={0.28} metalness={0.78} side={THREE.DoubleSide} />
          </mesh>
          <mesh position={[-0.08, 1.12, 0.84]} rotation={[Math.PI / 2, 0, 0]}>
            <torusGeometry args={[0.34, 0.025, 8, 20]} />
            <primitive object={materials.gildedGold} attach="material" />
          </mesh>
        </group>

        {/* Right arm draped peacefully downward over right knee (Bhumisparsha earth-touching mudra) */}
        <group>
          <mesh position={[1.24, 2.16, 0.08]} rotation={[0.14, 0, -0.22]} castShadow>
            <capsuleGeometry args={[0.28, 1.18, 10, 14]} />
            <primitive object={materials.gildedGold} attach="material" />
          </mesh>
          <mesh position={[1.18, 1.24, 0.56]} rotation={[0.48, -0.18, -0.12]} castShadow>
            <capsuleGeometry args={[0.22, 0.94, 8, 12]} />
            <primitive object={materials.gildedGold} attach="material" />
          </mesh>
          {/* Right hand & articulated slender fingers draped calmly over knee */}
          <group position={[1.04, 0.66, 0.94]} rotation={[0.35, 0, -0.12]}>
            <mesh scale={[0.92, 1.1, 0.45]}>
              <sphereGeometry args={[0.22, 10, 10]} />
              <primitive object={materials.gildedGold} attach="material" />
            </mesh>
            {[-0.1, -0.03, 0.04, 0.1].map((fx, i) => (
              <mesh key={i} position={[fx, -0.24 - (i === 1 || i === 2 ? 0.04 : 0), 0.02]}>
                <capsuleGeometry args={[0.028, 0.18, 5, 6]} />
                <primitive object={materials.gildedGold} attach="material" />
              </mesh>
            ))}
          </group>
        </group>

        {/* --- GRACEFUL NECK WITH THREE AUSPICIOUS FOLDS (TRIVALLI) --- */}
        <mesh position={[0, 3.38, -0.02]} castShadow>
          <cylinderGeometry args={[0.32, 0.39, 0.56, 20]} />
          <primitive object={materials.gildedGold} attach="material" />
        </mesh>
        {[3.24, 3.36, 3.48].map((ny) => (
          <mesh key={ny} position={[0, ny, 0.24]} rotation={[Math.PI / 2, 0, 0]} scale={[1.0, 0.6, 0.35]}>
            <torusGeometry args={[0.26, 0.025, 6, 18, Math.PI]} />
            <primitive object={materials.antiqueGold} attach="material" />
          </mesh>
        ))}

        {/* --- SERENE SYMMETRICAL TRADITIONAL BUDDHA HEAD --- */}
        <group position={[0, 4.18, 0.02]}>
          <mesh geometry={headGeo} material={materials.gildedGold} castShadow receiveShadow />

          {/* Calm arched eyebrows */}
          {[-0.18, 0.18].map((ex) => (
            <mesh
              key={ex}
              position={[ex, 0.14, 0.45]}
              rotation={[0.08, ex > 0 ? 0.22 : -0.22, ex > 0 ? -0.14 : 0.14]}
            >
              <torusGeometry args={[0.13, 0.018, 6, 14, Math.PI]} />
              <meshStandardMaterial color="#1f2430" roughness={0.6} />
            </mesh>
          ))}

          {/* Contemplative downcast half-closed eyelids */}
          {[-0.18, 0.18].map((ex) => (
            <mesh
              key={ex}
              position={[ex, 0.04, 0.46]}
              rotation={[Math.PI * 0.92, ex > 0 ? 0.18 : -0.18, 0]}
            >
              <torusGeometry args={[0.088, 0.017, 6, 14, Math.PI]} />
              <meshStandardMaterial color="#1b2029" roughness={0.45} />
            </mesh>
          ))}

          {/* Straight graceful nose bridge */}
          <mesh position={[0, -0.04, 0.49]} rotation={[0.16, 0, 0]}>
            <coneGeometry args={[0.072, 0.34, 8]} />
            <primitive object={materials.gildedGold} attach="material" />
          </mesh>

          {/* Calm subtle smiling lips */}
          <mesh position={[0, -0.25, 0.46]} scale={[1.45, 0.42, 0.6]}>
            <sphereGeometry args={[0.1, 10, 8]} />
            <meshStandardMaterial color="#9c3b2f" roughness={0.48} metalness={0.18} />
          </mesh>

          {/* Radiant urna mark between eyebrows */}
          <mesh position={[0, 0.22, 0.49]}>
            <sphereGeometry args={[0.028, 10, 10]} />
            <meshStandardMaterial color="#fff1c4" emissive="#ffd878" emissiveIntensity={0.45} roughness={0.2} />
          </mesh>

          {/* Elongated auspicious earlobes */}
          {[-0.51, 0.51].map((ex) => (
            <group key={ex} position={[ex, -0.12, -0.02]}>
              <mesh scale={[0.42, 1.35, 0.62]} castShadow>
                <capsuleGeometry args={[0.13, 0.38, 6, 10]} />
                <primitive object={materials.gildedGold} attach="material" />
              </mesh>
              <mesh position={[0, -0.34, 0.02]} scale={[0.5, 0.9, 0.6]}>
                <sphereGeometry args={[0.1, 8, 8]} />
                <primitive object={materials.gildedGold} attach="material" />
              </mesh>
            </group>
          ))}

          {/* Lapis-indigo curled hair cap & prominent ushnisha */}
          <mesh position={[0, 0.42, -0.04]} scale={[0.96, 0.85, 0.96]}>
            <sphereGeometry args={[0.48, 18, 14, 0, Math.PI * 2, 0, Math.PI * 0.54]} />
            <primitive object={materials.hairLapis} attach="material" />
          </mesh>
          <mesh position={[0, 0.8, -0.02]}>
            <sphereGeometry args={[0.25, 16, 14]} />
            <primitive object={materials.hairLapis} attach="material" />
          </mesh>
          <instancedMesh ref={hairCurlsRef} args={[curlGeo, materials.hairLapis, curlPositions.length]} />

          {/* Golden flame finial (ratna) crowning the ushnisha */}
          <mesh position={[0, 1.12, -0.02]}>
            <coneGeometry args={[0.095, 0.28, 10]} />
            <primitive object={materials.gildedGold} attach="material" />
          </mesh>
        </group>
      </group>

      {/* --- MONUMENTAL CARVED ORNAMENTAL BACKDROP (PRABHAMANDALA / TORANA) --- */}
      <group position={[0, 4.9, -1.28]}>
        {/* Outer pointed mandorla frame */}
        <mesh scale={[1.18, 1.48, 1.0]}>
          <torusGeometry args={[2.65, 0.2, 12, 40]} />
          <primitive object={materials.gildedGold} attach="material" />
        </mesh>
        {/* Recessed deep lapis inner halo */}
        <mesh position={[0, 0, -0.14]} scale={[1.14, 1.44, 1.0]}>
          <circleGeometry args={[2.56, 36]} />
          <primitive object={materials.lapisTrim} attach="material" />
        </mesh>
        {/* Concentric crimson & gilded inner rings */}
        <mesh position={[0, 1.32, -0.05]}>
          <circleGeometry args={[1.65, 32]} />
          <primitive object={materials.crimsonLacquer} attach="material" />
        </mesh>
        <mesh position={[0, 1.32, 0.02]}>
          <torusGeometry args={[1.7, 0.11, 10, 32]} />
          <primitive object={materials.gildedGold} attach="material" />
        </mesh>
        {/* Radiating golden sunburst rays around head nimbus */}
        {Array.from({ length: 16 }, (_, i) => {
          const ang = (i / 16) * Math.PI * 2;
          return (
            <mesh
              key={i}
              geometry={rayGeo}
              material={materials.antiqueGold}
              position={[Math.sin(ang) * 1.1, 1.32 + Math.cos(ang) * 1.1, -0.02]}
              rotation={[0, 0, -ang]}
            />
          );
        })}
        {/* Top carved golden jewel arch finial */}
        <mesh position={[0, 4.18, 0.06]}>
          <coneGeometry args={[0.42, 0.95, 8]} />
          <primitive object={materials.gildedGold} attach="material" />
        </mesh>
      </group>
    </group>
  );
}
