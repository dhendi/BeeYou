import { SoundscapeId } from '../../../types';
import { getAudioContext } from '../context';
import { ActiveSoundTrack } from './types';

export function playProceduralAtmosphere(
  id: SoundscapeId,
  ctx: AudioContext,
  masterGain: GainNode,
  volume: number,
  track: ActiveSoundTrack,
  now: number
): boolean {
  if (id === 'cafe') {
      // Cozy Raindrop Cafe
      const bufferSize = ctx.sampleRate * 3;
      const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
      const data = buffer.getChannelData(0);
      let last = 0;
      for (let i = 0; i < bufferSize; i++) {
        const white = Math.random() * 2 - 1;
        data[i] = (last + 0.02 * white) / 1.02;
        last = data[i];
      }
      const room = ctx.createBufferSource();
      room.buffer = buffer;
      room.loop = true;
      const filter = ctx.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.setValueAtTime(300, now);
      room.connect(filter);
      filter.connect(masterGain);
      room.start(now);
      track.nodes.push(room, filter);
    return true;
  }

  if (id === 'library') {
      // Sanctuary Quiet Library
      const bufferSize = ctx.sampleRate * 2;
      const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
      const data = buffer.getChannelData(0);
      for (let i = 0; i < bufferSize; i++) {
        data[i] = (Math.random() * 2 - 1) * 0.15;
      }
      const room = ctx.createBufferSource();
      room.buffer = buffer;
      room.loop = true;
      const filter = ctx.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.setValueAtTime(600, now);
      room.connect(filter);
      filter.connect(masterGain);
      room.start(now);
      track.nodes.push(room, filter);
    return true;
  }

  if (id === 'train_chug') {
      let beat = 0;
      const trainTimer = setInterval(() => {
        if (!track.active) return;
        const tCtx = getAudioContext();
        if (!tCtx || !track.gainNode) return;
        const tNow = tCtx.currentTime;

        const bufferSize = Math.floor(tCtx.sampleRate * 0.12);
        const buffer = tCtx.createBuffer(1, bufferSize, tCtx.sampleRate);
        const data = buffer.getChannelData(0);
        for (let i = 0; i < bufferSize; i++) {
          data[i] = (Math.random() * 2 - 1) * (1 - i / bufferSize);
        }
        const chugSource = tCtx.createBufferSource();
        chugSource.buffer = buffer;

        const chugFilter = tCtx.createBiquadFilter();
        chugFilter.type = 'bandpass';
        chugFilter.frequency.setValueAtTime(beat % 2 === 0 ? 550 : 420, tNow);
        chugFilter.Q.setValueAtTime(2.0, tNow);

        const chugGain = tCtx.createGain();
        const chugVol = beat % 2 === 0 ? volume * 0.55 : volume * 0.35;
        chugGain.gain.setValueAtTime(chugVol, tNow);
        chugGain.gain.exponentialRampToValueAtTime(0.0001, tNow + 0.11);

        chugSource.connect(chugFilter);
        chugFilter.connect(chugGain);
        chugGain.connect(masterGain);

        chugSource.start(tNow);
        chugSource.stop(tNow + 0.12);

        if (beat % 2 === 0) {
          const rumble = tCtx.createOscillator();
          const rGain = tCtx.createGain();
          rumble.type = 'triangle';
          rumble.frequency.setValueAtTime(65, tNow);
          rGain.gain.setValueAtTime(volume * 0.25, tNow);
          rGain.gain.exponentialRampToValueAtTime(0.0001, tNow + 0.09);
          rumble.connect(rGain);
          rGain.connect(masterGain);
          rumble.start(tNow);
          rumble.stop(tNow + 0.1);
        }

        beat = (beat + 1) % 4;
      }, 260);
      track.timers.push(trainTimer);
    return true;
  }

  if (id === 'train_tracks') {
      const humBuffer = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate);
      const humData = humBuffer.getChannelData(0);
      let lastHum = 0;
      for (let i = 0; i < ctx.sampleRate * 2; i++) {
        const white = Math.random() * 2 - 1;
        humData[i] = (lastHum + 0.02 * white) / 1.02;
        lastHum = humData[i];
      }
      const humSrc = ctx.createBufferSource();
      humSrc.buffer = humBuffer;
      humSrc.loop = true;
      const humFilter = ctx.createBiquadFilter();
      humFilter.type = 'lowpass';
      humFilter.frequency.setValueAtTime(140, now);
      humSrc.connect(humFilter);
      humFilter.connect(masterGain);
      humSrc.start(now);
      track.nodes.push(humSrc, humFilter);

      const railTimer = setInterval(() => {
        if (!track.active) return;
        const rCtx = getAudioContext();
        if (!rCtx || !track.gainNode) return;
        const rNow = rCtx.currentTime;

        [0, 0.11].forEach((offset, idx) => {
          const osc = rCtx.createOscillator();
          const g = rCtx.createGain();
          const filter = rCtx.createBiquadFilter();
          osc.type = 'triangle';
          osc.frequency.setValueAtTime(idx === 0 ? 520 : 410, rNow + offset);
          osc.frequency.exponentialRampToValueAtTime(110, rNow + offset + 0.05);

          filter.type = 'bandpass';
          filter.frequency.setValueAtTime(950, rNow + offset);
          filter.Q.setValueAtTime(3.0, rNow + offset);

          g.gain.setValueAtTime(volume * (idx === 0 ? 0.45 : 0.35), rNow + offset);
          g.gain.exponentialRampToValueAtTime(0.0001, rNow + offset + 0.06);

          osc.connect(filter);
          filter.connect(g);
          g.connect(masterGain);

          osc.start(rNow + offset);
          osc.stop(rNow + offset + 0.07);
        });
      }, 540);
      track.timers.push(railTimer);
    return true;
  }

  if (id === 'driving') {
      const osc1 = ctx.createOscillator();
      const osc2 = ctx.createOscillator();
      const oscGain = ctx.createGain();
      const engineFilter = ctx.createBiquadFilter();

      osc1.type = 'triangle';
      osc1.frequency.setValueAtTime(46, now);
      osc2.type = 'sine';
      osc2.frequency.setValueAtTime(92, now);

      engineFilter.type = 'lowpass';
      engineFilter.frequency.setValueAtTime(110, now);

      oscGain.gain.setValueAtTime(volume * 0.45, now);
      osc1.connect(engineFilter);
      osc2.connect(engineFilter);
      engineFilter.connect(oscGain);
      oscGain.connect(masterGain);

      osc1.start(now);
      osc2.start(now);
      track.nodes.push(osc1, osc2, engineFilter, oscGain);

      const bufferSize = ctx.sampleRate * 2;
      const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
      const data = buffer.getChannelData(0);
      let lastRoad = 0;
      for (let i = 0; i < bufferSize; i++) {
        const white = Math.random() * 2 - 1;
        data[i] = (lastRoad + 0.04 * white) / 1.04;
        lastRoad = data[i];
      }
      const roadNoise = ctx.createBufferSource();
      roadNoise.buffer = buffer;
      roadNoise.loop = true;

      const roadFilter = ctx.createBiquadFilter();
      roadFilter.type = 'bandpass';
      roadFilter.frequency.setValueAtTime(260, now);
      roadFilter.Q.setValueAtTime(0.8, now);

      roadNoise.connect(roadFilter);
      roadFilter.connect(masterGain);
      roadNoise.start(now);
      track.nodes.push(roadNoise, roadFilter);
    return true;
  }

  if (id === 'city') {
      const bufferSize = ctx.sampleRate * 3;
      const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
      const data = buffer.getChannelData(0);
      let lastCity = 0;
      for (let i = 0; i < bufferSize; i++) {
        const white = Math.random() * 2 - 1;
        data[i] = (lastCity + 0.02 * white) / 1.02;
        lastCity = data[i];
      }
      const cityNoise = ctx.createBufferSource();
      cityNoise.buffer = buffer;
      cityNoise.loop = true;

      const cityFilter = ctx.createBiquadFilter();
      cityFilter.type = 'lowpass';
      cityFilter.frequency.setValueAtTime(220, now);

      cityNoise.connect(cityFilter);
      cityFilter.connect(masterGain);
      cityNoise.start(now);
      track.nodes.push(cityNoise, cityFilter);
    return true;
  }

  if (id === 'night_time') {
      const chord = [174.61, 261.63, 440.0];
      chord.forEach((freq, idx) => {
        const osc = ctx.createOscillator();
        const g = ctx.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(freq + (idx === 1 ? 0.3 : -0.2), now);
        g.gain.setValueAtTime(volume * 0.28, now);
        osc.connect(g);
        g.connect(masterGain);
        osc.start(now);
        track.nodes.push(osc, g);
      });
    return true;
  }

  if (id === 'medieval_tavern') {
      const dronePitches = [73.42, 110.00, 146.83];
      dronePitches.forEach((dPitch, dIdx) => {
        const dOsc = ctx.createOscillator();
        const dGain = ctx.createGain();
        const dFilter = ctx.createBiquadFilter();
        dOsc.type = dIdx === 0 ? 'sawtooth' : 'triangle';
        dOsc.frequency.setValueAtTime(dPitch, now);
        dFilter.type = 'lowpass';
        dFilter.frequency.setValueAtTime(360, now);
        dGain.gain.setValueAtTime(volume * 0.18, now);
        dOsc.connect(dFilter);
        dFilter.connect(dGain);
        dGain.connect(masterGain);
        dOsc.start(now);
        track.nodes.push(dOsc, dFilter, dGain);
      });
    return true;
  }

  if (id === 'night_train_sleeper') {
      // Night Train Sleeper Berth with Rain on Glass
      // Rhythmic rail click-clack + gentle water drops trickling on train window
      const engine = ctx.createOscillator();
      const engineGain = ctx.createGain();
      engine.type = 'sawtooth';
      engine.frequency.setValueAtTime(42, now); // Low cabin engine drone
      const engineFilter = ctx.createBiquadFilter();
      engineFilter.type = 'lowpass';
      engineFilter.frequency.setValueAtTime(120, now);
      engineGain.gain.setValueAtTime(volume * 0.25, now);
      engine.connect(engineFilter);
      engineFilter.connect(engineGain);
      engineGain.connect(masterGain);
      engine.start(now);
      track.nodes.push(engine, engineFilter, engineGain);

      // Rain trickling on glass window bed
      const bufferSize = ctx.sampleRate * 2;
      const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
      const data = buffer.getChannelData(0);
      let last = 0;
      for (let i = 0; i < bufferSize; i++) {
        const white = Math.random() * 2 - 1;
        data[i] = (last + 0.04 * white) / 1.04;
        last = data[i];
      }
      const rainNoise = ctx.createBufferSource();
      rainNoise.buffer = buffer;
      rainNoise.loop = true;
      const rainFilter = ctx.createBiquadFilter();
      rainFilter.type = 'bandpass';
      rainFilter.frequency.setValueAtTime(3200, now);
      const rainGain = ctx.createGain();
      rainGain.gain.setValueAtTime(volume * 0.35, now);
      rainNoise.connect(rainFilter);
      rainFilter.connect(rainGain);
      rainGain.connect(masterGain);
      rainNoise.start(now);
      track.nodes.push(rainNoise, rainFilter, rainGain);

      // Hypnotic rail sleeper "click-clack" rhythm (every 1100ms)
      const playRailJoint = (rCtx: AudioContext, rNow: number) => {
        // Joint 1: "Click"
        const click1 = rCtx.createOscillator();
        const cGain1 = rCtx.createGain();
        click1.type = 'triangle';
        click1.frequency.setValueAtTime(140, rNow);
        click1.frequency.exponentialRampToValueAtTime(50, rNow + 0.06);
        cGain1.gain.setValueAtTime(volume * 0.6, rNow);
        cGain1.gain.exponentialRampToValueAtTime(0.0001, rNow + 0.07);
        click1.connect(cGain1);
        cGain1.connect(masterGain);
        click1.start(rNow);
        click1.stop(rNow + 0.08);

        // Joint 2: "Clack" (120ms later)
        const clackTime = rNow + 0.12;
        const click2 = rCtx.createOscillator();
        const cGain2 = rCtx.createGain();
        click2.type = 'triangle';
        click2.frequency.setValueAtTime(120, clackTime);
        click2.frequency.exponentialRampToValueAtTime(45, clackTime + 0.06);
        cGain2.gain.setValueAtTime(volume * 0.5, clackTime);
        cGain2.gain.exponentialRampToValueAtTime(0.0001, clackTime + 0.07);
        click2.connect(cGain2);
        cGain2.connect(masterGain);
        click2.start(clackTime);
        click2.stop(clackTime + 0.08);
      };

      playRailJoint(ctx, now + 0.1);

      const railTimer = setInterval(() => {
        if (!track.active) return;
        const rCtx = getAudioContext();
        if (!rCtx || !track.gainNode) return;
        playRailJoint(rCtx, rCtx.currentTime);
      }, 1100);
      track.timers.push(railTimer);
    return true;
  }

  return false;
}
