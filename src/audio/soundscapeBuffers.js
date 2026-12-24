/**
 * Original procedural stereo buffers generated lazily once inside the shared AudioContext.
 * Long durations (14–16 s) + equal-energy cosine-squared seam crossfades eliminate
 * audible looping, harsh static, and short repetitive artifacts.
 */
function crossfadeSeamless(buffer, fadeSamples) {
  const len = buffer.length;
  const f = Math.min(fadeSamples, Math.floor(len * 0.16));
  for (let ch = 0; ch < buffer.numberOfChannels; ch++) {
    const d = buffer.getChannelData(ch);
    for (let i = 0; i < f; i++) {
      const t = 0.5 - 0.5 * Math.cos((i / f) * Math.PI);
      d[len - f + i] = d[len - f + i] * (1 - t) + d[i] * t;
    }
  }
}

export function createSoundscapeBuffers(ctx) {
  const sr = ctx.sampleRate;

  // 1. 15s smooth organic mountain breeze (smoothed pink noise with gentle natural swells)
  const breezeLen = Math.floor(sr * 15);
  const breeze = ctx.createBuffer(2, breezeLen, sr);
  for (let ch = 0; ch < 2; ch++) {
    const d = breeze.getChannelData(ch);
    let b0 = 0, b1 = 0, b2 = 0, b3 = 0, b4 = 0, lp = 0;
    const pA = ch * 1.7 + 0.3;
    const pB = ch * 2.3 + 1.1;
    for (let i = 0; i < breezeLen; i++) {
      const w = Math.random() * 2 - 1;
      b0 = 0.99886 * b0 + w * 0.0555;
      b1 = 0.99332 * b1 + w * 0.0751;
      b2 = 0.969 * b2 + w * 0.1538;
      b3 = 0.8665 * b3 + w * 0.3105;
      b4 = 0.55 * b4 + w * 0.5329;
      const pink = (b0 + b1 + b2 + b3 + b4 + w * 0.3) * 0.05;
      lp = lp * 0.8 + pink * 0.2;
      const t = i / breezeLen;
      const swell = 0.72 + 0.2 * Math.sin(t * Math.PI * 2 + pA) + 0.08 * Math.sin(t * Math.PI * 4 + pB);
      d[i] = lp * swell;
    }
  }
  crossfadeSeamless(breeze, Math.floor(sr * 2.0));

  // 2. 14s rich cascading waterfall & rushing stream texture
  const fallsLen = Math.floor(sr * 14);
  const waterfall = ctx.createBuffer(2, fallsLen, sr);
  for (let ch = 0; ch < 2; ch++) {
    const d = waterfall.getChannelData(ch);
    let b0 = 0, b1 = 0, b2 = 0, b3 = 0, mod = 0, smooth = 0;
    const ph = ch * 2.0;
    for (let i = 0; i < fallsLen; i++) {
      const w = Math.random() * 2 - 1;
      b0 = 0.997 * b0 + w * 0.029;
      b1 = 0.985 * b1 + w * 0.032;
      b2 = 0.94 * b2 + w * 0.052;
      b3 = 0.85 * b3 + w * 0.085;
      const raw = (b0 + b1 + b2 + b3 + w * 0.1) * 0.145;
      mod = mod * 0.9982 + (Math.random() * 2 - 1) * 0.0018;
      const t = i / fallsLen;
      const wave = 0.9 + 0.08 * Math.sin(t * Math.PI * 6 + ph) + mod * 9.0;
      smooth = smooth * 0.52 + raw * wave * 0.48;
      d[i] = smooth;
    }
  }
  crossfadeSeamless(waterfall, Math.floor(sr * 2.0));

  // 3. 16s calm lakeside shoreline lapping (slow peaceful water wave envelopes)
  const lakeLen = Math.floor(sr * 16);
  const lake = ctx.createBuffer(2, lakeLen, sr);
  for (let ch = 0; ch < 2; ch++) {
    const d = lake.getChannelData(ch);
    let lp = 0;
    const shift = ch * 1.5;
    for (let i = 0; i < lakeLen; i++) {
      lp = lp * 0.88 + (Math.random() * 2 - 1) * 0.12;
      const t = i / lakeLen;
      const w1 = Math.pow(0.5 + 0.5 * Math.sin(t * Math.PI * 2 * 3 + shift), 3.4);
      const w2 = Math.pow(0.5 + 0.5 * Math.sin(t * Math.PI * 2 * 5 + shift * 1.6 + 1.1), 4.0) * 0.6;
      d[i] = lp * (0.24 + w1 * 0.54 + w2 * 0.36) * 0.45;
    }
  }
  crossfadeSeamless(lake, Math.floor(sr * 2.2));

  // 4. 10s irregular prayer-flag cloth flutter envelope (subtle organic gusts at Bumla Pass)
  const flagLen = Math.floor(sr * 10);
  const flagFlutter = ctx.createBuffer(2, flagLen, sr);
  for (let ch = 0; ch < 2; ch++) {
    const d = flagFlutter.getChannelData(ch);
    let lp = 0;
    let env = 0;
    for (let i = 0; i < flagLen; i++) {
      const t = i / flagLen;
      // Sparse gust bursts separated by calm pauses — never a steady buzz!
      const gust =
        Math.pow(0.5 + 0.5 * Math.sin(t * Math.PI * 2 * 2 + ch * 1.4), 5.0) *
        (0.5 + 0.5 * Math.sin(t * Math.PI * 2 * 7 + ch));
      env = env * 0.996 + gust * 0.004;
      lp = lp * 0.72 + (Math.random() * 2 - 1) * 0.28;
      d[i] = lp * env * 0.65;
    }
  }
  crossfadeSeamless(flagFlutter, Math.floor(sr * 1.5));

  // 5. 5s gentle breath noise (used for breathy bansuri flute airiness & soft bird calls)
  const breathLen = Math.floor(sr * 5);
  const breath = ctx.createBuffer(2, breathLen, sr);
  for (let ch = 0; ch < 2; ch++) {
    const d = breath.getChannelData(ch);
    let lp = 0;
    for (let i = 0; i < breathLen; i++) {
      lp = lp * 0.68 + (Math.random() * 2 - 1) * 0.32;
      d[i] = lp * 0.42;
    }
  }
  crossfadeSeamless(breath, Math.floor(sr * 0.8));

  // 6. Warm algorithmic stereo reverb impulse response (open Himalayan sanctuary space)
  const sanctuaryIR = createIR(ctx, 4.4, 2.25, 0.84);
  const valleyIR = createIR(ctx, 3.1, 2.45, 0.78);

  return { breeze, waterfall, lake, flagFlutter, breath, sanctuaryIR, valleyIR };
}

function createIR(ctx, durationSec, decayPow, warmth) {
  const sr = ctx.sampleRate;
  const len = Math.floor(sr * durationSec);
  const ir = ctx.createBuffer(2, len, sr);
  for (let ch = 0; ch < 2; ch++) {
    const d = ir.getChannelData(ch);
    let lp = 0;
    for (let i = 0; i < len; i++) {
      const onset = Math.min(1, i / (sr * 0.036));
      const env = onset * Math.pow(1 - i / len, decayPow);
      lp = lp * warmth + (Math.random() * 2 - 1) * (1 - warmth);
      d[i] = lp * env * 0.56;
    }
  }
  return ir;
}
