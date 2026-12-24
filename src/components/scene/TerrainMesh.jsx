import React, { useEffect, useMemo, useRef } from 'react';
import * as THREE from 'three';
import { useFrame } from '@react-three/fiber';
import { buildMainTerrainGeometry, buildOuterTerrainGeometry } from '../../terrain/buildTerrain';
import { createTerrainPBRTextures } from '../../terrain/textures';

/**
 * Enhances terrain PBR materials with:
 * - Slow-drifting dual-octave cloud shadows synced with Himalayan cross-wind
 * - Slope-weighted metamorphic cliff strata on steep rock walls
 * - Subtle altitude-based valley haze so deep hollows recede softly into cool mist
 */
function attachEnvironmentalTerrainShader(material, timeUniform, cacheKey) {
  material.onBeforeCompile = (shader) => {
    shader.uniforms.uCloudTime = timeUniform;

    shader.vertexShader = shader.vertexShader
      .replace(
        '#include <common>',
        `#include <common>
         varying vec3 vTerrainWorldPos;
         varying vec3 vTerrainWorldNormal;`
      )
      .replace(
        '#include <worldpos_vertex>',
        `#include <worldpos_vertex>
         vTerrainWorldPos = (modelMatrix * vec4(transformed, 1.0)).xyz;
         vTerrainWorldNormal = normalize(mat3(modelMatrix) * objectNormal);`
      );

    shader.fragmentShader = shader.fragmentShader
      .replace(
        '#include <common>',
        `#include <common>
         uniform float uCloudTime;
         varying vec3 vTerrainWorldPos;
         varying vec3 vTerrainWorldNormal;

         float csHash(vec2 p) {
           return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453);
         }
         float csNoise(vec2 p) {
           vec2 i = floor(p);
           vec2 f = fract(p);
           f = f * f * (3.0 - 2.0 * f);
           return mix(
             mix(csHash(i), csHash(i + vec2(1.0, 0.0)), f.x),
             mix(csHash(i + vec2(0.0, 1.0)), csHash(i + vec2(1.0, 1.0)), f.x),
             f.y
           );
         }`
      )
      .replace(
        '#include <color_fragment>',
        `#include <color_fragment>
         // Subtle metamorphic cliff banding strictly on steeper rock faces
         float steepness = clamp(1.0 - vTerrainWorldNormal.y, 0.0, 1.0);
         float cliffMask = smoothstep(0.24, 0.56, steepness);
         float strataWave = sin(vTerrainWorldPos.y * 0.42 + csNoise(vTerrainWorldPos.xz * 0.024) * 3.8);
         float strataFine = sin(vTerrainWorldPos.y * 1.15 - csNoise(vTerrainWorldPos.xz * 0.05) * 2.2);
         float strataShade = 1.0 + (strataWave * 0.075 + strataFine * 0.035) * cliffMask;
         diffuseColor.rgb *= strataShade;

         // Dual-octave drifting cloud shadows synced along +X / -Z wind vector
         vec2 cUv = vTerrainWorldPos.xz * 0.0024 + vec2(-uCloudTime * 0.0095, uCloudTime * 0.0038);
         float cMask = csNoise(cUv) * 0.62 + csNoise(cUv * 2.35 + 4.3) * 0.38;
         float shadowFactor = mix(0.72, 1.04, smoothstep(0.32, 0.72, cMask));
         diffuseColor.rgb *= shadowFactor;

         // Gentle low-altitude valley mist pooling softly in deep gorge pockets
         float distCam = length(cameraPosition - vTerrainWorldPos);
         float valleyLow = (1.0 - smoothstep(14.0, 62.0, vTerrainWorldPos.y)) * smoothstep(95.0, 440.0, distCam);
         diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.46, 0.55, 0.61), valleyLow * 0.28);`
      );
  };
  material.customProgramCacheKey = () => cacheKey;
}

export function TerrainMesh({ mainSegments = 224, outerSegments = 128 }) {
  const timeUniform = useRef({ value: 0 });

  const { mainGeo, outerGeo, textures, mainMaterial, outerMaterial } = useMemo(() => {
    const mGeo = buildMainTerrainGeometry(mainSegments);
    const oGeo = buildOuterTerrainGeometry(outerSegments);
    const tex = createTerrainPBRTextures(512);

    const mMat = new THREE.MeshStandardMaterial({
      vertexColors: true,
      map: tex.map,
      normalMap: tex.normalMap,
      normalScale: new THREE.Vector2(1.45, 1.45),
      roughnessMap: tex.roughnessMap,
      roughness: 0.96,
      metalness: 0.02,
      envMapIntensity: 0.35,
    });
    attachEnvironmentalTerrainShader(mMat, timeUniform.current, 'himalayan-terrain-v2-main');

    const oMat = new THREE.MeshStandardMaterial({
      vertexColors: true,
      roughness: 0.98,
      metalness: 0.01,
      envMapIntensity: 0.22,
    });
    attachEnvironmentalTerrainShader(oMat, timeUniform.current, 'himalayan-terrain-v2-outer');

    return { mainGeo: mGeo, outerGeo: oGeo, textures: tex, mainMaterial: mMat, outerMaterial: oMat };
  }, [mainSegments, outerSegments]);

  useFrame((_, delta) => {
    timeUniform.current.value += Math.min(delta, 0.05);
  });

  useEffect(() => {
    return () => {
      mainGeo.dispose();
      outerGeo.dispose();
      textures.map.dispose();
      textures.normalMap.dispose();
      textures.roughnessMap.dispose();
      mainMaterial.dispose();
      outerMaterial.dispose();
    };
  }, [mainGeo, outerGeo, textures, mainMaterial, outerMaterial]);

  return (
    <group name="himalayan-terrain">
      <mesh
        name="main-valley-terrain"
        geometry={mainGeo}
        material={mainMaterial}
        castShadow
        receiveShadow
      />
      <mesh
        name="outer-horizon-ranges"
        geometry={outerGeo}
        material={outerMaterial}
        receiveShadow
      />
    </group>
  );
}
