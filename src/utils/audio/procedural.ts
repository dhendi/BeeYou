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

    const now = ctx.currentTime;
    const masterGain = ctx.createGain();
    const targetVol = Math.max(0.0001, volume);
    masterGain.gain.setValueAtTime(targetVol * 0.3, now);
    masterGain.gain.linearRampToValueAtTime(targetVol, now + 0.08);
    masterGain.connect(ctx.destination);

    track.gainNode = masterGain;
    track.nodes.push(masterGain);
    track.active = true;

    if (playProceduralNoise(id, ctx, masterGain, volume, track, now)) return;
    if (playProceduralNature(id, ctx, masterGain, volume, track, now)) return;
    if (playProceduralAtmosphere(id, ctx, masterGain, volume, track, now)) return;
    if (playProceduralSoothing(id, ctx, masterGain, volume, track, now)) return;
  } catch (e) {
    console.error('Error starting procedural track:', e);
  }
}
