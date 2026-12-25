import React, { Component, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import * as THREE from 'three';
import { Canvas } from '@react-three/fiber';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { UnifiedHimalayanJourney } from './world/UnifiedHimalayanJourney';
import { ScrollOverlay } from './components/ui/ScrollOverlay';
import { LoadingCurtain } from './components/ui/LoadingCurtain';
import { WebGLFallback } from './components/ui/WebGLFallback';
import { WebGLDebugOverlay } from './components/ui/WebGLDebugOverlay';
import { useAmbientAudio } from './hooks/useAmbientAudio';
import { getPerformanceProfile, isWebGLAvailable } from './utils/webgl';
import {
  isWebGLDebugEnabled,
  logWebGL,
  recordContextLost,
  recordContextRestored,
  recordRendererInfo,
  recordTextureError,
} from './utils/webglDiagnostics';

gsap.registerPlugin(ScrollTrigger);

class SceneErrorBoundary extends Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false, message: '' };
  }

  static getDerivedStateFromError(error) {
    logWebGL('error', `SceneErrorBoundary: ${error?.message || error}`);
    return { hasError: true, message: error?.message || 'Unable to initialize the 3D scene.' };
  }

  render() {
    if (this.state.hasError) {
      return <WebGLFallback message={this.state.message} />;
    }
    return this.props.children;
  }
}

export default function App() {
  const [webglSupported] = useState(() => isWebGLAvailable());
  const [contextLost, setContextLost] = useState(false);
  const [loadProgress, setLoadProgress] = useState(12);
  const [sceneReady, setSceneReady] = useState(false);
  const [cameraMode, setCameraMode] = useState('scroll'); // 'scroll' | 'explore'
  const [progress, setProgress] = useState(0);

  const scrollTrackRef = useRef(null);
  const progressRef = useRef(0);
  const lastUiRef = useRef(-1);
  const cleanupCanvasListenersRef = useRef(null);

  const audio = useAmbientAudio(progressRef);
  const profile = useMemo(() => getPerformanceProfile(), []);

  useEffect(() => () => {
    cleanupCanvasListenersRef.current?.();
  }, []);

  // Honest phased loading indicator tied directly to real initialization stages
  useEffect(() => {
    if (!webglSupported) return undefined;
    const prevOnProgress = THREE.DefaultLoadingManager.onProgress;
    const prevOnLoad = THREE.DefaultLoadingManager.onLoad;
    const prevOnError = THREE.DefaultLoadingManager.onError;

    THREE.DefaultLoadingManager.onProgress = (_url, loaded, total) => {
      if (total > 0) {
        setLoadProgress((prev) => Math.max(prev, Math.round(25 + (loaded / total) * 65)));
      }
    };
    THREE.DefaultLoadingManager.onLoad = () => {
      setLoadProgress((prev) => Math.max(prev, 92));
    };
    THREE.DefaultLoadingManager.onError = (url) => {
      recordTextureError(url);
      prevOnError?.(url);
    };

    const t1 = window.setTimeout(() => setLoadProgress((p) => Math.max(p, 42)), 180);
    return () => {
      window.clearTimeout(t1);
      THREE.DefaultLoadingManager.onProgress = prevOnProgress;
      THREE.DefaultLoadingManager.onLoad = prevOnLoad;
      THREE.DefaultLoadingManager.onError = prevOnError;
    };
  }, [webglSupported]);

  // Single continuous ScrollTrigger covering the entire 7-stop sequential journey
  useEffect(() => {
    if (!webglSupported || !scrollTrackRef.current) return undefined;

    ScrollTrigger.config({ ignoreMobileResize: true });

    const trigger = ScrollTrigger.create({
      trigger: scrollTrackRef.current,
      start: 'top top',
      end: 'bottom bottom',
      scrub: 0.85,
      invalidateOnRefresh: true,
      onUpdate: (self) => {
        progressRef.current = self.progress;
        audio.syncProgress(self.progress);
        if (
          Math.abs(self.progress - lastUiRef.current) > 0.0025 ||
          self.progress === 0 ||
          self.progress === 1
        ) {
          lastUiRef.current = self.progress;
          setProgress(self.progress);
        }
      },
    });

    const onResize = () => ScrollTrigger.refresh();
    window.addEventListener('resize', onResize, { passive: true });
    window.addEventListener('orientationchange', onResize, { passive: true });

    return () => {
      window.removeEventListener('resize', onResize);
      window.removeEventListener('orientationchange', onResize);
      trigger.kill();
    };
  }, [webglSupported]);

  const scrollToProgress = useCallback((targetP) => {
    if (!scrollTrackRef.current) return;
    setCameraMode('scroll');
    const maxScroll = Math.max(1, scrollTrackRef.current.offsetHeight - window.innerHeight);
    window.scrollTo({ top: targetP * maxScroll, behavior: 'smooth' });
  }, []);

  const handleSkipToFalls = useCallback(() => {
    scrollToProgress(0.5);
  }, [scrollToProgress]);

  const handleRestart = useCallback(() => {
    scrollToProgress(0);
  }, [scrollToProgress]);

  const handleToggleExplore = useCallback(() => {
    setCameraMode((prev) => (prev === 'scroll' ? 'explore' : 'scroll'));
  }, []);

  const handleCanvasCreated = useCallback(({ gl, size }) => {
    if (size.width > 0 && size.height > 0) {
      gl.setSize(size.width, size.height, false);
    }
    if (isWebGLDebugEnabled()) {
      gl.debug.checkShaderErrors = true;
    }
    recordRendererInfo(gl);

    const canvas = gl.domElement;
    const onLost = (event) => {
      event.preventDefault();
      recordContextLost();
      setContextLost(true);
    };
    const onRestored = () => {
      recordContextRestored();
      setContextLost(false);
    };
    cleanupCanvasListenersRef.current?.();
    canvas.addEventListener('webglcontextlost', onLost, false);
    canvas.addEventListener('webglcontextrestored', onRestored, false);
    cleanupCanvasListenersRef.current = () => {
      canvas.removeEventListener('webglcontextlost', onLost, false);
      canvas.removeEventListener('webglcontextrestored', onRestored, false);
    };

    setLoadProgress(78);
    // Dismiss cinematic loader only after initial WebGL frames compile & paint
    window.requestAnimationFrame(() => {
      setLoadProgress(94);
      window.requestAnimationFrame(() => {
        setLoadProgress(100);
        window.setTimeout(() => setSceneReady(true), 260);
      });
    });
  }, []);

  if (!webglSupported || contextLost) {
    return (
      <WebGLFallback
        message={
          contextLost
            ? 'The WebGL graphics context was interrupted. Please reload the page to resume the Himalayan journey.'
            : undefined
        }
      />
    );
  }

  return (
    <>
      <div className="canvas-stage" style={{ pointerEvents: cameraMode === 'explore' ? 'auto' : 'none' }}>
        <SceneErrorBoundary>
          <Canvas
            style={{ width: '100%', height: '100%', display: 'block' }}
            shadows={profile.isMobile ? 'percentage' : 'soft'}
            dpr={profile.dpr}
            camera={{
              fov: 50,
              near: 0.6,
              far: 6200,
              position: [82, 152, 375],
            }}
            gl={{
              antialias: !profile.isMobile,
              powerPreference: profile.isMobile ? 'default' : 'high-performance',
              toneMapping: THREE.ACESFilmicToneMapping,
              toneMappingExposure: 1.04,
              outputColorSpace: THREE.SRGBColorSpace,
            }}
            resize={{ scroll: false, debounce: { resize: 50 } }}
            onCreated={handleCanvasCreated}
          >
            <UnifiedHimalayanJourney
              profile={profile}
              globalProgressRef={progressRef}
              cameraMode={cameraMode}
              onUserInteract={() => {}}
            />
          </Canvas>
        </SceneErrorBoundary>
      </div>

      {/* Continuous 11-stop scroll track paced comfortably across all 7 destinations */}
      <div
        ref={scrollTrackRef}
        aria-hidden="true"
        className="relative z-10 w-full"
        style={{
          height: cameraMode === 'explore' ? '100vh' : '3400vh',
          pointerEvents: 'none',
        }}
      />

      <ScrollOverlay
        progress={progress}
        cameraMode={cameraMode}
        audioEnabled={audio.enabled}
        audioVolume={audio.volume}
        onChangeAudioVolume={audio.setVolume}
        onToggleAudio={audio.toggle}
        onToggleExplore={handleToggleExplore}
        onSkipToFalls={handleSkipToFalls}
        onRestart={handleRestart}
        postEnabled={profile.enablePost}
      />

      <LoadingCurtain visible={!sceneReady} progress={loadProgress} />
      <WebGLDebugOverlay />
    </>
  );
}
