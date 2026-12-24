import React, { useEffect, useMemo, useRef } from 'react';
import * as THREE from 'three';
import { useFrame, useThree } from '@react-three/fiber';
import { OrbitControls } from '@react-three/drei';
import { getJangRoadX, getJangRoadY } from './JangGeography';
import { buildJangCurves, safeClampJangCam } from './JangTimeline';

export function JangCameraRig({ progressRef, cameraMode, onUserInteract }) {
  const { camera } = useThree();
  const controlsRef = useRef();

  const { positionCurve, lookCurve } = useMemo(() => buildJangCurves(), []);
  const targetPos = useMemo(() => new THREE.Vector3(), []);
  const targetLook = useMemo(() => new THREE.Vector3(), []);
  const forwardVec = useMemo(() => new THREE.Vector3(), []);
  const bankQuat = useMemo(() => new THREE.Quaternion(), []);
  const smoothLook = useRef(new THREE.Vector3());
  const bankRef = useRef(0);
  const initRef = useRef(false);

  useEffect(() => {
    if (cameraMode === 'explore' && controlsRef.current) {
      controlsRef.current.target.set(getJangRoadX(-18) + 18, getJangRoadY(-18) + 8, -18);
      controlsRef.current.update();
    }
  }, [cameraMode]);

  useFrame((_, delta) => {
    const dt = Math.min(delta, 0.05);

    if (cameraMode === 'scroll') {
      const p = THREE.MathUtils.clamp(progressRef.current, 0, 1);
      positionCurve.getPointAt(p, targetPos);
      lookCurve.getPointAt(p, targetLook);
      safeClampJangCam(targetPos);

      if (!initRef.current) {
        initRef.current = true;
        camera.position.copy(targetPos);
        smoothLook.current.copy(targetLook);
        camera.lookAt(targetLook);
        camera.fov = 49;
        camera.updateProjectionMatrix();
        return;
      }

      const damp = 1 - Math.exp(-dt * 4.8);
      camera.position.lerp(targetPos, damp);
      smoothLook.current.lerp(targetLook, damp);
      camera.lookAt(smoothLook.current);

      // Subtle natural highway banking around curves
      const t0 = positionCurve.getTangentAt(Math.max(0, p - 0.015));
      const t1 = positionCurve.getTangentAt(Math.min(1, p + 0.015));
      const targetBank = THREE.MathUtils.clamp((t0.z * t1.x - t0.x * t1.z) * 0.14, -0.032, 0.032);
      bankRef.current = THREE.MathUtils.lerp(bankRef.current, targetBank, 1 - Math.exp(-dt * 2.8));
      if (Math.abs(bankRef.current) > 0.0002) {
        forwardVec.subVectors(smoothLook.current, camera.position).normalize();
        bankQuat.setFromAxisAngle(forwardVec, bankRef.current);
        camera.quaternion.premultiply(bankQuat);
      }
    } else if (controlsRef.current) {
      safeClampJangCam(camera.position);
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
        minDistance={22}
        maxDistance={320}
        minPolarAngle={0.2}
        maxPolarAngle={Math.PI * 0.47}
        rotateSpeed={0.55}
        zoomSpeed={0.82}
        onStart={onUserInteract}
      />
    );
  }

  return null;
}
