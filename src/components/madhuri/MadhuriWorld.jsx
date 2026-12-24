import React from 'react';
import { MadhuriTerrain } from './MadhuriTerrain';
import { MadhuriLakeScene } from './MadhuriLakeScene';

export function MadhuriWorld({ profile }) {
  return (
    <group name="madhuri-lake-world">
      <MadhuriTerrain segments={Math.min(profile.terrainSegments, 216)} />
      <MadhuriLakeScene />
    </group>
  );
}
