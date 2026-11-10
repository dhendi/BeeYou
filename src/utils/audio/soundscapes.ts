import { SoundscapeId } from '../../types';
import { getAudioContext, unlockAudioHardwareNode, enableSilentModePlayback } from './context';
import { SOUNDSCAPE_AUDIO_FILES, SOUNDSCAPES_CATALOG } from './catalog';
import { ActiveSoundTrack, startProceduralTrack } from './procedural';
import { updateBackgroundAudioKeeper, registerSoundscapeControlCallbacks } from './background';
import { 
  getSoundscapeLoudnessMultiplier, 
  getProceduralLoudnessMultiplier, 
  getMasterLimiter 
} from './loudnessCalibration';

const activeSoundTracks: Map<SoundscapeId, ActiveSoundTrack> = new Map();
const soundscapeChangeListeners: Set<(ids: SoundscapeId[]) => void> = new Set();

// Register lock-screen / notification controls to stop or resume soundscapes
registerSoundscapeControlCallbacks(
  () => {
    stopSoundscape();
  },
  () => {
    const ctx = getAudioContext();
    if (ctx && ctx.state === 'suspended') {
      ctx.resume().catch(() => {});
    }
    activeSoundTracks.forEach((track) => {
      if (track.audioElement && track.audioElement.paused) {
        track.audioElement.play().catch(() => {});
      }
    });
  }
);

function normalizeSoundscapeVolume(vol: number): number {
  if (vol <= 0.0001) return 0;
  return Math.max(0.0, Math.min(1.0, vol));
}

function notifySoundscapeChange(): void {
  const activeIds = Array.from(activeSoundTracks.keys());
  const activeNames = activeIds.map((id) => {
    const found = SOUNDSCAPES_CATALOG.find((s) => s.id === id);
    return found ? found.name : id;
  });
  updateBackgroundAudioKeeper(activeIds.length, activeNames);

  soundscapeChangeListeners.forEach((l) => {
    try {
      l(activeIds);
    } catch (e) {
      console.error(e);
    }
  });
}

export function subscribeToSoundscapes(listener: (ids: SoundscapeId[]) => void) {
  soundscapeChangeListeners.add(listener);
  listener(Array.from(activeSoundTracks.keys()));
  return () => {
    soundscapeChangeListeners.delete(listener);
  };
}

export function subscribeToSoundscape(listener: (id: SoundscapeId | null) => void) {
  const legacyWrapper = (activeIds: SoundscapeId[]) => {
    listener(activeIds.length > 0 ? activeIds[0] : null);
  };
  soundscapeChangeListeners.add(legacyWrapper);
  listener(getActiveSoundscape());
  return () => {
    soundscapeChangeListeners.delete(legacyWrapper);
  };
}

export function getActiveSoundscape(): SoundscapeId | null {
  const keys = Array.from(activeSoundTracks.keys());
  return keys.length > 0 ? keys[0] : null;
}

export function getActiveSoundscapes(): SoundscapeId[] {
  return Array.from(activeSoundTracks.keys());
}

export function isSoundscapeActive(id: SoundscapeId): boolean {
  return activeSoundTracks.has(id);
}

const SOUNDSCAPE_VOLUME_STORAGE_KEY = 'beeyou_soundscape_volumes';
const SOUNDSCAPE_MASTER_VOLUME_STORAGE_KEY = 'beeyou_soundscape_master_volume';

let masterSoundscapeVolume: number = (() => {
  if (typeof window === 'undefined') return 1.0;
  try {
    const raw = localStorage.getItem(SOUNDSCAPE_MASTER_VOLUME_STORAGE_KEY);
    if (raw !== null) {
      const val = parseFloat(raw);
      if (!isNaN(val)) return Math.max(0.0, Math.min(1.0, val));
    }
  } catch {}
  return 1.0;
})();

let isSoundscapesPaused = false;
const soundscapePlaybackListeners: Set<(isPaused: boolean, masterVol: number) => void> = new Set();

function notifyPlaybackStateChange(): void {
  soundscapePlaybackListeners.forEach((l) => {
    try {
      l(isSoundscapesPaused, masterSoundscapeVolume);
    } catch {}
  });
}

export function subscribeToSoundscapePlayback(listener: (isPaused: boolean, masterVol: number) => void) {
  soundscapePlaybackListeners.add(listener);
  listener(isSoundscapesPaused, masterSoundscapeVolume);
  return () => {
    soundscapePlaybackListeners.delete(listener);
  };
}

export function getMasterSoundscapeVolume(): number {
  return masterSoundscapeVolume;
}

export function setMasterSoundscapeVolume(vol: number): void {
  const clamped = Math.max(0.0, Math.min(1.0, vol));
  masterSoundscapeVolume = clamped;
  try {
    localStorage.setItem(SOUNDSCAPE_MASTER_VOLUME_STORAGE_KEY, String(clamped));
  } catch {}
  applyEffectiveVolumes();
  notifyPlaybackStateChange();
}

export function isSoundscapesPausedState(): boolean {
  return isSoundscapesPaused;
}

export function pauseSoundscapes(): void {
  if (isSoundscapesPaused) return;
  isSoundscapesPaused = true;
  applyEffectiveVolumes();
  notifyPlaybackStateChange();
}

export function resumeSoundscapes(): void {
  if (!isSoundscapesPaused) return;
  isSoundscapesPaused = false;
  const ctx = getAudioContext();
  if (ctx && ctx.state === 'suspended') {
    ctx.resume().catch(() => {});
  }
  applyEffectiveVolumes();
  notifyPlaybackStateChange();
}

export function togglePauseSoundscapes(): boolean {
  if (isSoundscapesPaused) {
    resumeSoundscapes();
    return false;
  } else {
    pauseSoundscapes();
    return true;
  }
}

/**
 * Recalculates and smoothly applies target gain to all active tracks based on track volume,
 * sound-specific loudness multiplier, master volume slider, and pause state.
 */
function applyEffectiveVolumes(): void {
  const ctx = getAudioContext();
  const now = ctx ? ctx.currentTime : 0;
  const factor = isSoundscapesPaused ? 0.0 : masterSoundscapeVolume;

  activeSoundTracks.forEach((track, soundId) => {
    const mult = getSoundscapeLoudnessMultiplier(soundId);
    const targetGain = track.volume * mult * factor;

    if (track.gainNode && ctx) {
      try {
        track.gainNode.gain.cancelScheduledValues(now);
        track.gainNode.gain.setValueAtTime(track.gainNode.gain.value, now);
        track.gainNode.gain.linearRampToValueAtTime(targetGain, now + 0.05);
      } catch (e) {}
    }

    if (track.audioElement) {
      try {
        if (isSoundscapesPaused) {
          track.audioElement.pause();
        } else {
          if (track.audioElement.paused) {
            track.audioElement.play().catch(() => {});
          }
          track.audioElement.volume = track.gainNode
            ? 1.0
            : Math.max(0.01, Math.min(1.0, track.volume * mult * masterSoundscapeVolume));
        }
      } catch (e) {}
    }
  });
}

export function getSavedSoundscapeVolume(id?: SoundscapeId | null): number {
  if (typeof window === 'undefined') return 0.65;
  try {
    const raw = localStorage.getItem(SOUNDSCAPE_VOLUME_STORAGE_KEY);
    if (!raw) return 0.65;
    const map = JSON.parse(raw);
    let val: number | undefined;
    if (id && typeof map[id] === 'number') {
      val = map[id];
    } else if (typeof map.global === 'number') {
      val = map.global;
    }
    if (typeof val === 'number') {
      // Migrate legacy low volumes (e.g. 0.06 or 0.24) to a clearly audible floor of 0.65
      return val < 0.35 ? 0.65 : Math.max(0.05, Math.min(1.0, val));
    }
  } catch (e) {}
  return 0.65;
}

export function saveSoundscapeVolume(vol: number, id?: SoundscapeId | null): void {
  if (typeof window === 'undefined') return;
  try {
    const raw = localStorage.getItem(SOUNDSCAPE_VOLUME_STORAGE_KEY);
    const map = raw ? JSON.parse(raw) : {};
    map.global = vol;
    if (id) {
      map[id] = vol;
    }
    localStorage.setItem(SOUNDSCAPE_VOLUME_STORAGE_KEY, JSON.stringify(map));
  } catch (e) {}
}

export function setSoundscapeVolume(vol: number, soundId?: SoundscapeId | null): void {
  try {
    const clamped = Math.max(0.0, Math.min(1.0, vol));
    saveSoundscapeVolume(clamped, soundId);

    if (soundId) {
      const track = activeSoundTracks.get(soundId);
      if (track) {
        track.volume = clamped;
        const mult = getSoundscapeLoudnessMultiplier(soundId);
        const factor = isSoundscapesPaused ? 0.0 : masterSoundscapeVolume;
        const targetGain = clamped * mult * factor;

        if (track.gainNode) {
          const ctx = getAudioContext();
          if (ctx) {
            const now = ctx.currentTime;
            track.gainNode.gain.cancelScheduledValues(now);
            track.gainNode.gain.setValueAtTime(track.gainNode.gain.value, now);
            track.gainNode.gain.linearRampToValueAtTime(targetGain, now + 0.03);
          }
        }
        if (track.audioElement) {
          try {
            if (isSoundscapesPaused) {
              track.audioElement.pause();
            } else {
              track.audioElement.volume = Math.max(0.01, Math.min(1.0, clamped * mult * masterSoundscapeVolume));
              if (track.audioElement.paused) {
                track.audioElement.play().catch(() => {});
              }
            }
          } catch (e) {}
        }
      }
    } else {
      activeSoundTracks.forEach((_, id) => {
        setSoundscapeVolume(clamped, id);
      });
    }
  } catch (e) {}
}

// In-memory cache for decoded AudioBuffers to guarantee zero-latency gapless looping
const audioBufferCache: Map<string, AudioBuffer> = new Map();
const pendingBufferLoads: Map<string, Promise<AudioBuffer | null>> = new Map();

/**
 * Universal cross-browser audio decoder with fallback for older WebKit / Safari callback API
 * and safety slicing to prevent detached buffer corruption.
 */
function decodeAudioDataSafe(ctx: AudioContext, arrayBuffer: ArrayBuffer): Promise<AudioBuffer> {
  return new Promise((resolve, reject) => {
    try {
      // In WebKit decodeAudioData can detach the ArrayBuffer. Slice to keep original intact.
      const bufferCopy = arrayBuffer.slice(0);
      let promiseResolved = false;

      const onSuccess = (decoded: AudioBuffer) => {
        if (!promiseResolved) {
          promiseResolved = true;
          resolve(decoded);
        }
      };

      const onError = (err: any) => {
        if (!promiseResolved) {
          promiseResolved = true;
          reject(err);
        }
      };

      const p = ctx.decodeAudioData(bufferCopy, onSuccess, onError);
      if (p && typeof (p as any).then === 'function') {
        (p as any).then(onSuccess).catch(onError);
      }
    } catch (e) {
      reject(e);
    }
  });
}

export async function getOrLoadAudioBuffer(url: string, ctx: AudioContext): Promise<AudioBuffer | null> {
  if (audioBufferCache.has(url)) {
    return audioBufferCache.get(url)!;
  }
  if (pendingBufferLoads.has(url)) {
    return pendingBufferLoads.get(url)!;
  }
  const loadPromise = (async () => {
    try {
      const res = await fetch(url);
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const arrayBuffer = await res.arrayBuffer();
      const decoded = await decodeAudioDataSafe(ctx, arrayBuffer);
      audioBufferCache.set(url, decoded);
      return decoded;
    } catch (err) {
      console.warn(`[BeeYou Audio] Failed to load/decode audio buffer from ${url}:`, err);
      return null;
    } finally {
      pendingBufferLoads.delete(url);
    }
  })();
  pendingBufferLoads.set(url, loadPromise);
  return loadPromise;
}

export function preloadSoundscapes(ids?: SoundscapeId[]): void {
  if (typeof window === 'undefined') return;
  try {
    const ctx = getAudioContext();
    // Only preload if AudioContext is active and running to prevent swamping Safari decoder on cold start
    if (!ctx || ctx.state === 'suspended') return;
    const targetIds = ids || (['rain', 'ocean', 'stream'] as SoundscapeId[]);
    targetIds.forEach((id) => {
      const file = SOUNDSCAPE_AUDIO_FILES[id];
      if (file && !audioBufferCache.has(file)) {
        getOrLoadAudioBuffer(file, ctx).catch(() => {});
      }
    });
  } catch (e) {}
}

function cleanupTrack(track: ActiveSoundTrack): void {
  track.active = false;
  if (track.fadeTimer) {
    clearInterval(track.fadeTimer);
    track.fadeTimer = null;
  }
  track.timers.forEach((t) => clearInterval(t));
  track.timers = [];

  const ctx = getAudioContext();
  if (track.gainNode && ctx) {
    const now = ctx.currentTime;
    try {
      track.gainNode.gain.cancelScheduledValues(now);
      track.gainNode.gain.setValueAtTime(track.gainNode.gain.value, now);
      track.gainNode.gain.linearRampToValueAtTime(0.0001, now + 0.12);
    } catch (e) {}
    
    const nodesToClean = [...track.nodes];
    const sourceToStop = track.sourceNode;
    track.sourceNode = null;

    setTimeout(() => {
      if (sourceToStop) {
        try { sourceToStop.stop(); } catch (e) {}
      }
      nodesToClean.forEach((n) => {
        try {
          (n as any).stop?.();
          n.disconnect();
        } catch (e) {}
      });
    }, 150);
  } else {
    if (track.sourceNode) {
      try { track.sourceNode.stop(); } catch (e) {}
      track.sourceNode = null;
    }
    track.nodes.forEach((n) => {
      try {
        (n as any).stop?.();
        n.disconnect();
      } catch (e) {}
    });
  }

  if (track.audioElement) {
    const audioToStop = track.audioElement;
    track.audioElement = null;
    try {
      audioToStop.pause();
      audioToStop.currentTime = 0;
    } catch (e) {}
  }
}

export function stopSoundscape(id?: SoundscapeId | null): void {
  try {
    if (id) {
      const track = activeSoundTracks.get(id);
      if (track) {
        cleanupTrack(track);
        activeSoundTracks.delete(id);
        notifySoundscapeChange();
        if (activeSoundTracks.size === 0) {
          isSoundscapesPaused = false;
          notifyPlaybackStateChange();
          if (currentSleepTimerState.minutes !== null) {
            setSoundscapeSleepTimer(null);
          }
        }
      }
    } else {
      activeSoundTracks.forEach((track) => cleanupTrack(track));
      activeSoundTracks.clear();
      isSoundscapesPaused = false;
      notifyPlaybackStateChange();
      notifySoundscapeChange();
      if (currentSleepTimerState.minutes !== null) {
        setSoundscapeSleepTimer(null);
      }
    }
  } catch (e) {
    console.error('Error stopping soundscape:', e);
  }
}

// ── UNIFIED SLEEP TIMER WITH GENTLE SENSORY FADE-OUT ──

export interface SoundscapeSleepTimerState {
  minutes: number | null;
  secondsLeft: number | null;
  endsAt: number | null;
  isFading: boolean;
}

let currentSleepTimerState: SoundscapeSleepTimerState = {
  minutes: null,
  secondsLeft: null,
  endsAt: null,
  isFading: false,
};

let sleepTimerInterval: ReturnType<typeof setInterval> | null = null;
const sleepTimerListeners: Set<(state: SoundscapeSleepTimerState) => void> = new Set();

function notifySleepTimerChange(): void {
  const snapshot: SoundscapeSleepTimerState = { ...currentSleepTimerState };
  sleepTimerListeners.forEach((l) => {
    try {
      l(snapshot);
    } catch (e) {
      console.error(e);
    }
  });
}

export function subscribeToSoundscapeSleepTimer(
  listener: (state: SoundscapeSleepTimerState) => void
): () => void {
  sleepTimerListeners.add(listener);
  listener({ ...currentSleepTimerState });
  return () => {
    sleepTimerListeners.delete(listener);
  };
}

export function getSoundscapeSleepTimer(): SoundscapeSleepTimerState {
  return { ...currentSleepTimerState };
}

export function setSoundscapeSleepTimer(minutes: number | null): void {
  if (sleepTimerInterval) {
    clearInterval(sleepTimerInterval);
    sleepTimerInterval = null;
  }

  const wasFading = currentSleepTimerState.isFading;

  if (!minutes || minutes <= 0) {
    currentSleepTimerState = {
      minutes: null,
      secondsLeft: null,
      endsAt: null,
      isFading: false,
    };
    notifySleepTimerChange();

    // If was fading when cancelled, restore regular track volume
    if (wasFading) {
      activeSoundTracks.forEach((track, id) => {
        setSoundscapeVolume(track.volume, id);
      });
    }
    return;
  }

  const endsAt = Date.now() + minutes * 60 * 1000;
  currentSleepTimerState = {
    minutes,
    secondsLeft: minutes * 60,
    endsAt,
    isFading: false,
  };
  notifySleepTimerChange();

  sleepTimerInterval = setInterval(() => {
    if (!currentSleepTimerState.endsAt) {
      if (sleepTimerInterval) clearInterval(sleepTimerInterval);
      return;
    }

    const msLeft = currentSleepTimerState.endsAt - Date.now();
    const secLeft = Math.ceil(msLeft / 1000);

    if (secLeft <= 0) {
      if (sleepTimerInterval) {
        clearInterval(sleepTimerInterval);
        sleepTimerInterval = null;
      }
      currentSleepTimerState = {
        minutes: null,
        secondsLeft: null,
        endsAt: null,
        isFading: false,
      };
      notifySleepTimerChange();
      stopSoundscape();
      return;
    }

    // ── GENTLE 30-SECOND SENSORY FADE-OUT ──
    const FADE_WINDOW_SEC = 30;
    const isFading = secLeft <= FADE_WINDOW_SEC;
    currentSleepTimerState.secondsLeft = secLeft;
    currentSleepTimerState.isFading = isFading;

    if (isFading) {
      const progress = (FADE_WINDOW_SEC - secLeft) / FADE_WINDOW_SEC; // 0 to 1
      // Smooth cosine fade curve: cos(0)=1 -> cos(pi/2)=0
      const fadeMultiplier = Math.max(0.001, Math.cos((progress * Math.PI) / 2));

      const ctx = getAudioContext();
      activeSoundTracks.forEach((track, soundId) => {
        const baseVol = normalizeSoundscapeVolume(track.volume ?? 0.5);
        const loudnessMult = getSoundscapeLoudnessMultiplier(soundId);
        const targetGain = baseVol * loudnessMult * fadeMultiplier;

        if (track.gainNode && ctx) {
          const now = ctx.currentTime;
          track.gainNode.gain.cancelScheduledValues(now);
          track.gainNode.gain.setValueAtTime(track.gainNode.gain.value, now);
          track.gainNode.gain.linearRampToValueAtTime(Math.max(0.0001, targetGain), now + 0.95);
        }
        if (track.audioElement) {
          try {
            track.audioElement.volume = track.gainNode
              ? 1.0
              : Math.max(0.001, Math.min(1.0, targetGain));
          } catch (e) {}
        }
      });
    }

    notifySleepTimerChange();
  }, 1000);
}

function startHtmlAudioOrProcedural(
  id: SoundscapeId,
  volume: number,
  track: ActiveSoundTrack,
  soundFile: string
): void {
  try {
    enableSilentModePlayback();
    const audio = new Audio(soundFile);
    audio.loop = true;
    (audio as any).playsInline = true;
    (audio as any).webkitPlaysInline = true;
    track.audioElement = audio;

    const mult = getSoundscapeLoudnessMultiplier(id);
    const targetVol = Math.max(0.01, Math.min(1.0, volume * mult * masterSoundscapeVolume));
    audio.volume = targetVol;

    audio.onerror = () => {
      track.audioElement = null;
      startProceduralTrack(id, volume, track);
    };

    const p = audio.play();
    if (p !== undefined) {
      p.catch((err) => {
        console.warn(`[BeeYou Audio] HTML5 audio fallback failed for ${id}:`, err);
        track.audioElement = null;
        startProceduralTrack(id, volume, track);
      });
    }
  } catch (e) {
    track.audioElement = null;
    startProceduralTrack(id, volume, track);
  }
}

export function playSoundscape(id: SoundscapeId, volume?: number, isPremiumUser = false): void {
  try {
    enableSilentModePlayback();
    const effectiveVolume = volume !== undefined
      ? (volume < 0.35 ? 0.65 : volume)
      : getSavedSoundscapeVolume(id);
    const targetVolume = Math.max(0.05, Math.min(1.0, effectiveVolume));

    // If was paused, unpause so newly played sound is audible
    if (isSoundscapesPaused) {
      isSoundscapesPaused = false;
      notifyPlaybackStateChange();
    }

    // If already playing, just update volume
    if (activeSoundTracks.has(id)) {
      setSoundscapeVolume(targetVolume, id);
      return;
    }

    // Free tier plays 1 sound at a time. BeeYou Plus unlocks unlimited simultaneous sound layers.
    if (!isPremiumUser && activeSoundTracks.size >= 1) {
      const existingIds = Array.from(activeSoundTracks.keys());
      existingIds.forEach((oldId) => {
        if (oldId !== id) stopSoundscape(oldId);
      });
    }

    const track: ActiveSoundTrack = {
      id,
      audioElement: null,
      sourceNode: null,
      gainNode: null,
      nodes: [],
      timers: [],
      fadeTimer: null,
      volume: targetVolume,
      active: true,
    };
    activeSoundTracks.set(id, track);
    notifySoundscapeChange();

    const targetVol = normalizeSoundscapeVolume(targetVolume);
    const soundFile = SOUNDSCAPE_AUDIO_FILES[id];

    // Primary Player: Web Audio API (0ms procedural start + background AudioBuffer upgrade)
    const ctx = getAudioContext();
    if (ctx) {
      if (ctx.state === 'suspended') {
        ctx.resume().catch(() => {});
      }
      unlockAudioHardwareNode(ctx);

      const mult = soundFile 
        ? getSoundscapeLoudnessMultiplier(id) 
        : getProceduralLoudnessMultiplier(id);
      const gain = ctx.createGain();
      gain.gain.setValueAtTime(targetVol * mult * masterSoundscapeVolume, ctx.currentTime);
      const limiter = getMasterLimiter(ctx);
      gain.connect(limiter);
      track.gainNode = gain;
      track.nodes.push(gain);

      // Start procedural track immediately for instant 0ms audio feedback
      startProceduralTrack(id, targetVolume, track);

      // If an authentic recorded audio file exists, load & decode in background
      // and seamlessly transition to the high-fidelity AudioBufferSourceNode
      if (soundFile) {
        getOrLoadAudioBuffer(soundFile, ctx).then((buffer) => {
          if (!buffer || !track.active || activeSoundTracks.get(id) !== track) return;

          // Stop and clean up the temporary procedural nodes
          const proceduralNodes = track.nodes.filter((n) => n !== track.gainNode);
          proceduralNodes.forEach((n) => {
            try { (n as any).stop?.(); n.disconnect(); } catch {}
          });
          track.timers.forEach((t) => clearInterval(t));
          track.timers = [];
          track.nodes = track.gainNode ? [track.gainNode] : [];

          // Start the authentic looping audio buffer
          const source = ctx.createBufferSource();
          source.buffer = buffer;
          source.loop = true;
          source.connect(track.gainNode!);
          source.start(0);
          track.sourceNode = source;
        }).catch(() => {
          // If buffer loading/decoding fails, procedural audio keeps playing seamlessly
        });
      }
      return;
    }

    // Secondary fallback for legacy platforms without Web Audio API
    if (soundFile && typeof window !== 'undefined') {
      startHtmlAudioOrProcedural(id, targetVolume, track, soundFile);
    }
  } catch (e) {
    console.error('Error playing soundscape:', e);
  }
}

