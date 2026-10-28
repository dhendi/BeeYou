/**
 * DOOM Retro Web Audio Engine
 * Provides authentic Sound Blaster / FM-synth inspired audio for WASM DOOM:
 * 1. Bobby Prince's iconic E1M1 ("At Doom's Gate") synthesized in real-time Web Audio (0 byte asset cost).
 * 2. Heavy 12-gauge shotgun blast sound effect on FIRE.
 * 3. Hydraulic door opening sound effect on USE / OPEN.
 * 4. Master volume and mute controls.
 */

let audioCtx: AudioContext | null = null;
let musicTimer: any = null;
let isMusicPlaying = false;
let isMuted = false;
let masterGain: GainNode | null = null;
let sfxGain: GainNode | null = null;
let musicGain: GainNode | null = null;

function getAudioContext(): AudioContext | null {
  if (typeof window === 'undefined') return null;
  if (!audioCtx) {
    const AudioContextClass = window.AudioContext || (window as any).webkitAudioContext;
    if (AudioContextClass) {
      audioCtx = new AudioContextClass();
      masterGain = audioCtx.createGain();
      masterGain.gain.setValueAtTime(isMuted ? 0 : 0.7, audioCtx.currentTime);
      masterGain.connect(audioCtx.destination);

      sfxGain = audioCtx.createGain();
      sfxGain.gain.setValueAtTime(0.85, audioCtx.currentTime);
      sfxGain.connect(masterGain);

      musicGain = audioCtx.createGain();
      musicGain.gain.setValueAtTime(0.45, audioCtx.currentTime);
      musicGain.connect(masterGain);
    }
  }
  if (audioCtx && audioCtx.state === 'suspended') {
    audioCtx.resume().catch(() => {});
  }
  return audioCtx;
}

export function setDoomMuted(muted: boolean): boolean {
  isMuted = muted;
  if (masterGain && audioCtx) {
    masterGain.gain.setValueAtTime(muted ? 0 : 0.7, audioCtx.currentTime);
  }
  return isMuted;
}

export function isDoomMuted(): boolean {
  return isMuted;
}

export function toggleDoomMute(): boolean {
  return setDoomMuted(!isMuted);
}

// ---------------------------------------------------------------------------
// SOUND EFFECTS
// ---------------------------------------------------------------------------

/**
 * Crunchy 12-Gauge Shotgun Blast:
 * Noise burst + heavy low-end thud + mechanical pump finish
 */
export function playShotgunSound() {
  if (isMuted) return;
  const ctx = getAudioContext();
  if (!ctx || !sfxGain) return;

  const now = ctx.currentTime;

  // 1. Noise Generator for Gunpowder explosion
  const bufferSize = ctx.sampleRate * 0.45;
  const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < bufferSize; i++) {
    data[i] = Math.random() * 2 - 1;
  }

  const noise = ctx.createBufferSource();
  noise.buffer = buffer;

  const noiseFilter = ctx.createBiquadFilter();
  noiseFilter.type = 'lowpass';
  noiseFilter.frequency.setValueAtTime(3200, now);
  noiseFilter.frequency.exponentialRampToValueAtTime(350, now + 0.35);

  const noiseGain = ctx.createGain();
  noiseGain.gain.setValueAtTime(1.0, now);
  noiseGain.gain.exponentialRampToValueAtTime(0.01, now + 0.38);

  noise.connect(noiseFilter);
  noiseFilter.connect(noiseGain);
  noiseGain.connect(sfxGain);

  noise.start(now);
  noise.stop(now + 0.4);

  // 2. Low Frequency Punch (Bass Thud)
  const osc = ctx.createOscillator();
  const oscGain = ctx.createGain();
  osc.type = 'sawtooth';
  osc.frequency.setValueAtTime(140, now);
  osc.frequency.exponentialRampToValueAtTime(35, now + 0.28);

  oscGain.gain.setValueAtTime(0.9, now);
  oscGain.gain.exponentialRampToValueAtTime(0.001, now + 0.3);

  osc.connect(oscGain);
  oscGain.connect(sfxGain);

  osc.start(now);
  osc.stop(now + 0.3);

  // 3. Mechanical Shotgun Pump (0.28s after firing)
  setTimeout(() => {
    if (isMuted || !audioCtx || !sfxGain) return;
    const t = audioCtx.currentTime;
    const pumpOsc = audioCtx.createOscillator();
    const pumpGain = audioCtx.createGain();
    pumpOsc.type = 'triangle';
    pumpOsc.frequency.setValueAtTime(450, t);
    pumpOsc.frequency.exponentialRampToValueAtTime(180, t + 0.12);

    pumpGain.gain.setValueAtTime(0.4, t);
    pumpGain.gain.exponentialRampToValueAtTime(0.01, t + 0.14);

    pumpOsc.connect(pumpGain);
    pumpGain.connect(sfxGain);

    pumpOsc.start(t);
    pumpOsc.stop(t + 0.15);
  }, 280);
}

/**
 * Heavy Hydraulic Doom Door Opening / Activation Sound
 */
export function playDoorSound() {
  if (isMuted) return;
  const ctx = getAudioContext();
  if (!ctx || !sfxGain) return;

  const now = ctx.currentTime;

  // Mechanical clunk followed by pneumatic whoosh
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = 'square';
  osc.frequency.setValueAtTime(120, now);
  osc.frequency.linearRampToValueAtTime(80, now + 0.4);

  gain.gain.setValueAtTime(0.4, now);
  gain.gain.exponentialRampToValueAtTime(0.01, now + 0.45);

  osc.connect(gain);
  gain.connect(sfxGain);

  osc.start(now);
  osc.stop(now + 0.45);
}

/**
 * Item / Ammo Pickup Chime
 */
export function playItemPickupSound() {
  if (isMuted) return;
  const ctx = getAudioContext();
  if (!ctx || !sfxGain) return;

  const now = ctx.currentTime;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = 'sine';
  osc.frequency.setValueAtTime(523.25, now); // C5
  osc.frequency.setValueAtTime(659.25, now + 0.08); // E5
  osc.frequency.setValueAtTime(783.99, now + 0.16); // G5

  gain.gain.setValueAtTime(0.3, now);
  gain.gain.exponentialRampToValueAtTime(0.001, now + 0.28);

  osc.connect(gain);
  gain.connect(sfxGain);

  osc.start(now);
  osc.stop(now + 0.3);
}

// ---------------------------------------------------------------------------
// ICONIC E1M1 "AT DOOM'S GATE" SYNTHESIZER
// ---------------------------------------------------------------------------
// 16th-note sequence of the legendary E1M1 opening riff
// Tempo: 160 BPM (~93.75ms per 16th note)
const E1M1_RIFF: { note: number; dur: number }[] = [
  { note: 82.41, dur: 1 },  // E2
  { note: 82.41, dur: 1 },  // E2
  { note: 164.81, dur: 1 }, // E3 (octave jump)
  { note: 82.41, dur: 1 },  // E2
  { note: 82.41, dur: 1 },  // E2
  { note: 146.83, dur: 1 }, // D3
  { note: 82.41, dur: 1 },  // E2
  { note: 82.41, dur: 1 },  // E2
  { note: 130.81, dur: 1 }, // C3
  { note: 82.41, dur: 1 },  // E2
  { note: 82.41, dur: 1 },  // E2
  { note: 116.54, dur: 1 }, // A#2 (Bb2)
  { note: 82.41, dur: 1 },  // E2
  { note: 82.41, dur: 1 },  // E2
  { note: 123.47, dur: 1 }, // B2
  { note: 130.81, dur: 1 }, // C3
];

let riffStep = 0;

function playBass16th(ctx: AudioContext, freq: number, duration: number, isHigh: boolean) {
  if (isMuted || !musicGain) return;
  const now = ctx.currentTime;

  // FM style distorted sawtooth guitar bass
  const osc = ctx.createOscillator();
  const filter = ctx.createBiquadFilter();
  const gain = ctx.createGain();

  osc.type = 'sawtooth';
  osc.frequency.setValueAtTime(freq, now);

  filter.type = 'lowpass';
  filter.frequency.setValueAtTime(isHigh ? 1800 : 900, now);
  filter.Q.setValueAtTime(4, now);

  gain.gain.setValueAtTime(isHigh ? 0.35 : 0.28, now);
  gain.gain.exponentialRampToValueAtTime(0.01, now + duration * 0.85);

  osc.connect(filter);
  filter.connect(gain);
  gain.connect(musicGain);

  osc.start(now);
  osc.stop(now + duration);

  // Drums: Kick on step 0, 4, 8, 12; Snare on step 4, 12
  if (riffStep % 4 === 0) {
    playKick(ctx, now);
  }
  if (riffStep === 4 || riffStep === 12) {
    playSnare(ctx, now);
  }
}

function playKick(ctx: AudioContext, time: number) {
  if (!musicGain) return;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();

  osc.frequency.setValueAtTime(130, time);
  osc.frequency.exponentialRampToValueAtTime(40, time + 0.08);

  gain.gain.setValueAtTime(0.6, time);
  gain.gain.exponentialRampToValueAtTime(0.001, time + 0.1);

  osc.connect(gain);
  gain.connect(musicGain);

  osc.start(time);
  osc.stop(time + 0.1);
}

function playSnare(ctx: AudioContext, time: number) {
  if (!musicGain) return;
  // Snare noise
  const bufferSize = ctx.sampleRate * 0.12;
  const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < bufferSize; i++) {
    data[i] = Math.random() * 2 - 1;
  }

  const noise = ctx.createBufferSource();
  noise.buffer = buffer;

  const filter = ctx.createBiquadFilter();
  filter.type = 'highpass';
  filter.frequency.setValueAtTime(800, time);

  const gain = ctx.createGain();
  gain.gain.setValueAtTime(0.4, time);
  gain.gain.exponentialRampToValueAtTime(0.01, time + 0.1);

  noise.connect(filter);
  filter.connect(gain);
  gain.connect(musicGain);

  noise.start(time);
  noise.stop(time + 0.12);
}

export function startDoomMusic() {
  if (isMusicPlaying) return;
  const ctx = getAudioContext();
  if (!ctx) return;

  isMusicPlaying = true;
  riffStep = 0;

  const sixteenthMs = 95; // ~158 BPM

  musicTimer = setInterval(() => {
    if (!isMusicPlaying || !audioCtx) return;
    const current = E1M1_RIFF[riffStep];
    const isHigh = current.note > 100;
    playBass16th(audioCtx, current.note, sixteenthMs / 1000, isHigh);

    riffStep = (riffStep + 1) % E1M1_RIFF.length;
  }, sixteenthMs);
}

export function stopDoomMusic() {
  isMusicPlaying = false;
  if (musicTimer) {
    clearInterval(musicTimer);
    musicTimer = null;
  }
}

export function isDoomMusicPlaying(): boolean {
  return isMusicPlaying;
}
