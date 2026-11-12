import { getAudioContext, enableSilentModePlayback, unlockAudioHardwareNode } from './context';
import { triggerHaptic } from '../../services/haptics';
import { TimerAlertSound } from '../../types';

export const TIMER_ALERT_SOUNDS: {
  id: TimerAlertSound;
  label: string;
  description: string;
  tag: string;
}[] = [
  { id: 'gentle_chime', label: 'Gentle Chime', description: 'Soft, soothing harmonic bell chime (Default)', tag: 'Soothing' },
  { id: 'bell', label: 'Classic Bell', description: 'Traditional clear clock tower bell', tag: 'Classic' },
  { id: 'digital', label: 'Digital Beep', description: 'Crisp electronic timer pattern', tag: 'Modern' },
  { id: 'melody', label: 'Melodic Fanfare', description: 'Celebratory, uplifting musical sequence', tag: 'Uplifting' },
  { id: 'marimba', label: 'Warm Marimba', description: 'Organic, earthy wooden tones', tag: 'Warm' },
  { id: 'cosmic', label: 'Cosmic Harp', description: 'Ethereal peaceful glissando', tag: 'Dreamy' },
];

const ALERT_LOOP_INTERVALS: Record<TimerAlertSound, number> = {
  gentle_chime: 1800,
  bell: 1800,
  digital: 1200,
  melody: 1800,
  marimba: 1500,
  cosmic: 2000,
};

let alertLoopTimerId: ReturnType<typeof setTimeout> | null = null;
let isAlertLoopActive = false;
let activeMasterGain: GainNode | null = null;
let activeOscillators: OscillatorNode[] = [];
let activeHtmlAudio: HTMLAudioElement | null = null;

// In-memory cache for synthesized 16-bit PCM WAV blobs (0ms latency, zero network)
const timerAlertBlobUrls: Map<TimerAlertSound, string> = new Map();
const timerAlertAudioPool: Map<TimerAlertSound, HTMLAudioElement[]> = new Map();

/**
 * Synthesizes an authentic 16-bit 22,050Hz Mono PCM WAV buffer for the specified alert sound.
 * Guarantees crisp, distortion-free, loud audio playback on mobile browsers (even in iOS silent mode).
 */
function createTimerAlertWav(soundType: TimerAlertSound): ArrayBuffer {
  const sampleRate = 22050;
  let duration = 1.2;
  if (soundType === 'melody' || soundType === 'cosmic') duration = 1.6;
  if (soundType === 'bell') duration = 1.4;
  if (soundType === 'digital') duration = 0.9;

  const numSamples = Math.floor(sampleRate * duration);
  const buffer = new ArrayBuffer(44 + numSamples * 2);
  const view = new DataView(buffer);

  // RIFF Chunk Descriptor
  view.setUint32(0, 0x52494646, false); // 'RIFF'
  view.setUint32(4, 36 + numSamples * 2, true);
  view.setUint32(8, 0x57415645, false); // 'WAVE'

  // 'fmt ' Sub-chunk
  view.setUint32(12, 0x666D7420, false); // 'fmt '
  view.setUint32(16, 16, true); // Subchunk1Size (16 for PCM)
  view.setUint16(20, 1, true); // AudioFormat (1 for PCM)
  view.setUint16(22, 1, true); // NumChannels (1 for Mono)
  view.setUint32(24, sampleRate, true);
  view.setUint32(28, sampleRate * 2, true); // ByteRate
  view.setUint16(32, 2, true); // BlockAlign
  view.setUint16(34, 16, true); // BitsPerSample

  // 'data' Sub-chunk
  view.setUint32(36, 0x64617461, false); // 'data'
  view.setUint32(40, numSamples * 2, true);

  const pcmOffset = 44;

  for (let i = 0; i < numSamples; i++) {
    const t = i / sampleRate;
    let s = 0;

    if (soundType === 'gentle_chime') {
      // Soft, soothing harmonic bell chime: F5 (698.46Hz) -> A5 (880Hz) -> C6 (1046.5Hz)
      const notes = [
        { f: 698.46, st: 0.0, d: 0.75 },
        { f: 880.0, st: 0.18, d: 0.75 },
        { f: 1046.5, st: 0.36, d: 0.85 },
      ];
      for (const n of notes) {
        if (t >= n.st && t < n.st + n.d) {
          const dt = t - n.st;
          const env = Math.min(1.0, dt / 0.006) * Math.exp(-dt * 3.8);
          s += (Math.sin(2 * Math.PI * n.f * dt) + 0.28 * Math.sin(4 * Math.PI * n.f * dt)) * env * 0.55;
        }
      }
    } else if (soundType === 'bell') {
      // Classic Bell: striking twice like clock tower (E6 -> B5, repeat)
      const strikes = [
        { f: 1318.51, st: 0.0, d: 0.55 },
        { f: 987.77, st: 0.15, d: 0.55 },
        { f: 1318.51, st: 0.45, d: 0.55 },
        { f: 987.77, st: 0.6, d: 0.75 },
      ];
      for (const n of strikes) {
        if (t >= n.st && t < n.st + n.d) {
          const dt = t - n.st;
          const env = Math.min(1.0, dt / 0.003) * Math.exp(-dt * 4.6);
          s += (Math.sin(2 * Math.PI * n.f * dt) + 0.3 * Math.sin(6 * Math.PI * n.f * dt)) * env * 0.52;
        }
      }
    } else if (soundType === 'digital') {
      // Crisp digital dual-beep pattern: beep-beep, beep-beep
      const beeps = [0.0, 0.12, 0.35, 0.47];
      for (const st of beeps) {
        if (t >= st && t < st + 0.08) {
          const dt = t - st;
          const env = Math.sin((dt / 0.08) * Math.PI);
          const square = Math.sin(2 * Math.PI * 987.77 * dt) > 0 ? 0.65 : -0.65;
          s += (square * 0.3 + Math.sin(2 * Math.PI * 987.77 * dt) * 0.45) * env * 0.6;
        }
      }
    } else if (soundType === 'melody') {
      // Uplifting 5-note pentatonic fanfare: C5 -> E5 -> G5 -> B5 -> C6
      const notes = [
        { f: 523.25, st: 0.0, d: 0.35 },
        { f: 659.25, st: 0.1, d: 0.35 },
        { f: 783.99, st: 0.2, d: 0.35 },
        { f: 987.77, st: 0.3, d: 0.35 },
        { f: 1046.5, st: 0.4, d: 0.85 },
      ];
      for (const n of notes) {
        if (t >= n.st && t < n.st + n.d) {
          const dt = t - n.st;
          const env = Math.min(1.0, dt / 0.008) * Math.exp(-dt * 3.5);
          s += (Math.sin(2 * Math.PI * n.f * dt) + 0.22 * Math.sin(4 * Math.PI * n.f * dt)) * env * 0.5;
        }
      }
    } else if (soundType === 'marimba') {
      // Warm marimba wooden strikes: C4, G4, C5, E5
      const notes = [
        { f: 261.63, st: 0.0, d: 0.45 },
        { f: 392.0, st: 0.12, d: 0.45 },
        { f: 523.25, st: 0.24, d: 0.45 },
        { f: 659.25, st: 0.36, d: 0.65 },
      ];
      for (const n of notes) {
        if (t >= n.st && t < n.st + n.d) {
          const dt = t - n.st;
          const env = Math.min(1.0, dt / 0.003) * Math.exp(-dt * 5.5);
          s += (Math.sin(2 * Math.PI * n.f * dt) + 0.35 * Math.sin(6 * Math.PI * n.f * dt) * Math.exp(-dt * 12)) * env * 0.65;
        }
      }
    } else if (soundType === 'cosmic') {
      // Cosmic / Harp: Dreamy upward glissando D4, F#4, A4, C#5, E5, A5
      const notes = [
        { f: 293.66, st: 0.0, d: 0.55 },
        { f: 369.99, st: 0.08, d: 0.55 },
        { f: 440.0, st: 0.16, d: 0.55 },
        { f: 554.37, st: 0.24, d: 0.55 },
        { f: 659.25, st: 0.32, d: 0.55 },
        { f: 880.0, st: 0.4, d: 0.9 },
      ];
      for (const n of notes) {
        if (t >= n.st && t < n.st + n.d) {
          const dt = t - n.st;
          const env = Math.min(1.0, dt / 0.009) * Math.exp(-dt * 3.2);
          s += (Math.sin(2 * Math.PI * n.f * dt) + 0.2 * Math.sin(4 * Math.PI * n.f * dt)) * env * 0.45;
        }
      }
    }

    s = Math.max(-1, Math.min(1, s));
    view.setInt16(pcmOffset + i * 2, Math.floor(s * 32767), true);
  }

  return buffer;
}

function arrayBufferToBase64(buffer: ArrayBuffer): string {
  if (typeof window === 'undefined' || typeof window.btoa !== 'function') return '';
  const bytes = new Uint8Array(buffer);
  const len = bytes.byteLength;
  let binary = '';
  const chunkSize = 4096;
  for (let i = 0; i < len; i += chunkSize) {
    const end = Math.min(i + chunkSize, len);
    for (let j = i; j < end; j++) {
      binary += String.fromCharCode(bytes[j]);
    }
  }
  return window.btoa(binary);
}

/**
 * Retrieves the pre-synthesized audio source (Data URI or Blob URL) for the given alert sound.
 */
function getTimerAlertAudioSrc(soundType: TimerAlertSound): string | null {
  if (typeof window === 'undefined') return null;

  let url = timerAlertBlobUrls.get(soundType);
  if (!url) {
    try {
      const buffer = createTimerAlertWav(soundType);
      try {
        const b64 = arrayBufferToBase64(buffer);
        if (b64) {
          url = `data:audio/wav;base64,${b64}`;
        }
      } catch {}
      if (!url) {
        const blob = new Blob([buffer], { type: 'audio/wav' });
        url = URL.createObjectURL(blob);
      }
      timerAlertBlobUrls.set(soundType, url);
    } catch {
      return null;
    }
  }
  return url;
}

/**
 * Obtains an HTMLAudioElement configured for playback that bypasses the iOS silent switch.
 */
function getPooledAudioElement(soundType: TimerAlertSound): HTMLAudioElement | null {
  if (typeof window === 'undefined') return null;

  const url = getTimerAlertAudioSrc(soundType);
  if (!url) return null;

  let pool = timerAlertAudioPool.get(soundType);
  if (!pool) {
    pool = [];
    timerAlertAudioPool.set(soundType, pool);
  }

  let audio = pool.find((a) => a.paused || a.ended);
  if (!audio) {
    if (pool.length < 4) {
      audio = new Audio(url);
      (audio as any).playsInline = true;
      (audio as any).webkitPlaysInline = true;
      audio.preload = 'auto';
      pool.push(audio);
    } else {
      audio = pool[0];
    }
  }

  return audio;
}

/**
 * Synthesizes a single play of a sound pattern routed to a destination GainNode (Web Audio API fallback).
 */
function playPattern(ctx: AudioContext, destination: AudioNode, soundType: TimerAlertSound): void {
  // Use active currentTime from running context plus tiny lead delta
  const baseTime = (ctx.state === 'running' ? ctx.currentTime : 0) + 0.02;

  if (soundType === 'gentle_chime') {
    const notes = [698.46, 880, 1046.5];
    notes.forEach((freq, idx) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      const start = baseTime + idx * 0.18;
      osc.frequency.setValueAtTime(freq, start);
      gain.gain.setValueAtTime(0.75, start);
      gain.gain.exponentialRampToValueAtTime(0.001, start + 0.65);
      osc.connect(gain);
      gain.connect(destination);
      osc.start(start);
      osc.stop(start + 0.65);
      activeOscillators.push(osc);
      osc.onended = () => {
        const i = activeOscillators.indexOf(osc);
        if (i !== -1) activeOscillators.splice(i, 1);
      };
    });
  } else if (soundType === 'bell') {
    [0, 0.45].forEach((offset) => {
      [1318.51, 987.77].forEach((freq, idx) => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = 'triangle';
        const start = baseTime + offset + idx * 0.15;
        osc.frequency.setValueAtTime(freq, start);
        gain.gain.setValueAtTime(0.72, start);
        gain.gain.exponentialRampToValueAtTime(0.001, start + 0.55);
        osc.connect(gain);
        gain.connect(destination);
        osc.start(start);
        osc.stop(start + 0.55);
        activeOscillators.push(osc);
        osc.onended = () => {
          const i = activeOscillators.indexOf(osc);
          if (i !== -1) activeOscillators.splice(i, 1);
        };
      });
    });
  } else if (soundType === 'digital') {
    [0, 0.12, 0.35, 0.47].forEach((timeOffset) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'square';
      const start = baseTime + timeOffset;
      osc.frequency.setValueAtTime(987.77, start);
      gain.gain.setValueAtTime(0.65, start);
      gain.gain.exponentialRampToValueAtTime(0.001, start + 0.08);
      osc.connect(gain);
      gain.connect(destination);
      osc.start(start);
      osc.stop(start + 0.08);
      activeOscillators.push(osc);
      osc.onended = () => {
        const i = activeOscillators.indexOf(osc);
        if (i !== -1) activeOscillators.splice(i, 1);
      };
    });
  } else if (soundType === 'melody') {
    const fanfare = [523.25, 659.25, 783.99, 987.77, 1046.5];
    fanfare.forEach((freq, idx) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      const start = baseTime + idx * 0.1;
      osc.frequency.setValueAtTime(freq, start);
      gain.gain.setValueAtTime(0.70, start);
      gain.gain.exponentialRampToValueAtTime(0.001, start + 0.45);
      osc.connect(gain);
      gain.connect(destination);
      osc.start(start);
      osc.stop(start + 0.45);
      activeOscillators.push(osc);
      osc.onended = () => {
        const i = activeOscillators.indexOf(osc);
        if (i !== -1) activeOscillators.splice(i, 1);
      };
    });
  } else if (soundType === 'marimba') {
    const marimbaNotes = [261.63, 392.0, 523.25, 659.25];
    marimbaNotes.forEach((freq, idx) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      const start = baseTime + idx * 0.12;
      osc.frequency.setValueAtTime(freq, start);
      gain.gain.setValueAtTime(0.78, start);
      gain.gain.exponentialRampToValueAtTime(0.001, start + 0.45);
      osc.connect(gain);
      gain.connect(destination);
      osc.start(start);
      osc.stop(start + 0.45);
      activeOscillators.push(osc);
      osc.onended = () => {
        const i = activeOscillators.indexOf(osc);
        if (i !== -1) activeOscillators.splice(i, 1);
      };
    });
  } else if (soundType === 'cosmic') {
    const harpNotes = [293.66, 369.99, 440.0, 554.37, 659.25, 880.0];
    harpNotes.forEach((freq, idx) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'triangle';
      const start = baseTime + idx * 0.08;
      osc.frequency.setValueAtTime(freq, start);
      gain.gain.setValueAtTime(0.68, start);
      gain.gain.exponentialRampToValueAtTime(0.001, start + 0.55);
      gain.gain.exponentialRampToValueAtTime(0.001, start + 0.55);
      osc.connect(gain);
      gain.connect(destination);
      osc.start(start);
      osc.stop(start + 0.55);
      activeOscillators.push(osc);
      osc.onended = () => {
        const i = activeOscillators.indexOf(osc);
        if (i !== -1) activeOscillators.splice(i, 1);
      };
    });
  }
}

/**
 * Synthesizes sound pattern using Web Audio API (used as fallback or for alarms).
 */
function playWebAudioSynthesis(soundType: TimerAlertSound): void {
  try {
    const ctx = getAudioContext();
    if (!ctx) return;
    unlockAudioHardwareNode(ctx);

    const runSynthesis = () => {
      try {
        if (!activeMasterGain) {
          activeMasterGain = ctx.createGain();
          activeMasterGain.connect(ctx.destination);
        }
        const now = ctx.currentTime;
        activeMasterGain.gain.cancelScheduledValues(now);
        activeMasterGain.gain.setValueAtTime(1.0, now);
        playPattern(ctx, activeMasterGain, soundType);
      } catch (err) {
        console.warn('[TimerAlert] WebAudio playPattern error:', err);
      }
    };

    if (ctx.state === 'suspended') {
      ctx.resume().then(runSynthesis).catch(() => {});
    } else {
      runSynthesis();
    }
  } catch (e) {
    console.warn('[TimerAlert] WebAudio initialization error:', e);
  }
}

/**
 * Plays a single one-shot preview of the chosen alert sound.
 * Uses direct Web Audio API as primary for instantaneous, loud, 0-latency playback
 * with HTML5 Audio as companion.
 */
export function playTimerAlertSound(soundType: TimerAlertSound = 'gentle_chime') {
  triggerHaptic('success');
  enableSilentModePlayback();

  // 1. Primary: Direct Web Audio Synthesis with independent dedicated gain node
  // This guarantees 0ms latency, loud speaker output, and immunity to previous stop ramps.
  try {
    const ctx = getAudioContext();
    if (ctx) {
      if (ctx.state === 'suspended') {
        ctx.resume().catch(() => {});
      }
      unlockAudioHardwareNode(ctx);

      const oneShotGain = ctx.createGain();
      const now = ctx.currentTime;
      oneShotGain.gain.setValueAtTime(1.0, now);
      oneShotGain.connect(ctx.destination);
      playPattern(ctx, oneShotGain, soundType);

      // Clean up dedicated one-shot gain after notes finish
      setTimeout(() => {
        try {
          oneShotGain.disconnect();
        } catch {}
      }, 2400);
    }
  } catch (e) {
    console.warn('[TimerAlert] WebAudio preview error:', e);
  }

  // 2. Companion HTML5 Audio for platforms requiring media element activation
  try {
    const audio = getPooledAudioElement(soundType);
    if (audio) {
      if (activeHtmlAudio && activeHtmlAudio !== audio) {
        try {
          activeHtmlAudio.pause();
          activeHtmlAudio.currentTime = 0;
        } catch {}
      }
      activeHtmlAudio = audio;
      try {
        audio.currentTime = 0;
      } catch {}
      audio.volume = 1.0;
      const playPromise = audio.play();
      if (playPromise !== undefined) {
        playPromise.catch(() => {});
      }
    }
  } catch (e) {
    console.warn('[TimerAlert] HTML5 Audio companion error:', e);
  }
}

/**
 * Starts a continuous repeating alarm loop until stopTimerAlertLoop() is called.
 * Uses Web Audio and HTML5 Audio to guarantee alarms ring aloud even in silent mode.
 */
export function startTimerAlertLoop(soundType: TimerAlertSound = 'gentle_chime') {
  stopTimerAlertLoop();
  enableSilentModePlayback();

  isAlertLoopActive = true;

  const intervalMs = ALERT_LOOP_INTERVALS[soundType] || 1800;

  const playCycle = () => {
    if (!isAlertLoopActive) return;

    triggerHaptic('warning', true);

    // 1. Web Audio API alarm playback with fresh un-muted gain
    try {
      const ctx = getAudioContext();
      if (ctx) {
        const runWebAudio = () => {
          if (!isAlertLoopActive) return;
          try {
            if (!activeMasterGain) {
              activeMasterGain = ctx.createGain();
              activeMasterGain.connect(ctx.destination);
            }
            const now = ctx.currentTime;
            activeMasterGain.gain.cancelScheduledValues(now);
            activeMasterGain.gain.setValueAtTime(1.0, now);
            playPattern(ctx, activeMasterGain, soundType);
          } catch {}
        };

        if (ctx.state === 'suspended') {
          ctx.resume().then(runWebAudio).catch(() => {});
        } else {
          runWebAudio();
        }
      }
    } catch {}

    // 2. Companion HTML5 Audio (bypasses silent switch on iOS when media session allows)
    try {
      const audio = getPooledAudioElement(soundType);
      if (audio) {
        activeHtmlAudio = audio;
        try {
          audio.currentTime = 0;
        } catch {}
        audio.volume = 1.0;
        const playPromise = audio.play();
        if (playPromise !== undefined) {
          playPromise.catch(() => {});
        }
      }
    } catch {}

    alertLoopTimerId = setTimeout(playCycle, intervalMs);
  };

  playCycle();
}

/**
 * Stops the continuous alarm loop immediately and silences any playing alarm notes.
 */
export function stopTimerAlertLoop() {
  isAlertLoopActive = false;

  if (alertLoopTimerId) {
    clearTimeout(alertLoopTimerId);
    alertLoopTimerId = null;
  }

  if (activeHtmlAudio) {
    try {
      activeHtmlAudio.pause();
      activeHtmlAudio.currentTime = 0;
    } catch {}
    activeHtmlAudio = null;
  }

  if (activeMasterGain) {
    try {
      const ctx = getAudioContext();
      if (ctx) {
        const now = ctx.currentTime;
        activeMasterGain.gain.setValueAtTime(activeMasterGain.gain.value, now);
        activeMasterGain.gain.linearRampToValueAtTime(0.0001, now + 0.05);
        const gainToClean = activeMasterGain;
        setTimeout(() => {
          try {
            gainToClean.disconnect();
          } catch {}
        }, 60);
      } else {
        activeMasterGain.disconnect();
      }
    } catch {}
    activeMasterGain = null;
  }

  // Stop and disconnect any active oscillators immediately
  activeOscillators.forEach((osc) => {
    try {
      osc.stop();
      osc.disconnect();
    } catch {}
  });
  activeOscillators = [];
}

/**
 * Returns true if the alarm is currently sounding in a continuous loop.
 */
export function isTimerAlertLooping(): boolean {
  return isAlertLoopActive;
}
