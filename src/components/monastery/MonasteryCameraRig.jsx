import React, { useEffect, useMemo, useRef } from 'react';
import * as THREE from 'three';
import { useFrame, useThree } from '@react-three/fiber';
import { OrbitControls } from '@react-three/drei';
import gsap from 'gsap';
import {
  buildMonasteryCurves,
  clampAboveMonasteryGround,
  easeMonasteryProgress,
  MONASTERY_DURATION,
} from './monasteryChoreography';
import { MONASTERY_Y } from './monasteryTerrainData';

export function MonasteryCameraRig({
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
  const lastSkipKeyRef = useRef(skipKey);
  const prevModeRef = useRef(mode);
  const transitionBlendRef = useRef(1);

  const pointerTarget = useRef({ x: 0, y: 0 });
  const pointerSmooth = useRef({ x: 0, y: 0 });

  const { positionCurve, lookCurve, establishingPos, establishingLook } = useMemo(
    () => buildMonasteryCurves(),
    []
  );

  const tempPos = useMemo(() => new THREE.Vector3(), []);
  const tempLook = useMemo(() => new THREE.Vector3(), []);
  const currentLook = useRef(new THREE.Vector3().copy(establishingLook));

  useEffect(() => {
    const dom = gl.domElement;
    const onMove = (e) => {
      const rect = dom.getBoundingClientRect();
      if (!rect.width || !rect.height) return;
      pointerTarget.current.x = THREE.MathUtils.clamp(((e.clientX - rect.left) / rect.width) * 2 - 1, -1, 1);
      pointerTarget.current.y = THREE.MathUtils.clamp(((e.clientY - rect.top) / rect.height) * 2 - 1, -1, 1);
    };
    window.addEventListener('pointermove', onMove, { passive: true });
    return () => window.removeEventListener('pointermove', onMove);
  }, [gl]);

  useEffect(() => {
    const cameFromExplore = prevModeRef.current === 'explore' && mode === 'cinematic';
    prevModeRef.current = mode;

    if (mode !== 'cinematic') {
      timelineRef.current?.kill();
      timelineRef.current = null;
      return undefined;
    }

    if (cameFromExplore) {
      transitionBlendRef.current = 0;
      return undefined;
    }

    timelineRef.current?.kill();
    hasCompletedRef.current = false;

    if (reducedMotion) {
      progressObj.current.raw = 1;
      camera.position.copy(establishingPos);
      currentLook.current.copy(establishingLook);
      camera.lookAt(establishingLook);
      camera.fov = 47;
      camera.updateProjectionMatrix();
      onProgress?.(1);
      onSequenceComplete?.();
      hasCompletedRef.current = true;
      return undefined;
    }

    progressObj.current.raw = 0;
    lastReportedRef.current = -1;
    transitionBlendRef.current = 1;

    positionCurve.getPointAt(0, tempPos);
    lookCurve.getPointAt(0, tempLook);
    camera.position.copy(tempPos);
    currentLook.current.copy(tempLook);
    camera.lookAt(tempLook);
    camera.fov = 47;
    camera.updateProjectionMatrix();

    timelineRef.current = gsap.to(progressObj.current, {
      raw: 1,
      duration: MONASTERY_DURATION,
      ease: 'none',
      onComplete: () => {
        if (!hasCompletedRef.current) {
          hasCompletedRef.current = true;
          onProgress?.(1);
          onSequenceComplete?.();
        }
      },
    });

    return () => {
      timelineRef.current?.kill();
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

  // Smooth Skip Intro straight to Shot 5 establishing frame
  useEffect(() => {
    if (skipKey === lastSkipKeyRef.current) return;
    lastSkipKeyRef.current = skipKey;
    if (mode !== 'cinematic' || hasCompletedRef.current) return;

    timelineRef.current?.kill();
    timelineRef.current = gsap.to(progressObj.current, {
      raw: 1,
      duration: 1.5,
      ease: 'power2.inOut',
      onComplete: () => {
        if (!hasCompletedRef.current) {
          hasCompletedRef.current = true;
          onProgress?.(1);
          onSequenceComplete?.();
        }
      },
    });
  }, [skipKey, mode, onProgress, onSequenceComplete]);

  // Hand off smoothly to OrbitControls around the monastery
  useEffect(() => {
    if (mode === 'explore' && controlsRef.current) {
      controlsRef.current.target.set(0, MONASTERY_Y + 11, -8);
      controlsRef.current.update();
    }
  }, [mode]);

  useFrame((state, delta) => {
    const dt = Math.min(delta, 0.05);

    if (mode === 'cinematic') {
      const easedT = easeMonasteryProgress(progressObj.current.raw);
      positionCurve.getPointAt(easedT, tempPos);
      lookCurve.getPointAt(easedT, tempLook);

      if (!reducedMotion && easedT >= 0.996) {
        const t = state.clock.elapsedTime;
        tempPos.x += Math.sin(t * 0.12) * 14.0;
        tempPos.y += Math.sin(t * 0.18) * 1.8;
        tempLook.x += Math.cos(t * 0.1) * 4.5;
      }

      const lookWeight = freeLookEnabled && !reducedMotion ? 1 : 0;
      pointerSmooth.current.x = THREE.MathUtils.lerp(pointerSmooth.current.x, pointerTarget.current.x * lookWeight, 1 - Math.exp(-dt * 3));
      pointerSmooth.current.y = THREE.MathUtils.lerp(pointerSmooth.current.y, pointerTarget.current.y * lookWeight, 1 - Math.exp(-dt * 3));
      tempLook.x += pointerSmooth.current.x * 10.5;
      tempLook.y -= pointerSmooth.current.y * 5.2;

      clampAboveMonasteryGround(tempPos, 6.5);

      transitionBlendRef.current = Math.min(1, transitionBlendRef.current + dt * 0.9);
      const blend = THREE.MathUtils.lerp(2.4, 5.2, transitionBlendRef.current);

      camera.position.lerp(tempPos, 1 - Math.exp(-dt * blend));
      currentLook.current.lerp(tempLook, 1 - Math.exp(-dt * blend));
      camera.lookAt(currentLook.current);

      if (Math.abs(easedT - lastReportedRef.current) > 0.003 || easedT === 1) {
        lastReportedRef.current = easedT;
        onProgress?.(easedT);
      }
    } else if (controlsRef.current) {
      clampAboveMonasteryGround(camera.position, 4.5);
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
        minDistance={22}
        maxDistance={260}
        minPolarAngle={0.18}
        maxPolarAngle={Math.PI * 0.465}
        rotateSpeed={0.58}
        zoomSpeed={0.82}
        onStart={onUserInteract}
      />
    );
  }

  return null;
}
