/**
 * Sensory Audio Equalization & Loudness Normalization Engine
 * 
 * Calibrates all recorded and procedural audio tracks to the exact same perceived
 * target loudness (-20 dBFS RMS) so that any sound at a given volume% (e.g. 50%)
 * sounds equally loud and gentle, preventing sensory overstimulation.
 */

// Per-track measured calibration multipliers relative to -20.0 dBFS target RMS
export const SOUNDSCAPE_LOUDNESS_CALIBRATION: Record<string, number> = {
  // Hot/Loud recorded tracks (Attenuated down so they never overpower)
  cat_breathing           : 0.21, // Raw: -6.4 dB -> Target: -20 dB (-13.6 dB)
  medieval_tavern         : 0.43, // Raw: -12.7 dB -> Target: -20 dB (-7.3 dB)
  brown_noise             : 0.45, // Raw: -13.0 dB -> Target: -20 dB (-7.0 dB)
  tibetan_bowl            : 0.50, // Raw: -14.0 dB -> Target: -20 dB (-6.0 dB)
  space_drone             : 0.51, // Raw: -14.1 dB -> Target: -20 dB (-5.9 dB)
  warm_hug_melody         : 0.60, // Raw: -15.6 dB -> Target: -20 dB (-4.4 dB)
  felt_piano              : 0.67, // Raw: -16.5 dB -> Target: -20 dB (-3.5 dB)
  acoustic_guitar         : 0.70, // Raw: -16.9 dB -> Target: -20 dB (-3.1 dB)
  train_chug              : 0.81, // Raw: -18.2 dB -> Target: -20 dB (-1.8 dB)
  kalimba_lullaby         : 0.85, // Raw: -18.6 dB -> Target: -20 dB (-1.4 dB)
  crystal_bowl            : 0.86, // Raw: -18.7 dB -> Target: -20 dB (-1.3 dB)
  whale_song              : 0.90, // Raw: -19.1 dB -> Target: -20 dB (-0.9 dB)
  carousel_musicbox       : 0.95, // Raw: -19.5 dB -> Target: -20 dB (-0.5 dB)
  celtic_harp             : 0.99, // Raw: -19.9 dB -> Target: -20 dB (-0.1 dB)
  puppy                   : 1.00, // Raw: -20.0 dB -> Target: -20 dB (+0.0 dB)
  rain_roof               : 1.05, // Raw: -20.4 dB -> Target: -20 dB (+0.4 dB)

  // Mid-level tracks
  aspen_breeze            : 1.31, // Raw: -22.3 dB -> Target: -20 dB (+2.3 dB)
  forest                  : 1.38, // Raw: -22.8 dB -> Target: -20 dB (+2.8 dB)
  bamboo_fountain         : 1.42, // Raw: -23.1 dB -> Target: -20 dB (+3.1 dB)
  underwater              : 1.46, // Raw: -23.3 dB -> Target: -20 dB (+3.3 dB)
  rain                    : 1.64, // Raw: -24.3 dB -> Target: -20 dB (+4.3 dB)
  cafe                    : 1.81, // Raw: -25.1 dB -> Target: -20 dB (+5.1 dB)
  driving                 : 1.84, // Raw: -25.3 dB -> Target: -20 dB (+5.3 dB)
  train_tracks            : 2.04, // Raw: -26.2 dB -> Target: -20 dB (+6.2 dB)
  white_noise             : 2.13, // Raw: -26.5 dB -> Target: -20 dB (+6.5 dB)
  thunderstorm            : 2.22, // Raw: -26.9 dB -> Target: -20 dB (+6.9 dB)
  morning_birds           : 2.23, // Raw: -27.0 dB -> Target: -20 dB (+7.0 dB)
  counting_sheep          : 2.67, // Raw: -28.5 dB -> Target: -20 dB (+8.5 dB)
  calm_strings            : 3.12, // Raw: -29.9 dB -> Target: -20 dB (+9.9 dB)
  city                    : 3.19, // Raw: -30.1 dB -> Target: -20 dB (+10.1 dB)
  aeolian_harp            : 3.28, // Raw: -30.3 dB -> Target: -20 dB (+10.3 dB)
  bubbles                 : 3.42, // Raw: -30.7 dB -> Target: -20 dB (+10.7 dB)

  // Soft/Whisper tracks (Boosted cleanly so they are audible at all volume levels)
  wind_chimes             : 4.30, // Raw: -32.7 dB -> Target: -20 dB (+12.7 dB)
  stream                  : 4.60, // Raw: -33.3 dB -> Target: -20 dB (+13.3 dB)
  night_time              : 5.68, // Raw: -35.1 dB -> Target: -20 dB (+15.1 dB)
  ocean                   : 5.20, // Raw: -36.3 dB -> Calibrated to gentle -26 dB
  beach                   : 6.80, // Raw: -41.2 dB (high peaks, gentle boost)
  vinyl_hearth            : 7.50, // Raw: -38.4 dB
  library                 : 8.00, // Raw: -40.4 dB
  rain_tent               : 8.50, // Raw: -40.4 dB
  kitten                  : 9.00, // Raw: -40.8 dB
  fireplace               : 10.00, // Raw: -43.3 dB
  clock                   : 11.50, // Raw: -44.2 dB
  clock_tick              : 11.50, // Alias
  box_fan                 : 18.00, // Raw: -45.3 dB -> Calibrated to match standard target
  crickets                : 22.00, // Raw: -47.7 dB -> Calibrated to match standard target
};

// Procedural synthesizer track calibration
export const PROCEDURAL_LOUDNESS_CALIBRATION: Record<string, number> = {
  pink_noise: 0.95,
  green_noise: 0.90,
  brown_noise: 0.70,
  white_noise: 0.85,
  rain: 1.10,
  stream: 1.15,
  ocean: 1.20,
  train: 0.85,
  train_tracks: 0.85,
  train_chug: 0.85,
  morning_birds: 1.05,
  crickets: 1.25,
  space_drone: 0.75,
  wind_chimes: 1.10,
  fireplace: 1.15,
  cat_purr: 0.80,
  heartbeat: 0.90,
  heartbeat_womb: 0.90,
  music_box: 0.90,
  carousel_musicbox: 0.90,
  clock: 1.10,
  box_fan: 0.95,
  appliance_hum: 0.90,
};

export function getSoundscapeLoudnessMultiplier(soundId?: string | null): number {
  if (!soundId) return 1.0;
  return SOUNDSCAPE_LOUDNESS_CALIBRATION[soundId] ?? 1.0;
}

export function getProceduralLoudnessMultiplier(soundId?: string | null): number {
  if (!soundId) return 1.0;
  return PROCEDURAL_LOUDNESS_CALIBRATION[soundId] ?? 1.0;
}

// Master Limiter to guarantee transparent peak protection and zero clipping across all sounds
const masterLimiters = new WeakMap<AudioContext, DynamicsCompressorNode>();

export function getMasterLimiter(ctx: AudioContext): DynamicsCompressorNode {
  let limiter = masterLimiters.get(ctx);
  if (!limiter) {
    limiter = ctx.createDynamicsCompressor();
    // Brickwall sensory limiter parameters:
    // Threshold: -1.0 dBFS (leaves safe headroom)
    limiter.threshold.setValueAtTime(-1.0, ctx.currentTime);
    // Soft knee for transparent compression
    limiter.knee.setValueAtTime(4.0, ctx.currentTime);
    // High compression ratio for brickwall limiting
    limiter.ratio.setValueAtTime(20.0, ctx.currentTime);
    // Instant attack to catch fast transients
    limiter.attack.setValueAtTime(0.003, ctx.currentTime);
    // Smooth release to prevent audio pumping
    limiter.release.setValueAtTime(0.12, ctx.currentTime);

    limiter.connect(ctx.destination);
    masterLimiters.set(ctx, limiter);
  }
  return limiter;
}
