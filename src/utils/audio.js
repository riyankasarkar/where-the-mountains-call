import { environmentalAudio } from '../audio/environmentalAudioEngine';

/**
 * Compatibility export preserving existing UnifiedCameraController proximity updates
 * while delegating all synthesis and zone crossfading to src/audio/.
 */
export const mountainAudio = environmentalAudio;
