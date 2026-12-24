import React from 'react';
import { BumlaTerrain } from './BumlaTerrain';
import { BumlaLandmarks } from './BumlaLandmarks';

export function BumlaWorld({ profile }) {
  return (
    <group name="bumla-pass-world">
      <BumlaTerrain segments={Math.min(profile.terrainSegments, 216)} />
      <BumlaLandmarks />
    </group>
  );
}
