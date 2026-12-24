import { clamp, smoothstep } from '../utils/math';

/**
 * Smooth crossfade weights for every destination along the Tawang journey.
 * The continuous flute-led meditation music plays steadily across 100% of the journey;
 * only location-specific environmental ambience & sparse monastery bells shift smoothly.
 */
function band(p, fadeInStart, fadeInEnd, fadeOutStart, fadeOutEnd) {
  const enter = fadeInStart === null ? 1 : smoothstep(fadeInStart, fadeInEnd, p);
  const exit = fadeOutStart === null ? 1 : 1 - smoothstep(fadeOutStart, fadeOutEnd, p);
  return clamp(enter * exit, 0, 1);
}

export function getAmbienceWeights(rawP) {
  const p = clamp(rawP, 0, 1);

  const opening = band(p, null, null, 0.068, 0.115);
  const monasteryExt = band(p, 0.065, 0.105, 0.148, 0.182);
  const courtyard =
    band(p, 0.125, 0.155, 0.18, 0.205) +
    band(p, 0.252, 0.27, 0.288, 0.305) * 0.85;
  const dukhang = band(p, 0.172, 0.198, 0.242, 0.268);
  const jang = band(p, 0.295, 0.34, 0.432, 0.465);
  const fallsApproach = band(p, 0.435, 0.465, 0.488, 0.52);
  const nuranang = band(p, 0.455, 0.495, 0.57, 0.605);
  const bumla = band(p, 0.585, 0.618, 0.682, 0.715);
  const madhuri = band(p, 0.695, 0.728, 0.792, 0.822);
  const buddhaPark = band(p, 0.805, 0.835, 0.892, 0.922);
  const warMemorial = band(p, 0.905, 0.935, null, null);

  return {
    opening,
    monastery: clamp(monasteryExt + courtyard * 0.88 + dukhang, 0, 1),
    dukhang,
    jang,
    nuranang,
    bumla,
    madhuri,
    buddhaPark,
    warMemorial,

    // Gentle mountain breeze (quieter indoors at Dukhang, noticeably open at Bumla Pass)
    breeze: clamp(
      opening * 0.46 +
        monasteryExt * 0.26 +
        courtyard * 0.22 +
        jang * 0.42 +
        fallsApproach * 0.3 +
        nuranang * 0.16 +
        bumla * 0.88 +
        madhuri * 0.34 +
        buddhaPark * 0.32 +
        warMemorial * 0.22,
      0.04,
      0.92
    ),
    // Subtle high-altitude gusts & prayer-flag flutter ONLY at Bumla Pass
    gust: clamp(bumla * 0.9, 0, 1),
    flagFlutter: clamp(bumla * 0.72, 0, 1),
    // Soft flowing stream whisper in Jang valley
    river: clamp(jang * 0.58 + fallsApproach * 0.38, 0, 0.85),
    // Richer, louder cascading waterfall at Nuranang Falls
    fallsBody: clamp(fallsApproach * 0.28 + nuranang * 1.0, 0, 1),
    fallsSplash: clamp(nuranang * 0.92, 0, 1),
    // Quieter, spacious lakeside water lap at Madhuri Lake
    lake: clamp(madhuri * 0.86, 0, 1),
    // Distant birds (Opening, Jang, Madhuri Lake, Buddha Park — quiet at Monastery/Bumla/War Memorial)
    birds: clamp(
      opening * 0.52 + jang * 0.74 + madhuri * 0.46 + buddhaPark * 0.48,
      0,
      1
    ),
    // Sparse authentic Tibetan-style bronze monastery bell ONLY at Tawang Monastery
    bell: clamp(monasteryExt * 0.85 + courtyard * 0.65 + dukhang * 0.95, 0, 1),
    // Warm filter brightness for wind across open passes vs sheltered valleys
    breezeCutoff: dukhang > 0.35 ? 190 : clamp(265 + bumla * 280 + opening * 65, 220, 580),
  };
}
