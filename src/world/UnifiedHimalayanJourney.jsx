import React, { useEffect, useMemo, useRef, useState } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import { SkyDome } from '../components/atmosphere/SkyDome';
import { MountainLighting } from '../components/lighting/MountainLighting';
import { VolumetricClouds } from '../components/atmosphere/VolumetricClouds';
import { ValleyMist } from '../components/atmosphere/ValleyMist';
import { OpeningSunShafts } from '../components/atmosphere/OpeningSunShafts';
import { SnowfallParticles } from '../components/atmosphere/SnowfallParticles';
import { CinematicPost } from '../components/post/CinematicPost';
import { TawangArrivalScene } from './TawangArrivalScene';
import { JangWorld } from '../components/jang/JangWorld';
import { NuranangWorld } from '../components/nuranang/NuranangWorld';
import { BumlaWorld } from '../components/bumla/BumlaWorld';
import { MadhuriWorld } from '../components/madhuri/MadhuriWorld';
import { GiantBuddhaWorld } from '../components/giantbuddha/GiantBuddhaWorld';
import { WarMemorialWorld } from '../components/warmemorial/WarMemorialWorld';
import { UnifiedCameraController } from './UnifiedCameraController';
import { getTransitionFogDensity } from './transitionEvaluator';
import { createCloudTexture } from '../terrain/textures';
import { createRng } from '../utils/math';
import {
  getRegionBridge,
  getRegionForProgress,
  getSnowfallIntensity,
  REGION_BOUNDS,
  REGION_OFFSETS,
  SEAM_BRIDGE_Z,
} from './sequentialJourney';

/**
 * Determines which regions are mounted (`visible` during bridge crossings, pre-compiled offscreen earlier).
 * Eliminates unmount/remount flashes AND shader stalls in BOTH forward & reverse scrolling!
 */
function getVisibleRegionIds(globalP, isMobile) {
  const bridge = getRegionBridge(globalP);
  const active = getRegionForProgress(globalP);
  const visible = new Set([active]);
  const compileOnly = new Set();

  if (bridge) {
    visible.add(bridge.from);
    visible.add(bridge.to);
  } else if (!isMobile) {
    for (let i = 0; i < REGION_BOUNDS.length; i++) {
      const b = REGION_BOUNDS[i];
      if (b.id !== active) continue;
      if (i < REGION_BOUNDS.length - 1 && globalP > b.end - 0.055) {
        compileOnly.add(REGION_BOUNDS[i + 1].id);
      }
      if (i > 0 && globalP < b.start + 0.055) {
        compileOnly.add(REGION_BOUNDS[i - 1].id);
      }
    }
  }

  return { active, visible, compileOnly };
}

function renderRegion(id, profile) {
  switch (id) {
    case 'tawang':
      return <TawangArrivalScene profile={profile} />;
    case 'jang':
      return <JangWorld profile={profile} />;
    case 'nuranang':
      return <NuranangWorld profile={profile} />;
    case 'bumla':
      return <BumlaWorld profile={profile} />;
    case 'madhuri':
      return <MadhuriWorld profile={profile} />;
    case 'giantbuddha':
      return <GiantBuddhaWorld profile={profile} />;
    case 'warmemorial':
      return <WarMemorialWorld profile={profile} />;
    default:
      return null;
  }
}

/**
 * Soft layered 3D cloud-sea decks anchored across the 6 narrow mountain-ridge saddles
 * connecting adjacent destinations — ensures continuous atmospheric ground cues with
 * ZERO empty voids and ZERO opaque white/black transition overlays!
 */
function SeamCloudBridges() {
  const tex = useMemo(() => createCloudTexture(256, 'stratus'), []);
  const puffs = useMemo(() => {
    const rng = createRng(88412);
    const seamBaseY = [340, 215, 290, 255, 285, 265];
    const items = [];
    SEAM_BRIDGE_Z.forEach((sz, sIdx) => {
      const by = seamBaseY[sIdx] ?? 260;
      for (let i = 0; i < 12; i++) {
        const x = (i - 5.5) * 145 + (rng() - 0.5) * 60;
        const z = sz + (rng() - 0.5) * 420;
        const y = by + (rng() - 0.5) * 95;
        const sx = 390 + rng() * 210;
        const sy = 128 + rng() * 78;
        items.push({
          id: `seam-${sIdx}-${i}`,
          x,
          y,
          z,
          sx,
          sy,
          tint: i % 2 === 0 ? '#dce5ec' : '#c6d5e0',
          opacity: 0.44 + rng() * 0.22,
        });
      }
    });
    return items;
  }, []);

  useEffect(() => () => tex.dispose(), [tex]);

  return (
    <group name="seam-cloud-bridges">
      {puffs.map((p) => (
        <sprite key={p.id} position={[p.x, p.y, p.z]} scale={[p.sx, p.sy, 1]}>
          <spriteMaterial
            map={tex}
            color={p.tint}
            transparent
            opacity={p.opacity}
            depthWrite={false}
            fog
          />
        </sprite>
      ))}
    </group>
  );
}

/**
 * Single persistent cinematic stage uniting all 7 destinations inside one continuous
 * northbound 3D Himalayan corridor. Outgoing & incoming regions stay simultaneously visible
 * throughout every aerial ridge bridge — zero hard cuts, zero teleports, zero flashes!
 */
export function UnifiedHimalayanJourney({ profile, globalProgressRef, cameraMode, onUserInteract }) {
  const { gl, camera } = useThree();
  const fogRef = useRef();
  const regionRefs = useRef({});
  const compiledRef = useRef(new Set());
  const snowIntensityRef = useRef(0.56);

  const [mountKey, setMountKey] = useState(() => {
    const s = getVisibleRegionIds(globalProgressRef.current, profile.isMobile);
    return `${[...s.visible].sort().join(',')}|${[...s.compileOnly].sort().join(',')}`;
  });
  const mountKeyRef = useRef(mountKey);
  const { active, visible, compileOnly } = useMemo(() => {
    const [visStr, compStr] = mountKey.split('|');
    const vis = new Set(visStr ? visStr.split(',') : ['tawang']);
    const comp = new Set(compStr ? compStr.split(',') : []);
    return { active: getRegionForProgress(globalProgressRef.current), visible: vis, compileOnly: comp };
  }, [mountKey, globalProgressRef]);

  // Compile newly mounted offscreen adjacent worlds ahead of time for zero-stall seam entry!
  useEffect(() => {
    compileOnly.forEach((id) => {
      const grp = regionRefs.current[id];
      if (grp && !compiledRef.current.has(id)) {
        compiledRef.current.add(id);
        try {
          gl.compile(grp, camera);
        } catch {
          // Safe guard on partial groups
        }
      }
    });
  }, [compileOnly, gl, camera]);

  useFrame(() => {
    const g = globalProgressRef.current;
    const state = getVisibleRegionIds(g, profile.isMobile);
    const nextKey = `${[...state.visible].sort().join(',')}|${[...state.compileOnly].sort().join(',')}`;
    if (nextKey !== mountKeyRef.current) {
      mountKeyRef.current = nextKey;
      setMountKey(nextKey);
    }

    if (fogRef.current) {
      fogRef.current.density = getTransitionFogDensity(g);
    }
    snowIntensityRef.current = getSnowfallIntensity(g);
  });

  const mountedIds = Array.from(new Set([...visible, ...compileOnly]));

  return (
    <>
      <color attach="background" args={['#9db2be']} />
      <fogExp2 ref={fogRef} attach="fog" args={['#9ab0be', 0.00054]} />

      <SkyDome />
      <MountainLighting shadowMapSize={profile.shadowMapSize} />

      {mountedIds.map((id) => (
        <group
          key={id}
          ref={(el) => {
            if (el) regionRefs.current[id] = el;
          }}
          position={REGION_OFFSETS[id]}
          visible={visible.has(id)}
        >
          {renderRegion(id, profile)}
        </group>
      ))}

      <SeamCloudBridges />
      <VolumetricClouds count={Math.max(24, Math.round(profile.cloudCount * 0.65))} />
      {visible.has('tawang') && (
        <>
          <ValleyMist count={Math.max(18, Math.round(profile.mistCount * 0.72))} />
          <OpeningSunShafts globalProgressRef={globalProgressRef} />
        </>
      )}

      <SnowfallParticles
        count={profile.snowCount ?? (profile.tier === 'low' ? 160 : 420)}
        intensityRef={snowIntensityRef}
      />

      <UnifiedCameraController
        globalProgressRef={globalProgressRef}
        cameraMode={cameraMode}
        onUserInteract={onUserInteract}
      />

      <CinematicPost enabled={profile.enablePost} />
    </>
  );
}
