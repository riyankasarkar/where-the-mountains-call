import React from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { CAMERA_ACTS, getActForProgress } from '../camera/cameraChoreography';
import { getShotForProgress, MONASTERY_SHOTS } from '../monastery/monasteryChoreography';

/**
 * Refined minimal aerial documentary overlay supporting:
 * - Main Journey ("The Himalayan World") — 5-act flight
 * - Destination 01 ("Tawang Monastery") — 5-shot architectural sequence
 */
export function CinematicOverlay({
  activeScene,
  flightProgress,
  flightCompleted,
  cameraMode,
  hasInteracted,
  reducedMotion,
  postEnabled,
}) {
  const isMonastery = activeScene === 'monastery';
  const segments = isMonastery ? MONASTERY_SHOTS : CAMERA_ACTS;
  const currentSegment = isMonastery
    ? getShotForProgress(flightProgress)
    : getActForProgress(flightProgress);

  const showEstablishingTitle =
    cameraMode === 'cinematic' && (flightCompleted || flightProgress >= 0.85 || reducedMotion);

  const showWatermark = !showEstablishingTitle;

  return (
    <div className="pointer-events-none fixed inset-0 z-20 flex flex-col justify-between">
      {/* CSS fallback vignette & grain only when shader post-processing is bypassed */}
      {!postEnabled && (
        <>
          <div className="cinematic-vignette fixed inset-0 -z-10" />
          <div className="film-grain fixed inset-0 -z-10" />
        </>
      )}

      {/* Top row: understated corner watermark + coordinates */}
      <header className="flex items-start justify-between px-6 pt-6 sm:px-10 sm:pt-8">
        <AnimatePresence mode="wait">
          {showWatermark && (
            <motion.div
              key={isMonastery ? 'wm-monastery' : 'wm-world'}
              initial={{ opacity: 0, y: -8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -6 }}
              transition={{ duration: 0.9, ease: [0.22, 1, 0.36, 1] }}
              className="flex flex-col gap-1"
            >
              <p className="font-display text-lg font-light tracking-[0.26em] text-[#eef2ee]/88 drop-shadow-[0_2px_12px_rgba(0,0,0,0.45)] sm:text-xl">
                {isMonastery ? 'TAWANG MONASTERY' : 'WHERE THE MOUNTAINS CALL'}
              </p>
              <p className="text-[10px] font-light uppercase tracking-[0.28em] text-[#d7e0dc]/65 drop-shadow-[0_1px_8px_rgba(0,0,0,0.5)]">
                {isMonastery ? 'Destination 01 · 3,048 m' : 'Tawang · Arunachal Pradesh'}
              </p>
            </motion.div>
          )}
        </AnimatePresence>

        <div className="ml-auto hidden text-right sm:block">
          <p className="text-[10px] font-light uppercase tracking-[0.28em] text-[#e3ebe8]/62 drop-shadow-[0_1px_8px_rgba(0,0,0,0.45)]">
            {isMonastery ? '27.5861° N · 91.8576° E' : '27.5861° N · 91.8594° E'}
          </p>
          <p className="mt-1 text-[9px] font-light uppercase tracking-[0.3em] text-[#c7d4d2]/48">
            {isMonastery ? 'Galden Namgey Lhatse · Est. 1681' : 'Eastern Himalaya · 3,048 m'}
          </p>
        </div>
      </header>

      {/* Center / lower-third establishing title */}
      <div className="flex flex-1 items-center justify-center px-6">
        <AnimatePresence mode="wait">
          {showEstablishingTitle && (
            <motion.div
              key={isMonastery ? 'title-monastery' : 'title-world'}
              initial={{ opacity: 0, y: 18, filter: 'blur(3px)' }}
              animate={{ opacity: 1, y: 0, filter: 'blur(0px)' }}
              exit={{ opacity: 0, y: -12, filter: 'blur(3px)' }}
              transition={{ duration: 1.5, ease: [0.22, 1, 0.36, 1] }}
              className="mt-12 flex flex-col items-center text-center sm:mt-16"
            >
              {isMonastery && (
                <p className="mb-3 text-[10px] font-light uppercase tracking-[0.42em] text-[#f2cfa0]/85 drop-shadow-[0_2px_10px_rgba(0,0,0,0.55)]">
                  Destination 01
                </p>
              )}
              <h1 className="font-display text-3xl font-light tracking-[0.22em] text-[#f5f7f4] drop-shadow-[0_6px_30px_rgba(5,12,11,0.65)] sm:text-5xl md:text-6xl">
                {isMonastery ? 'TAWANG MONASTERY' : 'WHERE THE MOUNTAINS CALL'}
              </h1>
              <div className="my-4 h-px w-24 bg-gradient-to-r from-transparent via-[#f2cfa0]/75 to-transparent sm:my-5" />
              <p className="text-[11px] font-light uppercase tracking-[0.3em] text-[#e9eee9]/90 drop-shadow-[0_2px_14px_rgba(5,12,11,0.62)] sm:text-xs">
                {isMonastery
                  ? 'A sacred landmark in the Eastern Himalayas.'
                  : 'A Journey Through Tawang, Arunachal Pradesh.'}
              </p>
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      {/* Bottom row: active sequence indicator & segmented progress bar */}
      <footer className="flex flex-col gap-3 px-6 pb-6 sm:px-10 sm:pb-8">
        <div className="flex items-end justify-between pr-0 sm:pr-96">
          <AnimatePresence mode="wait">
            {cameraMode === 'explore' ? (
              <motion.p
                key="explore-label"
                initial={{ opacity: 0, y: 5 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -4 }}
                transition={{ duration: 0.55 }}
                className="text-[10px] font-light uppercase tracking-[0.28em] text-[#e1e9e6]/70 drop-shadow-[0_1px_10px_rgba(0,0,0,0.55)]"
              >
                {hasInteracted
                  ? 'Free exploration · Scroll to zoom'
                  : 'Drag to orbit · Scroll to zoom'}
              </motion.p>
            ) : (
              <motion.div
                key={`${activeScene}-${currentSegment.id}`}
                initial={{ opacity: 0, y: 6 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -4 }}
                transition={{ duration: 0.6 }}
                className="flex flex-col gap-0.5"
              >
                <p className="text-[9px] font-medium uppercase tracking-[0.34em] text-[#f2cfa0]/85 drop-shadow-[0_1px_8px_rgba(0,0,0,0.5)]">
                  {isMonastery ? currentSegment.label : currentSegment.roman} &nbsp;—&nbsp; {currentSegment.title}
                </p>
                <p className="text-[10px] font-light tracking-[0.14em] text-[#dce5e2]/70 drop-shadow-[0_1px_10px_rgba(0,0,0,0.55)]">
                  {currentSegment.subtitle}
                </p>
              </motion.div>
            )}
          </AnimatePresence>
        </div>

        {/* Segmented timeline progress bar */}
        {cameraMode === 'cinematic' && (
          <div className="flex w-full max-w-xs items-center gap-1.5" aria-hidden="true">
            {segments.map((seg) => {
              const span = seg.end - seg.start;
              const localFill = Math.max(0, Math.min(1, (flightProgress - seg.start) / span));
              return (
                <div
                  key={seg.id}
                  className="relative h-[2px] flex-1 overflow-hidden rounded-full bg-white/15"
                >
                  <div
                    className="h-full origin-left bg-gradient-to-r from-[#f2cfa0]/65 to-white/90 transition-transform duration-150"
                    style={{ transform: `scaleX(${localFill})` }}
                  />
                </div>
              );
            })}
          </div>
        )}
      </footer>
    </div>
  );
}
