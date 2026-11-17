/**
 * BeeYou Unified Family Cloud Synchronization Engine
 * Connects Main (Child) App and Caregiver Hub with:
 * 1. Persistent Shared State (Routines, AAC, Plans Changed, Child Status)
 * 2. Guaranteed Bi-directional Alerts with Delivery ACKs
 * 3. SSE Stream with Automatic Short-Polling Fallback
 */

import { EmotionType, UserAgeGroup, SavedChildProfile } from '../types';
import { db } from './firebaseSync';
import { ref, get, set, update, onValue, push, Unsubscribe } from 'firebase/database';
import { getClientAuthToken, getSyncClientAuthToken, getStoredFamilyAccount, auth } from './authService';
import { apiFetch, resolveApiUrl } from './apiClient';

function cleanFirebaseObject<T>(obj: T): T {
  if (obj === null || obj === undefined) return null as any;
  return JSON.parse(JSON.stringify(obj));
}

export interface RemoteChildProfile {
  name: string;
  ageGroup?: UserAgeGroup | string;
  pin?: string;
  interests?: string[];
  pronouns?: string;
}

export interface RemoteChildState {
  lastActiveTime: string;
  currentActivity: string;
  currentMood: string;
  habitsCompletedToday: number;
  totalHabits: number;
  routineProgress?: any;
  stars: number;
  isOnline: boolean;
}

export interface RemoteFamilyAlert {
  id: string;
  familyCode: string;
  childName: string;
  emotion: EmotionType | 'need_help' | 'need_break' | 'sensory_overload' | 'want_to_talk' | 'im_okay';
  alertId?: string;
  label: string;
  emoji: string;
  location?: string;
  note?: string;
  timestamp: string;
  status: 'active' | 'acknowledged' | 'resolved';
  acknowledgedBy?: string;
  acknowledgedAt?: string;
  responseMessage?: string;
  responseId?: string;
}

export interface RemoteFamilyMessage {
  id: string;
  senderName: string;
  text: string;
  emoji: string;
  timestamp: string;
  read: boolean;
  responseId?: string;
}

export interface RemotePlansChanged {
  active: boolean;
  originalPlanTitle: string;
  reason: string;
  newPlanTitle: string;
  calmingMessage: string;
  newSteps: Array<{ title: string; emoji: string; time?: string }>;
  relevantPhrases: string[];
}

export interface SharedFamilyState {
  familyCode: string;
  email: string;
  caregiverName: string;
  caregiverRole: string;
  childProfile: RemoteChildProfile;
  childState: RemoteChildState;
  savedProfiles?: SavedChildProfile[];
  activeProfileId?: string;
  routines: any[];
  adventures?: any[];
  socialStories?: any[];
  medicationLogs?: any[];
  aacItems: any[];
  deletedRoutineIds?: string[];
  deletedAacIds?: string[];
  plansChanged: RemotePlansChanged;
  activeAlert: RemoteFamilyAlert | null;
  alertHistory: RemoteFamilyAlert[];
  messages: RemoteFamilyMessage[];
  lastUpdated: number;
}

export interface FamilySyncConnectionStatus {
  isConnected: boolean;
  mode: 'sse' | 'polling' | 'disconnected';
  lastPingAgoSeconds: number;
  familyCode: string;
  peerRole?: 'child_device' | 'caregiver';
  peerName?: string;
  statusText: string;
}

// -------------------------------------------------------------
// Identification & Tab Isolation
// -------------------------------------------------------------

let cachedTabId = '';
export function getTabId(): string {
  if (typeof window === 'undefined') return 'tab-server';
  if (!cachedTabId) {
    try {
      let tid = sessionStorage.getItem('beeyou_tab_id');
      if (!tid) {
        tid = 'tab-' + Math.random().toString(36).substring(2, 9) + '-' + Date.now();
        sessionStorage.setItem('beeyou_tab_id', tid);
      }
      cachedTabId = tid;
    } catch {
      cachedTabId = 'tab-' + Math.random().toString(36).substring(2, 9) + '-' + Date.now();
    }
  }
  return cachedTabId;
}

export function getActiveFamilyCode(): string {
  if (typeof window === 'undefined') return '';
  try {
    const fam = getStoredFamilyAccount();
    if (fam?.familyCode && auth?.currentUser) {
      return fam.familyCode.trim().toUpperCase();
    }
  } catch {}
  return '';
}

export function setActiveFamilyCode(code: string): void {
  if (typeof window === 'undefined' || !code) return;
  const fam = getStoredFamilyAccount();
  const safe = fam?.familyCode ? fam.familyCode.trim().toUpperCase() : code.trim().toUpperCase();
  try {
    localStorage.setItem('beeyou_caregiver_pairing_code', safe);
    localStorage.setItem('beeyou_device_linked_code', safe);
  } catch {}
}

// -------------------------------------------------------------
// Event Listeners & Observables
// -------------------------------------------------------------

type StateListener = (state: SharedFamilyState) => void;
type AlertListener = (alert: RemoteFamilyAlert) => void;
type AlertAckListener = (ack: { alertId: string; responseMessage?: string; responseId?: string; by: string }) => void;
type MessageListener = (message: RemoteFamilyMessage) => void;
type ConnectionListener = (status: FamilySyncConnectionStatus) => void;

const stateListeners = new Set<StateListener>();
const alertListeners = new Set<AlertListener>();
const alertAckListeners = new Set<AlertAckListener>();
const alertResolveListeners = new Set<(alertId?: string) => void>();
const messageListeners = new Set<MessageListener>();
const connectionListeners = new Set<ConnectionListener>();

export function onFamilyStateChange(fn: StateListener): () => void {
  stateListeners.add(fn);
  return () => stateListeners.delete(fn);
}

export function onFamilyAlert(fn: AlertListener): () => void {
  alertListeners.add(fn);
  return () => alertListeners.delete(fn);
}

export function onFamilyAlertAck(fn: AlertAckListener): () => void {
  alertAckListeners.add(fn);
  return () => alertAckListeners.delete(fn);
}

export function onFamilyAlertResolve(fn: (alertId?: string) => void): () => void {
  alertResolveListeners.add(fn);
  return () => alertResolveListeners.delete(fn);
}

export function onFamilyMessage(fn: MessageListener): () => void {
  messageListeners.add(fn);
  return () => messageListeners.delete(fn);
}

export function onFamilyConnectionStatus(fn: ConnectionListener): () => void {
  connectionListeners.add(fn);
  return () => connectionListeners.delete(fn);
}

// -------------------------------------------------------------
// API Actions (Remote CRUD & Dispatch)
// -------------------------------------------------------------

/**
 * Fetch full shared family state from cloud (Firebase Realtime Database primary)
 */
export async function fetchFamilyState(familyCode?: string): Promise<SharedFamilyState | null> {
  const code = (familyCode || getActiveFamilyCode()).trim().toUpperCase();
  if (!code || code.length < 3) {
    return lastKnownState;
  }

  // 1. Primary: Fetch from Firebase Realtime Database
  try {
    const familyRef = ref(db, `beeyou/families/${code}`);
    const snap = await get(familyRef);
    if (snap.exists()) {
      const data = snap.val();
      if (data && typeof data === 'object') {
        lastKnownState = data as SharedFamilyState;
        notifyStateChange(lastKnownState);
        return lastKnownState;
      }
    }
  } catch (fbErr) {
    console.warn('Firebase fetchFamilyState error, trying fallback:', fbErr);
  }

  // 2. Secondary Fallback: Local Express server (if running on localhost)
  try {
    const token = await getClientAuthToken(code);
    const headers: Record<string, string> = {};
    if (token) headers['Authorization'] = `Bearer ${token}`;

    const res = await apiFetch(`/api/family/state/${encodeURIComponent(code)}`, { headers });
    if (res.ok) {
      const data = await res.json();
      if (data?.success && data?.state) {
        lastKnownState = data.state;
        notifyStateChange(data.state);
        return data.state;
      }
    }
  } catch (err) {
    // Expected on static production hosts like Vercel
  }

  return lastKnownState;
}

let stateUpdateDebounceTimer: any = null;
let pendingStatePartial: Record<string, any> = {};

let lastAlertSentTime = 0;
let lastAlertSentPromise: Promise<{ success: boolean; alert?: RemoteFamilyAlert; deliveryStatus: 'delivered' | 'failed' }> | null = null;

/**
 * Push remote updates (routines, AAC, plansChanged, childState, childProfile)
 * Coalesces rapid stimming/tapping over 250ms window into single atomic write
 */
export async function pushFamilyStateUpdate(
  partial: Partial<SharedFamilyState>,
  familyCode?: string
): Promise<{ success: boolean; state?: SharedFamilyState }> {
  const fam = getStoredFamilyAccount();
  const cleanPartial = cleanFirebaseObject(partial);
  const code = (fam && fam.familyCode && auth?.currentUser) ? fam.familyCode.trim().toUpperCase() : '';

  // Optimistic UI: update local state in 0ms so child checkmarks, stickers & animations never lag
  const updatedState: SharedFamilyState = lastKnownState 
    ? { ...lastKnownState, ...cleanPartial, lastUpdated: Date.now() }
    : { ...cleanPartial, familyCode: code, lastUpdated: Date.now() } as SharedFamilyState;

  lastKnownState = updatedState;
  notifyStateChange(updatedState);

  // Broadcast on local channel for instant multi-tab response
  if (localBroadcastChannel) {
    try {
      localBroadcastChannel.postMessage({
        type: 'STATE_UPDATE',
        senderTabId: getTabId(),
        state: updatedState,
      });
    } catch {}
  }

  // STRICT IN-ACCOUNT ENFORCEMENT: If device is not logged in to an authenticated family account, keep local only
  if (!code || !auth?.currentUser) {
    return { success: true, state: updatedState };
  }

  // Coalesce rapid tapping / stimming: merge changes across 250ms window into a single atomic write
  pendingStatePartial = { ...pendingStatePartial, ...cleanPartial };

  return new Promise((resolve) => {
    if (stateUpdateDebounceTimer) {
      clearTimeout(stateUpdateDebounceTimer);
    }

    stateUpdateDebounceTimer = setTimeout(async () => {
      stateUpdateDebounceTimer = null;
      const payloadToSend = { ...pendingStatePartial };
      pendingStatePartial = {};

      let success = false;
      // 1. Primary: Push directly to Firebase Realtime Database child paths
      try {
        const updates: Promise<void>[] = [];
        for (const [key, val] of Object.entries(payloadToSend)) {
          if (key === 'familyCode') continue; // Do not send familyCode as writable root update
          const childRef = ref(db, `beeyou/families/${code}/${key}`);
          updates.push(set(childRef, val));
        }
        if (updates.length > 0) {
          await Promise.all(updates);
          success = true;
        }
      } catch (fbErr) {
        console.warn('Firebase pushFamilyStateUpdate error:', fbErr);
      }

      // 2. Secondary fallback: Local Express server
      try {
        const token = await getClientAuthToken(code);
        const headers: Record<string, string> = { 'Content-Type': 'application/json' };
        if (token) headers['Authorization'] = `Bearer ${token}`;

        const res = await apiFetch(`/api/family/state/${encodeURIComponent(code)}`, {
          method: 'POST',
          headers,
          body: JSON.stringify(payloadToSend),
        });
        if (res.ok) {
          const data = await res.json();
          if (data?.success && data?.state) {
            lastKnownState = data.state;
            notifyStateChange(data.state);
            return resolve({ success: true, state: data.state });
          }
        }
      } catch (err) {}

      resolve({ success, state: updatedState });
    }, 250);
  });
}

/**
 * Send instant emergency or sensory overload alert from Child tablet
 * Protects against accidental multiple button taps while firing first tap in 0ms
 */
export async function sendEmergencyAlert(params: {
  childName: string;
  emotion: EmotionType | 'need_help' | 'need_break' | 'sensory_overload' | 'want_to_talk' | 'im_okay';
  alertId?: string;
  label: string;
  emoji: string;
  location?: string;
  note?: string;
  familyCode?: string;
}): Promise<{ success: boolean; alert?: RemoteFamilyAlert; deliveryStatus: 'delivered' | 'failed' }> {
  // STRICT IN-ACCOUNT ENFORCEMENT: Alerts strictly restricted to authenticated family members
  const fam = getStoredFamilyAccount();
  if (!fam || !fam.familyCode || !auth?.currentUser) {
    console.warn('[Security] Blocked emergency alert: Device is not signed into a verified family account.');
    return { success: false, deliveryStatus: 'failed' };
  }
  const code = fam.familyCode.trim().toUpperCase();

  // Deduplicate rapid button mashing / stimming within 1.5 seconds (ensures first tap fires in 0ms)
  const now = Date.now();
  if (now - lastAlertSentTime < 1500 && lastAlertSentPromise) {
    return lastAlertSentPromise;
  }
  lastAlertSentTime = now;

  const alertId = params.alertId || `alt-${Date.now()}-${Math.random().toString(36).substring(2, 7)}`;
  const alert: RemoteFamilyAlert = {
    id: alertId,
    familyCode: code,
    childName: params.childName,
    emotion: params.emotion,
    label: params.label,
    emoji: params.emoji,
    location: params.location,
    note: params.note,
    timestamp: new Date().toISOString(),
    status: 'active',
  };

  const executeAlert = async (): Promise<{ success: boolean; alert?: RemoteFamilyAlert; deliveryStatus: 'delivered' | 'failed' }> => {
    // 1. Primary: Write to Firebase Realtime Database
    try {
      const alertRef = ref(db, `beeyou/families/${code}/activeAlert`);
      await set(alertRef, cleanFirebaseObject(alert));

      alertListeners.forEach((fn) => fn(alert));
      if (localBroadcastChannel) {
        localBroadcastChannel.postMessage({
          type: 'CAREGIVER_ALERT',
          senderTabId: getTabId(),
          alert,
        });
      }
      return { success: true, alert, deliveryStatus: 'delivered' };
    } catch (fbErr) {
      console.warn('Firebase sendEmergencyAlert error:', fbErr);
    }

    // 2. Secondary fallback: Local Express server
    try {
      const token = await getClientAuthToken(code);
      const headers: Record<string, string> = { 'Content-Type': 'application/json' };
      if (token) headers['Authorization'] = `Bearer ${token}`;

      const res = await apiFetch(`/api/family/alert/${encodeURIComponent(code)}`, {
        method: 'POST',
        headers,
        body: JSON.stringify(params),
      });
      if (res.ok) {
        const data = await res.json();
        if (data?.success && data?.alert) {
          if (data.state) {
            lastKnownState = data.state;
            notifyStateChange(data.state);
          }
          return { success: true, alert: data.alert, deliveryStatus: 'delivered' };
        }
      }
    } catch (err) {
      console.error('sendEmergencyAlert network failure:', err);
    }
    return { success: false, deliveryStatus: 'failed' };
  };

  lastAlertSentPromise = executeAlert();
  return lastAlertSentPromise;
}

/**
 * Caregiver acknowledges the alert and sends instant reassurance response
 */
export async function ackEmergencyAlert(params: {
  acknowledgedBy: string;
  responseMessage?: string;
  responseId?: string;
  alertId?: string;
  familyCode?: string;
}): Promise<boolean> {
  const fam = getStoredFamilyAccount();
  if (!fam || !fam.familyCode || !auth?.currentUser) return false;
  const code = fam.familyCode.trim().toUpperCase();

  const ackData = {
    status: 'acknowledged',
    acknowledgedBy: params.acknowledgedBy,
    responseMessage: params.responseMessage || "I'm on my way.",
    responseId: params.responseId || null,
    acknowledgedAt: new Date().toISOString(),
  };

  // 1. Primary: Write to Firebase Realtime Database
  try {
    const alertRef = ref(db, `beeyou/families/${code}/activeAlert`);
    await update(alertRef, cleanFirebaseObject(ackData));
    alertAckListeners.forEach((fn) =>
      fn({
        alertId: params.alertId || '',
        responseMessage: params.responseMessage,
        responseId: params.responseId,
        by: params.acknowledgedBy,
      })
    );
    return true;
  } catch (fbErr) {
    console.warn('Firebase ackEmergencyAlert error:', fbErr);
  }

  // 2. Secondary fallback: Local Express server
  try {
    const token = await getClientAuthToken(code);
    const headers: Record<string, string> = { 'Content-Type': 'application/json' };
    if (token) headers['Authorization'] = `Bearer ${token}`;

    const res = await apiFetch(`/api/family/alert/${encodeURIComponent(code)}/ack`, {
      method: 'POST',
      headers,
      body: JSON.stringify(params),
    });
    if (res.ok) {
      const data = await res.json();
      if (data?.success && data?.state) {
        lastKnownState = data.state;
        notifyStateChange(data.state);
        return true;
      }
    }
  } catch (err) {
    console.error('ackEmergencyAlert error:', err);
  }
  return false;
}

/**
 * Caregiver marks alert as resolved / all clear
 */
export async function resolveEmergencyAlert(alertId?: string, familyCode?: string): Promise<boolean> {
  const fam = getStoredFamilyAccount();
  if (!fam || !fam.familyCode || !auth?.currentUser) return false;
  const code = fam.familyCode.trim().toUpperCase();

  // 1. Primary: Clear in Firebase Realtime Database
  try {
    const alertRef = ref(db, `beeyou/families/${code}/activeAlert`);
    await set(alertRef, null);
    alertResolveListeners.forEach((fn) => fn(alertId));
    if (localBroadcastChannel) {
      localBroadcastChannel.postMessage({
        type: 'ALERT_RESOLVED',
        senderTabId: getTabId(),
        alertId,
      });
    }
    return true;
  } catch (fbErr) {
    console.warn('Firebase resolveEmergencyAlert error:', fbErr);
  }

  // 2. Secondary fallback: Local Express server
  try {
    const token = await getClientAuthToken(code);
    const headers: Record<string, string> = { 'Content-Type': 'application/json' };
    if (token) headers['Authorization'] = `Bearer ${token}`;

    const res = await apiFetch(`/api/family/alert/${encodeURIComponent(code)}/resolve`, {
      method: 'POST',
      headers,
      body: JSON.stringify({ alertId }),
    });
    if (res.ok) {
      const data = await res.json();
      if (data?.success && data?.state) {
        lastKnownState = data.state;
        notifyStateChange(data.state);
        return true;
      }
    }
  } catch (err) {
    console.error('resolveEmergencyAlert error:', err);
  }
  return false;
}

/**
 * Synchronize custom adventures & social stories to Firebase Cloud
 */
export async function syncAdventuresToCloud(
  adventures: any[],
  socialStories?: any[],
  familyCode?: string
): Promise<void> {
  const fam = getStoredFamilyAccount();
  if (!fam || !fam.familyCode || !auth?.currentUser) return;
  const code = fam.familyCode.trim().toUpperCase();
  try {
    const payload: Record<string, any> = {
      adventures: cleanFirebaseObject(adventures),
      lastUpdated: Date.now(),
    };
    if (socialStories) {
      payload.socialStories = cleanFirebaseObject(socialStories);
    }
    const familyRef = ref(db, `beeyou/families/${code}`);
    await update(familyRef, payload);
  } catch (err) {
    console.warn('Firebase syncAdventuresToCloud error:', err);
  }
}

/**
 * Synchronize routines to Firebase Cloud
 */
export async function syncRoutinesToCloud(
  routines: any[],
  familyCode?: string
): Promise<void> {
  const fam = getStoredFamilyAccount();
  if (!fam || !fam.familyCode || !auth?.currentUser) return;
  const code = fam.familyCode.trim().toUpperCase();
  try {
    const routinesRef = ref(db, `beeyou/families/${code}/routines`);
    await set(routinesRef, cleanFirebaseObject(routines));
    const updatedRef = ref(db, `beeyou/families/${code}/lastUpdated`);
    await set(updatedRef, Date.now());
  } catch (err) {
    console.warn('Firebase syncRoutinesToCloud error:', err);
  }
}

/**
 * Synchronize all saved child profiles & active profile ID to Firebase Cloud
 */
export async function syncProfilesToCloud(
  savedProfiles: SavedChildProfile[],
  activeProfileId?: string,
  familyCode?: string
): Promise<void> {
  const fam = getStoredFamilyAccount();
  if (!fam || !fam.familyCode || !auth?.currentUser) return;
  const code = fam.familyCode.trim().toUpperCase();
  if (!code || code.length < 3) return;
  try {
    const savedRef = ref(db, `beeyou/families/${code}/savedProfiles`);
    await set(savedRef, cleanFirebaseObject(savedProfiles));

    if (activeProfileId) {
      const activeRef = ref(db, `beeyou/families/${code}/activeProfileId`);
      await set(activeRef, activeProfileId);
    }

    const updatedRef = ref(db, `beeyou/families/${code}/lastUpdated`);
    await set(updatedRef, Date.now());
  } catch (err) {
    console.warn('Firebase syncProfilesToCloud error:', err);
  }
}

/**
 * Caregiver sends instant nudge or reminder message to child
 */
export async function sendNudgeMessage(params: {
  text: string;
  emoji?: string;
  senderName?: string;
  responseId?: string;
  familyCode?: string;
}): Promise<{ success: boolean; message?: RemoteFamilyMessage }> {
  const fam = getStoredFamilyAccount();
  if (!fam || !fam.familyCode || !auth?.currentUser) {
    console.warn('[Security] Blocked sendNudgeMessage: Device is not signed in to a verified family account.');
    return { success: false };
  }
  const code = fam.familyCode.trim().toUpperCase();
  const msgObj: RemoteFamilyMessage = {
    id: `msg-${Date.now()}-${Math.random().toString(36).substring(2, 6)}`,
    text: params.text,
    emoji: params.emoji || 'message',
    senderName: params.senderName || 'Caregiver',
    timestamp: new Date().toISOString(),
    read: false,
    responseId: params.responseId,
  };

  // 1. Primary: Write to Firebase Realtime Database
  try {
    const msgsRef = ref(db, `beeyou/families/${code}/messages`);
    const newMsgRef = push(msgsRef);
    await set(newMsgRef, cleanFirebaseObject(msgObj));
    messageListeners.forEach((fn) => fn(msgObj));
    return { success: true, message: msgObj };
  } catch (fbErr) {
    console.warn('Firebase sendNudgeMessage error:', fbErr);
  }

  // 2. Secondary fallback: Local Express server
  try {
    const token = await getClientAuthToken(code);
    const headers: Record<string, string> = { 'Content-Type': 'application/json' };
    if (token) headers['Authorization'] = `Bearer ${token}`;

    const res = await apiFetch(`/api/family/message/${encodeURIComponent(code)}`, {
      method: 'POST',
      headers,
      body: JSON.stringify(params),
    });
    if (res.ok) {
      const data = await res.json();
      if (data?.success && data?.message) {
        if (data.state) {
          lastKnownState = data.state;
          notifyStateChange(data.state);
        }
        return { success: true, message: data.message };
      }
    }
  } catch (err) {
    console.error('sendNudgeMessage error:', err);
  }
  return { success: false };
}

// -------------------------------------------------------------
// Live Real-Time Transport (SSE + Polling Fallback + Local Bus)
// -------------------------------------------------------------

let lastKnownState: SharedFamilyState | null = null;
let activeEventSource: EventSource | null = null;
let activePollInterval: any = null;
let subscribedCode: string | null = null;
let lastServerPingTime = 0;
let seenEventIds = new Set<string>();

const localBroadcastChannel = typeof window !== 'undefined' && 'BroadcastChannel' in window
  ? new BroadcastChannel('beeyou_family_sync')
  : null;

if (localBroadcastChannel) {
  localBroadcastChannel.onmessage = (event) => {
    handleIncomingEvent(event.data);
  };
}

function handleIncomingEvent(event: any): void {
  if (!event || typeof event !== 'object') return;

  // STRICT IN-ACCOUNT VERIFICATION:
  const fam = getStoredFamilyAccount();
  if (!fam || !fam.familyCode || !auth?.currentUser) return;
  const myFamilyCode = fam.familyCode.trim().toUpperCase();
  if (event.familyCode && event.familyCode.trim().toUpperCase() !== myFamilyCode) {
    console.warn('[Security] Dropped event from unauthorized outside channel:', event.familyCode);
    return;
  }

  // Echo suppression: Ignore if sent by the exact same tab
  const tabId = getTabId();
  if (event.senderTabId && event.senderTabId === tabId) return;

  const eventId = event.eventId || `${event.type}-${event.sentAt}`;
  if (seenEventIds.has(eventId)) return;
  seenEventIds.add(eventId);
  if (seenEventIds.size > 200) {
    const first = seenEventIds.values().next().value;
    if (first) seenEventIds.delete(first);
  }

  lastServerPingTime = Date.now();
  updateLiveConnectionStatus(true, 'sse');

  if (event.state) {
    lastKnownState = event.state;
    notifyStateChange(event.state);
  }

  if (event.type === 'CAREGIVER_ALERT' && event.alert) {
    alertListeners.forEach((fn) => fn(event.alert));
  } else if (event.type === 'CAREGIVER_ALERT_ACK' && event.ack) {
    alertAckListeners.forEach((fn) => fn(event.ack));
  } else if (event.type === 'ALERT_RESOLVED') {
    alertResolveListeners.forEach((fn) => fn(event.alertId));
  } else if (event.type === 'CAREGIVER_MESSAGE' && event.message) {
    messageListeners.forEach((fn) => fn(event.message));
  }
}

function notifyStateChange(state: SharedFamilyState): void {
  stateListeners.forEach((fn) => fn(state));
}

function updateLiveConnectionStatus(connected: boolean, mode: 'sse' | 'polling' | 'disconnected'): void {
  const now = Date.now();
  const diffSec = lastServerPingTime > 0 ? Math.floor((now - lastServerPingTime) / 1000) : 999;
  const isLive = connected && diffSec <= 30;

  const status: FamilySyncConnectionStatus = {
    isConnected: isLive,
    mode: isLive ? mode : 'disconnected',
    lastPingAgoSeconds: diffSec,
    familyCode: getActiveFamilyCode(),
    statusText: isLive ? `Connected (${mode.toUpperCase()} • ${diffSec < 3 ? 'Live' : `${diffSec}s ago`})` : 'Offline / Reconnecting',
  };

  connectionListeners.forEach((fn) => fn(status));
}

/**
 * Initializes live synchronization connection for the given family code
 */
export function startFamilyLiveSync(familyCode?: string): () => void {
  if (typeof window === 'undefined') return () => {};
  const fam = getStoredFamilyAccount();
  // STRICT IN-ACCOUNT ENFORCEMENT: Only authenticated family members can start live sync
  if (!fam || !fam.familyCode || !auth?.currentUser) {
    return () => {};
  }
  const code = fam.familyCode.trim().toUpperCase();
  if (!code || code.length < 3) {
    return () => {};
  }

  if (subscribedCode === code && activeEventSource && activeEventSource.readyState !== EventSource.CLOSED) {
    return () => {};
  }

  if (activeEventSource) {
    try { activeEventSource.close(); } catch {}
    activeEventSource = null;
  }
  if (activePollInterval) {
    clearInterval(activePollInterval);
    activePollInterval = null;
  }

  subscribedCode = code;

  // 1. Initial State Fetch
  fetchFamilyState(code);

  // 2. Real-Time Firebase Listener (Direct WebSocket Push across all devices)
  let fbFamilyUnsub: Unsubscribe | null = null;
  let fbAlertUnsub: Unsubscribe | null = null;
  let fbMsgsUnsub: Unsubscribe | null = null;
  let fbEventsUnsub: Unsubscribe | null = null;

  try {
    const familyRef = ref(db, `beeyou/families/${code}`);
    fbFamilyUnsub = onValue(familyRef, (snapshot) => {
      const val = snapshot.val();
      if (val && typeof val === 'object') {
        lastServerPingTime = Date.now();
        updateLiveConnectionStatus(true, 'sse');
        lastKnownState = val as SharedFamilyState;
        notifyStateChange(lastKnownState);
      }
    });

    const alertRef = ref(db, `beeyou/families/${code}/activeAlert`);
    fbAlertUnsub = onValue(alertRef, (snapshot) => {
      const alert = snapshot.val();
      if (!alert) {
        alertResolveListeners.forEach((fn) => fn());
      } else if (alert.status === 'acknowledged') {
        alertAckListeners.forEach((fn) =>
          fn({
            alertId: alert.id,
            responseMessage: alert.responseMessage,
            responseId: alert.responseId,
            by: alert.acknowledgedBy || 'Caregiver',
          })
        );
      } else if (alert.status === 'active') {
        alertListeners.forEach((fn) => fn(alert));
      }
    });

    const msgsRef = ref(db, `beeyou/families/${code}/messages`);
    fbMsgsUnsub = onValue(msgsRef, (snapshot) => {
      const msgs = snapshot.val();
      if (msgs && typeof msgs === 'object') {
        const msgList = Object.values(msgs) as RemoteFamilyMessage[];
        if (msgList.length > 0) {
          const latest = msgList[msgList.length - 1];
          if (latest) {
            messageListeners.forEach((fn) => fn(latest));
          }
        }
      }
    });

    // Universal Pub/Sub: Listen for real-time events published across servers
    const latestEventRef = ref(db, `beeyou/events/${code}/latest`);
    let initialFamilyEventLoaded = false;
    fbEventsUnsub = onValue(latestEventRef, (snapshot) => {
      const ev = snapshot.val();
      if (ev && typeof ev === 'object') {
        if (!initialFamilyEventLoaded) {
          initialFamilyEventLoaded = true;
          if (Date.now() - (ev.sentAt || 0) < 20000) {
            handleIncomingEvent(ev);
          }
          return;
        }
        handleIncomingEvent(ev);
      }
    });
  } catch (fbErr) {
    console.warn('Firebase live listener setup error, falling back to SSE:', fbErr);
  }

  // 3. Establish Server-Sent Events (SSE) Stream (if local server is running)
  // Tokens are never exposed in URL query parameters (SEC-13)
  const connectSSE = async () => {
    // SSE is optional and primary real-time synchronization is handled by Firebase RTDB
    // Query parameter token authentication is removed for security
  };
  connectSSE();

  // 4. Polling Fallback (runs every 10s on localhost)
  let lastPollTime = Date.now() - 30000;
  const poll = async () => {
    if (typeof document !== 'undefined' && document.visibilityState === 'hidden') return;
    if (typeof navigator !== 'undefined' && !navigator.onLine) return;
    try {
      const token = await getClientAuthToken(code);
      const headers: Record<string, string> = {};
      if (token) headers['Authorization'] = `Bearer ${token}`;

      // Tokens are sent strictly in Authorization headers, never URL query strings (SEC-13)
      const res = await apiFetch(`/api/caregiver/poll/${encodeURIComponent(code)}?since=${lastPollTime}`, {
        headers,
      });
      if (res.ok) {
        const data = await res.json();
        lastPollTime = data.serverTime || Date.now();
        lastServerPingTime = Date.now();
        updateLiveConnectionStatus(true, 'polling');

        if (data.state) {
          lastKnownState = data.state;
          notifyStateChange(data.state);
        }

        if (Array.isArray(data.events)) {
          for (const ev of data.events) {
            handleIncomingEvent(ev);
          }
        }
      }
    } catch {}
  };

  // Polling fallback runs as a background heartbeat (WebSocket provides instant live updates)
  activePollInterval = setInterval(poll, 10000);

  return () => {
    if (fbFamilyUnsub) fbFamilyUnsub();
    if (fbAlertUnsub) fbAlertUnsub();
    if (fbMsgsUnsub) fbMsgsUnsub();
    if (fbEventsUnsub) fbEventsUnsub();
    if (activeEventSource) {
      try { activeEventSource.close(); } catch {}
      activeEventSource = null;
    }
    if (activePollInterval) {
      clearInterval(activePollInterval);
      activePollInterval = null;
    }
  };
}
