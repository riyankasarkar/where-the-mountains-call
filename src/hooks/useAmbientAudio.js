import { useCallback, useEffect, useState } from 'react';
import { environmentalAudio } from '../audio/environmentalAudioEngine';

/**
 * React binding subscribed strictly to the single-source-of-truth audio engine snapshot.
 * React mute/unmute state can never drift from `environmentalAudio.muted`.
 */
export function useAmbientAudio() {
  const [snap, setSnap] = useState(() => environmentalAudio.getSnapshot());

  useEffect(() => {
    setSnap(environmentalAudio.getSnapshot());
    return environmentalAudio.subscribe(setSnap);
  }, []);

  const toggle = useCallback(() => {
    environmentalAudio.toggle();
  }, []);

  const setVolume = useCallback((v) => {
    environmentalAudio.setVolume(v);
  }, []);

  const syncProgress = useCallback((p) => {
    environmentalAudio.updateProgress(p);
  }, []);

  // Honor session preference gracefully on first explicit interaction outside the toggle button
  useEffect(() => {
    if (environmentalAudio.getSavedMuted()) return undefined;

    const unlock = (e) => {
      if (e.target?.closest?.('[data-audio-toggle="true"]')) return;
      cleanup();
      if (environmentalAudio.muted) {
        environmentalAudio.setMuted(false);
      }
    };

    const cleanup = () => {
      window.removeEventListener('pointerdown', unlock, true);
      window.removeEventListener('keydown', unlock, true);
    };

    window.addEventListener('pointerdown', unlock, { capture: true, once: true });
    window.addEventListener('keydown', unlock, { capture: true, once: true });
    return cleanup;
  }, []);

  useEffect(() => {
    return () => {
      environmentalAudio.dispose();
    };
  }, []);

  return {
    enabled: snap.enabled,
    muted: snap.muted,
    isPlaying: snap.isPlaying,
    trackMissing: snap.trackMissing,
    volume: snap.volume,
    setVolume,
    toggle,
    syncProgress,
  };
}
