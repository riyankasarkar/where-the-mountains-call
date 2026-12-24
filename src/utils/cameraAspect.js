import { clamp, lerp } from './math';

/**
 * Computes responsive vertical FOV from the desktop 16:9 baseline FOV.
 * - Desktop & landscape tablets (aspect >= 1.25): returns baseFov EXACTLY unchanged.
 * - Portrait tablets & mobile (aspect < 1.25): widens vertical FOV smoothly so
 *   architectural wings, Buddha attendants, Jang hillside & 68m Nuranang Falls stay framed
 *   without cropping or extreme wide-angle distortion.
 */
export function getResponsiveFov(baseVerticalFov, aspect) {
  if (!Number.isFinite(aspect) || aspect >= 1.25) return baseVerticalFov;
  const safeAspect = Math.max(0.4, aspect);
  const rad = (baseVerticalFov * Math.PI) / 180;
  const targetAspect = lerp(safeAspect, 1.25, 0.56);
  const halfTan = Math.tan(rad * 0.5) * (targetAspect / safeAspect);
  const adjusted = (2 * Math.atan(halfTan) * 180) / Math.PI;
  return clamp(adjusted, baseVerticalFov, 72);
}
