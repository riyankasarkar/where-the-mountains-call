import React from 'react';
import { WorldTerrainAndForest } from './WorldTerrainAndForest';
import { MountainRoad } from './buildRoad';
import { WelcomeToTawangGate } from '../components/landmarks/WelcomeToTawangGate';
import { TawangSettlement } from '../components/landmarks/TawangSettlement';
import { TawangComplexV2 } from '../components/monastery/TawangComplexV2';

/**
 * Tawang region environment geometry only.
 * Sky, lighting, clouds, fog, camera, and post-processing are hosted persistently
 * by UnifiedHimalayanJourney so scene transitions never blink or reset.
 */
export function TawangArrivalScene({ profile }) {
  return (
    <>
      <WorldTerrainAndForest
        terrainSegments={profile.terrainSegments}
        outerSegments={Math.min(profile.outerSegments, 118)}
        treeCount={Math.round(profile.coniferCount * 0.85)}
      />

      <MountainRoad />
      <WelcomeToTawangGate />
      <TawangSettlement />
      <TawangComplexV2 />

      {/* Distant wide-valley river sheen far southwest — nowhere near the monastery spur */}
      <mesh position={[-390, 11.5, -180]} rotation={[-Math.PI / 2, 0, 0.18]} receiveShadow={false}>
        <planeGeometry args={[120, 460]} />
        <meshStandardMaterial color="#3c5e69" roughness={0.28} metalness={0.4} transparent opacity={0.62} />
      </mesh>
    </>
  );
}
