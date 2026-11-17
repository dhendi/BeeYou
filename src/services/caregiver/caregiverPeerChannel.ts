// Consolidate to Firebase Realtime Database primary WebSocket transport (PeerJS removed for reliability)
import { 
  CaregiverAlert, 
  CaregiverMessage, 
  CaregiverChildStatus, 
  PredefinedCaregiverResponseId 
} from '../../types';
import {
  initFirebaseLiveChannel,
  sendFirebaseHeartbeat,
  sendFirebaseAlert,
  acknowledgeFirebaseAlert,
  resolveFirebaseAlert,
  sendFirebaseMessage,
  clearFirebaseMessages,
  onFirebasePresence,
  onFirebaseAlert,
  onFirebaseAck,
  onFirebaseMessage,
  onFirebaseStatus,
  onFirebaseResolve,
  onFirebaseGenericEvent,
  parseTimestampMs
} from '../firebaseSync';
import { getClientAuthToken, clearClientAuthToken, getStoredFamilyAccount, auth } from '../authService';
import {
  getTabId,
  getDeviceId,
  getPairingCode,
  saveAlertToHistory,
  triggerWebNotification,
  getOfflineAlertQueue,
  removeAlertFromOfflineQueue,
  PAIRING_KEY,
  LOCAL_SESSION_KEY,
  ACTIVE_ALERT_KEY
} from './caregiverStorage';
import { apiFetch, resolveApiUrl } from '../apiClient';

// Setup local broadcast channel for same-device instant multi-tab communication
let broadcastChannel: BroadcastChannel | null = null;
if (typeof window !== 'undefined' && 'BroadcastChannel' in window) {
  try {
    broadcastChannel = new BroadcastChannel('beeyou_caregiver_channel');
  } catch (e) {
    console.warn('BroadcastChannel not available:', e);
  }
}

let activePeer: any = null;
let activePeerConn: any = null;
let activeEventSource: EventSource | null = null;
let activePollingInterval: any = null;
let currentSubscribedCode: string | null = null;

// Track processed events to prevent duplicate callbacks between SSE and polling
const seenEventIds = new Set<string>();

function isEventAlreadyProcessed(envelope: any): boolean {
  if (!envelope) return true;
  // Give priority to entity semantic ID over arbitrary envelope.eventId
  // This ensures identical alerts/acks arriving via Firebase, SSE, WebRTC, and polling match the same key
  const id = (envelope.type === 'ALERT_RESOLVED' ? `resolved-${envelope.alertId || envelope.pairingCode || 'active'}` : null)
    || (envelope.ack ? `ack-${envelope.ack.alertId || ''}-${envelope.ack.responseMessage || ''}` : null)
    || (envelope.alert?.id ? `alert-${envelope.alert.id}-${envelope.alert.status || 'active'}` : null)
    || (envelope.message?.id ? `msg-${envelope.message.id}` : null)
    || envelope.eventId;
  if (!id) return false;
  if (seenEventIds.has(id)) return true;
  seenEventIds.add(id);
  if (seenEventIds.size > 300) {
    const first = seenEventIds.values().next().value;
    if (first) seenEventIds.delete(first);
  }
  return false;
}

// Track last known pings
let lastPeerPingTimestamp = 0;
let lastPeerRole: 'child_device' | 'caregiver' | null = null;
let lastPeerName: string = '';

export interface ConnectionStatusInfo {
  isConnected: boolean;
  peerRole: 'child_device' | 'caregiver' | null;
  peerName: string;
  lastPingAgoSeconds: number;
  statusText: string;
  pairingCode: string;
}

export type ConnectionStatusListener = (status: ConnectionStatusInfo) => void;
const connectionStatusListeners: Set<ConnectionStatusListener> = new Set();

export function onConnectionStatusChange(listener: ConnectionStatusListener): () => void {
  connectionStatusListeners.add(listener);
  // Immediate trigger with current status
  listener(getLiveConnectionStatus());
  return () => connectionStatusListeners.delete(listener);
}

export function getLiveConnectionStatus(): ConnectionStatusInfo {
  const code = getPairingCode();
  const now = Date.now();
  const diffSec = lastPeerPingTimestamp > 0 ? Math.floor((now - lastPeerPingTimestamp) / 1000) : 9999;
  const isConnected = lastPeerPingTimestamp > 0 && diffSec <= 25;

  let statusText = 'Not Connected';
  if (isConnected) {
    statusText = `Connected (${diffSec < 4 ? 'Live' : `${diffSec}s ago`})`;
  } else if (lastPeerPingTimestamp > 0) {
    statusText = `Last seen ${diffSec > 60 ? `${Math.floor(diffSec / 60)}m ago` : `${diffSec}s ago`}`;
  }

  return {
    isConnected,
    peerRole: lastPeerRole,
    peerName: lastPeerName || (lastPeerRole === 'caregiver' ? 'Caregiver Device' : 'Child Tablet'),
    lastPingAgoSeconds: diffSec,
    statusText,
    pairingCode: code,
  };
}

export function notifyConnectionStatus(): void {
  const status = getLiveConnectionStatus();
  connectionStatusListeners.forEach((fn) => fn(status));
}

// Check connection status periodically (every 3s)
if (typeof window !== 'undefined') {
  setInterval(() => {
    if (typeof document !== 'undefined' && document.visibilityState === 'hidden') return;
    notifyConnectionStatus();
  }, 3000);
}

export function isCurrentDeviceCaregiver(): boolean {
  if (typeof window === 'undefined') return false;
  if (window.location?.port === '3001' || window.location?.pathname?.startsWith('/caregiver')) return true;
  const searchStr = window.location?.search || '';
  const params = new URLSearchParams(searchStr);
  if (params.get('role') === 'caregiver' || params.get('mode') === 'caregiver') return true;
  if (params.get('role') === 'child') return false;
  const sess = sessionStorage.getItem('beeyou_active_device_view');
  if (sess === 'caregiver') return true;
  if (sess === 'child') return false;
  return localStorage.getItem('beeyou_user_role') === 'caregiver';
}

/**
 * Publishes an event to Firebase Realtime Database, WebRTC DataChannel, and local BroadcastChannel
 */
export async function publishCloudEvent(code: string, eventData: Record<string, any>): Promise<boolean> {
  const fam = getStoredFamilyAccount();
  if (!fam || !fam.familyCode || !auth?.currentUser) {
    // STRICT IN-ACCOUNT ENFORCEMENT: Strictly block outgoing events if not logged into an authenticated family account
    return false;
  }
  const safeCode = fam.familyCode.trim().toUpperCase();
  const myDeviceId = getDeviceId();
  const myTabId = getTabId();
  const eventId = `ev-${Date.now()}-${Math.random().toString(36).substring(2, 8)}`;

  const envelope: any = {
    ...eventData,
    eventId,
    senderDeviceId: myDeviceId,
    senderTabId: myTabId,
    pairingCode: safeCode,
    sentAt: Date.now(),
  };

  // Mark as seen locally in this tab to prevent self-processing
  seenEventIds.add(eventId);

  // 1. Local BroadcastChannel for zero-latency multi-tab on same machine
  if (broadcastChannel) {
    try {
      broadcastChannel.postMessage(envelope);
    } catch (e) {}
  }

  // 2. Direct WebRTC DataChannel (0ms live peer delivery across devices)
  let webrtcSent = false;
  if (activePeerConn && activePeerConn.open) {
    try {
      activePeerConn.send(envelope);
      webrtcSent = true;
    } catch (e) {}
  }

  // If device is standalone / unpaired, skip remote network calls
  if (!safeCode || safeCode.length < 3) {
    return webrtcSent;
  }

  let fbSent = false;
  // 3. Firebase Realtime Cloud Sync (Primary <50ms Cloud WebSocket Engine)
  try {
    if (envelope.type === 'CAREGIVER_ALERT' && envelope.alert) {
      fbSent = await sendFirebaseAlert(envelope.alert);
    } else if (envelope.type === 'CAREGIVER_ALERT_ACK' && envelope.ack) {
      await acknowledgeFirebaseAlert({
        code: safeCode,
        alertId: envelope.ack.alertId,
        acknowledgedBy: envelope.ack.by,
        responseMessage: envelope.ack.responseMessage,
        responseId: envelope.ack.responseId,
      });
      fbSent = true;
    } else if (envelope.type === 'CAREGIVER_MESSAGE' && envelope.message) {
      fbSent = await sendFirebaseMessage(safeCode, envelope.message);
    } else if (envelope.type === 'CHILD_HEARTBEAT' || envelope.type === 'CAREGIVER_HEARTBEAT') {
      sendFirebaseHeartbeat({
        code: safeCode,
        role: envelope.role || (envelope.type === 'CHILD_HEARTBEAT' ? 'child_device' : 'caregiver'),
        name: envelope.name || 'User',
        childStatus: envelope.childStatus,
      });
      fbSent = true;
    }
  } catch (e) {
    fbSent = false;
  }

  let serverSent = false;
  // 4. Direct Server Event Relay (/api/caregiver/event)
  try {
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 3500);

    const token = await getClientAuthToken(safeCode);
    const headers: Record<string, string> = { 'Content-Type': 'application/json' };
    if (token) headers['Authorization'] = `Bearer ${token}`;

    const res = await apiFetch('/api/caregiver/event', {
      method: 'POST',
      headers,
      body: JSON.stringify(envelope),
      signal: controller.signal,
    });
    clearTimeout(timeoutId);
    if (res && res.ok) {
      serverSent = true;
    }
  } catch (e) {
    serverSent = false;
  }

  return fbSent || serverSent || webrtcSent;
}

/**
 * Caregiver device confirms physical receipt of the alert (delivery receipt)
 */
export async function confirmCaregiverAlertDelivered(
  code: string,
  alertId: string,
  deviceId?: string
): Promise<void> {
  const safeCode = (code || getPairingCode()).trim().toUpperCase();
  if (!safeCode || !alertId) return;

  const deliveryData = {
    alertId,
    deliveredAt: new Date().toISOString(),
    deviceId: deviceId || getDeviceId(),
  };

  // 1. Firebase Cloud & Multi-channel Relay
  await publishCloudEvent(safeCode, {
    type: 'CAREGIVER_ALERT_DELIVERED',
    pairingCode: safeCode,
    delivery: deliveryData,
  });

  // 2. Direct Server fallback
  try {
    const token = await getClientAuthToken(safeCode);
    const headers: Record<string, string> = { 'Content-Type': 'application/json' };
    if (token) headers['Authorization'] = `Bearer ${token}`;

    apiFetch('/api/caregiver/alert/delivered', {
      method: 'POST',
      headers,
      body: JSON.stringify({
        pairingCode: safeCode,
        alertId,
        deviceId: deliveryData.deviceId,
      }),
    }).catch(() => {});
  } catch (err) {
    console.warn('Confirm alert delivered error:', err);
  }
}

/**
 * Sets a custom pairing code and subscribes to cloud channel
 */
export function setPairingCode(newCode: string): void {
  if (typeof window !== 'undefined' || typeof localStorage !== 'undefined') {
    if (newCode && newCode.trim()) {
      try {
        localStorage.removeItem('beeyou_caregiver_unlinked');
      } catch {}
      const fam = getStoredFamilyAccount();
      // Strictly lock pairing to the authenticated family account code
      const safe = fam?.familyCode ? fam.familyCode.trim().toUpperCase() : newCode.trim().toUpperCase();
      try {
        localStorage.setItem(PAIRING_KEY, safe);
        localStorage.setItem('beeyou_device_linked_code', safe);
      } catch {}
      subscribeToCloudChannel(safe);
    } else {
      unlinkCaregiverDevice();
    }
  }
}

let lastPollTimestamp = 0;
let lastPolledAlertSignature = '';

export function resetPolledAlertSignature(): void {
  lastPolledAlertSignature = '';
}

let firebaseUnsubs: Array<() => void> = [];

/**
 * Cleanly detaches from all active cloud sync channels, WebRTC peers, SSE streams, and polling timers.
 */
export function disconnectCloudSync(): void {
  if (activePeer) {
    try { activePeer.destroy(); } catch {}
    activePeer = null;
    activePeerConn = null;
  }
  if (activeEventSource) {
    try { activeEventSource.close(); } catch {}
    activeEventSource = null;
  }
  if (activePollingInterval) {
    clearTimeout(activePollingInterval);
    clearInterval(activePollingInterval);
    activePollingInterval = null;
  }
  firebaseUnsubs.forEach((unsub) => {
    try { unsub(); } catch {}
  });
  firebaseUnsubs = [];
  currentSubscribedCode = '';
}

/**
 * Cleanly unlinks and disconnects caregiver companion device:
 * 1. Detaches active listeners, subscriptions, polling timers and WebRTC peers
 * 2. Clears local pairing code keys and active companion session
 * 3. Notifies connection status as 'disconnected'
 * 4. Preserves family login and does NOT revoke family members
 */
export function unlinkCaregiverDevice(): void {
  disconnectCloudSync();
  lastPeerPingTimestamp = 0;
  lastPeerRole = null;
  lastPeerName = '';
  if (typeof window !== 'undefined' || typeof localStorage !== 'undefined') {
    try {
      localStorage.setItem('beeyou_caregiver_unlinked', 'true');
      localStorage.removeItem(PAIRING_KEY);
      localStorage.removeItem('beeyou_device_linked_code');
      localStorage.removeItem('beeyou_temporary_pairing_session');
      localStorage.removeItem(LOCAL_SESSION_KEY);
      localStorage.removeItem('beeyou_active_caregiver_alert');
    } catch {}
  }
  notifyConnectionStatus();
}

/**
 * Flushes offline alert queue when connectivity resumes
 */
export async function flushOfflineAlertQueue(): Promise<void> {
  if (typeof window === 'undefined') return;
  if (typeof navigator !== 'undefined' && !navigator.onLine) return;

  const queue = getOfflineAlertQueue();
  if (queue.length === 0) return;

  for (const queuedAlert of queue) {
    try {
      const code = queuedAlert.pairingCode || getPairingCode();
      if (!code) continue;

      const dispatchedAlert: CaregiverAlert = {
        ...queuedAlert,
        deliveryStatus: 'dispatched',
        dispatchedAt: new Date().toISOString(),
      };

      await publishCloudEvent(code, {
        type: 'CAREGIVER_ALERT',
        alert: dispatchedAlert,
        pairingCode: code,
      });

      const token = await getClientAuthToken(code);
      const headers: Record<string, string> = { 'Content-Type': 'application/json' };
      if (token) headers['Authorization'] = `Bearer ${token}`;

      const res = await apiFetch('/api/caregiver/alert', {
        method: 'POST',
        headers,
        body: JSON.stringify({
          id: queuedAlert.id,
          pairingCode: code,
          childName: queuedAlert.childName,
          emotion: queuedAlert.emotion,
          alertId: queuedAlert.alertId,
          label: queuedAlert.label,
          emoji: queuedAlert.emoji,
          location: queuedAlert.location,
          note: queuedAlert.note,
        }),
      });

      if (res.ok) {
        removeAlertFromOfflineQueue(queuedAlert.id);
        const activeRaw = localStorage.getItem(ACTIVE_ALERT_KEY);
        if (activeRaw) {
          const active = JSON.parse(activeRaw);
          if (active.id === queuedAlert.id) {
            active.deliveryStatus = 'dispatched';
            active.dispatchedAt = new Date().toISOString();
            localStorage.setItem(ACTIVE_ALERT_KEY, JSON.stringify(active));
          }
        }
      }
    } catch (e) {
      console.warn('Failed to flush offline alert:', queuedAlert.id, e);
    }
  }
}

/**
 * Subscribes to the live cloud channel (Firebase Realtime DB + WebRTC PeerJS + Server SSE stream + Short-polling backup)
 */
export function subscribeToCloudChannel(code?: string): void {
  if (typeof window === 'undefined') return;
  const fam = getStoredFamilyAccount();

  // STRICT IN-ACCOUNT ENFORCEMENT:
  // Real-time messaging and emergency alerts are strictly restricted to authenticated family members.
  // Outside accounts, anonymous strangers, or unauthenticated guests cannot connect or access channels.
  if (!fam || !fam.familyCode || !auth?.currentUser) {
    disconnectCloudSync();
    return;
  }

  const safeCode = fam.familyCode.trim().toUpperCase();

  const subscribeStartTime = Date.now();
  lastPollTimestamp = Date.now();

  // 1. Primary: Firebase Realtime Database WebSocket listeners
  try {
    const isCaregiver = isCurrentDeviceCaregiver();
    initFirebaseLiveChannel(safeCode, isCaregiver);

    // Clean up previous listeners if any
    firebaseUnsubs.forEach((unsub) => {
      try { unsub(); } catch {}
    });
    firebaseUnsubs = [];

    firebaseUnsubs.push(
      onFirebasePresence((p) => {
        if (p.isConnected) {
          lastPeerPingTimestamp = Math.max(lastPeerPingTimestamp, Date.now() - (p.lastPingAgo * 1000));
          lastPeerRole = p.peerRole;
          lastPeerName = p.peerName;
          notifyConnectionStatus();
        }
      })
    );

    firebaseUnsubs.push(
      onFirebaseAlert((alert) => {
        handleIncomingSyncEnvelope({
          type: 'CAREGIVER_ALERT',
          alert,
          pairingCode: safeCode,
        });
      })
    );

    firebaseUnsubs.push(
      onFirebaseAck((ack) => {
        handleIncomingSyncEnvelope({
          type: 'CAREGIVER_ALERT_ACK',
          ack,
          pairingCode: safeCode,
        });
      })
    );

    firebaseUnsubs.push(
      onFirebaseMessage((msg, isInitialSync) => {
        handleIncomingSyncEnvelope({
          type: 'CAREGIVER_MESSAGE',
          message: msg,
          pairingCode: safeCode,
          isInitialSync,
        });
      })
    );

    firebaseUnsubs.push(
      onFirebaseStatus((status) => {
        handleIncomingSyncEnvelope({
          type: 'CHILD_STATUS_UPDATE',
          status,
          pairingCode: safeCode,
        });
      })
    );

    firebaseUnsubs.push(
      onFirebaseResolve((info) => {
        handleIncomingSyncEnvelope({
          type: 'ALERT_RESOLVED',
          pairingCode: info.pairingCode,
        });
      })
    );

    firebaseUnsubs.push(
      onFirebaseGenericEvent((ev) => {
        handleIncomingSyncEnvelope(ev);
      })
    );

    // Send immediate presence heartbeat and maintain a 15-second heartbeat interval via Firebase Realtime DB
    sendFirebaseHeartbeat({
      code: safeCode,
      role: isCaregiver ? 'caregiver' : 'child_device',
      name: isCaregiver ? 'Caregiver' : 'Child',
    });

    const heartbeatInterval = setInterval(() => {
      sendFirebaseHeartbeat({
        code: safeCode,
        role: isCurrentDeviceCaregiver() ? 'caregiver' : 'child_device',
        name: isCurrentDeviceCaregiver() ? 'Caregiver' : 'Child',
      });
    }, 15000);
    firebaseUnsubs.push(() => clearInterval(heartbeatInterval));
  } catch (e) {
    console.warn('Firebase cloud channel setup error:', e);
  }

  if (currentSubscribedCode === safeCode && activePeer && !activePeer.destroyed) {
    return;
  }

  if (activePeer) {
    try {
      activePeer.destroy();
    } catch {}
    activePeer = null;
    activePeerConn = null;
  }

  if (activeEventSource) {
    try {
      activeEventSource.close();
    } catch {}
    activeEventSource = null;
  }

  if (activePollingInterval) {
    clearTimeout(activePollingInterval);
    clearInterval(activePollingInterval);
    activePollingInterval = null;
  }

  currentSubscribedCode = safeCode;
  lastPollTimestamp = Date.now();

  // 2. Direct WebRTC Peer Connection disabled in favor of authoritative Firebase Realtime Database WebSockets.
  // Firebase provides guaranteed global delivery across all NATs and cellular mobile networks.

  // 3. Live SSE Stream from App Server (/api/caregiver/events/:code)
  const connectSSE = async () => {
    if ('EventSource' in window) {
      try {
        const token = await getClientAuthToken(safeCode);
        const tokenQuery = token ? `?token=${encodeURIComponent(token)}` : '';
        const sseUrl = resolveApiUrl(`/api/caregiver/events/${encodeURIComponent(safeCode)}${tokenQuery}`);
        const es = new EventSource(sseUrl);
        activeEventSource = es;

        es.onmessage = (event) => {
          try {
            const payload = JSON.parse(event.data);
            handleIncomingSyncEnvelope(payload);
          } catch (e) {}
        };

        es.onerror = () => {};
      } catch (e) {}
    }
  };
  connectSSE();

  // 4. Short-Polling Backup (every 1.5s - guarantees delivery on iOS Safari / backgrounded mobile apps)
  const pollServer = async () => {
    if (typeof document !== 'undefined' && document.visibilityState === 'hidden') return;
    if (typeof navigator !== 'undefined' && !navigator.onLine) return;
    try {
      const controller = new AbortController();
      const timeoutId = setTimeout(() => controller.abort(), 3000);

      const token = await getClientAuthToken(safeCode);
      const headers: Record<string, string> = {};
      if (token) headers['Authorization'] = `Bearer ${token}`;
      const tokenParam = token ? `&token=${encodeURIComponent(token)}` : '';

      const res = await apiFetch(`/api/caregiver/poll/${encodeURIComponent(safeCode)}?since=${lastPollTimestamp}${tokenParam}`, {
        headers,
        signal: controller.signal,
      });
      clearTimeout(timeoutId);

      if (res.ok) {
        const data = await res.json();
        if (data.serverTime) {
          lastPollTimestamp = data.serverTime;
        } else {
          lastPollTimestamp = Date.now();
        }

        if (Array.isArray(data.events)) {
          for (const ev of data.events) {
            handleIncomingSyncEnvelope(ev);
          }
        }

        // Check active alert from polled state (dispatch ONLY on actual change)
        const activeAlert = data.state?.activeAlert || data.session?.activeAlert;
        if (activeAlert) {
          if (activeAlert.status === 'resolved') {
            if (lastPolledAlertSignature !== '') {
              lastPolledAlertSignature = '';
              handleIncomingSyncEnvelope({
                type: 'ALERT_RESOLVED',
                alertId: activeAlert.id,
                pairingCode: safeCode,
              });
            }
          } else {
            const currentSignature = `${activeAlert.id || activeAlert.alertId || ''}:${activeAlert.status || ''}:${activeAlert.responseMessage || ''}:${activeAlert.acknowledgedAt || ''}`;
            if (currentSignature !== lastPolledAlertSignature) {
              lastPolledAlertSignature = currentSignature;

              const alertTime = parseTimestampMs(activeAlert.sentAt || activeAlert.acknowledgedAt || activeAlert.timestamp);
              const now = Date.now();
              const isRecentAlert = alertTime > 0 && (now - alertTime) < 300000;

              if (activeAlert.status === 'active' && (isRecentAlert || alertTime >= subscribeStartTime)) {
                handleIncomingSyncEnvelope({
                  type: 'CAREGIVER_ALERT',
                  alert: activeAlert,
                  pairingCode: safeCode,
                });
              } else if (activeAlert.status === 'acknowledged') {
                handleIncomingSyncEnvelope({
                  type: 'CAREGIVER_ALERT_ACK',
                  ack: {
                    alertId: activeAlert.id || activeAlert.alertId || safeCode,
                    responseMessage: activeAlert.responseMessage,
                    responseId: activeAlert.responseId,
                    by: activeAlert.acknowledgedBy || 'Caregiver',
                  },
                  pairingCode: safeCode,
                });
              }
            }
          }
        } else {
          if (lastPolledAlertSignature !== '') {
            lastPolledAlertSignature = '';
            handleIncomingSyncEnvelope({
              type: 'ALERT_RESOLVED',
              pairingCode: safeCode,
            });
          }
        }

        // Live peer presence detection from server session
        const now = Date.now();
        const lastActive = data.session?.lastActiveTime ? new Date(data.session.lastActiveTime).getTime() : 0;
        const lastUpdated = data.state?.lastUpdated || 0;
        const recentTime = Math.max(lastActive, lastUpdated);
        if (recentTime > 0 && (now - recentTime) < 35000) {
          lastPeerPingTimestamp = Math.max(lastPeerPingTimestamp, recentTime);
          if (data.session?.childName && !lastPeerName) {
            lastPeerName = data.session.childName;
          }
          notifyConnectionStatus();
        }
      } else if (res.status === 401 || res.status === 403) {
        clearClientAuthToken();
      }
    } catch (e) {}
  };

  // Background watchdog: 5s during active emergency alerts, 15s during normal idle
  const scheduleNextAdaptivePoll = () => {
    if (activePollingInterval) clearTimeout(activePollingInterval);
    const delay = lastPolledAlertSignature.includes('active') ? 5000 : 15000;
    activePollingInterval = setTimeout(async () => {
      await pollServer();
      scheduleNextAdaptivePoll();
    }, delay);
  };

  pollServer().then(scheduleNextAdaptivePoll);
}

// -------------------------------------------------------------
// Live Messaging & Broadcast Event Handlers
// -------------------------------------------------------------

export type MessageListener = (message: CaregiverMessage, isInitialSync?: boolean) => void;
const messageListeners: Set<MessageListener> = new Set();

export function onCaregiverMessage(listener: MessageListener): () => void {
  messageListeners.add(listener);
  return () => messageListeners.delete(listener);
}

export function _emitCaregiverMessageForTesting(message: CaregiverMessage): void {
  messageListeners.forEach((fn) => fn(message));
}

export type AlertListener = (alert: CaregiverAlert) => void;
const alertListeners: Set<AlertListener> = new Set();

export function onCaregiverAlert(listener: AlertListener): () => void {
  alertListeners.add(listener);
  return () => alertListeners.delete(listener);
}

export function _emitCaregiverAlertForTesting(alert: CaregiverAlert): void {
  alertListeners.forEach((fn) => fn(alert));
}

export type AlertAckListener = (ack: { alertId: string; responseMessage?: string; responseId?: PredefinedCaregiverResponseId; by: string }) => void;
const alertAckListeners: Set<AlertAckListener> = new Set();

export function onCaregiverAlertAck(listener: AlertAckListener): () => void {
  alertAckListeners.add(listener);
  return () => alertAckListeners.delete(listener);
}

export type AlertDeliveryListener = (delivery: { alertId: string; deliveredAt: string; deviceId?: string }) => void;
const alertDeliveryListeners: Set<AlertDeliveryListener> = new Set();

export function onCaregiverAlertDelivered(listener: AlertDeliveryListener): () => void {
  alertDeliveryListeners.add(listener);
  return () => alertDeliveryListeners.delete(listener);
}

export type AlertResolveListener = (alertId?: string) => void;
const alertResolveListeners: Set<AlertResolveListener> = new Set();

export function onCaregiverAlertResolve(listener: AlertResolveListener): () => void {
  alertResolveListeners.add(listener);
  return () => alertResolveListeners.delete(listener);
}

export function emitCaregiverAlertResolve(alertId?: string): void {
  alertResolveListeners.forEach((fn) => fn(alertId));
}

export type PairingEventType = 'DEVICE_PAIRED' | 'DEVICE_UNLINKED' | 'PAIRING_APPROVAL_REQUESTED' | 'PAIRING_APPROVED' | 'PAIRING_REJECTED';
export type PairingListener = (event: { type: PairingEventType; pairingCode: string; session?: any }) => void;
const pairingListeners: Set<PairingListener> = new Set();

export function onDevicePairingEvent(listener: PairingListener): () => void {
  pairingListeners.add(listener);
  return () => pairingListeners.delete(listener);
}

export type ChildStatusListener = (status: CaregiverChildStatus) => void;
const statusListeners: Set<ChildStatusListener> = new Set();

export function onChildStatusUpdate(listener: ChildStatusListener): () => void {
  statusListeners.add(listener);
  return () => statusListeners.delete(listener);
}

/**
 * Dispatches incoming envelope from SSE, WebRTC, Firebase, or BroadcastChannel
 */
export function handleIncomingSyncEnvelope(envelope: any): void {
  if (!envelope || typeof envelope !== 'object') return;

  // STRICT IN-ACCOUNT VERIFICATION:
  // Strictly reject events from outside accounts or when unauthenticated
  const fam = getStoredFamilyAccount();
  if (!fam || !fam.familyCode || !auth?.currentUser) {
    return;
  }
  const myFamilyCode = fam.familyCode.trim().toUpperCase();
  if (envelope.pairingCode && envelope.pairingCode.trim().toUpperCase() !== myFamilyCode) {
    console.warn('[Security] Dropped event from unauthorized outside account/channel:', envelope.pairingCode);
    return;
  }
  
  const myTabId = getTabId();
  // Tab-level echo suppression: Ignore if sent by this exact same browser tab
  if (envelope.senderTabId && envelope.senderTabId === myTabId) {
    return;
  }

  // Deduplication check
  if (isEventAlreadyProcessed(envelope)) {
    return;
  }

  const type = envelope.type;

  // 1. Heartbeat & Ping Events
  if (type === 'HEARTBEAT' || type === 'CHILD_HEARTBEAT' || type === 'CAREGIVER_HEARTBEAT') {
    lastPeerPingTimestamp = Date.now();
    lastPeerRole = envelope.role || (type === 'CHILD_HEARTBEAT' ? 'child_device' : 'caregiver');
    lastPeerName = envelope.name || (lastPeerRole === 'caregiver' ? 'Caregiver Device' : 'Child Tablet');
    notifyConnectionStatus();

    if (envelope.childStatus) {
      statusListeners.forEach((fn) => fn(envelope.childStatus));
      try {
        localStorage.setItem(LOCAL_SESSION_KEY, JSON.stringify(envelope.childStatus));
      } catch {}
    }
    return;
  }

  // 1b. Live Stream / Sync Initialization
  if (type === 'SYNC_INIT' || type === 'FAMILY_STATE_UPDATED' || type === 'CONNECTED') {
    if (envelope.state || envelope.session) {
      const now = Date.now();
      const stateUpdated = envelope.state?.lastUpdated || 0;
      const sessionActive = envelope.session?.lastActiveTime ? new Date(envelope.session.lastActiveTime).getTime() : 0;
      const recent = Math.max(stateUpdated, sessionActive, envelope.sentAt || 0);
      if (recent > 0 && (now - recent) < 45000) {
        lastPeerPingTimestamp = Math.max(lastPeerPingTimestamp, recent);
        notifyConnectionStatus();
      }
    }
    return;
  }

  // 2. Child Status Update
  if (type === 'CHILD_STATUS_UPDATE' && envelope.status) {
    lastPeerPingTimestamp = Date.now();
    lastPeerRole = 'child_device';
    lastPeerName = envelope.status.childName || 'Child Tablet';
    notifyConnectionStatus();

    statusListeners.forEach((fn) => fn(envelope.status));
    try {
      localStorage.setItem(LOCAL_SESSION_KEY, JSON.stringify(envelope.status));
    } catch {}
    return;
  }

  // 3. Caregiver Message (Caregiver -> Child)
  if (type === 'CAREGIVER_MESSAGE' && envelope.message) {
    const m = envelope.message;
    const rawSender = m.senderName || 'Caregiver';
    const rawText = m.text || '';
    const isActuallyInverted =
      (rawText.trim().toLowerCase() === 'caregiver' || rawText.trim().toLowerCase() === 'child') &&
      rawSender.trim().toLowerCase() !== rawText.trim().toLowerCase();
    const finalSender = isActuallyInverted ? rawText : rawSender;
    const finalText = isActuallyInverted ? rawSender : rawText;

    const isFromCaregiver = m.senderRole === 'caregiver' || (
      m.senderRole !== 'child' && (
        finalSender.trim().toLowerCase() === 'caregiver' ||
        finalSender.trim().toLowerCase() === 'parent' ||
        finalSender.trim().toLowerCase() === 'support hub' ||
        finalSender.trim().toLowerCase() === 'caregiver hub'
      )
    );
    const isFromChild = !isFromCaregiver;

    lastPeerPingTimestamp = Date.now();
    lastPeerRole = isFromChild ? 'child_device' : 'caregiver';
    lastPeerName = finalSender;
    notifyConnectionStatus();

    const normalizedMessage: CaregiverMessage = {
      ...m,
      senderName: finalSender,
      text: finalText,
      senderRole: isFromChild ? 'child' : 'caregiver',
    };

    messageListeners.forEach((fn) => fn(normalizedMessage, envelope.isInitialSync));

    // Only notify if message is destined for this device role AND is not an initial sync
    const isCaregiver = isCurrentDeviceCaregiver();
    if (!envelope.isInitialSync && ((isCaregiver && isFromChild) || (!isCaregiver && !isFromChild))) {
      triggerWebNotification(
        isCaregiver ? `Reply from ${finalSender}` : `Message from ${finalSender}`,
        {
          body: finalText,
        }
      );
    }
    return;
  }

  // 4. Caregiver Alert (Child -> Caregiver)
  if (type === 'CAREGIVER_ALERT' && envelope.alert) {
    lastPeerPingTimestamp = Date.now();
    lastPeerRole = 'child_device';
    lastPeerName = envelope.alert.childName || 'Child Tablet';
    notifyConnectionStatus();

    saveAlertToHistory(envelope.alert);
    alertListeners.forEach((fn) => fn(envelope.alert));
    try {
      localStorage.setItem(ACTIVE_ALERT_KEY, JSON.stringify(envelope.alert));
    } catch {}

    // If this receiving device is a caregiver, confirm physical receipt back to child
    if (isCurrentDeviceCaregiver()) {
      confirmCaregiverAlertDelivered(
        envelope.alert.pairingCode || envelope.pairingCode,
        envelope.alert.id
      ).catch(() => {});
    }

    triggerWebNotification(`BeeYou Alert: ${envelope.alert.childName}`, {
      body: `${envelope.alert.label}: ${envelope.alert.note || 'Help requested'}`,
      requireInteraction: true,
    });
    return;
  }

  // 4b. Caregiver Alert Delivered to Device (Receipt Confirmation: Caregiver -> Child)
  if (type === 'CAREGIVER_ALERT_DELIVERED' && envelope.delivery) {
    lastPeerPingTimestamp = Date.now();
    lastPeerRole = 'caregiver';
    notifyConnectionStatus();

    alertDeliveryListeners.forEach((fn) => fn(envelope.delivery));
    try {
      const activeRaw = localStorage.getItem(ACTIVE_ALERT_KEY);
      if (activeRaw) {
        const active = JSON.parse(activeRaw);
        if (active.id === envelope.delivery.alertId || envelope.delivery.alertId === active.pairingCode) {
          active.deliveryStatus = 'delivered_to_device';
          active.deliveredToDeviceAt = envelope.delivery.deliveredAt || new Date().toISOString();
          localStorage.setItem(ACTIVE_ALERT_KEY, JSON.stringify(active));
        }
      }
    } catch {}
    return;
  }

  // 5. Caregiver Alert ACK (Caregiver -> Child)
  if (type === 'CAREGIVER_ALERT_ACK' && envelope.ack) {
    lastPeerPingTimestamp = Date.now();
    lastPeerRole = 'caregiver';
    notifyConnectionStatus();

    alertAckListeners.forEach((fn) => fn(envelope.ack));
    try {
      const activeRaw = localStorage.getItem(ACTIVE_ALERT_KEY);
      if (activeRaw) {
        const active = JSON.parse(activeRaw);
        if (active.id === envelope.ack.alertId || envelope.ack.alertId === active.pairingCode) {
          active.status = 'acknowledged';
          active.deliveryStatus = 'acknowledged';
          active.acknowledgedBy = envelope.ack.by || 'Caregiver';
          active.acknowledgedAt = new Date().toISOString();
          active.responseMessage = envelope.ack.responseMessage;
          active.responseId = envelope.ack.responseId;
          localStorage.setItem(ACTIVE_ALERT_KEY, JSON.stringify(active));
        }
      }
    } catch {}
    triggerWebNotification(`Caregiver Response: ${envelope.ack.by || 'Caregiver'}`, {
      body: envelope.ack.responseMessage || "I'm here for you",
    });
    return;
  }

  // 5b. Caregiver Alert Resolved (All Clear)
  if (type === 'ALERT_RESOLVED') {
    try {
      localStorage.removeItem(ACTIVE_ALERT_KEY);
    } catch {}
    lastPolledAlertSignature = '';
    alertResolveListeners.forEach((fn) => fn(envelope.alertId));
    return;
  }

  // 6. Pairing & Unlink Events
  if (
    type === 'DEVICE_PAIRED' || 
    type === 'DEVICE_UNLINKED' || 
    type === 'PAIRING_APPROVAL_REQUESTED' || 
    type === 'PAIRING_APPROVED' || 
    type === 'PAIRING_REJECTED'
  ) {
    if (type === 'DEVICE_PAIRED' || type === 'PAIRING_APPROVED') {
      lastPeerPingTimestamp = Date.now();
      const session = envelope.session;
      if (session) {
        if (session.caregiverName) {
          lastPeerRole = 'caregiver';
          lastPeerName = session.caregiverName;
        } else if (session.childName) {
          lastPeerRole = 'child_device';
          lastPeerName = session.childName;
        }
      }
      notifyConnectionStatus();
    } else if (type === 'DEVICE_UNLINKED') {
      lastPeerPingTimestamp = 0;
      lastPeerRole = null;
      lastPeerName = '';
      try {
        localStorage.removeItem('beeyou_pairing_code');
        localStorage.removeItem('beeyou_device_linked_code');
        localStorage.removeItem('beeyou_temporary_pairing_session');
        localStorage.removeItem(LOCAL_SESSION_KEY);
        localStorage.removeItem(ACTIVE_ALERT_KEY);
        if (typeof window !== 'undefined') {
          window.dispatchEvent(new CustomEvent('beeyou_device_unlinked', { detail: envelope }));
        }
      } catch {}
      notifyConnectionStatus();
    }
    pairingListeners.forEach((fn) => fn(envelope));
    return;
  }

  // 6b. Family Account Deleted (Remote Admin Account Deletion)
  if (type === 'FAMILY_ACCOUNT_DELETED') {
    console.warn('[Sync] Family account deleted by administrator.');
    try {
      localStorage.removeItem('beeyou_pairing_code');
      localStorage.removeItem('beeyou_active_caregiver_alert');
      localStorage.removeItem('beeyou_temporary_pairing_session');
      localStorage.removeItem('beeyou_family_account');
      sessionStorage.clear();
      if (typeof window !== 'undefined') {
        window.dispatchEvent(new CustomEvent('beeyou_account_deleted', { detail: envelope }));
      }
    } catch {}

    lastPeerPingTimestamp = 0;
    lastPeerRole = null;
    lastPeerName = '';
    notifyConnectionStatus();

    disconnectCloudSync();

    triggerWebNotification('BeeYou Family Space Deleted', {
      body: 'Your family administrator has deleted this family account. Linked devices have been disconnected.',
    });
    return;
  }
}

// Local BroadcastChannel Listener
if (broadcastChannel) {
  broadcastChannel.onmessage = (event) => {
    handleIncomingSyncEnvelope(event.data);
  };
}

// Initialize cloud subscription on startup only if an explicit pairing code is configured
if (typeof window !== 'undefined') {
  setTimeout(() => {
    const code = getPairingCode();
    if (code) {
      subscribeToCloudChannel(code);
    }
  }, 300);

  window.addEventListener('online', () => {
    flushOfflineAlertQueue().catch(() => {});
  });
}

export { clearFirebaseMessages, clearFirebaseMessagesForProfile } from '../firebaseSync';
