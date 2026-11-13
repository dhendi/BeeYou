/**
 * Universal Smartwatch Synchronization Engine
 * Bridges Lumina / BeeYou with all smartwatches (Wear OS, Apple Watch, and Wrist Micro-UI).
 * Provides cross-device real-time sync for Wrist AAC, Active Routine Pacer, and Sensory Haptic SOS.
 */

import { Preferences } from '@capacitor/preferences';
import { registerPlugin, Capacitor } from '@capacitor/core';

interface NativeWatchBridgePlugin {
  sendToWatch(options: { payload: string }): Promise<{ success: boolean }>;
  checkConnectedWatches?(): Promise<{ connectedCount: number; isPaired?: boolean; nodes?: any[] }>;
  addListener?(
    eventName: 'watchActionReceived',
    listenerFunc: (data: { type: string; payload?: string; timestamp: number }) => void
  ): Promise<any>;
}

const AndroidWearableBridge = registerPlugin<NativeWatchBridgePlugin>('LuminaWearableBridge');
const AppleWatchBridge = registerPlugin<NativeWatchBridgePlugin>('LuminaWatchBridge');

// Register listeners for native watch actions (from Wear OS and Apple Watch)
if (typeof window !== 'undefined' && Capacitor.isNativePlatform()) {
  const handleNativeWatchAction = (data: { type: string; payload?: string; timestamp: number }) => {
    if (data?.type) {
      sendWatchAction({
        type: data.type as any,
        payload: data.payload,
        timestamp: data.timestamp || Date.now(),
      }).catch(() => {});
    }
  };

  try {
    if (Capacitor.getPlatform() === 'android') {
      AndroidWearableBridge.addListener?.('watchActionReceived', handleNativeWatchAction);
    } else if (Capacitor.getPlatform() === 'ios') {
      AppleWatchBridge.addListener?.('watchActionReceived', handleNativeWatchAction);
    }
  } catch (err) {
    console.debug('[SmartwatchSync] Native bridge listener init:', err);
  }
}

export type WatchDeviceFrame = 'circular' | 'squircle';

export type WatchConceptId =
  | 'aac_4tile'
  | 'aac_2tile'
  | 'routine_ring'
  | 'routine_first_then'
  | 'routine_checklist'
  | 'sensory_mood'
  | 'sensory_pebble'
  | 'sensory_noise';

export type AacPalette = 'everyday' | 'school' | 'needs';

export interface WatchAacTile {
  id: string;
  label: string;
  emoji: string;
  spokenText: string;
  color: string;
}

export interface WatchIceProfile {
  childName: string;
  emergencyContactName: string;
  emergencyContactPhone: string;
  medicalNotes: string;
  communicationPreference: string;
  allergies: string[];
}

export interface WatchPreferences {
  activePalette: 'everyday' | 'school' | 'needs';
  motorHighTargetMode: boolean;
  noiseThresholdDb: number;
  hapticStrength: 'gentle' | 'medium' | 'strong';
  graceMinutesDefault: number;
}

export interface WatchActiveRoutine {
  routineId: string;
  routineTitle: string;
  stepIndex: number;
  totalSteps: number;
  currentStepId?: string;
  currentStepTitle: string;
  currentStepEmoji: string;
  durationSeconds: number;
  secondsLeft: number;
  targetEndTime: number;
  isRunning: boolean;
  isPaused: boolean;
}

export type BreathingPattern = 'box' | 'calm-pulse' | '4-7-8';

export interface WatchSensoryPreset {
  pattern: BreathingPattern;
  name: string;
  cycleSeconds: number;
  inhaleSeconds: number;
  holdSeconds: number;
  exhaleSeconds: number;
  holdAfterExhaleSeconds: number;
}

export interface WatchSyncPayload {
  version: 1;
  timestamp: number;
  childName: string;
  aacTiles: WatchAacTile[];
  activeRoutine: WatchActiveRoutine | null;
  sensoryPreset: WatchSensoryPreset;
  soundscapeTrack?: string;
  iceProfile?: WatchIceProfile;
  preferences?: WatchPreferences;
}

export type WatchActionType =
  | 'COMPLETE_ROUTINE_STEP'
  | 'NEXT_ROUTINE_STEP'
  | 'PREV_ROUTINE_STEP'
  | 'TOGGLE_ROUTINE_PLAY'
  | 'ADD_ROUTINE_GRACE'
  | 'RECORD_MOOD_CHECKIN'
  | 'TOGGLE_PARTNER_FLIP'
  | 'SPEAK_AAC'
  | 'TRIGGER_SOS'
  | 'SET_SENSORY_PATTERN';

export interface WatchAction {
  type: WatchActionType;
  payload?: any;
  timestamp: number;
}

export const SENSORY_PATTERNS: Record<BreathingPattern, WatchSensoryPreset> = {
  box: {
    pattern: 'box',
    name: 'Box Breathing',
    cycleSeconds: 16,
    inhaleSeconds: 4,
    holdSeconds: 4,
    exhaleSeconds: 4,
    holdAfterExhaleSeconds: 4,
  },
  'calm-pulse': {
    pattern: 'calm-pulse',
    name: 'Calm Pulse',
    cycleSeconds: 10,
    inhaleSeconds: 4,
    holdSeconds: 1,
    exhaleSeconds: 5,
    holdAfterExhaleSeconds: 0,
  },
  '4-7-8': {
    pattern: '4-7-8',
    name: '4-7-8 Deep Rest',
    cycleSeconds: 19,
    inhaleSeconds: 4,
    holdSeconds: 7,
    exhaleSeconds: 8,
    holdAfterExhaleSeconds: 0,
  },
};

export const DEFAULT_WATCH_AAC_TILES: WatchAacTile[] = [
  { id: 'yes', label: 'Yes', emoji: '✓', spokenText: 'Yes', color: '#22c55e' },
  { id: 'no', label: 'No', emoji: '✗', spokenText: 'No', color: '#ef4444' },
  { id: 'help', label: 'Help', emoji: '🆘', spokenText: 'I need help please', color: '#f59e0b' },
  { id: 'water', label: 'Water', emoji: '💧', spokenText: 'I would like some water', color: '#3b82f6' },
];

export const DEFAULT_WATCH_ROUTINE: WatchActiveRoutine = {
  routineId: 'default-morning',
  routineTitle: 'Morning Routine',
  stepIndex: 0,
  totalSteps: 4,
  currentStepTitle: 'Brush Teeth',
  currentStepEmoji: '🪥',
  durationSeconds: 180,
  secondsLeft: 180,
  targetEndTime: Date.now() + 180 * 1000,
  isRunning: true,
  isPaused: false,
};

export const DEFAULT_WATCH_ICE_PROFILE: WatchIceProfile = {
  childName: '',
  emergencyContactName: '',
  emergencyContactPhone: '',
  medicalNotes: '',
  communicationPreference: 'Communicates using AAC watch talker and visual picture cues.',
  allergies: [],
};

export const DEFAULT_WATCH_PREFERENCES: WatchPreferences = {
  activePalette: 'everyday',
  motorHighTargetMode: false,
  noiseThresholdDb: 85,
  hapticStrength: 'medium',
  graceMinutesDefault: 1,
};

const DEFAULT_WATCH_PAYLOAD: WatchSyncPayload = {
  version: 1,
  timestamp: Date.now(),
  childName: '',
  aacTiles: DEFAULT_WATCH_AAC_TILES,
  activeRoutine: DEFAULT_WATCH_ROUTINE,
  sensoryPreset: SENSORY_PATTERNS.box,
  soundscapeTrack: 'brown-noise',
  iceProfile: DEFAULT_WATCH_ICE_PROFILE,
  preferences: DEFAULT_WATCH_PREFERENCES,
};

const STORAGE_KEY = 'beeyou_smartwatch_sync_state';
const CHANNEL_NAME = 'beeyou_smartwatch_sync_channel';

let cachedPayload: WatchSyncPayload | null = null;
let broadcastChannel: BroadcastChannel | null = null;

if (typeof window !== 'undefined' && 'BroadcastChannel' in window) {
  try {
    broadcastChannel = new BroadcastChannel(CHANNEL_NAME);
  } catch (e) {
    console.warn('[SmartwatchSync] BroadcastChannel unavailable:', e);
  }
}

/**
 * Retrieves the current synchronized smartwatch state.
 */
export function getWatchSyncState(): WatchSyncPayload {
  if (cachedPayload) return cachedPayload;

  let activeChildName = '';
  const activeIce: WatchIceProfile = { ...DEFAULT_WATCH_ICE_PROFILE };

  if (typeof window !== 'undefined') {
    try {
      const stored = localStorage.getItem(STORAGE_KEY);
      if (stored) {
        cachedPayload = JSON.parse(stored);
        return cachedPayload!;
      }

      // Read real profile & emergency contact from local storage if available
      const rawProfile = localStorage.getItem('beeyou_profile_settings');
      if (rawProfile) {
        const parsed = JSON.parse(rawProfile);
        if (parsed?.childProfile?.name) {
          activeChildName = parsed.childProfile.name;
          activeIce.childName = parsed.childProfile.name;
        }
        if (parsed?.childProfile?.aboutMe?.allergiesOrMedical?.length) {
          activeIce.allergies = parsed.childProfile.aboutMe.allergiesOrMedical;
        }
        if (parsed?.childProfile?.aboutMe?.speechSummary) {
          activeIce.communicationPreference = parsed.childProfile.aboutMe.speechSummary;
        }
      }

      const rawContact = localStorage.getItem('beeyou_emergency_contact');
      if (rawContact) {
        const contact = JSON.parse(rawContact);
        if (contact?.name) activeIce.emergencyContactName = contact.name;
        if (contact?.phone) activeIce.emergencyContactPhone = contact.phone;
      }
    } catch {}
  }

  cachedPayload = {
    ...DEFAULT_WATCH_PAYLOAD,
    childName: activeChildName || 'Child',
    iceProfile: activeIce,
    timestamp: Date.now(),
  };
  return cachedPayload;
}

/**
 * Updates the smartwatch payload from the main phone/tablet app.
 * Automatically pushes updates to Preferences, localStorage, BroadcastChannel, and native bridges.
 */
export async function updateWatchSyncState(
  updates: Partial<WatchSyncPayload>
): Promise<WatchSyncPayload> {
  const current = getWatchSyncState();
  const next: WatchSyncPayload = {
    ...current,
    ...updates,
    timestamp: Date.now(),
  };

  cachedPayload = next;

  try {
    const serialized = JSON.stringify(next);

    // 1. Capacitor native preferences
    await Preferences.set({ key: STORAGE_KEY, value: serialized });

    // 1b. Native Smartwatch Hardware Bridges (Android Wear OS & Apple Watch)
    if (Capacitor.isNativePlatform()) {
      try {
        if (Capacitor.getPlatform() === 'android') {
          AndroidWearableBridge.sendToWatch({ payload: serialized }).catch(() => {});
        } else if (Capacitor.getPlatform() === 'ios') {
          AppleWatchBridge.sendToWatch({ payload: serialized }).catch(() => {});
        }
      } catch (e) {
        console.debug('[SmartwatchSync] Native bridge dispatch:', e);
      }
    }

    // 2. Local storage mirror for quick browser/PWA access
    if (typeof window !== 'undefined') {
      localStorage.setItem(STORAGE_KEY, serialized);

      // 3. Dispatch in-process event
      window.dispatchEvent(
        new CustomEvent('beeyou_watch_sync_updated', { detail: next })
      );

      // 4. Cross-tab/Broadcast channel dispatch
      if (broadcastChannel) {
        broadcastChannel.postMessage({ type: 'SYNC_UPDATE', payload: next });
      }
    }
  } catch (err) {
    console.warn('[SmartwatchSync] Failed to persist sync state:', err);
  }

  return next;
}

/**
 * Subscribes to real-time changes in the smartwatch state.
 */
export function subscribeToWatchSync(
  callback: (payload: WatchSyncPayload) => void
): () => void {
  const handleLocal = (e: Event) => {
    const customEvent = e as CustomEvent<WatchSyncPayload>;
    if (customEvent.detail) {
      callback(customEvent.detail);
    }
  };

  const handleBroadcast = (e: MessageEvent) => {
    if (e.data?.type === 'SYNC_UPDATE' && e.data?.payload) {
      cachedPayload = e.data.payload;
      callback(e.data.payload);
    }
  };

  const handleStorage = (e: StorageEvent) => {
    if (e.key === STORAGE_KEY && e.newValue) {
      try {
        const parsed = JSON.parse(e.newValue);
        cachedPayload = parsed;
        callback(parsed);
      } catch {}
    }
  };

  if (typeof window !== 'undefined') {
    window.addEventListener('beeyou_watch_sync_updated', handleLocal);
    window.addEventListener('storage', handleStorage);
    if (broadcastChannel) {
      broadcastChannel.addEventListener('message', handleBroadcast);
    }
  }

  // Immediate callback with current state
  callback(getWatchSyncState());

  return () => {
    if (typeof window !== 'undefined') {
      window.removeEventListener('beeyou_watch_sync_updated', handleLocal);
      window.removeEventListener('storage', handleStorage);
      if (broadcastChannel) {
        broadcastChannel.removeEventListener('message', handleBroadcast);
      }
    }
  };
}

/**
 * Dispatches an action initiated from the smartwatch (e.g., step completed, AAC spoken)
 * back to the main application.
 */
export async function sendWatchAction(action: WatchAction): Promise<void> {
  if (typeof window !== 'undefined') {
    window.dispatchEvent(
      new CustomEvent('beeyou_watch_action_dispatched', { detail: action })
    );

    if (broadcastChannel) {
      broadcastChannel.postMessage({ type: 'WATCH_ACTION', action });
    }
  }

  // Internal optimistic state updates for immediate wrist responsiveness
  if (action.type === 'COMPLETE_ROUTINE_STEP' || action.type === 'NEXT_ROUTINE_STEP') {
    const current = getWatchSyncState();
    if (current.activeRoutine) {
      const nextIndex = current.activeRoutine.stepIndex + 1;
      const isComplete = nextIndex >= current.activeRoutine.totalSteps;

      await updateWatchSyncState({
        activeRoutine: isComplete
          ? null
          : {
              ...current.activeRoutine,
              stepIndex: nextIndex,
              currentStepTitle: getNextSampleStepTitle(nextIndex),
              currentStepEmoji: getNextSampleStepEmoji(nextIndex),
              secondsLeft: 120,
              durationSeconds: 120,
              targetEndTime: Date.now() + 120 * 1000,
            },
      });
    }
  } else if (action.type === 'PREV_ROUTINE_STEP') {
    const current = getWatchSyncState();
    if (current.activeRoutine && current.activeRoutine.stepIndex > 0) {
      const prevIndex = current.activeRoutine.stepIndex - 1;
      await updateWatchSyncState({
        activeRoutine: {
          ...current.activeRoutine,
          stepIndex: prevIndex,
          currentStepTitle: getNextSampleStepTitle(prevIndex),
          currentStepEmoji: getNextSampleStepEmoji(prevIndex),
        },
      });
    }
  } else if (action.type === 'TOGGLE_ROUTINE_PLAY') {
    const current = getWatchSyncState();
    if (current.activeRoutine) {
      const isRunning = !current.activeRoutine.isRunning;
      await updateWatchSyncState({
        activeRoutine: {
          ...current.activeRoutine,
          isRunning,
          isPaused: !isRunning,
        },
      });
    }
  } else if (action.type === 'ADD_ROUTINE_GRACE') {
    const current = getWatchSyncState();
    if (current.activeRoutine) {
      const graceSeconds = action.payload?.seconds || 60;
      const nextSecondsLeft = current.activeRoutine.secondsLeft + graceSeconds;
      const nextDuration = current.activeRoutine.durationSeconds + graceSeconds;
      await updateWatchSyncState({
        activeRoutine: {
          ...current.activeRoutine,
          secondsLeft: nextSecondsLeft,
          durationSeconds: nextDuration,
          targetEndTime: Date.now() + nextSecondsLeft * 1000,
        },
      });
    }
  } else if (action.type === 'RECORD_MOOD_CHECKIN') {
    const mood = action.payload?.level || 'okay';
    if (typeof window !== 'undefined') {
      window.dispatchEvent(
        new CustomEvent('beeyou_wrist_mood_checkin', { detail: { mood, timestamp: Date.now() } })
      );
    }
  } else if (action.type === 'SET_SENSORY_PATTERN' && action.payload?.pattern) {
    const pattern = action.payload.pattern as BreathingPattern;
    if (SENSORY_PATTERNS[pattern]) {
      await updateWatchSyncState({ sensoryPreset: SENSORY_PATTERNS[pattern] });
    }
  }
}

/**
 * Convenient dispatchers for wrist actions
 */
export async function addWatchRoutineGrace(seconds: number = 60): Promise<void> {
  await sendWatchAction({
    type: 'ADD_ROUTINE_GRACE',
    payload: { seconds },
    timestamp: Date.now(),
  });
}

export async function recordWatchMoodCheckIn(level: 'okay' | 'tense' | 'overwhelmed'): Promise<void> {
  await sendWatchAction({
    type: 'RECORD_MOOD_CHECKIN',
    payload: { level },
    timestamp: Date.now(),
  });
}

export async function updateWatchPreferences(prefs: Partial<WatchPreferences>): Promise<void> {
  const current = getWatchSyncState();
  await updateWatchSyncState({
    preferences: {
      ...(current.preferences || DEFAULT_WATCH_PREFERENCES),
      ...prefs,
    },
  });
}

export async function updateWatchIceProfile(ice: Partial<WatchIceProfile>): Promise<void> {
  const current = getWatchSyncState();
  await updateWatchSyncState({
    iceProfile: {
      ...(current.iceProfile || DEFAULT_WATCH_ICE_PROFILE),
      ...ice,
    },
  });
}

/**
 * Subscribes to actions sent from the watch (for the main phone/tablet app to react to).
 */
export function subscribeToWatchActions(
  callback: (action: WatchAction) => void
): () => void {
  const handleLocal = (e: Event) => {
    const customEvent = e as CustomEvent<WatchAction>;
    if (customEvent.detail) {
      callback(customEvent.detail);
    }
  };

  const handleBroadcast = (e: MessageEvent) => {
    if (e.data?.type === 'WATCH_ACTION' && e.data?.action) {
      callback(e.data.action);
    }
  };

  if (typeof window !== 'undefined') {
    window.addEventListener('beeyou_watch_action_dispatched', handleLocal);
    if (broadcastChannel) {
      broadcastChannel.addEventListener('message', handleBroadcast);
    }
  }

  return () => {
    if (typeof window !== 'undefined') {
      window.removeEventListener('beeyou_watch_action_dispatched', handleLocal);
      if (broadcastChannel) {
        broadcastChannel.removeEventListener('message', handleBroadcast);
      }
    }
  };
}

function getNextSampleStepTitle(index: number): string {
  const titles = ['Brush Teeth', 'Wash Face', 'Get Dressed', 'Pack Backpack', 'Ready for School'];
  return titles[index] || `Task ${index + 1}`;
}

function getNextSampleStepEmoji(index: number): string {
  const emojis = ['🪥', '🧼', '👕', '🎒', '🌟'];
  return emojis[index] || '📋';
}
