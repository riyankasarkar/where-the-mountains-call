import React from 'react';

/**
 * Minimal frosted glass control strip:
 * - Scene switch between Main Journey and Destination 01: Tawang Monastery
 * - Skip Intro (visible during active cinematic sequence)
 * - Replay sequence
 * - Subtle Free-Look pointer parallax toggle
 * - Explore / Return to Cinematic toggle
 * - Audio toggle (muted by default)
 */
export function ControlBar({
  activeScene,
  onSwitchScene,
  audioEnabled,
  onToggleAudio,
  cameraMode,
  onToggleMode,
  onReplay,
  onSkipIntro,
  showSkip,
  freeLookEnabled,
  onToggleFreeLook,
}) {
  const btnClass =
    'group flex h-9 items-center gap-2 rounded-full border border-white/15 bg-[#0e1916]/50 px-3.5 text-[10px] font-light uppercase tracking-[0.2em] text-[#edf2ee]/90 backdrop-blur-md transition-all duration-300 hover:border-[#f2cfa0]/45 hover:bg-[#14231f]/75 hover:text-white active:scale-95 focus:outline-none focus-visible:ring-1 focus-visible:ring-[#f2cfa0]/70 cursor-pointer';

  const activeBtnClass =
    'border-[#f2cfa0]/50 bg-[#1c2f28]/75 text-[#f5dec0]';

  const isMonastery = activeScene === 'monastery';

  return (
    <div
      className="fixed bottom-5 right-5 z-30 flex flex-wrap items-center justify-end gap-2 sm:bottom-7 sm:right-9"
      role="group"
      aria-label="Scene and camera controls"
    >
      {/* Minimal navigation between Main Journey and Destination 01 */}
      <button
        type="button"
        onClick={() => onSwitchScene(isMonastery ? 'world' : 'monastery')}
        className={`${btnClass} ${isMonastery ? activeBtnClass : 'border-[#f2cfa0]/30'}`}
        title={isMonastery ? 'Return to main Himalayan journey' : 'Visit Destination 01: Tawang Monastery'}
        aria-label={isMonastery ? 'Back to main journey' : 'Visit Tawang Monastery'}
      >
        <svg className="h-3.5 w-3.5 opacity-85" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round">
          {isMonastery ? (
            <>
              <polyline points="15 18 9 12 15 6" />
              <line x1="9" y1="12" x2="20" y2="12" />
            </>
          ) : (
            <>
              <path d="M12 2L2 7l10 5 10-5-10-5z" />
              <path d="M2 17l10 5 10-5" />
              <path d="M2 12l10 5 10-5" />
            </>
          )}
        </svg>
        <span>{isMonastery ? 'Main Journey' : '01 · Monastery'}</span>
      </button>

      {showSkip && cameraMode === 'cinematic' && (
        <button
          type="button"
          onClick={onSkipIntro}
          className={btnClass}
          title="Skip directly to establishing view (Space)"
          aria-label="Skip intro"
        >
          <span>Skip</span>
          <svg className="h-3 w-3 opacity-80 transition-transform duration-300 group-hover:translate-x-0.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
            <polyline points="13 17 18 12 13 7" />
            <polyline points="6 17 11 12 6 7" />
          </svg>
        </button>
      )}

      <button
        type="button"
        onClick={onReplay}
        className={btnClass}
        title="Replay cinematic sequence (R)"
        aria-label="Replay cinematic sequence"
      >
        <svg className="h-3.5 w-3.5 opacity-80 transition-transform duration-500 group-hover:-rotate-90" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round">
          <path d="M3 12a9 9 0 1 0 3-6.7L3 8" />
          <path d="M3 3v5h5" />
        </svg>
        <span className="hidden sm:inline">Replay</span>
      </button>

      {cameraMode === 'cinematic' && (
        <button
          type="button"
          onClick={onToggleFreeLook}
          className={`${btnClass} ${freeLookEnabled ? activeBtnClass : ''} hidden lg:flex`}
          title={freeLookEnabled ? 'Disable subtle pointer free-look' : 'Enable subtle pointer free-look'}
          aria-label="Toggle subtle free-look parallax"
          aria-pressed={freeLookEnabled}
        >
          <svg className="h-3.5 w-3.5 opacity-85" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round">
            <path d="M2 12s3-7 10-7 10 7 10 7-3 7-10 7-10-7-10-7Z" />
            <circle cx="12" cy="12" r="3" />
          </svg>
          <span>Look</span>
        </button>
      )}

      <button
        type="button"
        onClick={onToggleMode}
        className={btnClass}
        title={cameraMode === 'cinematic' ? 'Switch to free camera exploration (E)' : 'Return to cinematic camera (E)'}
        aria-label={cameraMode === 'cinematic' ? 'Switch to explore mode' : 'Return to cinematic mode'}
      >
        {cameraMode === 'cinematic' ? (
          <>
            <svg className="h-3.5 w-3.5 opacity-80" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round">
              <circle cx="12" cy="12" r="9" />
              <polygon points="16.24 7.76 14.12 14.12 7.76 16.24 9.88 9.88 16.24 7.76" />
            </svg>
            <span>Explore</span>
          </>
        ) : (
          <>
            <svg className="h-3.5 w-3.5 opacity-80" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round">
              <polygon points="23 7 16 12 23 17 23 7" />
              <rect x="1" y="5" width="15" height="14" rx="2" ry="2" />
            </svg>
            <span>Cinematic</span>
          </>
        )}
      </button>

      <button
        type="button"
        onClick={onToggleAudio}
        className={`${btnClass} px-3`}
        title={audioEnabled ? 'Mute mountain wind ambiance' : 'Play mountain wind ambiance'}
        aria-label={audioEnabled ? 'Mute mountain wind ambiance' : 'Play mountain wind ambiance'}
        aria-pressed={audioEnabled}
      >
        {audioEnabled ? (
          <svg className="h-3.5 w-3.5 text-[#f2cfa0]" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round">
            <polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5" />
            <path d="M15.54 8.46a5 5 0 0 1 0 7.07" />
            <path d="M19.07 4.93a10 10 0 0 1 0 14.14" />
          </svg>
        ) : (
          <svg className="h-3.5 w-3.5 opacity-75" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round">
            <polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5" />
            <line x1="23" y1="9" x2="17" y2="15" />
            <line x1="17" y1="9" x2="23" y2="15" />
          </svg>
        )}
      </button>
    </div>
  );
}
