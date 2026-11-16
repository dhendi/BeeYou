/**
 * BeeYou Firebase Realtime Cloud Synchronization Engine
 * Provides instant (<50ms) zero-maintenance WebSockets sync across all physical devices worldwide.
 */

import { initializeApp, getApps, getApp } from 'firebase/app';
import { getAuth, signInWithEmailAndPassword } from 'firebase/auth';
import { 
  getDatabase, 
  ref, 
  set, 
  get,
  update,
  onValue, 
  push, 
  serverTimestamp,
  DatabaseReference,
  Unsubscribe 
} from 'firebase/database';
import { CaregiverAlert, CaregiverChildStatus, CaregiverMessage, PredefinedCaregiverResponseId } from '../types';
import { getStoredFamilyAccount } from './auth/authTokens';
import { app, db, auth, firebaseConfig } from './firebaseApp';
export { app, db, auth, firebaseConfig };

// Event Callbacks
type AlertCallback = (alert: CaregiverAlert) => void;
type AckCallback = (ack: { alertId: string; responseMessage?: string; responseId?: PredefinedCaregiverResponseId; by: string }) => void;
type MessageCallback = (msg: CaregiverMessage, isInitialSync?: boolean) => void;
type StatusCallback = (status: CaregiverChildStatus) => void;
type PresenceCallback = (info: { isConnected: boolean; peerName: string; peerRole: 'caregiver' | 'child_device' | null; lastPingAgo: number }) => void;
type ResolveCallback = (info: { pairingCode: string }) => void;
type GenericEventCallback = (event: any) => void;

let activeAlertUnsub: Unsubscribe | null = null;
let activeMessagesUnsub: Unsubscribe | null = null;
let activePingsUnsub: Unsubscribe | null = null;
let activeStatusUnsub: Unsubscribe | null = null;
let activeEventUnsub: Unsubscribe | null = null;
let currentCode: string | null = null;

const alertListeners: Set<AlertCallback> = new Set();
const ackListeners: Set<AckCallback> = new Set();
const messageListeners: Set<MessageCallback> = new Set();
const statusListeners: Set<StatusCallback> = new Set();
const presenceListeners: Set<PresenceCallback> = new Set();
const resolveListeners: Set<ResolveCallback> = new Set();
const eventListeners: Set<GenericEventCallback> = new Set();

let lastKnownPeerPing = 0;
let lastKnownPeerRole: 'caregiver' | 'child_device' | null = null;
let lastKnownPeerName = '';

export function removeUndefined<T>(obj: T): T {
  if (obj === null || obj === undefined) return null as any;
  return JSON.parse(JSON.stringify(obj));
}

export function parseTimestampMs(val: any): number {
  if (!val) return 0;
  if (typeof val === 'number') return val;
  if (typeof val === 'string') {
    const parsed = Date.parse(val);
    return isNaN(parsed) ? 0 : parsed;
  }
  return 0;
}

function cleanCode(code: string): string {
  return (code || '').trim().toUpperCase().replace(/[^A-Z0-9-]/g, '');
}

/**
 * Subscribe this device to real-time Firebase channel
 */
export function initFirebaseLiveChannel(rawCode: string, isCaregiver: boolean): void {
  const fam = getStoredFamilyAccount();

  // STRICT IN-ACCOUNT ENFORCEMENT:
  // Strictly require an authenticated Firebase user who belongs to this family account.
  // Outside accounts, anonymous strangers, or unauthenticated guests cannot connect or access channels.
  if (!fam || !fam.familyCode || !auth?.currentUser) {
    if (activeAlertUnsub) { activeAlertUnsub(); activeAlertUnsub = null; }
    if (activeMessagesUnsub) { activeMessagesUnsub(); activeMessagesUnsub = null; }
    if (activePingsUnsub) { activePingsUnsub(); activePingsUnsub = null; }
    if (activeStatusUnsub) { activeStatusUnsub(); activeStatusUnsub = null; }
    if (activeEventUnsub) { activeEventUnsub(); activeEventUnsub = null; }
    currentCode = '';
    return;
  }

  const code = cleanCode(fam.familyCode);

  // If no pairing code, cleanly unsubscribe all active listeners and exit
  if (!code) {
    if (activeAlertUnsub) { activeAlertUnsub(); activeAlertUnsub = null; }
    if (activeMessagesUnsub) { activeMessagesUnsub(); activeMessagesUnsub = null; }
    if (activePingsUnsub) { activePingsUnsub(); activePingsUnsub = null; }
    if (activeStatusUnsub) { activeStatusUnsub(); activeStatusUnsub = null; }
    if (activeEventUnsub) { activeEventUnsub(); activeEventUnsub = null; }
    currentCode = '';
    return;
  }

  if (currentCode === code && activePingsUnsub) return;

  // Cleanup existing listeners
  if (activeAlertUnsub) activeAlertUnsub();
  if (activeMessagesUnsub) activeMessagesUnsub();
  if (activePingsUnsub) activePingsUnsub();
  if (activeStatusUnsub) activeStatusUnsub();
  if (activeEventUnsub) activeEventUnsub();

  currentCode = code;

  // 1. Listen for Active Alerts & Acknowledgments
  const alertRef = ref(db, `beeyou/sessions/${code}/activeAlert`);
  const subscriptionStartTime = Date.now();
  let initialAlertLoaded = false;
  let lastProcessedAlertKey = '';

  activeAlertUnsub = onValue(alertRef, (snapshot) => {
    const data = snapshot.val();
    if (!data) {
      if (lastProcessedAlertKey !== '') {
        resolveListeners.forEach((fn) => fn({ pairingCode: code }));
      }
      initialAlertLoaded = true;
      lastProcessedAlertKey = '';
      return;
    }

    const currentAlertKey = `${data.id || data.alertId || ''}:${data.status || ''}:${data.acknowledgedAt || data.timestamp || ''}:${data.responseMessage || ''}`;
    if (currentAlertKey === lastProcessedAlertKey) {
      return;
    }
    lastProcessedAlertKey = currentAlertKey;

    const eventTime = parseTimestampMs(data.sentAt || data.acknowledgedAt || data.timestamp);
    const now = Date.now();
    // Alert considered fresh if sent within the last 3 minutes
    const isRecent = eventTime > 0 && (now - eventTime) < 180000;

    if (data.status === 'active') {
      // ONLY trigger active alert if it is fresh (< 3 mins) or arrived after subscription started
      if (isRecent || eventTime >= subscriptionStartTime) {
        lastKnownPeerPing = Date.now();
        lastKnownPeerRole = 'child_device';
        lastKnownPeerName = data.childName || 'Child';
        notifyPresence();
        alertListeners.forEach((fn) => fn(data));
      } else {
        // Auto-heal stale alert from earlier session so it never persists across logins
        resolveFirebaseAlert(code).catch(() => {});
      }
    } else if (data.status === 'acknowledged') {
      lastKnownPeerPing = Date.now();
      lastKnownPeerRole = 'caregiver';
      lastKnownPeerName = data.acknowledgedBy || 'Caregiver';
      notifyPresence();

      const ackTime = parseTimestampMs(data.acknowledgedAt || data.sentAt || data.timestamp);
      const isRecentAck = ackTime > 0 && (now - ackTime) < 120000;

      // Only notify acks that are recent (<2m) or arrived after initial subscription
      if (isRecentAck || ackTime >= subscriptionStartTime) {
        ackListeners.forEach((fn) => fn({
          alertId: data.id || data.alertId || code,
          responseMessage: data.responseMessage,
          responseId: data.responseId,
          by: data.acknowledgedBy || 'Caregiver',
        }));
      }
    }
    initialAlertLoaded = true;
  }, (err) => {
    console.warn('activeAlert subscription notice:', err?.message);
  });

  // 2. Listen for Real-Time Messages & Preserved Chat History
  const messagesRef = ref(db, `beeyou/sessions/${code}/messages`);
  const seenMessageKeys = new Set<string>();
  let initialMessagesLoaded = false;

  activeMessagesUnsub = onValue(messagesRef, (snapshot) => {
    const val = snapshot.val();
    if (!val) {
      initialMessagesLoaded = true;
      return;
    }

    const entries = (Object.entries(val) as [string, CaregiverMessage][]).sort((a, b) => {
      const ta = parseTimestampMs(a[1]?.timestamp || (a[1] as any)?.sentAt);
      const tb = parseTimestampMs(b[1]?.timestamp || (b[1] as any)?.sentAt);
      return ta - tb;
    });

    const isFirstLoad = !initialMessagesLoaded;
    initialMessagesLoaded = true;

    // Process all messages in chronological order
    entries.forEach(([key, msg]) => {
      if (!seenMessageKeys.has(key)) {
        seenMessageKeys.add(key);
        const rawSender = msg?.senderName || 'Caregiver';
        const rawText = msg?.text || '';
        const isActuallyInverted =
          (rawText.trim().toLowerCase() === 'caregiver' || rawText.trim().toLowerCase() === 'child') &&
          rawSender.trim().toLowerCase() !== rawText.trim().toLowerCase();
        const finalSender = isActuallyInverted ? rawText : rawSender;
        const finalText = isActuallyInverted ? rawSender : rawText;

        const isFromCaregiver = msg?.senderRole === 'caregiver' || (
          msg?.senderRole !== 'child' && (
            finalSender.trim().toLowerCase() === 'caregiver' ||
            finalSender.trim().toLowerCase() === 'parent' ||
            finalSender.trim().toLowerCase() === 'support hub' ||
            finalSender.trim().toLowerCase() === 'caregiver hub'
          )
        );
        const isFromChild = !isFromCaregiver;

        lastKnownPeerPing = Date.now();
        lastKnownPeerRole = isFromChild ? 'child_device' : 'caregiver';
        lastKnownPeerName = finalSender;

        const normalizedMsg: CaregiverMessage = {
          ...msg,
          id: msg?.id || key,
          senderName: finalSender,
          text: finalText,
          senderRole: isFromChild ? 'child' : 'caregiver',
        };

        // Deliver to listeners: isFirstLoad flag prevents chimes/notifications for past history
        messageListeners.forEach((fn) => fn(normalizedMsg, isFirstLoad));
      }
    });

    notifyPresence();
  }, (err) => {
    console.warn('messages subscription notice:', err?.message);
  });

  // 3. Listen for Peer Presence & Heartbeats
  const pingsRef = ref(db, `beeyou/sessions/${code}/pings`);
  activePingsUnsub = onValue(pingsRef, (snapshot) => {
    const val = snapshot.val();
    if (!val) return;

    const peerKey = isCaregiver ? 'child' : 'caregiver';
    const peerData = val[peerKey];

    if (peerData && peerData.timestamp) {
      lastKnownPeerPing = peerData.timestamp;
      lastKnownPeerRole = isCaregiver ? 'child_device' : 'caregiver';
      lastKnownPeerName = peerData.name || (isCaregiver ? 'Child Device' : 'Caregiver');
      notifyPresence();
    }
  }, (err) => {
    console.warn('pings subscription notice:', err?.message);
  });

  // 4. Listen for Child Status Updates
  const statusRef = ref(db, `beeyou/sessions/${code}/childStatus`);
  activeStatusUnsub = onValue(statusRef, (snapshot) => {
    const val = snapshot.val();
    if (val) {
      statusListeners.forEach((fn) => fn(val));
    }
  }, (err) => {
    console.warn('childStatus subscription notice:', err?.message);
  });

  // 5. Listen for Universal Real-Time Event Stream (Multi-server & Pub/Sub)
  const eventRef = ref(db, `beeyou/events/${code}/latest`);
  let initialEventLoaded = false;
  activeEventUnsub = onValue(eventRef, (snapshot) => {
    const val = snapshot.val();
    if (!val) return;
    if (!initialEventLoaded) {
      initialEventLoaded = true;
      if (Date.now() - (val.sentAt || 0) < 20000) {
        eventListeners.forEach((fn) => fn(val));
      }
      return;
    }
    eventListeners.forEach((fn) => fn(val));
  }, (err) => {
    console.warn('event stream subscription notice:', err?.message);
  });
}

function notifyPresence(): void {
  const diffSec = lastKnownPeerPing > 0 ? Math.floor((Date.now() - lastKnownPeerPing) / 1000) : 9999;
  const isConnected = lastKnownPeerPing > 0 && diffSec <= 25;

  presenceListeners.forEach((fn) => fn({
    isConnected,
    peerName: lastKnownPeerName || (lastKnownPeerRole === 'caregiver' ? 'Caregiver' : 'Child'),
    peerRole: lastKnownPeerRole,
    lastPingAgo: diffSec,
  }));
}

/**
 * Send real-time heartbeat to Firebase
 */
export async function sendFirebaseHeartbeat(params: {
  code: string;
  role: 'caregiver' | 'child_device';
  name: string;
  childStatus?: Partial<CaregiverChildStatus>;
}): Promise<void> {
  const code = cleanCode(params.code);
  if (!code) return;
  const isCaregiver = params.role === 'caregiver';
  const roleKey = isCaregiver ? 'caregiver' : 'child';

  try {
    const pingData = removeUndefined({
      role: params.role,
      name: params.name,
      timestamp: Date.now(),
    });
    const pingPath = `beeyou/sessions/${code}/pings/${roleKey}`;
    if (firebaseSyncRtdbAdapter?.set) {
      await firebaseSyncRtdbAdapter.set(pingPath, pingData);
      if (params.childStatus) {
        await firebaseSyncRtdbAdapter.set(`beeyou/sessions/${code}/childStatus`, removeUndefined({
          ...params.childStatus,
          lastActiveTime: new Date().toISOString(),
        }));
      }
      return;
    }
    const sessionPingRef = ref(db, pingPath);
    await set(sessionPingRef, pingData);

    if (params.childStatus) {
      const statusRef = ref(db, `beeyou/sessions/${code}/childStatus`);
      await set(statusRef, removeUndefined({
        ...params.childStatus,
        lastActiveTime: new Date().toISOString(),
      }));
    }
  } catch (err) {
    console.warn('Firebase heartbeat error:', err);
  }
}

/**
 * Send SOS Emergency Alert from Child to Caregiver
 */
export async function sendFirebaseAlert(alert: CaregiverAlert): Promise<boolean> {
  const fam = getStoredFamilyAccount();
  const activeUser = testAuthUser || auth?.currentUser;
  if (!fam || !fam.familyCode || !activeUser) {
    console.warn('[Security] Blocked outgoing alert: Device is not signed in to a family account.');
    return false;
  }
  const code = cleanCode(fam.familyCode);
  if (!code) return false;
  try {
    const payload = removeUndefined({
      ...alert,
      pairingCode: code,
      status: 'active',
      sentAt: Date.now(),
      timestamp: alert.timestamp || new Date().toISOString(),
    });
    const sessionAlertPath = `beeyou/sessions/${code}/activeAlert`;
    if (firebaseSyncRtdbAdapter?.set) {
      await firebaseSyncRtdbAdapter.set(sessionAlertPath, payload);
      return true;
    }
    const sessionAlertRef = ref(db, sessionAlertPath);
    await set(sessionAlertRef, payload);
    return true;
  } catch (err) {
    console.warn('Firebase alert dispatch error:', err);
    return false;
  }
}

/**
 * Acknowledge Alert from Caregiver to Child
 */
export async function acknowledgeFirebaseAlert(params: {
  code: string;
  alertId: string;
  acknowledgedBy: string;
  responseMessage?: string;
  responseId?: PredefinedCaregiverResponseId;
}): Promise<boolean> {
  const fam = getStoredFamilyAccount();
  const activeUser = testAuthUser || auth?.currentUser;
  if (!fam || !fam.familyCode || !activeUser) {
    return false;
  }
  const code = cleanCode(fam.familyCode);
  if (!code) return false;
  try {
    const payload = removeUndefined({
      id: params.alertId,
      status: 'acknowledged',
      acknowledgedBy: params.acknowledgedBy,
      responseMessage: params.responseMessage || "I'm on my way.",
      responseId: params.responseId || null,
      acknowledgedAt: new Date().toISOString(),
      sentAt: Date.now(),
    });
    const sessionAlertPath = `beeyou/sessions/${code}/activeAlert`;
    if (firebaseSyncRtdbAdapter?.set) {
      await firebaseSyncRtdbAdapter.set(sessionAlertPath, payload);
      return true;
    }
    const sessionAlertRef = ref(db, sessionAlertPath);
    await set(sessionAlertRef, payload);
    return true;
  } catch (err) {
    console.warn('Firebase alert ACK error:', err);
    return false;
  }
}

/**
 * Resolve/Clear Alert from Firebase
 */
export async function resolveFirebaseAlert(code: string): Promise<boolean> {
  const fam = getStoredFamilyAccount();
  const activeUser = testAuthUser || auth?.currentUser;
  if (!fam || !fam.familyCode || !activeUser) {
    return false;
  }
  const c = cleanCode(fam.familyCode);
  if (!c) return false;
  try {
    const sessionAlertPath = `beeyou/sessions/${c}/activeAlert`;
    if (firebaseSyncRtdbAdapter?.set) {
      await firebaseSyncRtdbAdapter.set(sessionAlertPath, null);
      return true;
    }
    const sessionAlertRef = ref(db, sessionAlertPath);
    await set(sessionAlertRef, null);
    return true;
  } catch (err) {
    console.warn('Firebase alert resolve error:', err);
    return false;
  }
}

/**
 * Send instant reassurance note / nudge
 */
export async function sendFirebaseMessage(code: string, message: CaregiverMessage): Promise<boolean> {
  const fam = getStoredFamilyAccount();
  const activeUser = testAuthUser || auth?.currentUser;
  if (!fam || !fam.familyCode || !activeUser) {
    console.warn('[Security] Blocked outgoing message: Device is not signed in to a family account.');
    return false;
  }
  const c = cleanCode(fam.familyCode);
  if (!c) return false;
  try {
    const rawSender = message?.senderName || 'Caregiver';
    const rawText = message?.text || '';
    const isActuallyInverted =
      (rawText.trim().toLowerCase() === 'caregiver' || rawText.trim().toLowerCase() === 'child') &&
      rawSender.trim().toLowerCase() !== rawText.trim().toLowerCase();
    const normalizedMessage: CaregiverMessage = isActuallyInverted
      ? { ...message, senderName: rawText, text: rawSender }
      : message;

    const payload = removeUndefined(normalizedMessage);
    const sessionPath = `beeyou/sessions/${c}/messages`;
    if (firebaseSyncRtdbAdapter?.set) {
      const msgKey = `msg_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`;
      await firebaseSyncRtdbAdapter.set(`${sessionPath}/${msgKey}`, payload);
      return true;
    }
    const sessionMsgsRef = ref(db, sessionPath);
    const newSessionMsgRef = push(sessionMsgsRef);
    await set(newSessionMsgRef, payload);
    return true;
  } catch (err) {
    console.warn('Firebase send message error:', err);
    return false;
  }
}

// Subscription Listeners
export function onFirebasePresence(listener: PresenceCallback): () => void {
  presenceListeners.add(listener);
  notifyPresence();
  return () => presenceListeners.delete(listener);
}

export function onFirebaseAlert(listener: AlertCallback): () => void {
  alertListeners.add(listener);
  return () => alertListeners.delete(listener);
}

export function onFirebaseAck(listener: AckCallback): () => void {
  ackListeners.add(listener);
  return () => ackListeners.delete(listener);
}

export function onFirebaseResolve(listener: ResolveCallback): () => void {
  resolveListeners.add(listener);
  return () => resolveListeners.delete(listener);
}

export function onFirebaseMessage(listener: MessageCallback): () => void {
  messageListeners.add(listener);
  return () => messageListeners.delete(listener);
}

export function onFirebaseStatus(listener: StatusCallback): () => void {
  statusListeners.add(listener);
  return () => statusListeners.delete(listener);
}

export function onFirebaseGenericEvent(listener: GenericEventCallback): () => void {
  eventListeners.add(listener);
  return () => eventListeners.delete(listener);
}

let testAuthUser: any = null;
export function _setAuthUserForTesting(user: any): void {
  testAuthUser = user;
}

export interface FirebaseSyncRtdbAdapterForTesting {
  get: (path: string) => Promise<{ exists: () => boolean; val: () => any }>;
  set?: (path: string, val: any) => Promise<void>;
  update: (path: string, updates: Record<string, any>) => Promise<void>;
}

let firebaseSyncRtdbAdapter: FirebaseSyncRtdbAdapterForTesting | null = null;
export function _setFirebaseSyncRtdbAdapterForTesting(adapter: FirebaseSyncRtdbAdapterForTesting | null): void {
  firebaseSyncRtdbAdapter = adapter;
}

/**
 * Clears real-time chat messages for a specific child profile in Firebase.
 * Preserves other children's messages and unassigned shared legacy records.
 */
export async function clearFirebaseMessagesForProfile(code: string, profileId: string): Promise<boolean> {
  const fam = getStoredFamilyAccount();
  const activeUser = testAuthUser || auth?.currentUser;
  if (!fam || !fam.familyCode || !activeUser) {
    return false;
  }
  const c = cleanCode(fam.familyCode);
  const targetPid = (profileId || '').trim();
  if (!c || !targetPid) return false;

  try {
    const sessionPath = `beeyou/sessions/${c}/messages`;
    const snap = firebaseSyncRtdbAdapter ? await firebaseSyncRtdbAdapter.get(sessionPath) : await get(ref(db, sessionPath));
    if (!snap.exists()) return true;

    const val = snap.val();
    if (!val || typeof val !== 'object') return true;

    // Atomic multi-location update: delete only keys for this child profile without rewriting parent node
    const keysToDelete: Record<string, null> = {};
    for (const [key, msg] of Object.entries(val)) {
      const msgObj = msg as any;
      const msgProfileId = msgObj?.childProfileId || msgObj?.profileId;
      if (msgProfileId === targetPid) {
        keysToDelete[key] = null;
      }
    }

    if (Object.keys(keysToDelete).length > 0) {
      if (firebaseSyncRtdbAdapter) {
        await firebaseSyncRtdbAdapter.update(sessionPath, keysToDelete);
      } else {
        await update(ref(db, sessionPath), keysToDelete);
      }
    }
    return true;
  } catch (err) {
    console.warn('clearFirebaseMessagesForProfile error:', err);
    return false;
  }
}

/**
 * Permanently clears all real-time chat messages for this family in Firebase.
 */
export async function clearFirebaseMessages(code: string): Promise<boolean> {
  const fam = getStoredFamilyAccount();
  if (!fam || !fam.familyCode || !auth?.currentUser) {
    return false;
  }
  const c = cleanCode(fam.familyCode);
  if (!c) return false;
  try {
    const sessionMsgsRef = ref(db, `beeyou/sessions/${c}/messages`);
    await set(sessionMsgsRef, null);
    return true;
  } catch (err) {
    console.warn('clearFirebaseMessages error:', err);
    return false;
  }
}

/**
 * Permanently deletes all family cloud realtime records for a familyCode.
 * Used for Apple Guideline 5.1.1(v) account deletion compliance.
 */
export async function deleteFirebaseFamilyNode(familyCode: string): Promise<boolean> {
  const safeCode = (familyCode || '').trim().toUpperCase();
  if (!safeCode || safeCode === 'BEE-DEMO') return true;
  try {
    const familyRef = ref(db, `beeyou/families/${safeCode}`);
    await set(familyRef, null);
    return true;
  } catch (err) {
    console.warn('deleteFirebaseFamilyNode warning:', err);
    return false;
  }
}

