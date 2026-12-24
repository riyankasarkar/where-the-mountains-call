import React, { useEffect, useMemo, useRef } from 'react';
import * as THREE from 'three';
import { useFrame, useThree } from '@react-three/fiber';
import { OrbitControls } from '@react-three/drei';
import { buildScrollJourneyCurves, getTawangFov, safeClampCamera } from './scrollChapters';
import { MONASTERY_POS, MONASTERY_Y } from './tawangGeography';

export function ScrollJourneyRig({ progressRef, cameraMode, onUserInteract }) {
  const { camera } = useThree();
  const controlsRef = useRef();

  const { positionCurve, lookCurve } = useMemo(() => buildScrollJourneyCurves(), []);
  const targetPos = useMemo(() => new THREE.Vector3(), []);
  const targetLook = useMemo(() => new THREE.Vector3(), []);
  const forwardVec = useMemo(() => new THREE.Vector3(), []);
  const bankQuat = useMemo(() => new THREE.Quaternion(), []);
  const smoothLook = useRef(new THREE.Vector3());
  const bankRef = useRef(0);
  const initializedRef = useRef(false);

  const inInteriorExplore =
    cameraMode === 'explore' && progressRef.current > 0.6 && progressRef.current < 0.84;

  useEffect(() => {
    if (cameraMode === 'explore' && controlsRef.current) {
      const p = progressRef.current;
      if (p > 0.6 && p < 0.84) {
        controlsRef.current.target.set(MONASTERY_POS.x, MONASTERY_Y + 7.8, MONASTERY_POS.z - 24.3);
      } else if (p > 0.24) {
        controlsRef.current.target.set(MONASTERY_POS.x, MONASTERY_Y + 12, MONASTERY_POS.z - 8);
      } else {
        controlsRef.current.target.copy(smoothLook.current);
      }
      controlsRef.current.update();
    }
  }, [cameraMode, progressRef]);

  useFrame((_, delta) => {
    const dt = Math.min(delta, 0.05);

    if (cameraMode === 'scroll') {
      const p = THREE.MathUtils.clamp(progressRef.current, 0, 1);
      positionCurve.getPointAt(p, targetPos);
      lookCurve.getPointAt(p, targetLook);
      safeClampCamera(targetPos, p);

      if (!initializedRef.current) {
        initializedRef.current = true;
        camera.position.copy(targetPos);
        smoothLook.current.copy(targetLook);
        camera.lookAt(targetLook);
        camera.fov = getTawangFov(p);
        camera.updateProjectionMatrix();
        return;
      }

      const damp = 1 - Math.exp(-dt * 5.2);
      camera.position.lerp(targetPos, damp);
      smoothLook.current.lerp(targetLook, damp);
      camera.lookAt(smoothLook.current);

      // Gentle horizon banking ONLY during open valley & high aerial reveal (strictly 0° near gates, walkway & interior!)
      let targetBank = 0;
      const outdoor = p > 0.04 && p < 0.305;
      if (outdoor) {
        const t0 = positionCurve.getTangentAt(Math.max(0, p - 0.015));
        const t1 = positionCurve.getTangentAt(Math.min(1, p + 0.015));
        const turn = t0.z * t1.x - t0.x * t1.z;
        targetBank = THREE.MathUtils.clamp(turn * 0.16, -0.036, 0.036);
      }
      bankRef.current = THREE.MathUtils.lerp(bankRef.current, targetBank, 1 - Math.exp(-dt * 2.8));
      if (Math.abs(bankRef.current) > 0.0002) {
        forwardVec.subVectors(smoothLook.current, camera.position).normalize();
        bankQuat.setFromAxisAngle(forwardVec, bankRef.current);
        camera.quaternion.premultiply(bankQuat);
      }

      // Subtle natural focal length progression
      const fovTarget = getTawangFov(p);
      if (Math.abs(camera.fov - fovTarget) > 0.03) {
        camera.fov = THREE.MathUtils.lerp(camera.fov, fovTarget, 1 - Math.exp(-dt * 2.6));
        camera.updateProjectionMatrix();
      }
    } else if (controlsRef.current) {
      safeClampCamera(camera.position, inInteriorExplore ? 0.75 : 0.28);
      controlsRef.current.update();
    }
  });

  if (cameraMode === 'explore') {
    return (
      <OrbitControls
        ref={controlsRef}
        makeDefault
        enableDamping
        dampingFactor={0.055}
        enablePan={false}
        minDistance={inInteriorExplore ? 5.2 : 18}
        maxDistance={inInteriorExplore ? 15.5 : 460}
        minPolarAngle={inInteriorExplore ? 0.35 : 0.18}
        maxPolarAngle={inInteriorExplore ? Math.PI * 0.58 : Math.PI * 0.48}
        rotateSpeed={0.55}
        zoomSpeed={0.82}
        onStart={onUserInteract}
      />
    );
  }

  return null;
}
