import React from 'react';
import { JangTerrain } from './JangTerrain';
import { JangTown } from './JangTown';
import { JangVegetation } from './JangVegetation';

/**
 * Jang highway & town geometry only.
 * Sky, lighting, clouds, fog, camera, and post-processing are hosted persistently
 * by UnifiedHimalayanJourney for uninterrupted transitions.
 */
export function JangWorld({ profile }) {
  return (
    <>
      <JangTerrain segments={Math.min(profile.terrainSegments, 204)} />
      <JangTown />
      <JangVegetation treeCount={Math.round(profile.coniferCount * 0.42)} />
    </>
  );
}
