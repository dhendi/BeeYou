import { getMasterLimiter, getProceduralLoudnessMultiplier } from './loudnessCalibration';
import { SoundscapeId } from '../../types';
import { getAudioContext } from './context';
import { ActiveSoundTrack } from './procedural/types';
import { playProceduralNoise } from './procedural/proceduralNoise';
import { playProceduralNature } from './procedural/proceduralNature';
import { playProceduralAtmosphere } from './procedural/proceduralAtmosphere';
import { playProceduralSoothing } from './procedural/proceduralSoothing';

export * from './procedural/types';

export function startProceduralTrack(id: SoundscapeId, volume: number, track: ActiveSoundTrack): void {
  try {
    const ctx = getAudioContext();
    if (!ctx) return;
    if (ctx.state === 'suspended') {
      ctx.resume().catch(() => {});
    }

    const now = ctx.currentTime;
    let masterGain = track.gainNode;
    const mult = getProceduralLoudnessMultiplier(id);
    if (!masterGain) {
      masterGain = ctx.createGain();
      const limiter = getMasterLimiter(ctx);
      masterGain.connect(limiter);
      track.gainNode = masterGain;
      track.nodes.push(masterGain);
      const targetVol = Math.max(0.0001, volume * mult);
      masterGain.gain.setValueAtTime(targetVol, ctx.currentTime);
    }
    track.active = true;

    if (playProceduralNoise(id, ctx, masterGain, volume, track, now)) return;
    if (playProceduralNature(id, ctx, masterGain, volume, track, now)) return;
    if (playProceduralAtmosphere(id, ctx, masterGain, volume, track, now)) return;
    if (playProceduralSoothing(id, ctx, masterGain, volume, track, now)) return;
  } catch (e) {
    console.error('Error starting procedural track:', e);
  }
}
