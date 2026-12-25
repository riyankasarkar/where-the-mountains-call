import { recordProfile, recordWebGLProbe } from './webglDiagnostics';

/**
 * Probes WebGL availability & color-buffer capabilities and IMMEDIATELY releases
 * the temporary context so mobile browsers do not exhaust per-page context slots.
 */
export function probeWebGLCapabilities() {
  const result = {
    available: false,
    webgl2: false,
    webgl1: false,
    colorBufferFloat: false,
    colorBufferHalfFloat: false,
  };

  if (typeof window === 'undefined' || typeof document === 'undefined') {
    return result;
  }

  let canvas = null;
  let gl = null;
  try {
    canvas = document.createElement('canvas');
    canvas.width = 1;
    canvas.height = 1;
    if (window.WebGLRenderingContext) {
      gl = canvas.getContext('webgl2', { failIfMajorPerformanceCaveat: false });
      if (gl) {
        result.webgl2 = true;
        result.available = true;
        result.colorBufferFloat = Boolean(gl.getExtension('EXT_color_buffer_float'));
        result.colorBufferHalfFloat = Boolean(gl.getExtension('EXT_color_buffer_half_float'));
      } else {
        gl =
          canvas.getContext('webgl', { failIfMajorPerformanceCaveat: false }) ||
          canvas.getContext('experimental-webgl', { failIfMajorPerformanceCaveat: false });
        if (gl) {
          result.webgl1 = true;
          result.available = true;
          result.colorBufferHalfFloat = Boolean(gl.getExtension('EXT_color_buffer_half_float'));
        }
      }
    }
  } catch {
    result.available = false;
  } finally {
    try {
      gl?.getExtension?.('WEBGL_lose_context')?.loseContext?.();
    } catch {
      // Safe cleanup guard
    }
    if (canvas) {
      canvas.width = 0;
      canvas.height = 0;
    }
  }

  recordWebGLProbe(result);
  return result;
}

/**
 * Checks whether WebGL (1 or 2) is available and usable in this browser.
 */
export function isWebGLAvailable() {
  return probeWebGLCapabilities().available;
}

/**
 * Detects touch/mobile hardware reliably beyond viewport width alone, so
 * high-resolution phones in landscape, tablets, and mobile WebViews never
 * activate heavy desktop-only post-processing or oversized framebuffers.
 */
function detectDeviceClass() {
  const width = window.innerWidth;
  const height = window.innerHeight;
  const shortestSide = Math.min(width, height);
  const coarsePointer = window.matchMedia?.('(pointer: coarse)').matches ?? false;
  const maxTouchPoints = navigator.maxTouchPoints || 0;
  const ua = navigator.userAgent || '';
  const mobileUA = /Android|webOS|iPhone|iPod|BlackBerry|IEMobile|Opera Mini/i.test(ua);
  const tabletUA =
    /iPad|Tablet|PlayBook|Silk/i.test(ua) ||
    (/Macintosh/i.test(ua) && maxTouchPoints > 1);

  const isMobile = mobileUA || width < 768 || (coarsePointer && shortestSide < 600);
  const isTablet = !isMobile && (tabletUA || width < 1100 || (coarsePointer && width <= 1366));
  const isTouchDevice = isMobile || isTablet || coarsePointer;

  return { width, isMobile, isTablet, isTouchDevice };
}

/**
 * Detects device tier for adaptive terrain subdivision, instancing density,
 * shadow resolution, pixel ratio caps, particle counts, and post-processing.
 * Desktop (>= 1280px, non-touch) retains 100% of maximum visual quality.
 */
export function getPerformanceProfile() {
  if (typeof window === 'undefined') {
    return {
      isMobile: false,
      isTablet: false,
      isTouchDevice: false,
      tier: 'high',
      dpr: [1, 1.85],
      terrainSegments: 240,
      outerSegments: 136,
      coniferCount: 6400,
      broadleafCount: 1900,
      shadowMapSize: 2048,
      cloudCount: 62,
      mistCount: 34,
      snowCount: 420,
      waterfallParticles: 420,
      sprayParticles: 340,
      enablePost: true,
    };
  }

  const { width, isMobile, isTablet, isTouchDevice } = detectDeviceClass();
  const lowCores = (navigator.hardwareConcurrency || 4) <= 4;
  const lowMem = (navigator.deviceMemory || 8) <= 4;

  let profile;
  if (isMobile || (lowMem && width < 1024)) {
    profile = {
      isMobile: true,
      isTablet: false,
      isTouchDevice: true,
      tier: 'low',
      dpr: [1, 1.25],
      terrainSegments: 136,
      outerSegments: 88,
      coniferCount: 1900,
      broadleafCount: 560,
      shadowMapSize: 1024,
      cloudCount: 28,
      mistCount: 16,
      snowCount: 150,
      waterfallParticles: 150,
      sprayParticles: 130,
      enablePost: false,
    };
  } else if (isTablet || isTouchDevice || lowCores || width < 1280) {
    profile = {
      isMobile: false,
      isTablet: isTablet || isTouchDevice,
      isTouchDevice,
      tier: 'medium',
      dpr: [1, isTablet || isTouchDevice ? 1.35 : 1.5],
      terrainSegments: isTablet || isTouchDevice ? 176 : 196,
      outerSegments: isTablet || isTouchDevice ? 108 : 120,
      coniferCount: isTablet || isTouchDevice ? 3600 : 4400,
      broadleafCount: isTablet || isTouchDevice ? 1050 : 1300,
      shadowMapSize: isTablet || isTouchDevice ? 1024 : 2048,
      cloudCount: isTablet || isTouchDevice ? 40 : 48,
      mistCount: isTablet || isTouchDevice ? 22 : 28,
      snowCount: isTablet || isTouchDevice ? 240 : 340,
      waterfallParticles: isTablet || isTouchDevice ? 260 : 360,
      sprayParticles: isTablet || isTouchDevice ? 200 : 280,
      // Disable multi-pass EffectComposer on touch/tablet devices to guarantee
      // direct framebuffer rendering on mobile GPUs (desktop stays untouched).
      enablePost: !isTouchDevice,
    };
  } else {
    profile = {
      isMobile: false,
      isTablet: false,
      isTouchDevice: false,
      tier: 'high',
      dpr: [1, 1.85],
      terrainSegments: 240,
      outerSegments: 136,
      coniferCount: 6400,
      broadleafCount: 1900,
      shadowMapSize: 2048,
      cloudCount: 62,
      mistCount: 34,
      snowCount: 420,
      waterfallParticles: 420,
      sprayParticles: 340,
      enablePost: true,
    };
  }

  recordProfile(profile);
  return profile;
}
