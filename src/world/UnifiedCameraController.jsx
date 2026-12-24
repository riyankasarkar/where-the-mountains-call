import React, { useEffect, useMemo, useRef } from 'react';
import * as THREE from 'three';
import { useFrame, useThree } from '@react-three/fiber';
import { OrbitControls } from '@react-three/drei';
import { mountainAudio } from '../utils/audio';
import { getResponsiveFov } from '../utils/cameraAspect';
import { createTransitionEvaluator } from './transitionEvaluator';
import { REGION_OFFSETS } from './sequentialJourney';
import { POOL_CENTER_Z, POOL_LEVEL_Y } from '../components/nuranang/nuranangGeography';

const NURANANG_OFF = REGION_OFFSETS.nuranang;
const IMPACT_CENTER = new THREE.Vector3(
  NURANANG_OFF[0],
  NURANANG_OFF[1] + POOL_LEVEL_Y + 16,
  NURANANG_OFF[2] + POOL_CENTER_Z - 6
);

/**
 * Single persistent camera controller across the entire continuous 9 km Himalayan journey.
 * Zero seam teleports, zero unmount resets, identical forward & reverse motion.
 */
export function UnifiedCameraController({ globalProgressRef, cameraMode, onUserInteract }) {
  const { camera, size } = useThree();
  const controlsRef = useRef();
  const aspectRef = useRef(size.width / Math.max(1, size.height));
  aspectRef.current = size.width / Math.max(1, size.height);
  const reducedMotionRef = useRef(
    typeof window !== 'undefined' &&
      window.matchMedia?.('(prefers-reduced-motion: reduce)').matches
  );

  const evaluator = useMemo(() => createTransitionEvaluator(), []);
  const targetPos = useMemo(() => new THREE.Vector3(), []);
  const targetLook = useMemo(() => new THREE.Vector3(), []);
  const forwardVec = useMemo(() => new THREE.Vector3(), []);
  const bankQuat = useMemo(() => new THREE.Quaternion(), []);
  const smoothLook = useRef(new THREE.Vector3());
  const bankRef = useRef(0);
  const lastGRef = useRef(globalProgressRef.current);
  const initRef = useRef(false);

  const exploreSetup =
    cameraMode === 'explore'
      ? evaluator.getExploreSetup(globalProgressRef.current, smoothLook.current)
      : null;

  useEffect(() => {
    if (cameraMode === 'explore' && controlsRef.current && exploreSetup) {
      controlsRef.current.target.copy(exploreSetup.target);
      controlsRef.current.update();
    }
  }, [cameraMode, exploreSetup]);

  useEffect(() => {
    return () => {
      mountainAudio.setWaterfallProximity(0);
    };
  }, []);

  useFrame((state, delta) => {
    const dt = Math.min(delta, 0.05);
    const g = THREE.MathUtils.clamp(globalProgressRef.current, 0, 1);

    if (cameraMode === 'scroll') {
      const { region, fov: baseFov, targetBank, inBridge } = evaluator.evaluate(g, targetPos, targetLook);
      // Gentle living aerial breathing drift ONLY while resting at the opening vista (smoothly zero by 1.8% scroll!)
      if (g < 0.018 && !reducedMotionRef.current) {
        const w = 1 - THREE.MathUtils.smoothstep(g, 0.0, 0.018);
        const t = state.clock.elapsedTime;
        targetPos.x += Math.sin(t * 0.22) * 3.4 * w;
        targetPos.y += Math.sin(t * 0.16 + 0.8) * 1.4 * w;
        targetPos.z -= (Math.sin(t * 0.14) * 0.5 + 0.5) * 4.2 * w;
        targetLook.x += Math.cos(t * 0.18) * 2.4 * w;
      }
      const fov = getResponsiveFov(baseFov, aspectRef.current);
      // Only snap on initial mount or huge instantaneous programmatic jumps (e.g. Top/Skip buttons or test scrollTo)
      const instantJump = Math.abs(g - lastGRef.current) > 0.14;
      lastGRef.current = g;

      if (!initRef.current || instantJump) {
        initRef.current = true;
        camera.position.copy(targetPos);
        smoothLook.current.copy(targetLook);
        camera.lookAt(targetLook);
        bankRef.current = 0;
        if (Math.abs(camera.fov - fov) > 0.02) {
          camera.fov = fov;
          camera.updateProjectionMatrix();
        }
      } else {
        // Responsive damping inside tight monastery corridors prevents wall corner-cutting;
        // responsive bridge tracking keeps soaring transitions crisp forward & reverse!
        const inTightCorridor = !inBridge && region === 'tawang' && g > 0.105 && g < 0.292;
        const posRate = inTightCorridor ? 12.0 : inBridge ? 7.8 : 6.0;
        const lookRate = inTightCorridor ? 10.0 : inBridge ? 7.2 : 5.4;
        const posDamp = 1 - Math.exp(-dt * posRate);
        const lookDamp = 1 - Math.exp(-dt * lookRate);
        camera.position.lerp(targetPos, posDamp);
        smoothLook.current.lerp(targetLook, lookDamp);
        evaluator.clampScrollPosition(camera.position, g);
        camera.lookAt(smoothLook.current);

        bankRef.current = THREE.MathUtils.lerp(bankRef.current, targetBank, 1 - Math.exp(-dt * 3.0));
        if (Math.abs(bankRef.current) > 0.0002) {
          forwardVec.subVectors(smoothLook.current, camera.position).normalize();
          bankQuat.setFromAxisAngle(forwardVec, bankRef.current);
          camera.quaternion.premultiply(bankQuat);
        }

        if (Math.abs(camera.fov - fov) > 0.02) {
          camera.fov = THREE.MathUtils.lerp(camera.fov, fov, 1 - Math.exp(-dt * 3.2));
          camera.updateProjectionMatrix();
        }
      }

      if (region === 'nuranang') {
        const dist = camera.position.distanceTo(IMPACT_CENTER);
        const proximity = THREE.MathUtils.clamp(1.0 - (dist - 36) / 220, 0.08, 1.0);
        mountainAudio.setWaterfallProximity(proximity);
      } else {
        mountainAudio.setWaterfallProximity(0);
      }
    } else if (controlsRef.current) {
      evaluator.clampExplorePosition(camera.position, g);
      controlsRef.current.update();
    }
  });

  if (cameraMode === 'explore' && exploreSetup) {
    return (
      <OrbitControls
        ref={controlsRef}
        makeDefault
        enableDamping
        dampingFactor={0.055}
        enablePan={false}
        minDistance={exploreSetup.minDistance}
        maxDistance={exploreSetup.maxDistance}
        minPolarAngle={exploreSetup.minPolar}
        maxPolarAngle={exploreSetup.maxPolar}
        rotateSpeed={0.55}
        zoomSpeed={0.82}
        onStart={onUserInteract}
      />
    );
  }

  return null;
}
