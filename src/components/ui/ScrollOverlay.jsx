import React from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { useReducedMotion } from '../../hooks/useReducedMotion';
import {
  FALLS_START,
  getStoryStopState,
  PROGRESS_STOPS,
} from '../../world/sequentialJourney';

/**
 * Pure minimal cinematic typography layered directly over the 3D world:
 * - Zero paragraphs, zero boxed cards, zero tourist-info panels
 * - Only destination number, serif location title, optional short tagline & verified coordinates
 * - Warm ivory & muted gold with subtle local edge gradients for effortless readability
 */
export function ScrollOverlay({
  progress,
  cameraMode,
  audioEnabled,
  audioVolume = 0.72,
  onChangeAudioVolume,
  onToggleAudio,
  onToggleExplore,
  onSkipToFalls,
  onRestart,
  postEnabled,
}) {
  const { stop, indicatorId, opacity: stopOpacity } = getStoryStopState(progress);
  const reducedMotion = useReducedMotion();
  const isOpening = cameraMode === 'scroll' && progress < 0.045;
  const labelOpacity = isOpening ? 0 : stopOpacity;

  const btnClass =
    'flex h-10 min-w-[40px] items-center justify-center gap-1.5 rounded-full border border-white/18 bg-[#0a1312]/62 px-3.5 text-[10px] font-light uppercase tracking-[0.18em] text-[#f3efe6]/90 backdrop-blur-md transition-all duration-300 hover:border-[#e4be6a]/60 hover:bg-[#12201c]/82 hover:text-white active:scale-95 cursor-pointer sm:h-8 sm:min-w-0 sm:px-3 sm:tracking-[0.2em]';

  return (
    <>
      <div className="pointer-events-none fixed inset-0 z-20 flex flex-col justify-between">
        {!postEnabled && (
          <>
            <div className="cinematic-vignette fixed inset-0 -z-10" />
            <div className="film-grain fixed inset-0 -z-10" />
          </>
        )}

        {/* Top bar: Whisper-minimal watermark & coordinates (safe-area aware) */}
        <header className="overlay-safe-top relative flex items-start justify-between gap-3">
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-x-0 top-0 -z-10 h-24"
            style={{
              background:
                'linear-gradient(180deg, rgba(7, 13, 14, 0.44) 0%, transparent 100%)',
            }}
          />

          <h1
            className={`font-display text-xs font-light tracking-[0.22em] text-[#f6f2e8]/92 drop-shadow-[0_2px_10px_rgba(0,0,0,0.65)] transition-opacity duration-700 sm:text-base sm:tracking-[0.28em] ${
              isOpening ? 'opacity-0' : 'opacity-100'
            }`}
          >
            WHERE THE MOUNTAINS CALL
          </h1>

          <p
            style={{ opacity: labelOpacity }}
            className="hidden text-[9px] font-light uppercase tracking-[0.28em] text-[#e6ece8]/80 drop-shadow-[0_1px_8px_rgba(0,0,0,0.7)] transition-opacity duration-300 sm:block"
          >
            {stop.meta}
          </p>
          <span
            style={{ opacity: labelOpacity }}
            className="text-[9px] font-light tabular-nums tracking-[0.24em] text-[#e4be6a]/90 drop-shadow-[0_1px_8px_rgba(0,0,0,0.75)] transition-opacity duration-300 sm:hidden"
          >
            {stop.code} / 11
          </span>
        </header>

        {/* Cinematic opening title centered over the live 3D Himalayan aerial vista */}
        <AnimatePresence>
          {isOpening && (
            <motion.div
              key="opening-title"
              initial={{ opacity: 0, y: reducedMotion ? 0 : 14 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: reducedMotion ? 0 : -18 }}
              transition={{ duration: reducedMotion ? 0.3 : 1.15, ease: [0.22, 1, 0.36, 1] }}
              className="pointer-events-none fixed inset-0 z-20 flex flex-col items-center justify-center px-6 pb-8 text-center"
            >
              {/* Soft local atmospheric scrim behind text only for effortless daylight contrast */}
              <div
                aria-hidden="true"
                className="pointer-events-none absolute h-64 w-[min(90vw,540px)] rounded-full"
                style={{
                  background:
                    'radial-gradient(ellipse at center, rgba(10, 18, 22, 0.36) 0%, rgba(10, 18, 22, 0.14) 52%, transparent 78%)',
                }}
              />
              <h1 className="relative font-display flex flex-col items-center text-[clamp(2.2rem,7.2vw,5.25rem)] font-light leading-[0.98] tracking-[0.24em] text-[#f7f3ea] drop-shadow-[0_4px_26px_rgba(0,0,0,0.52)]">
                <span>WHERE THE</span>
                <span>MOUNTAINS</span>
                <span>CALL</span>
              </h1>
              <div className="relative my-5 h-px w-16 bg-gradient-to-r from-transparent via-[#e4be6a]/85 to-transparent sm:my-6 sm:w-20" />
              <p className="relative text-[10px] font-light uppercase tracking-[0.38em] text-[#f1ead9]/90 drop-shadow-[0_2px_12px_rgba(0,0,0,0.6)] sm:text-[11px]">
                TAWANG · ARUNACHAL PRADESH
              </p>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Whisper-minimal initial scroll cue (auto-hides immediately on scroll) */}
        <AnimatePresence>
          {cameraMode === 'scroll' && progress < 0.015 && (
            <motion.div
              key="scroll-cue"
              aria-hidden="true"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.45 }}
              className="pointer-events-none fixed bottom-24 left-1/2 z-20 flex -translate-x-1/2 flex-col items-center gap-1.5 sm:bottom-10"
            >
              <motion.span
                className="block h-7 w-px bg-gradient-to-b from-transparent via-[#e4be6a]/85 to-[#f6f2e8]/80"
                animate={{ scaleY: [0.65, 1.05, 0.65], opacity: [0.45, 0.95, 0.45] }}
                transition={{ duration: 2.2, repeat: Infinity, ease: 'easeInOut' }}
              />
            </motion.div>
          )}
        </AnimatePresence>

        {/* Right-edge non-interactive minimal progress indicator */}
        <aside
          aria-label="Journey progress"
          className="fixed right-5 top-1/2 z-30 hidden -translate-y-1/2 flex-col items-end gap-2.5 sm:right-8 sm:flex"
        >
          {PROGRESS_STOPS.map((s) => {
            const active = s.id === indicatorId;
            const passed = progress > s.end;
            return (
              <span
                key={s.id}
                className={`block rounded-full transition-all duration-300 ${
                  active
                    ? 'h-5 w-[2.5px] bg-[#e4be6a] shadow-[0_0_8px_rgba(228,190,106,0.55)]'
                    : passed
                      ? 'h-2.5 w-[2px] bg-[#e4be6a]/55'
                      : 'h-2 w-[2px] bg-white/35'
                }`}
              />
            );
          })}
        </aside>

        {/* Bottom row: Floating title & tagline left, compact accessible controls right */}
        <footer className="overlay-safe-bottom relative flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between sm:gap-4">
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-x-0 bottom-0 -z-10 h-36"
            style={{
              background:
                'linear-gradient(0deg, rgba(7, 13, 14, 0.56) 0%, rgba(7, 13, 14, 0.18) 58%, transparent 100%)',
            }}
          />

          <div className="flex flex-col">
            {cameraMode === 'explore' ? (
              <p className="text-[10px] font-light uppercase tracking-[0.3em] text-[#e4be6a] drop-shadow-[0_1px_8px_rgba(0,0,0,0.75)]">
                EXPLORE MODE
              </p>
            ) : (
              <div
                style={{ opacity: labelOpacity }}
                className="flex flex-col gap-1 transition-opacity duration-300"
              >
                <span className="text-[10px] font-light tracking-[0.38em] text-[#e4be6a] drop-shadow-[0_1px_8px_rgba(0,0,0,0.78)]">
                  {stop.code}
                </span>
                <h2 className="font-display text-xl font-light tracking-[0.18em] text-[#f6f2e8] drop-shadow-[0_2px_18px_rgba(0,0,0,0.72)] sm:text-4xl sm:tracking-[0.2em]">
                  {stop.location}
                </h2>
                {stop.tagline && (
                  <p className="text-[10px] font-light uppercase tracking-[0.34em] text-[#eaece8]/88 drop-shadow-[0_1px_10px_rgba(0,0,0,0.78)] sm:text-[11px]">
                    {stop.tagline}
                  </p>
                )}
              </div>
            )}

            {/* Hairline scroll progress line */}
            <div className="mt-3 flex items-center gap-2.5">
              <div className="h-px w-28 overflow-hidden bg-white/25 sm:w-52">
                <div
                  className="h-full origin-left bg-gradient-to-r from-[#e4be6a] to-[#f6f2e8]"
                  style={{ transform: `scaleX(${Math.max(0.02, progress)})` }}
                />
              </div>
              <span className="text-[9px] font-light tabular-nums tracking-[0.22em] text-[#e6ece8]/75 drop-shadow-[0_1px_6px_rgba(0,0,0,0.7)]">
                {Math.round(progress * 100)}%
              </span>
            </div>
          </div>

          <div className="flex flex-col items-center">
            <div className="pointer-events-auto flex flex-wrap items-center gap-2">
              {cameraMode === 'scroll' && progress < FALLS_START + 0.02 && (
                <button type="button" onClick={onSkipToFalls} className={btnClass}>
                  Skip Ahead
                </button>
              )}
              {progress > 0.05 && (
                <button type="button" onClick={onRestart} className={btnClass}>
                  Top
                </button>
              )}
              <button
                type="button"
                onClick={onToggleExplore}
                className={`${btnClass} ${cameraMode === 'explore' ? 'border-[#e4be6a]/65 bg-[#192b24]/88 text-[#f8e6bd]' : ''}`}
              >
                {cameraMode === 'explore' ? 'Resume Scroll' : 'Explore'}
              </button>
              <button
                type="button"
                data-audio-toggle="true"
                onClick={onToggleAudio}
                className={`${btnClass} px-2.5`}
                aria-label={audioEnabled ? 'Mute ambient audio' : 'Unmute ambient audio'}
                aria-pressed={audioEnabled}
                title={audioEnabled ? 'Mute ambient audio' : 'Unmute ambient audio'}
              >
                {audioEnabled ? (
                  <svg className="h-3.5 w-3.5 text-[#e4be6a]" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round">
                    <polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5" />
                    <path d="M15.54 8.46a5 5 0 0 1 0 7.07" />
                  </svg>
                ) : (
                  <svg className="h-3.5 w-3.5 opacity-80" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round">
                    <polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5" />
                    <line x1="23" y1="9" x2="17" y2="15" />
                    <line x1="17" y1="9" x2="23" y2="15" />
                  </svg>
                )}
              </button>
              {audioEnabled && onChangeAudioVolume && (
                <label
                  className="flex h-10 items-center rounded-full border border-white/15 bg-[#0a1312]/62 px-2.5 backdrop-blur-md sm:h-8"
                  aria-label="Ambient audio volume"
                >
                  <input
                    type="range"
                    min="0"
                    max="1"
                    step="0.02"
                    value={audioVolume}
                    onChange={(e) => onChangeAudioVolume(parseFloat(e.target.value))}
                    className="h-1 w-14 cursor-pointer accent-[#e4be6a]"
                  />
                </label>
              )}
            </div>
            {isOpening && (
              <div className="pointer-events-none mt-3 flex flex-col items-center gap-0.5 text-center sm:mt-2.5">
                <span className="text-[7.5px] font-light uppercase tracking-[0.3em] text-[#f1ead9]/65 drop-shadow-[0_1px_8px_rgba(0,0,0,0.72)] sm:text-[8px]">
                  AN IMMERSIVE JOURNEY CREATED BY
                </span>
                <span className="font-display text-[13px] font-light tracking-[0.26em] text-[#f6f1e6]/90 drop-shadow-[0_1px_12px_rgba(0,0,0,0.75)] sm:text-[14px]">
                  RIYANKA SARKAR
                </span>
              </div>
            )}
          </div>
        </footer>
      </div>
    </>
  );
}
