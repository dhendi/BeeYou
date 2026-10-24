import { SoundscapeId } from '../../../types';
import { getAudioContext } from '../context';
import { ActiveSoundTrack } from './types';

export function playProceduralNoise(
  id: SoundscapeId,
  ctx: AudioContext,
  masterGain: GainNode,
  volume: number,
  track: ActiveSoundTrack,
  now: number
): boolean {
  if (id === 'pink_noise') {
      // Balanced Pink Noise (-3dB/octave slope)
      const bufferSize = ctx.sampleRate * 3;
      const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
      const data = buffer.getChannelData(0);
      let b0 = 0, b1 = 0, b2 = 0, b3 = 0, b4 = 0, b5 = 0, b6 = 0;
      for (let i = 0; i < bufferSize; i++) {
        const white = Math.random() * 2 - 1;
        b0 = 0.99886 * b0 + white * 0.0555179;
        b1 = 0.99332 * b1 + white * 0.0750759;
        b2 = 0.96900 * b2 + white * 0.1538520;
        b3 = 0.86650 * b3 + white * 0.3104856;
        b4 = 0.55000 * b4 + white * 0.5329522;
        b5 = -0.7616 * b5 - white * 0.0168980;
        data[i] = (b0 + b1 + b2 + b3 + b4 + b5 + b6 + white * 0.5362) * 0.11;
        b6 = white * 0.115926;
      }
      const noise = ctx.createBufferSource();
      noise.buffer = buffer;
      noise.loop = true;
      const filter = ctx.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.setValueAtTime(3600, now);
      noise.connect(filter);
      filter.connect(masterGain);
      noise.start(now);
      track.nodes.push(noise, filter);
    return true;
  }

  if (id === 'green_noise') {
      // Centered 500Hz nature-frequency spectrum
      const bufferSize = ctx.sampleRate * 3;
      const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
      const data = buffer.getChannelData(0);
      for (let i = 0; i < bufferSize; i++) {
        data[i] = (Math.random() * 2 - 1) * 0.5;
      }
      const noise = ctx.createBufferSource();
      noise.buffer = buffer;
      noise.loop = true;
      const bp1 = ctx.createBiquadFilter();
      bp1.type = 'bandpass';
      bp1.frequency.setValueAtTime(500, now);
      bp1.Q.setValueAtTime(1.1, now);
      const bp2 = ctx.createBiquadFilter();
      bp2.type = 'bandpass';
      bp2.frequency.setValueAtTime(500, now);
      bp2.Q.setValueAtTime(1.1, now);
      noise.connect(bp1);
      bp1.connect(bp2);
      bp2.connect(masterGain);
      noise.start(now);
      track.nodes.push(noise, bp1, bp2);
    return true;
  }

  if (id === 'box_fan') {
      // Motor hum + steady air turbulence
      const motorOsc = ctx.createOscillator();
      motorOsc.type = 'triangle';
      motorOsc.frequency.setValueAtTime(60, now);
      const motorGain = ctx.createGain();
      motorGain.gain.setValueAtTime(volume * 0.35, now);
      motorOsc.connect(motorGain);
      motorGain.connect(masterGain);
      motorOsc.start(now);

      const bufferSize = ctx.sampleRate * 2;
      const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
      const data = buffer.getChannelData(0);
      for (let i = 0; i < bufferSize; i++) {
        data[i] = (Math.random() * 2 - 1) * 0.45;
      }
      const airNoise = ctx.createBufferSource();
      airNoise.buffer = buffer;
      airNoise.loop = true;
      const airFilter = ctx.createBiquadFilter();
      airFilter.type = 'bandpass';
      airFilter.frequency.setValueAtTime(320, now);
      airFilter.Q.setValueAtTime(0.9, now);
      airNoise.connect(airFilter);
      airFilter.connect(masterGain);
      airNoise.start(now);
      track.nodes.push(motorOsc, motorGain, airNoise, airFilter);
    return true;
  }

  if (id === 'brown_noise') {
      const bufferSize = ctx.sampleRate * 3;
      const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
      const data = buffer.getChannelData(0);
      let lastOut = 0.0;
      for (let i = 0; i < bufferSize; i++) {
        const white = Math.random() * 2 - 1;
        data[i] = (lastOut + 0.02 * white) / 1.02;
        lastOut = data[i];
        data[i] *= 3.8;
      }
      const noise = ctx.createBufferSource();
      noise.buffer = buffer;
      noise.loop = true;
      const filter = ctx.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.setValueAtTime(200, now);
      filter.Q.setValueAtTime(0.7, now);
      noise.connect(filter);
      filter.connect(masterGain);
      noise.start();
      track.nodes.push(noise, filter);
    return true;
  }

  if (id === 'space_drone') {
      const freqs = [55, 110, 164.81, 220];
      freqs.forEach((f, idx) => {
        const osc = ctx.createOscillator();
        const g = ctx.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(f + (idx % 2 === 0 ? 0.4 : -0.3), now);
        g.gain.setValueAtTime(volume * (idx === 0 ? 0.6 : 0.35), now);
        osc.connect(g);
        g.connect(masterGain);
        osc.start(now);
        track.nodes.push(osc, g);
      });
    return true;
  }

  if (id === 'white_noise') {
      const bufferSize = ctx.sampleRate * 2;
      const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
      const data = buffer.getChannelData(0);
      for (let i = 0; i < bufferSize; i++) {
        data[i] = (Math.random() * 2 - 1) * 0.55;
      }
      const source = ctx.createBufferSource();
      source.buffer = buffer;
      source.loop = true;
      const filter = ctx.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.setValueAtTime(7000, now);
      source.connect(filter);
      filter.connect(masterGain);
      source.start(now);
      track.nodes.push(source, filter);
    return true;
  }

  if (id === 'focus_20hz') {
      // 216Hz Carrier with 20Hz Beta-Wave Amplitude Modulation & Warm Focus Undertone
      const carrier = ctx.createOscillator();
      carrier.type = 'sine';
      carrier.frequency.setValueAtTime(216, now);

      const modGain = ctx.createGain();
      modGain.gain.setValueAtTime(0.5, now);

      const lfo = ctx.createOscillator();
      lfo.type = 'sine';
      lfo.frequency.setValueAtTime(20, now);
      lfo.connect(modGain.gain);

      carrier.connect(modGain);
      modGain.connect(masterGain);

      carrier.start(now);
      lfo.start(now);
      track.nodes.push(carrier, lfo, modGain);
    return true;
  }

  if (id === 'anxiety_396hz') {
      // Solfeggio 396Hz Liberation Tone with 0.1Hz Calming Breathing Envelope
      const osc = ctx.createOscillator();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(396, now);

      const osc2 = ctx.createOscillator();
      osc2.type = 'sine';
      osc2.frequency.setValueAtTime(792, now); // 1st Harmonic

      const gain2 = ctx.createGain();
      gain2.gain.setValueAtTime(0.2, now);
      osc2.connect(gain2);

      const tremolo = ctx.createOscillator();
      tremolo.type = 'sine';
      tremolo.frequency.setValueAtTime(0.1, now); // 10-second slow breathing wave

      const tremoloGain = ctx.createGain();
      tremoloGain.gain.setValueAtTime(0.75, now);
      tremolo.connect(tremoloGain.gain);

      osc.connect(tremoloGain);
      gain2.connect(tremoloGain);
      tremoloGain.connect(masterGain);

      osc.start(now);
      osc2.start(now);
      tremolo.start(now);
      track.nodes.push(osc, osc2, gain2, tremolo, tremoloGain);
    return true;
  }

  if (id === 'release_528hz') {
      // Solfeggio 528Hz Miracle Tone with Crystal Singing Bowl Overtones
      const osc = ctx.createOscillator();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(528, now);

      const oscHarmonic = ctx.createOscillator();
      oscHarmonic.type = 'sine';
      oscHarmonic.frequency.setValueAtTime(1056, now);

      const harmGain = ctx.createGain();
      harmGain.gain.setValueAtTime(0.22, now);
      oscHarmonic.connect(harmGain);

      const filter = ctx.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.setValueAtTime(1400, now);

      osc.connect(filter);
      harmGain.connect(filter);
      filter.connect(masterGain);

      osc.start(now);
      oscHarmonic.start(now);
      track.nodes.push(osc, oscHarmonic, harmGain, filter);
    return true;
  }

  if (id === 'bilateral_stimulation') {
      // Bilateral Auditory Stimulation (8D Panning): Occupational therapy calming tool
      // Gentle harmonic acoustic chime layer and soft ocean wash slowly panning left-to-right
      const osc1 = ctx.createOscillator();
      const osc2 = ctx.createOscillator();
      const oscGain = ctx.createGain();
      const filter = ctx.createBiquadFilter();
      const panner = ctx.createStereoPanner ? ctx.createStereoPanner() : null;

      // Warm F major pentatonic intervals (174.6Hz and 261.6Hz)
      osc1.type = 'sine';
      osc1.frequency.setValueAtTime(174.6, now);
      osc2.type = 'triangle';
      osc2.frequency.setValueAtTime(261.6, now);

      filter.type = 'lowpass';
      filter.frequency.setValueAtTime(950, now);

      oscGain.gain.setValueAtTime(volume * 0.45, now);

      osc1.connect(filter);
      osc2.connect(filter);
      filter.connect(oscGain);

      // Soft pink noise bed for ocean/forest breeze feel
      const bufferSize = ctx.sampleRate * 2;
      const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
      const data = buffer.getChannelData(0);
      let b0 = 0, b1 = 0, b2 = 0;
      for (let i = 0; i < bufferSize; i++) {
        const white = Math.random() * 2 - 1;
        b0 = 0.99886 * b0 + white * 0.0555179;
        b1 = 0.99332 * b1 + white * 0.0750759;
        b2 = 0.96900 * b2 + white * 0.1538520;
        data[i] = (b0 + b1 + b2) * 0.3;
      }
      const noise = ctx.createBufferSource();
      noise.buffer = buffer;
      noise.loop = true;
      const noiseFilter = ctx.createBiquadFilter();
      noiseFilter.type = 'lowpass';
      noiseFilter.frequency.setValueAtTime(600, now);
      const noiseGain = ctx.createGain();
      noiseGain.gain.setValueAtTime(volume * 0.25, now);
      noise.connect(noiseFilter);
      noiseFilter.connect(noiseGain);

      // Route everything through the StereoPannerNode
      if (panner) {
        oscGain.connect(panner);
        noiseGain.connect(panner);
        panner.connect(masterGain);
        track.nodes.push(panner);

        // Slow 0.22 Hz LFO oscillator for smooth left-to-right-to-left panning
        const panLFO = ctx.createOscillator();
        const panDepth = ctx.createGain();
        panLFO.type = 'sine';
        panLFO.frequency.setValueAtTime(0.22, now); // ~4.5 seconds per bilateral cycle
        panDepth.gain.setValueAtTime(0.85, now); // Swing from -0.85 (left) to +0.85 (right)
        panLFO.connect(panDepth);
        panDepth.connect(panner.pan);
        panLFO.start(now);
        track.nodes.push(panLFO, panDepth);
      } else {
        oscGain.connect(masterGain);
        noiseGain.connect(masterGain);
      }

      osc1.start(now);
      osc2.start(now);
      noise.start(now);
      track.nodes.push(osc1, osc2, oscGain, filter, noise, noiseFilter, noiseGain);
    return true;
  }

  if (id === 'appliance_hum') {
      // Household Appliance Hum (Dishwasher / Clothes Dryer)
      // Rhythmic mechanical room tone and muffled tumbling whir
      const motorHum = ctx.createOscillator();
      const motorGain = ctx.createGain();
      motorHum.type = 'triangle';
      motorHum.frequency.setValueAtTime(58, now); // 60Hz mains motor drone
      motorGain.gain.setValueAtTime(volume * 0.35, now);
      motorHum.connect(motorGain);
      motorGain.connect(masterGain);
      motorHum.start(now);
      track.nodes.push(motorHum, motorGain);

      // Low mechanical noise layer with cyclical drum tumbling whir
      const bufferSize = ctx.sampleRate * 2;
      const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
      const data = buffer.getChannelData(0);
      let last = 0;
      for (let i = 0; i < bufferSize; i++) {
        const white = Math.random() * 2 - 1;
        data[i] = (last + 0.05 * white) / 1.05;
        last = data[i];
      }
      const drumNoise = ctx.createBufferSource();
      drumNoise.buffer = buffer;
      drumNoise.loop = true;

      const drumFilter = ctx.createBiquadFilter();
      drumFilter.type = 'lowpass';
      drumFilter.frequency.setValueAtTime(380, now);

      const drumGain = ctx.createGain();
      drumGain.gain.setValueAtTime(volume * 0.4, now);

      // 0.55 Hz gentle tumbling swell (1.8s per rotation)
      const tumbleLFO = ctx.createOscillator();
      const tumbleDepth = ctx.createGain();
      tumbleLFO.type = 'sine';
      tumbleLFO.frequency.setValueAtTime(0.55, now);
      tumbleDepth.gain.setValueAtTime(volume * 0.15, now);
      tumbleLFO.connect(tumbleDepth);
      tumbleDepth.connect(drumGain.gain);
      tumbleLFO.start(now);

      drumNoise.connect(drumFilter);
      drumFilter.connect(drumGain);
      drumGain.connect(masterGain);
      drumNoise.start(now);
      track.nodes.push(drumNoise, drumFilter, drumGain, tumbleLFO, tumbleDepth);
    return true;
  }

  return false;
}
