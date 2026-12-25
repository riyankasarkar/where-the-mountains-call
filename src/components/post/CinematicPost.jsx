import React, { useEffect, useMemo, useRef, useState } from 'react';
import * as THREE from 'three';
import { useFrame, useThree } from '@react-three/fiber';
import { EffectComposer } from 'three/examples/jsm/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/examples/jsm/postprocessing/RenderPass.js';
import { ShaderPass } from 'three/examples/jsm/postprocessing/ShaderPass.js';
import { OutputPass } from 'three/examples/jsm/postprocessing/OutputPass.js';
import {
  logWebGL,
  recordFrameRendered,
  recordRenderPath,
} from '../../utils/webglDiagnostics';

const CinematicGradeShader = {
  uniforms: {
    tDiffuse: { value: null },
    uTime: { value: 0 },
    uResolution: { value: new THREE.Vector2(1280, 720) },
  },
  vertexShader: /* glsl */ `
    varying vec2 vUv;
    void main() {
      vUv = uv;
      gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
    }
  `,
  fragmentShader: /* glsl */ `
    uniform sampler2D tDiffuse;
    uniform float uTime;
    uniform vec2 uResolution;
    varying vec2 vUv;

    float grainHash(vec2 p) {
      return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453);
    }

    void main() {
      vec2 centered = vUv - 0.5;
      float edgeDist = length(centered * vec2(1.12, 1.0));

      float blurMask = smoothstep(0.45, 0.88, edgeDist) * 0.55;
      vec2 texel = (1.0 / max(uResolution, vec2(1.0))) * blurMask;
      vec3 col = texture2D(tDiffuse, vUv).rgb * 0.56;
      col += texture2D(tDiffuse, vUv + vec2(texel.x, 0.0)).rgb * 0.11;
      col += texture2D(tDiffuse, vUv - vec2(texel.x, 0.0)).rgb * 0.11;
      col += texture2D(tDiffuse, vUv + vec2(0.0, texel.y)).rgb * 0.11;
      col += texture2D(tDiffuse, vUv - vec2(0.0, texel.y)).rgb * 0.11;

      float luma = dot(col, vec3(0.2126, 0.7152, 0.0722));
      col = mix(vec3(luma), col, 1.05);

      vec3 shadowTint = vec3(0.96, 0.99, 1.02);
      vec3 highTint = vec3(1.02, 1.005, 0.985);
      col *= mix(shadowTint, highTint, smoothstep(0.18, 0.78, luma));

      col = col / (1.0 + max(col - 0.88, 0.0) * 0.22);

      float vig = 1.0 - smoothstep(0.46, 0.98, edgeDist) * 0.24;
      col *= vig;

      float n = grainHash(vUv * uResolution * 0.5 + fract(uTime * 0.73) * 100.0) - 0.5;
      col += n * 0.01;

      gl_FragColor = vec4(max(col, vec3(0.0)), 1.0);
    }
  `,
};

/**
 * Passive frame counter used when EffectComposer is disabled so R3F keeps
 * its automatic direct `gl.render(scene, camera)` loop (`priority = 0`).
 */
function DirectRenderProbe() {
  const { gl } = useThree();
  useEffect(() => {
    recordRenderPath('Direct WebGL (auto-render)');
  }, []);
  useFrame(() => {
    recordFrameRendered(gl);
  }, 0);
  return null;
}

/**
 * Mounted ONLY when post-processing is enabled and supported.
 * CRITICAL: In React Three Fiber, ANY mounted `useFrame(..., priority > 0)`
 * permanently disables R3F's internal auto-render loop even if the callback
 * returns early. Isolating it here guarantees mobile/fallback devices ALWAYS
 * keep direct `gl.render(scene, camera)` active!
 */
function CinematicPostActive({ onFallback }) {
  const { gl, scene, camera, size } = useThree();
  const failedRef = useRef(false);

  const { composer, gradePass, failed } = useMemo(() => {
    try {
      const ctx = gl.getContext();
      if (!ctx || ctx.isContextLost?.()) {
        return { composer: null, gradePass: null, failed: true };
      }

      const w = Math.max(1, size.width);
      const h = Math.max(1, size.height);
      const dpr = gl.getPixelRatio();

      const comp = new EffectComposer(gl);
      comp.setPixelRatio(dpr);
      comp.setSize(w, h);

      comp.addPass(new RenderPass(scene, camera));

      const gPass = new ShaderPass(CinematicGradeShader);
      gPass.uniforms.uResolution.value.set(w * dpr, h * dpr);
      comp.addPass(gPass);

      comp.addPass(new OutputPass());

      recordRenderPath('EffectComposer');
      return { composer: comp, gradePass: gPass, failed: false };
    } catch (err) {
      logWebGL('error', `EffectComposer init failed, falling back: ${err?.message || err}`);
      return { composer: null, gradePass: null, failed: true };
    }
  }, [gl, scene, camera]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    if (failed) {
      onFallback();
    }
  }, [failed, onFallback]);

  useEffect(() => {
    if (!composer || !gradePass) return;
    if (size.width <= 0 || size.height <= 0) return;
    try {
      const dpr = gl.getPixelRatio();
      gl.setSize(size.width, size.height, false);
      gl.setViewport(0, 0, size.width, size.height);
      composer.setPixelRatio(dpr);
      composer.setSize(size.width, size.height);
      gradePass.uniforms.uResolution.value.set(size.width * dpr, size.height * dpr);
    } catch (err) {
      logWebGL('error', `EffectComposer resize failed: ${err?.message || err}`);
      if (!failedRef.current) {
        failedRef.current = true;
        onFallback();
      }
    }
  }, [composer, gradePass, gl, size.width, size.height, onFallback]);

  useEffect(() => {
    return () => {
      if (composer) {
        composer.passes.forEach((p) => p.dispose?.());
        composer.dispose?.();
      }
    };
  }, [composer]);

  useFrame((state) => {
    if (!composer || !gradePass || failedRef.current) return;
    try {
      gradePass.uniforms.uTime.value = state.clock.elapsedTime;
      composer.render();
      recordFrameRendered(gl);
    } catch (err) {
      failedRef.current = true;
      logWebGL('error', `EffectComposer render failed, falling back: ${err?.message || err}`);
      onFallback();
    }
  }, 1);

  return null;
}

/**
 * Full-viewport resilient post-processing pipeline.
 * When `enabled` is false (or initialization fails), `CinematicPostActive` is
 * NOT mounted — ensuring R3F's native `gl.render(scene, camera)` runs every frame.
 */
export function CinematicPost({ enabled = true }) {
  const [fallbackToDirect, setFallbackToDirect] = useState(false);
  const handleFallback = useMemo(() => () => setFallbackToDirect(true), []);

  if (!enabled || fallbackToDirect) {
    return <DirectRenderProbe />;
  }

  return <CinematicPostActive onFallback={handleFallback} />;
}
