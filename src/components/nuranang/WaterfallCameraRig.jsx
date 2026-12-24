import React, { useEffect, useMemo, useRef } from 'react';
import * as THREE from 'three';
import { useFrame, useThree } from '@react-three/fiber';
import { OrbitControls } from '@react-three/drei';
import { mountainAudio } from '../../utils/audio';
import { POOL_CENTER_Z, POOL_LEVEL_Y } from './nuranangGeography';
import { buildWaterfallCurves, safeClampWaterfallCam } from './WaterfallTimeline';

const IMPACT_CENTER = new THREE.Vector3(0, POOL_LEVEL_Y + 16, POOL_CENTER_Z - 6);

export function WaterfallCameraRig({ progressRef, cameraMode, onUserInteract }) {
  const { camera } = useThree();
  const controlsRef = useRef();

  const { positionCurve, lookCurve } = useMemo(() => buildWaterfallCurves(), []);
  const targetPos = useMemo(() => new THREE.Vector3(), []);
  const targetLook = useMemo(() => new THREE.Vector3(), []);
  const smoothLook = useRef(new THREE.Vector3());
  const initRef = useRef(false);

  useEffect(() => {
    if (cameraMode === 'explore' && controlsRef.current) {
      controlsRef.current.target.set(0, POOL_LEVEL_Y + 38, -4);
      controlsRef.current.update();
    }
  }, [cameraMode]);

  useEffect(() => {
    return () => {
      // Quiet waterfall roar when leaving Destination 02
      mountainAudio.setWaterfallProximity(0);
    };
  }, []);

  useFrame((_, delta) => {
    const dt = Math.min(delta, 0.05);

    if (cameraMode === 'scroll') {
      const p = THREE.MathUtils.clamp(progressRef.current, 0, 1);
      positionCurve.getPointAt(p, targetPos);
      lookCurve.getPointAt(p, targetLook);
      safeClampWaterfallCam(targetPos);

      if (!initRef.current) {
        initRef.current = true;
        camera.position.copy(targetPos);
        smoothLook.current.copy(targetLook);
        camera.lookAt(targetLook);
        camera.fov = 50;
        camera.updateProjectionMatrix();
      } else {
        const damp = 1 - Math.exp(-dt * 4.6);
        camera.position.lerp(targetPos, damp);
        smoothLook.current.lerp(targetLook, damp);
        camera.lookAt(smoothLook.current);

        // Subtle focal widening at Shot C/D so the 100m waterfall dominates magnificently
        const targetFov = THREE.MathUtils.lerp(48.5, 52.0, THREE.MathUtils.smoothstep(p, 0.3, 0.78));
        if (Math.abs(camera.fov - targetFov) > 0.03) {
          camera.fov = THREE.MathUtils.lerp(camera.fov, targetFov, 1 - Math.exp(-dt * 2.5));
          camera.updateProjectionMatrix();
        }
      }
    } else if (controlsRef.current) {
      safeClampWaterfallCam(camera.position);
      controlsRef.current.update();
    }

    // Distance-based waterfall sound loudness (only heard if user unmuted audio)
    const dist = camera.position.distanceTo(IMPACT_CENTER);
    const proximity = THREE.MathUtils.clamp(1.0 - (dist - 36) / 220, 0.08, 1.0);
    mountainAudio.setWaterfallProximity(proximity);
  });

  if (cameraMode === 'explore') {
    return (
      <OrbitControls
        ref={controlsRef}
        makeDefault
        enableDamping
        dampingFactor={0.055}
        enablePan={false}
        minDistance={28}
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
