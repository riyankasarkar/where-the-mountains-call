import React from 'react';
import { GorgeTerrain } from './GorgeTerrain';
import { WaterfallCliff } from './WaterfallCliff';
import { WaterfallGeometry } from './WaterfallGeometry';
import { PlungePool } from './PlungePool';
import { GorgeRiver } from './GorgeRiver';
import { GorgeVegetation } from './GorgeVegetation';
import { WaterfallMist } from './WaterfallMist';

/**
 * Nuranang Falls gorge geometry only.
 * Sky, lighting, clouds, fog, camera, and post-processing are hosted persistently
 * by UnifiedHimalayanJourney for uninterrupted transitions.
 */
export function NuranangWorld({ profile }) {
  return (
    <>
      <GorgeTerrain segments={Math.min(profile.terrainSegments, 216)} />
      <WaterfallCliff />
      <WaterfallGeometry particleCount={profile.waterfallParticles ?? (profile.tier === 'low' ? 160 : 420)} />
      <PlungePool />
      <GorgeRiver />
      <GorgeVegetation treeCount={Math.round(profile.coniferCount * 0.42)} />
      <WaterfallMist sprayCount={profile.sprayParticles ?? (profile.tier === 'low' ? 140 : 340)} />
    </>
  );
}
