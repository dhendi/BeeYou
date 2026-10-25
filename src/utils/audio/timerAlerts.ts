import { getAudioContext } from './context';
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

export function playTimerAlertSound(soundType: TimerAlertSound = 'gentle_chime') {
  triggerHaptic('success');

  try {
    const ctx = getAudioContext();
    if (!ctx) return;

    if (ctx.state === 'suspended') {
      ctx.resume().catch(() => {});
    }

    const now = ctx.currentTime;

    if (soundType === 'gentle_chime') {
      // Soft, soothing harmonic bell chime: F5 (698.46Hz) -> A5 (880Hz) -> C6 (1046.5Hz)
      const notes = [698.46, 880, 1046.5];
      notes.forEach((freq, idx) => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(freq, now + idx * 0.18);
        gain.gain.setValueAtTime(0.2, now + idx * 0.18);
        gain.gain.exponentialRampToValueAtTime(0.001, now + idx * 0.18 + 0.65);
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start(now + idx * 0.18);
        osc.stop(now + idx * 0.18 + 0.65);
      });
    } else if (soundType === 'bell') {
      // Classic Bell: striking twice like clock tower (E6 -> B5, repeat)
      [0, 0.4].forEach((offset) => {
        [1318.51, 987.77].forEach((freq, idx) => {
          const osc = ctx.createOscillator();
          const gain = ctx.createGain();
          osc.type = 'triangle';
          osc.frequency.setValueAtTime(freq, now + offset + idx * 0.15);
          gain.gain.setValueAtTime(0.22, now + offset + idx * 0.15);
          gain.gain.exponentialRampToValueAtTime(0.001, now + offset + idx * 0.15 + 0.45);
          osc.connect(gain);
          gain.connect(ctx.destination);
          osc.start(now + offset + idx * 0.15);
          osc.stop(now + offset + idx * 0.15 + 0.45);
        });
      });
    } else if (soundType === 'digital') {
      // Crisp digital dual-beep pattern: beep-beep, beep-beep
      [0, 0.12, 0.35, 0.47].forEach((timeOffset) => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = 'square';
        osc.frequency.setValueAtTime(987.77, now + timeOffset);
        gain.gain.setValueAtTime(0.12, now + timeOffset);
        gain.gain.exponentialRampToValueAtTime(0.001, now + timeOffset + 0.08);
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start(now + timeOffset);
        osc.stop(now + timeOffset + 0.08);
      });
    } else if (soundType === 'melody') {
      // Uplifting 5-note pentatonic fanfare: C5 -> E5 -> G5 -> B5 -> C6
      const fanfare = [523.25, 659.25, 783.99, 987.77, 1046.5];
      fanfare.forEach((freq, idx) => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = 'sine';
        const start = now + idx * 0.1;
        osc.frequency.setValueAtTime(freq, start);
        gain.gain.setValueAtTime(0.18, start);
        gain.gain.exponentialRampToValueAtTime(0.001, start + 0.45);
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start(start);
        osc.stop(start + 0.45);
      });
    } else if (soundType === 'marimba') {
      // Warm marimba wooden strikes: C4, G4, C5, E5
      const marimbaNotes = [261.63, 392.0, 523.25, 659.25];
      marimbaNotes.forEach((freq, idx) => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = 'sine';
        const start = now + idx * 0.12;
        osc.frequency.setValueAtTime(freq, start);
        gain.gain.setValueAtTime(0.25, start);
        gain.gain.exponentialRampToValueAtTime(0.001, start + 0.4);
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start(start);
        osc.stop(start + 0.4);
      });
    } else if (soundType === 'cosmic') {
      // Cosmic / Harp: Dreamy upward glissando D4, F#4, A4, C#5, E5, A5
      const harpNotes = [293.66, 369.99, 440.0, 554.37, 659.25, 880.0];
      harpNotes.forEach((freq, idx) => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = 'triangle';
        const start = now + idx * 0.08;
        osc.frequency.setValueAtTime(freq, start);
        gain.gain.setValueAtTime(0.16, start);
        gain.gain.exponentialRampToValueAtTime(0.001, start + 0.55);
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start(start);
        osc.stop(start + 0.55);
      });
    }
  } catch (e) {
    // Audio context unavailable
  }
}
