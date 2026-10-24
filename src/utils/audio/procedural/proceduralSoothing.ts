import { SoundscapeId } from '../../../types';
import { getAudioContext } from '../context';
import { playProceduralPetSound } from '../chimes';
import { ActiveSoundTrack } from './types';

export function playProceduralSoothing(
  id: SoundscapeId,
  ctx: AudioContext,
  masterGain: GainNode,
  volume: number,
  track: ActiveSoundTrack,
  now: number
): boolean {
  if (id === 'cat_purr') {
      // Warm, realistic rhythmic sleeping cat purr
      const purrOsc = ctx.createOscillator();
      const purrHarmonic = ctx.createOscillator();
      const purrFilter = ctx.createBiquadFilter();
      const purrGain = ctx.createGain();

      purrOsc.type = 'triangle';
      purrOsc.frequency.setValueAtTime(86, now); // Audible warm purr fundamental
      purrHarmonic.type = 'sine';
      purrHarmonic.frequency.setValueAtTime(172, now); // 1st harmonic resonance

      purrFilter.type = 'lowpass';
      purrFilter.frequency.setValueAtTime(320, now);

      // 24Hz laryngeal flutter tremolo
      const tremolo = ctx.createOscillator();
      tremolo.type = 'sine';
      tremolo.frequency.setValueAtTime(24, now);
      const tremGain = ctx.createGain();
      tremGain.gain.setValueAtTime(0.4, now);
      tremolo.connect(tremGain);

      // Slow breathing swell (0.35 Hz)
      const breathLfo = ctx.createOscillator();
      breathLfo.type = 'sine';
      breathLfo.frequency.setValueAtTime(0.35, now);
      const breathGain = ctx.createGain();
      breathGain.gain.setValueAtTime(0.25, now);
      breathLfo.connect(breathGain);

      purrGain.gain.setValueAtTime(volume * 0.85, now);
      tremGain.connect(purrGain.gain);
      breathGain.connect(purrGain.gain);

      purrOsc.connect(purrFilter);
      purrHarmonic.connect(purrFilter);
      purrFilter.connect(purrGain);
      purrGain.connect(masterGain);

      purrOsc.start(now);
      purrHarmonic.start(now);
      tremolo.start(now);
      breathLfo.start(now);
      track.nodes.push(purrOsc, purrHarmonic, purrFilter, purrGain, tremolo, tremGain, breathLfo, breathGain);
    return true;
  }

  if (id === 'kitten') {
      playProceduralPetSound('kitten');
      const kittenTimer = setInterval(() => {
        if (!track.active) return;
        playProceduralPetSound('kitten');
      }, 3000);
      track.timers.push(kittenTimer);
    return true;
  }

  if (id === 'puppy') {
      playProceduralPetSound('puppy');
      const puppyTimer = setInterval(() => {
        if (!track.active) return;
        playProceduralPetSound('puppy');
      }, 3500);
      track.timers.push(puppyTimer);
    return true;
  }

  if (id === 'tibetan_bowl') {
      // 432Hz calming meditation singing bowl
      const bowlTimer = setInterval(() => {
        if (!track.active) return;
        const bCtx = getAudioContext();
        if (!bCtx || !track.gainNode) return;
        const bNow = bCtx.currentTime;

        const fundamental = bCtx.createOscillator();
        const overtone = bCtx.createOscillator();
        const bGain = bCtx.createGain();

        fundamental.type = 'sine';
        fundamental.frequency.setValueAtTime(432, bNow);
        overtone.type = 'sine';
        overtone.frequency.setValueAtTime(864.5, bNow);

        bGain.gain.setValueAtTime(0.0001, bNow);
        bGain.gain.linearRampToValueAtTime(volume * 0.5, bNow + 0.15);
        bGain.gain.exponentialRampToValueAtTime(0.0001, bNow + 4.8);

        fundamental.connect(bGain);
        overtone.connect(bGain);
        bGain.connect(masterGain);

        fundamental.start(bNow);
        overtone.start(bNow);
        fundamental.stop(bNow + 5.0);
        overtone.stop(bNow + 5.0);
      }, 5200);
      track.timers.push(bowlTimer);
    return true;
  }

  if (id === 'clock_tick') {
      // Grounding wooden clock cadence
      let isTick = true;
      const playClockBurst = (cCtx: AudioContext, cNow: number, tick: boolean) => {
        const osc = cCtx.createOscillator();
        const g = cCtx.createGain();
        const bFilter = cCtx.createBiquadFilter();
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(tick ? 840 : 640, cNow);
        osc.frequency.exponentialRampToValueAtTime(140, cNow + 0.03);

        bFilter.type = 'bandpass';
        bFilter.frequency.setValueAtTime(900, cNow);
        bFilter.Q.setValueAtTime(2.0, cNow);

        g.gain.setValueAtTime(volume * 0.55, cNow);
        g.gain.exponentialRampToValueAtTime(0.0001, cNow + 0.035);

        osc.connect(bFilter);
        bFilter.connect(g);
        g.connect(masterGain);
        osc.start(cNow);
        osc.stop(cNow + 0.04);
      };

      // Play immediate tick on tap!
      playClockBurst(ctx, now + 0.02, true);

      const clockTimer = setInterval(() => {
        if (!track.active) return;
        const cCtx = getAudioContext();
        if (!cCtx || !track.gainNode) return;
        isTick = !isTick;
        playClockBurst(cCtx, cCtx.currentTime, isTick);
      }, 500);
      track.timers.push(clockTimer);
    return true;
  }

  if (id === 'wind_chimes') {
      const chimePitches = [523.25, 659.25, 783.99, 880.0, 1046.5];
      const chimeTimer = setInterval(() => {
        if (!track.active) return;
        const wCtx = getAudioContext();
        if (!wCtx || !track.gainNode) return;
        const wNow = wCtx.currentTime;
        const pitch = chimePitches[Math.floor(Math.random() * chimePitches.length)];
        const osc = wCtx.createOscillator();
        const g = wCtx.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(pitch, wNow);
        g.gain.setValueAtTime(volume * 0.35, wNow);
        g.gain.exponentialRampToValueAtTime(0.0001, wNow + 2.4);
        osc.connect(g);
        g.connect(masterGain);
        osc.start(wNow);
        osc.stop(wNow + 2.5);
      }, 1900);
      track.timers.push(chimeTimer);
    return true;
  }

  if (id === 'hypnotic_words') {
      // Ethereal Multi-Formant Vocal Meditation Drone (Calming Aum/Shh Resonant Formants)
      const droneOsc = ctx.createOscillator();
      droneOsc.type = 'triangle';
      droneOsc.frequency.setValueAtTime(110, now); // A2 vocal fundamental

      const form1 = ctx.createBiquadFilter();
      form1.type = 'bandpass';
      form1.frequency.setValueAtTime(350, now); // F1 vowel formant
      form1.Q.setValueAtTime(3.5, now);

      const form2 = ctx.createBiquadFilter();
      form2.type = 'bandpass';
      form2.frequency.setValueAtTime(850, now); // F2 vowel formant
      form2.Q.setValueAtTime(4.0, now);

      const vocalGain = ctx.createGain();
      vocalGain.gain.setValueAtTime(volume * 0.65, now);

      // Slow 0.08Hz vocal breathing sweep
      const breathMod = ctx.createOscillator();
      breathMod.type = 'sine';
      breathMod.frequency.setValueAtTime(0.08, now);
      const breathModGain = ctx.createGain();
      breathModGain.gain.setValueAtTime(140, now);
      breathMod.connect(breathModGain);
      breathModGain.connect(form1.frequency);

      droneOsc.connect(form1);
      droneOsc.connect(form2);
      form1.connect(vocalGain);
      form2.connect(vocalGain);
      vocalGain.connect(masterGain);

      droneOsc.start(now);
      breathMod.start(now);
      track.nodes.push(droneOsc, form1, form2, vocalGain, breathMod, breathModGain);
    return true;
  }

  if (id === 'sleep_affirmations') {
      // Celestial 432Hz Ambient Sleep Sanctuary Pad
      const notes = [432, 540, 648, 810]; // 432Hz Major-7th chord
      notes.forEach((freq, idx) => {
        const osc = ctx.createOscillator();
        const g = ctx.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(freq + (idx % 2 === 0 ? 0.3 : -0.2), now);
        g.gain.setValueAtTime(volume * 0.22, now);

        const filter = ctx.createBiquadFilter();
        filter.type = 'lowpass';
        filter.frequency.setValueAtTime(650, now);

        osc.connect(filter);
        filter.connect(g);
        g.connect(masterGain);
        osc.start(now);
        track.nodes.push(osc, filter, g);
      });
    return true;
  }

  if (id === 'elvish_whispers') {
      // Ethereal Pentatonic Crystal Chimes & Whispering Breeze
      const bufferSize = ctx.sampleRate * 2;
      const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
      const data = buffer.getChannelData(0);
      let b0 = 0, b1 = 0, b2 = 0;
      for (let i = 0; i < bufferSize; i++) {
        const white = Math.random() * 2 - 1;
        b0 = 0.99886 * b0 + white * 0.0555179;
        b1 = 0.99332 * b1 + white * 0.0750759;
        b2 = 0.96900 * b2 + white * 0.1538520;
        data[i] = (b0 + b1 + b2) * 0.25;
      }
      const noise = ctx.createBufferSource();
      noise.buffer = buffer;
      noise.loop = true;

      const bp = ctx.createBiquadFilter();
      bp.type = 'bandpass';
      bp.frequency.setValueAtTime(950, now);
      bp.Q.setValueAtTime(1.5, now);

      noise.connect(bp);
      bp.connect(masterGain);
      noise.start(now);
      track.nodes.push(noise, bp);

      // Magical pentatonic bell sparkles
      const chimeTimer = setInterval(() => {
        if (!track.active) return;
        const eCtx = getAudioContext();
        if (!eCtx || !track.gainNode) return;
        const eNow = eCtx.currentTime;
        const pentatonic = [440.0, 523.25, 659.25, 783.99, 880.0];
        const pitch = pentatonic[Math.floor(Math.random() * pentatonic.length)];
        const bell = eCtx.createOscillator();
        const bG = eCtx.createGain();
        bell.type = 'sine';
        bell.frequency.setValueAtTime(pitch, eNow);
        bG.gain.setValueAtTime(volume * 0.3, eNow);
        bG.gain.exponentialRampToValueAtTime(0.0001, eNow + 1.8);
        bell.connect(bG);
        bG.connect(masterGain);
        bell.start(eNow);
        bell.stop(eNow + 1.9);
      }, 1400);
      track.timers.push(chimeTimer);
    return true;
  }

  if (id === 'counting_sheep') {
      // Bedtime Music Box Lullaby: Gentle Music Box Notes Over Night Meadow Drone
      const drone = ctx.createOscillator();
      drone.type = 'sine';
      drone.frequency.setValueAtTime(130.81, now);

      const droneFilter = ctx.createBiquadFilter();
      droneFilter.type = 'lowpass';
      droneFilter.frequency.setValueAtTime(220, now);

      const dG = ctx.createGain();
      dG.gain.setValueAtTime(volume * 0.35, now);

      drone.connect(droneFilter);
      droneFilter.connect(dG);
      dG.connect(masterGain);
      drone.start(now);
      track.nodes.push(drone, droneFilter, dG);

      const playMusicBoxNote = (sCtx: AudioContext, sNow: number, noteFreq: number) => {
        const bell = sCtx.createOscillator();
        const bellGain = sCtx.createGain();
        bell.type = 'sine';
        bell.frequency.setValueAtTime(noteFreq, sNow);
        bellGain.gain.setValueAtTime(volume * 0.45, sNow);
        bellGain.gain.exponentialRampToValueAtTime(0.0001, sNow + 1.8);
        bell.connect(bellGain);
        bellGain.connect(masterGain);
        bell.start(sNow);
        bell.stop(sNow + 1.9);
      };

      // Play immediate first note on tap!
      playMusicBoxNote(ctx, now + 0.05, 523.25);

      const notes = [523.25, 659.25, 783.99, 1046.5, 783.99, 659.25];
      let noteIdx = 0;
      const sheepTimer = setInterval(() => {
        if (!track.active) return;
        const sCtx = getAudioContext();
        if (!sCtx || !track.gainNode) return;
        const sNow = sCtx.currentTime;
        playMusicBoxNote(sCtx, sNow, notes[noteIdx % notes.length]);
        noteIdx++;
      }, 1800);
      track.timers.push(sheepTimer);
    return true;
  }

  if (id === 'bubble_wrap') {
      // Tactile, Satisfying Bubble Wrap Popping Impulses
      const playPop = (pCtx: AudioContext, pNow: number) => {
        const popOsc = pCtx.createOscillator();
        const popGain = pCtx.createGain();
        const baseFreq = 420 + Math.random() * 220;
        popOsc.type = 'triangle';
        popOsc.frequency.setValueAtTime(baseFreq, pNow);
        popOsc.frequency.exponentialRampToValueAtTime(110, pNow + 0.03);
        popGain.gain.setValueAtTime(volume * 0.6, pNow);
        popGain.gain.exponentialRampToValueAtTime(0.0001, pNow + 0.035);
        popOsc.connect(popGain);
        popGain.connect(masterGain);
        popOsc.start(pNow);
        popOsc.stop(pNow + 0.04);
      };

      // Immediate pop on tap!
      playPop(ctx, now + 0.02);

      const popTimer = setInterval(() => {
        if (!track.active) return;
        const pCtx = getAudioContext();
        if (!pCtx || !track.gainNode) return;
        playPop(pCtx, pCtx.currentTime);
      }, 320);
      track.timers.push(popTimer);
    return true;
  }

  if (id === 'heartbeat_womb') {
      // Deep Resting Heartbeat & Brown Noise (Womb / Somatic Grounding)
      // Steady 60 BPM maternal resting heartbeat rhythm layered under low-frequency brown noise
      const bufferSize = ctx.sampleRate * 2;
      const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
      const data = buffer.getChannelData(0);
      let last = 0;
      for (let i = 0; i < bufferSize; i++) {
        const white = Math.random() * 2 - 1;
        data[i] = (last + 0.02 * white) / 1.02;
        last = data[i];
        data[i] *= 2.8;
      }
      const brown = ctx.createBufferSource();
      brown.buffer = buffer;
      brown.loop = true;
      const brownFilter = ctx.createBiquadFilter();
      brownFilter.type = 'lowpass';
      brownFilter.frequency.setValueAtTime(190, now);
      const brownGain = ctx.createGain();
      brownGain.gain.setValueAtTime(volume * 0.45, now);
      brown.connect(brownFilter);
      brownFilter.connect(brownGain);
      brownGain.connect(masterGain);
      brown.start(now);
      track.nodes.push(brown, brownFilter, brownGain);

      // 60 BPM physiological "lub-dub" double pulse (every 1000ms)
      const playHeartbeatPulse = (hbCtx: AudioContext, hbNow: number) => {
        // First pulse: Lub (ventricular contraction, 56Hz)
        const oscLub = hbCtx.createOscillator();
        const gainLub = hbCtx.createGain();
        oscLub.type = 'sine';
        oscLub.frequency.setValueAtTime(56, hbNow);
        oscLub.frequency.exponentialRampToValueAtTime(38, hbNow + 0.12);
        gainLub.gain.setValueAtTime(volume * 0.85, hbNow);
        gainLub.gain.exponentialRampToValueAtTime(0.0001, hbNow + 0.13);
        oscLub.connect(gainLub);
        gainLub.connect(masterGain);
        oscLub.start(hbNow);
        oscLub.stop(hbNow + 0.14);

        // Second pulse: Dub (semilunar closure, 46Hz, 150ms later)
        const dubTime = hbNow + 0.15;
        const oscDub = hbCtx.createOscillator();
        const gainDub = hbCtx.createGain();
        oscDub.type = 'sine';
        oscDub.frequency.setValueAtTime(48, dubTime);
        oscDub.frequency.exponentialRampToValueAtTime(32, dubTime + 0.14);
        gainDub.gain.setValueAtTime(volume * 0.65, dubTime);
        gainDub.gain.exponentialRampToValueAtTime(0.0001, dubTime + 0.15);
        oscDub.connect(gainDub);
        gainDub.connect(masterGain);
        oscDub.start(dubTime);
        oscDub.stop(dubTime + 0.16);
      };

      // Play immediate first beat
      playHeartbeatPulse(ctx, now + 0.05);

      const hbTimer = setInterval(() => {
        if (!track.active) return;
        const hbCtx = getAudioContext();
        if (!hbCtx || !track.gainNode) return;
        playHeartbeatPulse(hbCtx, hbCtx.currentTime);
      }, 1000); // 60 BPM
      track.timers.push(hbTimer);
    return true;
  }

  return false;
}
