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
    if (!masterGain) {
      masterGain = ctx.createGain();
      masterGain.connect(ctx.destination);
      track.gainNode = masterGain;
      track.nodes.push(masterGain);
    }
    const targetVol = Math.max(0.0001, volume);
    masterGain.gain.value = targetVol;
    track.active = true;

    if (playProceduralNoise(id, ctx, masterGain, volume, track, now)) return;
    if (playProceduralNature(id, ctx, masterGain, volume, track, now)) return;
    if (playProceduralAtmosphere(id, ctx, masterGain, volume, track, now)) return;
    if (playProceduralSoothing(id, ctx, masterGain, volume, track, now)) return;
  } catch (e) {
    console.error('Error starting procedural track:', e);
  }
}
