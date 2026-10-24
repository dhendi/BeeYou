import { SoundscapeId } from '../../../types';
import { getAudioContext } from '../context';
import { ActiveSoundTrack } from './types';

export function playProceduralNature(
  id: SoundscapeId,
  ctx: AudioContext,
  masterGain: GainNode,
  volume: number,
  track: ActiveSoundTrack,
  now: number
): boolean {
  if (id === 'rain') {
      const bufferSize = ctx.sampleRate * 3;
      const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
      const data = buffer.getChannelData(0);
      let last = 0;
      for (let i = 0; i < bufferSize; i++) {
        const white = Math.random() * 2 - 1;
        data[i] = (last + 0.03 * white) / 1.03;
        last = data[i];
        data[i] *= 2.2;
      }
      const noise = ctx.createBufferSource();
      noise.buffer = buffer;
      noise.loop = true;
      const hp = ctx.createBiquadFilter();
      hp.type = 'highpass';
      hp.frequency.setValueAtTime(350, now);
      const lp = ctx.createBiquadFilter();
      lp.type = 'lowpass';
      lp.frequency.setValueAtTime(3200, now);
      noise.connect(hp);
      hp.connect(lp);
      lp.connect(masterGain);
      noise.start();
      track.nodes.push(noise, hp, lp);

      const dripTimer = setInterval(() => {
        if (!track.active) return;
        const dCtx = getAudioContext();
        if (!dCtx || !track.gainNode) return;
        const dNow = dCtx.currentTime;
        const osc = dCtx.createOscillator();
        const g = dCtx.createGain();
        osc.type = 'sine';
        const freq = 1200 + Math.random() * 1200;
        osc.frequency.setValueAtTime(freq, dNow);
        osc.frequency.exponentialRampToValueAtTime(freq * 0.7, dNow + 0.04);
        g.gain.setValueAtTime(volume * 0.25, dNow);
        g.gain.exponentialRampToValueAtTime(0.0001, dNow + 0.04);
        osc.connect(g);
        g.connect(masterGain);
        osc.start(dNow);
        osc.stop(dNow + 0.05);
      }, 240);
      track.timers.push(dripTimer);
    return true;
  }

  if (id === 'thunderstorm') {
      // 1. Heavy rain bed
      const bufferSize = ctx.sampleRate * 3;
      const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
      const data = buffer.getChannelData(0);
      let last = 0;
      for (let i = 0; i < bufferSize; i++) {
        const white = Math.random() * 2 - 1;
        data[i] = (last + 0.035 * white) / 1.035;
        last = data[i];
        data[i] *= 2.5;
      }
      const rainNoise = ctx.createBufferSource();
      rainNoise.buffer = buffer;
      rainNoise.loop = true;
      const rainFilter = ctx.createBiquadFilter();
      rainFilter.type = 'lowpass';
      rainFilter.frequency.setValueAtTime(2600, now);
      rainNoise.connect(rainFilter);
      rainFilter.connect(masterGain);
      rainNoise.start(now);
      track.nodes.push(rainNoise, rainFilter);

      // 2. Rolling thunder rumbles every 7-9 seconds
      const thunderTimer = setInterval(() => {
        if (!track.active) return;
        const tCtx = getAudioContext();
        if (!tCtx || !track.gainNode) return;
        const tNow = tCtx.currentTime;

        const subOsc = tCtx.createOscillator();
        const subGain = tCtx.createGain();
        subOsc.type = 'triangle';
        subOsc.frequency.setValueAtTime(42, tNow);
        subOsc.frequency.exponentialRampToValueAtTime(30, tNow + 3.2);

        subGain.gain.setValueAtTime(0.0001, tNow);
        subGain.gain.linearRampToValueAtTime(volume * 0.6, tNow + 0.8);
        subGain.gain.exponentialRampToValueAtTime(0.0001, tNow + 3.5);

        subOsc.connect(subGain);
        subGain.connect(masterGain);
        subOsc.start(tNow);
        subOsc.stop(tNow + 3.6);
      }, 7500);
      track.timers.push(thunderTimer);
    return true;
  }

  if (id === 'morning_birds') {
      // Gentle meadow air + periodic morning birdsong
      const bufferSize = ctx.sampleRate * 2;
      const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
      const data = buffer.getChannelData(0);
      let last = 0;
      for (let i = 0; i < bufferSize; i++) {
        const white = Math.random() * 2 - 1;
        data[i] = (last + 0.025 * white) / 1.025;
        last = data[i];
      }
      const wind = ctx.createBufferSource();
      wind.buffer = buffer;
      wind.loop = true;
      const windFilter = ctx.createBiquadFilter();
      windFilter.type = 'lowpass';
      windFilter.frequency.setValueAtTime(650, now);
      wind.connect(windFilter);
      windFilter.connect(masterGain);
      wind.start(now);
      track.nodes.push(wind, windFilter);

      const playBirdPhrase = (mCtx: AudioContext, mNow: number) => {
        const baseFreq = 2200 + Math.random() * 700;
        [0, 0.1, 0.22].forEach((offset) => {
          const osc = mCtx.createOscillator();
          const g = mCtx.createGain();
          osc.type = 'sine';
          osc.frequency.setValueAtTime(baseFreq, mNow + offset);
          osc.frequency.exponentialRampToValueAtTime(baseFreq * 1.25, mNow + offset + 0.05);
          osc.frequency.exponentialRampToValueAtTime(baseFreq * 0.9, mNow + offset + 0.09);
          g.gain.setValueAtTime(volume * 0.35, mNow + offset);
          g.gain.exponentialRampToValueAtTime(0.0001, mNow + offset + 0.1);
          osc.connect(g);
          g.connect(masterGain);
          osc.start(mNow + offset);
          osc.stop(mNow + offset + 0.11);
        });
      };

      // Play immediate bird song on start!
      playBirdPhrase(ctx, now + 0.05);

      const birdTimer = setInterval(() => {
        if (!track.active) return;
        const mCtx = getAudioContext();
        if (!mCtx || !track.gainNode) return;
        playBirdPhrase(mCtx, mCtx.currentTime);
      }, 2200);
      track.timers.push(birdTimer);
    return true;
  }

  if (id === 'underwater') {
      // Audible submerged ocean acoustics + bubbly water resonance
      const subOsc = ctx.createOscillator();
      subOsc.type = 'sine';
      subOsc.frequency.setValueAtTime(160, now); // Audible fundamental
      const subGain = ctx.createGain();
      subGain.gain.setValueAtTime(volume * 0.45, now);
      subOsc.connect(subGain);
      subGain.connect(masterGain);
      subOsc.start(now);

      const bufferSize = ctx.sampleRate * 2;
      const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
      const data = buffer.getChannelData(0);
      for (let i = 0; i < bufferSize; i++) {
        data[i] = (Math.random() * 2 - 1) * 0.6;
      }
      const noise = ctx.createBufferSource();
      noise.buffer = buffer;
      noise.loop = true;
      const filter = ctx.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.setValueAtTime(420, now);
      filter.Q.setValueAtTime(1.2, now);
      noise.connect(filter);
      filter.connect(masterGain);
      noise.start(now);
      track.nodes.push(subOsc, subGain, noise, filter);

      // Gentle aquatic bubbles
      const bubbleTimer = setInterval(() => {
        if (!track.active) return;
        const uCtx = getAudioContext();
        if (!uCtx || !track.gainNode) return;
        const uNow = uCtx.currentTime;
        const bOsc = uCtx.createOscillator();
        const bG = uCtx.createGain();
        bOsc.type = 'sine';
        const startF = 380 + Math.random() * 120;
        bOsc.frequency.setValueAtTime(startF, uNow);
        bOsc.frequency.exponentialRampToValueAtTime(startF * 1.5, uNow + 0.06);
        bG.gain.setValueAtTime(volume * 0.25, uNow);
        bG.gain.exponentialRampToValueAtTime(0.0001, uNow + 0.06);
        bOsc.connect(bG);
        bG.connect(masterGain);
        bOsc.start(uNow);
        bOsc.stop(uNow + 0.07);
      }, 550);
      track.timers.push(bubbleTimer);
    return true;
  }

  if (id === 'campfire') {
      // Night Pine Campfire with rich warmth and popping embers
      const fireBuffer = ctx.createBuffer(1, ctx.sampleRate * 3, ctx.sampleRate);
      const fireData = fireBuffer.getChannelData(0);
      let lastFire = 0;
      for (let i = 0; i < ctx.sampleRate * 3; i++) {
        const white = Math.random() * 2 - 1;
        fireData[i] = (lastFire + 0.035 * white) / 1.035;
        lastFire = fireData[i];
      }
      const fireSrc = ctx.createBufferSource();
      fireSrc.buffer = fireBuffer;
      fireSrc.loop = true;
      const fireFilter = ctx.createBiquadFilter();
      fireFilter.type = 'lowpass';
      fireFilter.frequency.setValueAtTime(460, now);
      const fireGain = ctx.createGain();
      fireGain.gain.setValueAtTime(volume * 0.7, now);
      fireSrc.connect(fireFilter);
      fireFilter.connect(fireGain);
      fireGain.connect(masterGain);
      fireSrc.start(now);
      track.nodes.push(fireSrc, fireFilter, fireGain);

      const crackleTimer = setInterval(() => {
        if (!track.active) return;
        const cCtx = getAudioContext();
        if (!cCtx || !track.gainNode) return;
        const cNow = cCtx.currentTime;
        if (Math.random() > 0.25) {
          const pop = cCtx.createOscillator();
          const g = cCtx.createGain();
          pop.type = 'triangle';
          pop.frequency.setValueAtTime(1200 + Math.random() * 1400, cNow);
          g.gain.setValueAtTime(volume * 0.45, cNow);
          g.gain.exponentialRampToValueAtTime(0.0001, cNow + 0.03);
          pop.connect(g);
          g.connect(masterGain);
          pop.start(cNow);
          pop.stop(cNow + 0.035);
        }
      }, 190);
      track.timers.push(crackleTimer);
    return true;
  }

  if (id === 'ocean') {
      const bufferSize = ctx.sampleRate * 4;
      const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
      const data = buffer.getChannelData(0);
      let b0 = 0, b1 = 0, b2 = 0;
      for (let i = 0; i < bufferSize; i++) {
        const white = Math.random() * 2 - 1;
        b0 = 0.99886 * b0 + white * 0.0555179;
        b1 = 0.99332 * b1 + white * 0.0750759;
        b2 = 0.96900 * b2 + white * 0.1538520;
        data[i] = (b0 + b1 + b2) * 0.35;
      }
      const noise = ctx.createBufferSource();
      noise.buffer = buffer;
      noise.loop = true;
      const filter = ctx.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.setValueAtTime(450, now);
      const lfo = ctx.createOscillator();
      lfo.type = 'sine';
      lfo.frequency.setValueAtTime(0.12, now);
      const lfoGain = ctx.createGain();
      lfoGain.gain.setValueAtTime(320, now);
      lfo.connect(lfoGain);
      lfoGain.connect(filter.frequency);
      noise.connect(filter);
      filter.connect(masterGain);
      noise.start();
      lfo.start();
      track.nodes.push(noise, filter, lfo, lfoGain);
    return true;
  }

  if (id === 'stream') {
      const bufferSize = ctx.sampleRate * 2;
      const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
      const data = buffer.getChannelData(0);
      for (let i = 0; i < bufferSize; i++) {
        data[i] = (Math.random() * 2 - 1) * 0.4;
      }
      const noise = ctx.createBufferSource();
      noise.buffer = buffer;
      noise.loop = true;
      const bp1 = ctx.createBiquadFilter();
      bp1.type = 'bandpass';
      bp1.frequency.setValueAtTime(750, now);
      const bp2 = ctx.createBiquadFilter();
      bp2.type = 'bandpass';
      bp2.frequency.setValueAtTime(1600, now);
      noise.connect(bp1);
      noise.connect(bp2);
      bp1.connect(masterGain);
      bp2.connect(masterGain);
      noise.start();
      track.nodes.push(noise, bp1, bp2);
    return true;
  }

  if (id === 'crickets') {
      const bufferSize = ctx.sampleRate * 2;
      const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
      const data = buffer.getChannelData(0);
      let last = 0;
      for (let i = 0; i < bufferSize; i++) {
        const white = Math.random() * 2 - 1;
        data[i] = (last + 0.015 * white) / 1.015;
        last = data[i];
      }
      const breeze = ctx.createBufferSource();
      breeze.buffer = buffer;
      breeze.loop = true;
      const breezeFilter = ctx.createBiquadFilter();
      breezeFilter.type = 'lowpass';
      breezeFilter.frequency.setValueAtTime(320, now);
      breeze.connect(breezeFilter);
      breezeFilter.connect(masterGain);
      breeze.start();
      track.nodes.push(breeze, breezeFilter);

      const cricketTimer = setInterval(() => {
        if (!track.active) return;
        const cCtx = getAudioContext();
        if (!cCtx || !track.gainNode) return;
        const cNow = cCtx.currentTime;
        [0, 0.04, 0.08].forEach((offset) => {
          const osc = cCtx.createOscillator();
          const g = cCtx.createGain();
          osc.type = 'sine';
          osc.frequency.setValueAtTime(4600 + Math.random() * 200, cNow + offset);
          g.gain.setValueAtTime(volume * 0.25, cNow + offset);
          g.gain.exponentialRampToValueAtTime(0.0001, cNow + offset + 0.025);
          osc.connect(g);
          g.connect(masterGain);
          osc.start(cNow + offset);
          osc.stop(cNow + offset + 0.03);
        });
      }, 1400);
      track.timers.push(cricketTimer);
    return true;
  }

  if (id === 'beach') {
      const bufferSize = ctx.sampleRate * 3;
      const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
      const data = buffer.getChannelData(0);
      for (let i = 0; i < bufferSize; i++) {
        data[i] = (Math.random() * 2 - 1) * 0.5;
      }
      const noise = ctx.createBufferSource();
      noise.buffer = buffer;
      noise.loop = true;
      const filter = ctx.createBiquadFilter();
      filter.type = 'bandpass';
      filter.frequency.setValueAtTime(450, now);
      filter.Q.setValueAtTime(0.7, now);
      noise.connect(filter);
      filter.connect(masterGain);
      noise.start(now);
      track.nodes.push(noise, filter);
    return true;
  }

  if (id === 'forest') {
      const bufferSize = ctx.sampleRate * 3;
      const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
      const data = buffer.getChannelData(0);
      let lastWind = 0;
      for (let i = 0; i < bufferSize; i++) {
        const white = Math.random() * 2 - 1;
        data[i] = (lastWind + 0.03 * white) / 1.03;
        lastWind = data[i];
      }
      const wind = ctx.createBufferSource();
      wind.buffer = buffer;
      wind.loop = true;
      const windFilter = ctx.createBiquadFilter();
      windFilter.type = 'lowpass';
      windFilter.frequency.setValueAtTime(420, now);
      wind.connect(windFilter);
      windFilter.connect(masterGain);
      wind.start(now);
      track.nodes.push(wind, windFilter);
    return true;
  }

  if (id === 'fireplace') {
      const fireBuffer = ctx.createBuffer(1, ctx.sampleRate * 3, ctx.sampleRate);
      const fireData = fireBuffer.getChannelData(0);
      let lastFire = 0;
      for (let i = 0; i < ctx.sampleRate * 3; i++) {
        const white = Math.random() * 2 - 1;
        fireData[i] = (lastFire + 0.025 * white) / 1.025;
        lastFire = fireData[i];
      }
      const fireSrc = ctx.createBufferSource();
      fireSrc.buffer = fireBuffer;
      fireSrc.loop = true;
      const fireFilter = ctx.createBiquadFilter();
      fireFilter.type = 'lowpass';
      fireFilter.frequency.setValueAtTime(220, now);
      fireSrc.connect(fireFilter);
      fireFilter.connect(masterGain);
      fireSrc.start(now);
      track.nodes.push(fireSrc, fireFilter);

      const crackleTimer = setInterval(() => {
        if (!track.active) return;
        const mCtx = getAudioContext();
        if (!mCtx || !track.gainNode) return;
        const mNow = mCtx.currentTime;
        if (Math.random() > 0.3) {
          const osc = mCtx.createOscillator();
          const g = mCtx.createGain();
          osc.type = 'triangle';
          osc.frequency.setValueAtTime(1400 + Math.random() * 1200, mNow);
          g.gain.setValueAtTime(volume * 0.4, mNow);
          g.gain.exponentialRampToValueAtTime(0.0001, mNow + 0.03);
          osc.connect(g);
          g.connect(masterGain);
          osc.start(mNow);
          osc.stop(mNow + 0.035);
        }
      }, 220);
      track.timers.push(crackleTimer);
    return true;
  }

  if (id === 'rain_roof') {
      // Crisp Rain Tapping on Rooftop: Rain Bed + Rhythmic Droplet Impacts
      const bufferSize = ctx.sampleRate * 2;
      const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
      const data = buffer.getChannelData(0);
      let last = 0;
      for (let i = 0; i < bufferSize; i++) {
        const white = Math.random() * 2 - 1;
        data[i] = (last + 0.04 * white) / 1.04;
        last = data[i];
      }
      const noise = ctx.createBufferSource();
      noise.buffer = buffer;
      noise.loop = true;

      const bp = ctx.createBiquadFilter();
      bp.type = 'bandpass';
      bp.frequency.setValueAtTime(1100, now);
      bp.Q.setValueAtTime(1.2, now);

      const rainBedGain = ctx.createGain();
      rainBedGain.gain.setValueAtTime(volume * 0.8, now);

      noise.connect(bp);
      bp.connect(rainBedGain);
      rainBedGain.connect(masterGain);
      noise.start(now);
      track.nodes.push(noise, bp, rainBedGain);

      // Droplet rooftop impacts
      const roofTimer = setInterval(() => {
        if (!track.active) return;
        const rCtx = getAudioContext();
        if (!rCtx || !track.gainNode) return;
        const rNow = rCtx.currentTime;
        const drop = rCtx.createOscillator();
        const dG = rCtx.createGain();
        drop.type = 'triangle';
        const dFreq = 750 + Math.random() * 950;
        drop.frequency.setValueAtTime(dFreq, rNow);
        drop.frequency.exponentialRampToValueAtTime(160, rNow + 0.03);
        dG.gain.setValueAtTime(volume * 0.35, rNow);
        dG.gain.exponentialRampToValueAtTime(0.0001, rNow + 0.035);
        drop.connect(dG);
        dG.connect(masterGain);
        drop.start(rNow);
        drop.stop(rNow + 0.04);
      }, 120);
      track.timers.push(roofTimer);
    return true;
  }

  if (id === 'attic_tin_roof') {
      // Attic Rain with Tin Roof Patter: Distinct, hollow raindrops on metal/tin eaves
      const bufferSize = ctx.sampleRate * 2;
      const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
      const data = buffer.getChannelData(0);
      let last = 0;
      for (let i = 0; i < bufferSize; i++) {
        const white = Math.random() * 2 - 1;
        data[i] = (last + 0.035 * white) / 1.035;
        last = data[i];
      }
      const noise = ctx.createBufferSource();
      noise.buffer = buffer;
      noise.loop = true;

      const bp = ctx.createBiquadFilter();
      bp.type = 'bandpass';
      bp.frequency.setValueAtTime(1400, now);
      bp.Q.setValueAtTime(1.1, now);

      const rainBedGain = ctx.createGain();
      rainBedGain.gain.setValueAtTime(volume * 0.55, now);

      noise.connect(bp);
      bp.connect(rainBedGain);
      rainBedGain.connect(masterGain);
      noise.start(now);
      track.nodes.push(noise, bp, rainBedGain);

      // Hollow, metallic tin roof droplet impacts
      const tinTimer = setInterval(() => {
        if (!track.active) return;
        const tCtx = getAudioContext();
        if (!tCtx || !track.gainNode) return;
        const tNow = tCtx.currentTime;

        // Distinct metallic ping (1800Hz - 2600Hz)
        const ping = tCtx.createOscillator();
        const pingGain = tCtx.createGain();
        ping.type = 'triangle';
        const pFreq = 1800 + Math.random() * 800;
        ping.frequency.setValueAtTime(pFreq, tNow);
        ping.frequency.exponentialRampToValueAtTime(320, tNow + 0.035);
        pingGain.gain.setValueAtTime(volume * 0.45, tNow);
        pingGain.gain.exponentialRampToValueAtTime(0.0001, tNow + 0.04);
        ping.connect(pingGain);
        pingGain.connect(masterGain);
        ping.start(tNow);
        ping.stop(tNow + 0.045);

        // Hollow metal body resonance (240Hz)
        const thud = tCtx.createOscillator();
        const thudGain = tCtx.createGain();
        thud.type = 'sine';
        thud.frequency.setValueAtTime(240, tNow);
        thud.frequency.exponentialRampToValueAtTime(90, tNow + 0.05);
        thudGain.gain.setValueAtTime(volume * 0.3, tNow);
        thudGain.gain.exponentialRampToValueAtTime(0.0001, tNow + 0.055);
        thud.connect(thudGain);
        thudGain.connect(masterGain);
        thud.start(tNow);
        thud.stop(tNow + 0.06);
      }, 95);
      track.timers.push(tinTimer);
    return true;
  }

  if (id === 'greenhouse_misting') {
      // Greenhouse Canopy & Fern Misting: High-humidity room resonance & slow water drops
      const bufferSize = ctx.sampleRate * 2;
      const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
      const data = buffer.getChannelData(0);
      let last = 0;
      for (let i = 0; i < bufferSize; i++) {
        const white = Math.random() * 2 - 1;
        data[i] = (last + 0.05 * white) / 1.05;
        last = data[i];
      }
      const mistNoise = ctx.createBufferSource();
      mistNoise.buffer = buffer;
      mistNoise.loop = true;

      // Ultra-fine high-frequency micro-mist spray
      const mistFilter = ctx.createBiquadFilter();
      mistFilter.type = 'highpass';
      mistFilter.frequency.setValueAtTime(5400, now);

      const mistGain = ctx.createGain();
      mistGain.gain.setValueAtTime(volume * 0.35, now);

      // Gentle cyclical misting pulse (swell every 5s)
      const mistLFO = ctx.createOscillator();
      const mistDepth = ctx.createGain();
      mistLFO.type = 'sine';
      mistLFO.frequency.setValueAtTime(0.2, now);
      mistDepth.gain.setValueAtTime(volume * 0.12, now);
      mistLFO.connect(mistDepth);
      mistDepth.connect(mistGain.gain);
      mistLFO.start(now);

      mistNoise.connect(mistFilter);
      mistFilter.connect(mistGain);
      mistGain.connect(masterGain);
      mistNoise.start(now);
      track.nodes.push(mistNoise, mistFilter, mistGain, mistLFO, mistDepth);

      // Slow water droplet impacts on broad tropical leaves
      const leafTimer = setInterval(() => {
        if (!track.active) return;
        const lCtx = getAudioContext();
        if (!lCtx || !track.gainNode) return;
        const lNow = lCtx.currentTime;

        // Soft organic drop
        const plop = lCtx.createOscillator();
        const plopGain = lCtx.createGain();
        plop.type = 'sine';
        const pFreq = 340 + Math.random() * 120;
        plop.frequency.setValueAtTime(pFreq, lNow);
        plop.frequency.exponentialRampToValueAtTime(110, lNow + 0.06);
        plopGain.gain.setValueAtTime(volume * 0.4, lNow);
        plopGain.gain.exponentialRampToValueAtTime(0.0001, lNow + 0.07);
        plop.connect(plopGain);
        plopGain.connect(masterGain);
        plop.start(lNow);
        plop.stop(lNow + 0.08);
      }, 750);
      track.timers.push(leafTimer);
    return true;
  }

  return false;
}
