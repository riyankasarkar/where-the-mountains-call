/**
 * Checks whether WebGL (1 or 2) is available and usable in this browser.
 */
export function isWebGLAvailable() {
  try {
    const canvas = document.createElement('canvas');
    return !!(
      window.WebGLRenderingContext &&
      (canvas.getContext('webgl2') || canvas.getContext('webgl') || canvas.getContext('experimental-webgl'))
    );
  } catch {
    return false;
  }
}

/**
 * Detects device tier for adaptive terrain subdivision, instancing density,
 * shadow resolution, pixel ratio caps, particle counts, and post-processing.
 * Desktop (>= 1280px, non-coarse) retains 100% of current maximum visual quality.
 */
export function getPerformanceProfile() {
  if (typeof window === 'undefined') {
    return {
      isMobile: false,
      isTablet: false,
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

  const width = window.innerWidth;
  const coarsePointer = window.matchMedia?.('(pointer: coarse)').matches ?? false;
  const lowCores = (navigator.hardwareConcurrency || 4) <= 4;
  const lowMem = (navigator.deviceMemory || 8) <= 4;
  const isMobile = width < 768;
  const isTablet = !isMobile && (width < 1100 || (coarsePointer && width <= 1280));

  if (isMobile || (lowMem && !isTablet && width < 1024)) {
    return {
      isMobile: true,
      isTablet: false,
      tier: 'low',
      dpr: [1, 1.2],
      terrainSegments: 140,
      outerSegments: 92,
      coniferCount: 2100,
      broadleafCount: 620,
      shadowMapSize: 1024,
      cloudCount: 28,
      mistCount: 16,
      snowCount: 160,
      waterfallParticles: 160,
      sprayParticles: 140,
      enablePost: false,
    };
  }

  if (isTablet || lowCores || width < 1280) {
    return {
      isMobile: false,
      isTablet,
      tier: 'medium',
      dpr: [1, isTablet ? 1.35 : 1.5],
      terrainSegments: isTablet ? 184 : 196,
      outerSegments: isTablet ? 112 : 120,
      coniferCount: isTablet ? 3800 : 4400,
      broadleafCount: isTablet ? 1100 : 1300,
      shadowMapSize: isTablet ? 1024 : 2048,
      cloudCount: isTablet ? 42 : 48,
      mistCount: isTablet ? 24 : 28,
      snowCount: isTablet ? 260 : 340,
      waterfallParticles: isTablet ? 280 : 360,
      sprayParticles: isTablet ? 220 : 280,
      enablePost: true,
    };
  }

  return {
    isMobile: false,
    isTablet: false,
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
