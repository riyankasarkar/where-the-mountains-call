import React from 'react';
import { SkyDome } from '../atmosphere/SkyDome';
import { MountainLighting } from '../lighting/MountainLighting';
import { VolumetricClouds } from '../atmosphere/VolumetricClouds';
import { ValleyMist } from '../atmosphere/ValleyMist';
import { CinematicPost } from '../post/CinematicPost';
import { MonasteryEnvironment } from './MonasteryEnvironment';
import { TawangMonasteryComplex } from './TawangMonasteryComplex';
import { MonasteryCameraRig } from './MonasteryCameraRig';

/**
 * DESTINATION 01: Tawang Monastery (Galden Namgey Lhatse)
 * Shares the existing Himalayan lighting, sky scattering, clouds, mist,
 * and post-processing pipeline while showcasing the fortified 3D monastery
 * atop its mountain spur.
 */
export function TawangMonasteryScene({
  profile,
  cameraMode,
  replayKey,
  skipKey,
  freeLookEnabled,
  reducedMotion,
  onFlightProgress,
  onFlightComplete,
  onUserInteract,
}) {
  return (
    <>
      <color attach="background" args={['#9db2be']} />
      <fogExp2 attach="fog" args={['#95aab8', 0.00095]} />

      <SkyDome />
      <MountainLighting shadowMapSize={profile.shadowMapSize} />

      <MonasteryEnvironment
        segments={Math.min(profile.terrainSegments, 200)}
        treeCount={Math.round(profile.coniferCount * 0.42)}
      />

      <TawangMonasteryComplex />

      <VolumetricClouds count={Math.max(24, Math.round(profile.cloudCount * 0.65))} />
      <ValleyMist count={Math.max(16, Math.round(profile.mistCount * 0.72))} />

      <MonasteryCameraRig
        mode={cameraMode}
        replayKey={replayKey}
        skipKey={skipKey}
        freeLookEnabled={freeLookEnabled}
        reducedMotion={reducedMotion}
        onProgress={onFlightProgress}
        onSequenceComplete={onFlightComplete}
        onUserInteract={onUserInteract}
      />

      <CinematicPost enabled={profile.enablePost} />
    </>
  );
}
