import React, { useId } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { useReducedMotion } from '../../hooks/useReducedMotion';

/**
 * Custom animated RS monogram SVG loader (Uiverse-inspired stroke-dash &
 * cyan/blue gradient palette, replacing EVO with bespoke R + S vector paths).
 * - Scoped entirely under `rs-loader-*` classes & keyframes
 * - Renders once during initial WebGL initialization; never re-triggers on scroll
 * - Zero white flashes; honors prefers-reduced-motion cleanly
 */
export function LoadingCurtain({ visible, progress = 0 }) {
  const reducedMotion = useReducedMotion();
  const uid = useId().replace(/:/g, '');
  const gradRing = `rs-loader-ring-grad-${uid}`;
  const gradMono = `rs-loader-mono-grad-${uid}`;
  const glowFilter = `rs-loader-glow-${uid}`;

  return (
    <AnimatePresence>
      {visible && (
        <motion.div
          key="rs-mountain-loader"
          role="status"
          aria-live="polite"
          aria-label="Loading Where The Mountains Call"
          initial={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: reducedMotion ? 0.25 : 0.9, ease: [0.22, 1, 0.36, 1] }}
          className="rs-loader-backdrop fixed inset-0 z-50 flex flex-col items-center justify-center overflow-hidden"
        >
          {/* Subtle atmospheric cyan/slate aura behind centered RS loader */}
          <div aria-hidden="true" className="rs-loader-aura" />

          <div className="rs-loader-shell">
            <svg
              viewBox="0 0 180 180"
              fill="none"
              className={`rs-loader-svg ${reducedMotion ? 'rs-loader-reduced' : ''}`}
              aria-hidden="true"
            >
              <defs>
                <linearGradient id={gradRing} x1="16" y1="16" x2="164" y2="164" gradientUnits="userSpaceOnUse">
                  <stop offset="0%" stopColor="#00f2fe" />
                  <stop offset="48%" stopColor="#38bdf8" />
                  <stop offset="100%" stopColor="#2563eb" />
                </linearGradient>

                <linearGradient id={gradMono} x1="38" y1="54" x2="142" y2="128" gradientUnits="userSpaceOnUse">
                  <stop offset="0%" stopColor="#7dd3fc" />
                  <stop offset="42%" stopColor="#00f2fe" />
                  <stop offset="100%" stopColor="#3b82f6" />
                </linearGradient>

                <filter id={glowFilter} x="-25%" y="-25%" width="150%" height="150%">
                  <feGaussianBlur stdDeviation="3.2" result="blur" />
                  <feMerge>
                    <feMergeNode in="blur" />
                    <feMergeNode in="SourceGraphic" />
                  </feMerge>
                </filter>
              </defs>

              {/* Soft stationary track circle */}
              <circle
                cx="90"
                cy="90"
                r="76"
                stroke="rgba(125, 211, 252, 0.14)"
                strokeWidth="3.5"
              />

              {/* Subtle counter-rotating inner arc */}
              <g className="rs-loader-arc-group">
                <circle
                  cx="90"
                  cy="90"
                  r="66"
                  pathLength="100"
                  stroke={`url(#${gradRing})`}
                  strokeWidth="1.6"
                  strokeOpacity="0.45"
                  strokeLinecap="round"
                  strokeDasharray="18 32 10 40"
                />
              </g>

              {/* Main animated outer circular stroke */}
              <g className="rs-loader-ring-group" filter={`url(#${glowFilter})`}>
                <circle
                  className="rs-loader-ring-stroke"
                  cx="90"
                  cy="90"
                  r="76"
                  pathLength="100"
                  stroke={`url(#${gradRing})`}
                  strokeWidth="4.2"
                  strokeLinecap="round"
                />
              </g>

              {/* Custom cohesive RS monogram SVG paths (never plain text) */}
              <g filter={`url(#${glowFilter})`}>
                {/* Faint structural guide paths keeping RS crisp between stroke sweeps */}
                <path
                  d="M 42 121 L 42 59 L 67 59 C 80 59 86 65.5 86 75.5 C 86 85.5 79.5 91.5 67 91.5 L 42 91.5"
                  stroke="rgba(125, 211, 252, 0.22)"
                  strokeWidth="8.2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
                <path
                  d="M 64 91.5 L 86 121"
                  stroke="rgba(125, 211, 252, 0.22)"
                  strokeWidth="8.2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
                <path
                  d="M 137 69.5 C 134 62 126.5 59 117 59 C 105.5 59 97.5 65 97.5 73.5 C 97.5 82.5 106.5 86.5 118 89 C 130 91.5 139 95.5 139 105.5 C 139 115 130 121 117 121 C 106 121 98.5 117 95 109"
                  stroke="rgba(125, 211, 252, 0.22)"
                  strokeWidth="8.2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />

                {/* Animated glowing cyan-to-blue R stem & bowl */}
                <path
                  className="rs-loader-stroke rs-loader-stroke-r"
                  pathLength="100"
                  d="M 42 121 L 42 59 L 67 59 C 80 59 86 65.5 86 75.5 C 86 85.5 79.5 91.5 67 91.5 L 42 91.5"
                  stroke={`url(#${gradMono})`}
                  strokeWidth="8.2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />

                {/* Animated R diagonal leg */}
                <path
                  className="rs-loader-stroke rs-loader-stroke-r-leg"
                  pathLength="100"
                  d="M 64 91.5 L 86 121"
                  stroke={`url(#${gradMono})`}
                  strokeWidth="8.2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />

                {/* Animated S continuous geometric curve */}
                <path
                  className="rs-loader-stroke rs-loader-stroke-s"
                  pathLength="100"
                  d="M 137 69.5 C 134 62 126.5 59 117 59 C 105.5 59 97.5 65 97.5 73.5 C 97.5 82.5 106.5 86.5 118 89 C 130 91.5 139 95.5 139 105.5 C 139 115 130 121 117 121 C 106 121 98.5 117 95 109"
                  stroke={`url(#${gradMono})`}
                  strokeWidth="8.2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              </g>
            </svg>

            {/* Minimal honest loading percentage */}
            <div className="rs-loader-meta">
              <div className="rs-loader-bar">
                <div
                  className="rs-loader-bar-fill"
                  style={{ transform: `scaleX(${Math.max(0.05, Math.min(1, progress / 100))})` }}
                />
              </div>
              <span className="rs-loader-percent">{Math.round(progress)}%</span>
            </div>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
