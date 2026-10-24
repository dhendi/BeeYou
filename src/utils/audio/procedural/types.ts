import { SoundscapeId } from '../../../types';

export interface ActiveSoundTrack {
  id: SoundscapeId;
  audioElement: HTMLAudioElement | null;
  sourceNode?: AudioBufferSourceNode | null;
  gainNode: GainNode | null;
  nodes: AudioNode[];
  timers: any[];
  fadeTimer: any;
  volume: number;
  active?: boolean;
}
