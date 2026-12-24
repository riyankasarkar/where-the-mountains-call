import React, { useEffect, useMemo, useRef } from 'react';
import * as THREE from 'three';
import { useFrame, useThree } from '@react-three/fiber';
import { OrbitControls } from '@react-three/drei';
import gsap from 'gsap';
import {
  buildChoreographyCurves,
  CINEMATIC_DURATION,
  clampAboveTerrain,
  computeBankAngle,
  easeChoreographyProgress,
  getChoreographyFov,
} from './cameraChoreography';

/**
 * Multi-stage cinematic aerial camera rig powered by GSAP + centripetal CatmullRomCurve3:
 * - Natural horizontal-curvature banking (capped ±3.2°)
 * - Subtle FOV breathing across all 5 acts
 * - Smooth terrain clearance clamping
 * - Gentle pointer-driven free-look parallax during cinematic mode (optional)
 * - Smooth damped transitions for Skip Intro, Replay, Explore, and Return to Cinematic
 */
export function AerialCameraRig({
  mode,
  replayKey,
  skipKey,
  freeLookEnabled,
  reducedMotion,
  onProgress,
  onSequenceComplete,
  onUserInteract,
}) {
  const { camera, gl } = useThree();
  const controlsRef = useRef();
  const timelineRef = useRef(null);
  const progressObj = useRef({ raw: reducedMotion ? 1 : 0 });
  const lastReportedRef = useRef(-1);
  const hasCompletedRef = useRef(false);
  const bankRef = useRef(0);
  const transitionBlendRef = useRef(1); // Smooths handoff when returning from Explore -> Cinematic
  const prevModeRef = useRef(mode);

  // Subtle free-look pointer parallax offset (-1..1 normalized)
  const pointerTarget = useRef({ x: 0, y: 0 });
  const pointerSmooth = useRef({ x: 0, y: 0 });

  const { positionCurve, lookCurve, establishingPos, establishingLook } = useMemo(
    () => buildChoreographyCurves(),
    []
  );

  // Reusable math scratch objects to avoid per-frame allocations
  const tempPos = useMemo(() => new THREE.Vector3(), []);
  const tempLook = useMemo(() => new THREE.Vector3(), []);
  const tempForward = useMemo(() => new THREE.Vector3(), []);
  const tempQuat = useMemo(() => new THREE.Quaternion(), []);
  const currentLook = useRef(new THREE.Vector3().copy(establishingLook));
  const lastSkipKeyRef = useRef(skipKey);
  const lastReplayKeyRef = useRef(replayKey);

  // Track pointer for subtle optional free-look parallax
  useEffect(() => {
    const dom = gl.domElement;
    const onMove = (e) => {
      const rect = dom.getBoundingClientRect();
      if (!rect.width || !rect.height) return;
      const nx = ((e.clientX - rect.left) / rect.width) * 2 - 1;
      const ny = ((e.clientY - rect.top) / rect.height) * 2 - 1;
      pointerTarget.current.x = THREE.MathUtils.clamp(nx, -1, 1);
      pointerTarget.current.y = THREE.MathUtils.clamp(ny, -1, 1);
    };
    const onLeave = () => {
      pointerTarget.current.x = 0;
      pointerTarget.current.y = 0;
    };
    window.addEventListener('pointermove', onMove, { passive: true });
    dom.addEventListener('pointerleave', onLeave);
    return () => {
      window.removeEventListener('pointermove', onMove);
      dom.removeEventListener('pointerleave', onLeave);
    };
  }, [gl]);

  // Handle mode transitions & Replay timeline
  useEffect(() => {
    const isReplay = replayKey !== lastReplayKeyRef.current;
    lastReplayKeyRef.current = replayKey;

    const cameFromExplore = prevModeRef.current === 'explore' && mode === 'cinematic';
    prevModeRef.current = mode;

    if (mode !== 'cinematic') {
      if (timelineRef.current) {
        timelineRef.current.kill();
        timelineRef.current = null;
      }
      return undefined;
    }

    if (cameFromExplore && !isReplay) {
      // Gently blend back onto the current cinematic vantage without snapping
      transitionBlendRef.current = 0;
      if (!hasCompletedRef.current && !reducedMotion && progressObj.current.raw < 0.999) {
        const remaining = (1 - progressObj.current.raw) * CINEMATIC_DURATION;
        timelineRef.current?.kill();
        timelineRef.current = gsap.to(progressObj.current, {
          raw: 1,
          duration: Math.max(0.5, remaining),
          ease: 'none',
          onComplete: () => {
            if (!hasCompletedRef.current) {
              hasCompletedRef.current = true;
              onProgress?.(1);
              onSequenceComplete?.();
            }
          },
        });
      }
      return undefined;
    }

    // Fresh start or Replay
    if (timelineRef.current) {
      timelineRef.current.kill();
      timelineRef.current = null;
    }

    hasCompletedRef.current = false;

    if (reducedMotion) {
      progressObj.current.raw = 1;
      camera.position.copy(establishingPos);
      currentLook.current.copy(establishingLook);
      camera.lookAt(establishingLook);
      camera.fov = getChoreographyFov(1);
      camera.updateProjectionMatrix();
      bankRef.current = 0;
      transitionBlendRef.current = 1;
      onProgress?.(1);
      onSequenceComplete?.();
      hasCompletedRef.current = true;
      return undefined;
    }

    progressObj.current.raw = 0;
    lastReportedRef.current = -1;
    transitionBlendRef.current = isReplay ? 0.35 : 1;

    positionCurve.getPointAt(0, tempPos);
    lookCurve.getPointAt(0, tempLook);
    clampAboveTerrain(tempPos, 24);
    if (!isReplay) {
      camera.position.copy(tempPos);
      currentLook.current.copy(tempLook);
      camera.lookAt(tempLook);
      camera.fov = getChoreographyFov(0);
      camera.updateProjectionMatrix();
      bankRef.current = 0;
    }

    const tl = gsap.timeline({
      onComplete: () => {
        if (!hasCompletedRef.current) {
          hasCompletedRef.current = true;
          onProgress?.(1);
          onSequenceComplete?.();
        }
      },
    });

    tl.to(progressObj.current, {
      raw: 1,
      duration: CINEMATIC_DURATION,
      ease: 'none',
    });

    timelineRef.current = tl;

    return () => {
      tl.kill();
      timelineRef.current = null;
    };
  }, [
    mode,
    replayKey,
    reducedMotion,
    camera,
    positionCurve,
    lookCurve,
    establishingPos,
    establishingLook,
    tempPos,
    tempLook,
    onProgress,
    onSequenceComplete,
  ]);

  // Smooth Skip Intro transition directly into Act 5 establishing shot
  useEffect(() => {
    if (skipKey === lastSkipKeyRef.current) return;
    lastSkipKeyRef.current = skipKey;

    if (mode !== 'cinematic' || hasCompletedRef.current) return;

    if (timelineRef.current) {
      timelineRef.current.kill();
      timelineRef.current = null;
    }

    if (reducedMotion) {
      progressObj.current.raw = 1;
      hasCompletedRef.current = true;
      onProgress?.(1);
      onSequenceComplete?.();
      return;
    }

    const currentRaw = progressObj.current.raw;
    const distance = Math.max(0.05, 1 - currentRaw);
    timelineRef.current = gsap.to(progressObj.current, {
      raw: 1,
      duration: THREE.MathUtils.clamp(distance * 2.1, 0.9, 1.9),
      ease: 'power2.inOut',
      onComplete: () => {
        if (!hasCompletedRef.current) {
          hasCompletedRef.current = true;
          onProgress?.(1);
          onSequenceComplete?.();
        }
      },
    });
  }, [skipKey, mode, reducedMotion, onProgress, onSequenceComplete]);

  // Sync OrbitControls target cleanly when handing off to Explore mode
  useEffect(() => {
    if (mode === 'explore' && controlsRef.current) {
      bankRef.current = 0;
      const target = currentLook.current.lengthSq() > 0 ? currentLook.current : establishingLook;
      controlsRef.current.target.copy(target);
      controlsRef.current.update();

      // Relax FOV smoothly to comfortable interactive exploration framing
      gsap.to(camera, {
        fov: 48,
        duration: 0.9,
        ease: 'power2.out',
        onUpdate: () => camera.updateProjectionMatrix(),
      });
    }
  }, [mode, camera, establishingLook]);

  useFrame((state, delta) => {
    const dt = Math.min(delta, 0.05);

    if (mode === 'cinematic') {
      const easedT = easeChoreographyProgress(progressObj.current.raw);
      positionCurve.getPointAt(easedT, tempPos);
      lookCurve.getPointAt(easedT, tempLook);

      // ACT 5 — gentle perpetual panoramic establishing orbit/sweep after sequence completes
      if (!reducedMotion && easedT >= 0.996) {
        const settleTime = state.clock.elapsedTime;
        const orbitAngle = Math.sin(settleTime * 0.11) * 0.24;
        const orbitOffsetX = Math.sin(orbitAngle) * 26;
        const orbitOffsetZ = (1 - Math.cos(orbitAngle)) * 18;
        tempPos.x += orbitOffsetX;
        tempPos.z += orbitOffsetZ;
        tempPos.y += Math.sin(settleTime * 0.17) * 2.4;
        tempLook.x += Math.sin(settleTime * 0.095) * 14.0;
        tempLook.y += Math.cos(settleTime * 0.13) * 1.6;
      }

      // Optional subtle pointer free-look parallax
      const lookWeight = freeLookEnabled && !reducedMotion ? 1 : 0;
      pointerSmooth.current.x = THREE.MathUtils.lerp(
        pointerSmooth.current.x,
        pointerTarget.current.x * lookWeight,
        1 - Math.exp(-dt * 3.0)
      );
      pointerSmooth.current.y = THREE.MathUtils.lerp(
        pointerSmooth.current.y,
        pointerTarget.current.y * lookWeight,
        1 - Math.exp(-dt * 3.0)
      );

      // Apply whisper-subtle parallax offset perpendicular to view
      const parallaxScale = 16.0;
      tempLook.x += pointerSmooth.current.x * parallaxScale;
      tempLook.y -= pointerSmooth.current.y * (parallaxScale * 0.52);

      // Enforce generous terrain clearance so camera never clips a ridge
      clampAboveTerrain(tempPos, 22);

      // Smoothly ramp blend speed during mode returns or replays
      transitionBlendRef.current = Math.min(1, transitionBlendRef.current + dt * 0.85);
      const posSmooth = THREE.MathUtils.lerp(2.4, 5.8, transitionBlendRef.current);
      const lookSmooth = THREE.MathUtils.lerp(2.2, 4.6, transitionBlendRef.current);

      camera.position.lerp(tempPos, 1 - Math.exp(-dt * posSmooth));
      currentLook.current.lerp(tempLook, 1 - Math.exp(-dt * lookSmooth));
      camera.lookAt(currentLook.current);

      // Smooth natural horizon banking along curved flight path
      const targetBank = reducedMotion ? 0 : computeBankAngle(positionCurve, easedT);
      bankRef.current = THREE.MathUtils.lerp(bankRef.current, targetBank, 1 - Math.exp(-dt * 2.8));
      if (Math.abs(bankRef.current) > 0.0002) {
        tempForward.subVectors(currentLook.current, camera.position).normalize();
        tempQuat.setFromAxisAngle(tempForward, bankRef.current);
        camera.quaternion.premultiply(tempQuat);
      }

      // Smooth FOV breathing across acts
      const targetFov = getChoreographyFov(easedT);
      if (Math.abs(camera.fov - targetFov) > 0.03) {
        camera.fov = THREE.MathUtils.lerp(camera.fov, targetFov, 1 - Math.exp(-dt * 2.2));
        camera.updateProjectionMatrix();
      }

      // Throttle UI progress updates
      if (Math.abs(easedT - lastReportedRef.current) > 0.0025 || easedT === 1) {
        lastReportedRef.current = easedT;
        onProgress?.(easedT);
      }
    } else if (controlsRef.current) {
      clampAboveTerrain(camera.position, 15);
      controlsRef.current.update();
    }
  });

  if (mode === 'explore') {
    return (
      <OrbitControls
        ref={controlsRef}
        makeDefault
        enableDamping
        dampingFactor={0.055}
        enablePan={false}
        minDistance={45}
        maxDistance={480}
        minPolarAngle={0.2}
        maxPolarAngle={Math.PI * 0.478}
        rotateSpeed={0.55}
        zoomSpeed={0.78}
        onStart={onUserInteract}
      />
    );
  }

  return null;
}
