import React from 'react';
import { MountainLighting } from '../lighting/MountainLighting';
import { SkyDome } from '../atmosphere/SkyDome';
import { VolumetricClouds } from '../atmosphere/VolumetricClouds';
import { ValleyMist } from '../atmosphere/ValleyMist';
import { TerrainMesh } from './TerrainMesh';
import { ForestSystem } from './ForestSystem';
import { ValleyRiver } from './ValleyRiver';
import { AmbientDetails } from './AmbientDetails';
import { AerialCameraRig } from '../camera/AerialCameraRig';
import { CinematicPost } from '../post/CinematicPost';

/**
 * Root 3D scene composition: "THE HIMALAYAN WORLD"
 * Assembles authentic procedural terrain, layered instanced pine & broadleaf forests,
 * glacial stream, natural golden-morning lighting, scattering sky, drifting clouds & mist,
 * and the cinematic aerial camera rig.
 */
export function HimalayanWorld({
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
      <fogExp2 attach="fog" args={['#94a9b7', 0.00084]} />

      <SkyDome />
      <MountainLighting shadowMapSize={profile.shadowMapSize} />

      <TerrainMesh
        mainSegments={profile.terrainSegments}
        outerSegments={profile.outerSegments}
      />

      <ValleyRiver />

      <ForestSystem
        coniferCount={profile.coniferCount}
        broadleafCount={profile.broadleafCount}
      />

      <VolumetricClouds count={profile.cloudCount} />
      <ValleyMist count={profile.mistCount} />
      <AmbientDetails />

      <AerialCameraRig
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
