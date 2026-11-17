export * from './caregiver/caregiverStorage';
export * from './caregiver/caregiverPeerChannel';
export * from './caregiver/caregiverPairing';
export type { TemporaryPairingSession } from '../types';
// Temporary pairing sessions enforce strict 15-minute expiration (expiresAt)

import { 
  CaregiverChildStatus, 
  CaregiverMessage, 
  CaregiverAlert, 
  EmotionType,
  PredefinedAlertId,
  PredefinedCaregiverResponseId
} from '../types';
import { resolveFirebaseAlert } from './firebaseSync';
import { getClientAuthToken, clearClientAuthToken, getStoredFamilyAccount, auth } from './authService';
import { resolveActiveProfileId } from './profileAttribution';
import {
  getPairingCode,
  LOCAL_SESSION_KEY,
  ACTIVE_ALERT_KEY,
  saveAlertToHistory,
  queueOfflineAlert,
  removeAlertFromOfflineQueue
} from './caregiver/caregiverStorage';
import {
  publishCloudEvent,
  isCurrentDeviceCaregiver,
  confirmCaregiverAlertDelivered,
  resetPolledAlertSignature,
  emitCaregiverAlertResolve
} from './caregiver/caregiverPeerChannel';
import { apiFetch } from './apiClient';

/**
 * Sends a periodic heartbeat ping to the other device
 */
export async function sendHeartbeat(params: {
  role: 'child_device' | 'caregiver';
  name?: string;
  pairingCode?: string;
  childStatus?: Partial<CaregiverChildStatus>;
}): Promise<void> {
  const code = params.pairingCode || getPairingCode();
  await publishCloudEvent(code, {
    type: params.role === 'child_device' ? 'CHILD_HEARTBEAT' : 'CAREGIVER_HEARTBEAT',
    role: params.role,
    name: params.name,
    childStatus: params.childStatus,
  });
}

/**
 * Sends child status update to caregiver in real-time
 */
export async function syncChildStatusToCaregiver(status: Partial<CaregiverChildStatus>): Promise<void> {
  const fam = getStoredFamilyAccount();
  if (!fam || !fam.familyCode || !auth?.currentUser) {
    return;
  }
  const code = fam.familyCode.trim().toUpperCase();
  let recollections = status.dailyRecollections;
  if (!recollections && typeof window !== 'undefined') {
    try {
      const raw = localStorage.getItem('beeyou_daily_recollections');
      if (raw) recollections = JSON.parse(raw);
    } catch {}
  }

  const resolvedPid = resolveActiveProfileId(status.childProfileId || status.profileId) || undefined;

  const payload: CaregiverChildStatus = {
    childProfileId: resolvedPid,
    profileId: resolvedPid,
    childName: status.childName || 'Child',
    pairingCode: code,
    lastActiveTime: new Date().toISOString(),
    currentActivity: status.currentActivity || 'Using BeeYou',
    currentMood: status.currentMood || 'happy',
    habitsCompletedToday: status.habitsCompletedToday ?? 0,
    totalHabits: status.totalHabits ?? 0,
    routineProgress: status.routineProgress || null,
    stars: status.stars ?? 0,
    isOffline: status.isOffline ?? false,
    lastAacSentence: status.lastAacSentence,
    caregiverPhone: status.caregiverPhone,
    dailyRecollections: recollections || [],
  };

  try {
    localStorage.setItem(LOCAL_SESSION_KEY, JSON.stringify(payload));
  } catch {}

  // If device is standalone / unpaired, local session is stored and no network operations are required
  if (!code || code.length < 3) {
    return;
  }

  // 1. Send to server sync endpoint
  try {
    const token = await getClientAuthToken(code);
    const headers: Record<string, string> = { 'Content-Type': 'application/json' };
    if (token) headers['Authorization'] = `Bearer ${token}`;

    apiFetch('/api/caregiver/sync', {
      method: 'POST',
      headers,
      body: JSON.stringify(payload),
    }).catch(() => {});
  } catch {}

  // 2. Publish to live event stream
  await publishCloudEvent(code, {
    type: 'CHILD_STATUS_UPDATE',
    status: payload,
    childProfileId: resolvedPid,
    profileId: resolvedPid,
  });
}

/**
 * Caregiver fetches the live child status
 */
export async function fetchCaregiverSession(code?: string): Promise<CaregiverChildStatus | null> {
  const fam = getStoredFamilyAccount();
  if (!fam || !fam.familyCode || !auth?.currentUser) {
    return null;
  }
  const safeCode = fam.familyCode.trim().toUpperCase();

  // 1. Fetch live from server
  try {
    const token = await getClientAuthToken(safeCode);
    const headers: Record<string, string> = {};
    if (token) headers['Authorization'] = `Bearer ${token}`;

    const res = await apiFetch(`/api/caregiver/session/${encodeURIComponent(safeCode)}`, { headers });
    if (res.ok) {
      const data = await res.json();
      if (data && data.session) {
        try {
          localStorage.setItem(LOCAL_SESSION_KEY, JSON.stringify(data.session));
        } catch {}

        // Auto-confirm delivery if caregiver device polls an unconfirmed active alert
        if (data.session.activeAlert && isCurrentDeviceCaregiver()) {
          const alert = data.session.activeAlert;
          if (alert.deliveryStatus !== 'delivered_to_device' && alert.deliveryStatus !== 'acknowledged') {
            confirmCaregiverAlertDelivered(safeCode, alert.id).catch(() => {});
          }
        }

        return data.session;
      }
    }
  } catch (err) {
    // Network or server error, fallback below
  }

  // 2. Fallback to localStorage
  try {
    const raw = localStorage.getItem(LOCAL_SESSION_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (parsed.pairingCode === safeCode) {
        return parsed;
      }
    }
  } catch {}

  return null;
}

/**
 * Caregiver sends a message or remote alert to the child device
 */
export async function sendCaregiverMessage(
  code: string,
  text: string,
  senderName = 'Caregiver',
  emoji = '',
  responseId?: PredefinedCaregiverResponseId,
  senderRole?: 'caregiver' | 'child',
  childProfileId?: string,
  existingId?: string
): Promise<CaregiverMessage> {
  const fam = getStoredFamilyAccount();
  const effectiveId = existingId || ('msg-' + Date.now() + '-' + Math.random().toString(36).substring(2, 7));
  const resolvedPid = resolveActiveProfileId(childProfileId) || undefined;

  if (!fam || !fam.familyCode || !auth?.currentUser) {
    console.warn('[Security] Blocked sendCaregiverMessage: Device is not signed in to a verified family account.');
    return {
      id: effectiveId,
      senderName,
      text,
      emoji: emoji || '',
      timestamp: new Date().toISOString(),
      read: false,
      senderRole: senderRole || 'caregiver',
      childProfileId: resolvedPid,
      profileId: resolvedPid,
      deliveryStatus: 'failed',
    };
  }
  const safeCode = fam.familyCode.trim().toUpperCase();

  // Defensive auto-healing: if caller passed swapped arguments
  let finalSender = senderName;
  let finalText = text;
  const isActuallyInverted =
    (finalText.trim().toLowerCase() === 'caregiver' || finalText.trim().toLowerCase() === 'child') &&
    finalSender.trim().toLowerCase() !== finalText.trim().toLowerCase();
  if (isActuallyInverted) {
    const tmp = finalSender;
    finalSender = finalText;
    finalText = tmp;
  }

  const determinedRole: 'caregiver' | 'child' = senderRole || (
    isCurrentDeviceCaregiver()
      ? 'caregiver'
      : (
          finalSender.trim().toLowerCase() === 'caregiver' ||
          finalSender.trim().toLowerCase() === 'parent' ||
          finalSender.trim().toLowerCase() === 'support hub' ||
          finalSender.trim().toLowerCase() === 'caregiver hub'
        )
      ? 'caregiver'
      : 'child'
  );

  const isOffline = typeof navigator !== 'undefined' && navigator.onLine === false;
  if (isOffline) {
    return {
      id: effectiveId,
      senderName: finalSender,
      text: finalText,
      emoji: emoji || '',
      timestamp: new Date().toISOString(),
      read: false,
      responseId,
      senderRole: determinedRole,
      childProfileId: resolvedPid,
      profileId: resolvedPid,
      deliveryStatus: 'failed',
    };
  }

  const newMsg: CaregiverMessage = {
    id: effectiveId,
    senderName: finalSender,
    text: finalText,
    emoji: emoji || '',
    timestamp: new Date().toISOString(),
    read: false,
    responseId,
    senderRole: determinedRole,
    childProfileId: resolvedPid,
    profileId: resolvedPid,
    deliveryStatus: 'sending',
  };

  let serverSubmitted = false;
  let cloudPublished = false;

  // 1. Authoritative server message submission
  try {
    const token = await getClientAuthToken(safeCode);
    const headers: Record<string, string> = { 'Content-Type': 'application/json' };
    if (token) headers['Authorization'] = `Bearer ${token}`;

    const res = await apiFetch('/api/caregiver/message', {
      method: 'POST',
      headers,
      body: JSON.stringify({
        id: effectiveId,
        pairingCode: safeCode,
        senderName: finalSender,
        text: finalText,
        emoji: emoji || '',
        responseId,
        senderRole: determinedRole,
        childProfileId: resolvedPid,
        profileId: resolvedPid,
      }),
    });

    if (res && res.ok) {
      serverSubmitted = true;
    }
  } catch (err) {
    console.warn('sendCaregiverMessage server apiFetch error:', err);
  }

  // 2. Publish to live event stream / Firebase Realtime Channel
  try {
    cloudPublished = await publishCloudEvent(safeCode, {
      type: 'CAREGIVER_MESSAGE',
      message: { ...newMsg, deliveryStatus: 'sent_to_server' },
    });
  } catch (err) {
    console.warn('sendCaregiverMessage publishCloudEvent error:', err);
    cloudPublished = false;
  }

  newMsg.deliveryStatus = (serverSubmitted || cloudPublished) ? 'sent_to_server' : 'failed';
  return newMsg;
}

/**
 * Child fetches new messages from caregiver
 */
export async function pollCaregiverMessages(code?: string): Promise<CaregiverMessage[]> {
  const fam = getStoredFamilyAccount();
  if (!fam || !fam.familyCode || !auth?.currentUser) {
    return [];
  }
  const safeCode = fam.familyCode.trim().toUpperCase();
  try {
    const token = await getClientAuthToken(safeCode);
    const headers: Record<string, string> = {};
    if (token) headers['Authorization'] = `Bearer ${token}`;

    const res = await apiFetch(`/api/caregiver/messages/${encodeURIComponent(safeCode)}`, { headers });
    if (res.ok) {
      const data = await res.json();
      if (Array.isArray(data?.messages)) {
        return data.messages.map((m: any) => {
          const rawSender = m.senderName || 'Caregiver';
          const rawText = m.text || '';
          const isActuallyInverted =
            (rawText.trim().toLowerCase() === 'caregiver' || rawText.trim().toLowerCase() === 'child') &&
            rawSender.trim().toLowerCase() !== rawText.trim().toLowerCase();
          return isActuallyInverted
            ? { ...m, senderName: rawText, text: rawSender }
            : m;
        });
      }
    }
  } catch {}
  return [];
}

/**
 * Child sends an alert to caregiver or support contact
 */
let lastCaregiverAlertSentAt = 0;
let lastCaregiverAlertObj: CaregiverAlert | null = null;

export async function sendCaregiverAlert(alertData: {
  childName: string;
  emotion: EmotionType | 'need_help' | 'need_break' | 'sensory_overload' | 'want_to_talk' | 'im_okay';
  alertId?: PredefinedAlertId;
  label: string;
  emoji: string;
  location?: 'school' | 'therapy' | 'bus' | 'home' | 'other';
  note?: string;
  id?: string;
  silent?: boolean;
  childProfileId?: string;
  profileId?: string;
}): Promise<CaregiverAlert> {
  const fam = getStoredFamilyAccount();
  const resolvedPid = resolveActiveProfileId(alertData.childProfileId || alertData.profileId) || undefined;

  if (!fam || !fam.familyCode || !auth?.currentUser) {
    console.warn('[Security] Blocked alert: Device is not signed in to a verified family account.');
    const alertUniqueId = alertData.id || ('alert-' + Date.now());
    return {
      id: alertUniqueId,
      pairingCode: '',
      timestamp: new Date().toISOString(),
      status: 'active',
      deliveryStatus: 'failed',
      childProfileId: resolvedPid,
      profileId: resolvedPid,
      ...alertData,
      silent: true,
    };
  }
  const code = fam.familyCode.trim().toUpperCase();

  // Deduplicate rapid button mashing / stimming within 1.5 seconds (fires first tap in 0ms)
  const now = Date.now();
  if (now - lastCaregiverAlertSentAt < 1500 && lastCaregiverAlertObj) {
    return lastCaregiverAlertObj;
  }
  lastCaregiverAlertSentAt = now;

  const isOffline = typeof navigator !== 'undefined' && !navigator.onLine;
  const alertUniqueId = alertData.id || ('alert-' + Date.now());
  const isSilent = alertData.silent ?? (alertData.emotion === 'sensory_overload' || alertData.alertId === 'sensory_overload');
  const alert: CaregiverAlert = {
    id: alertUniqueId,
    pairingCode: code,
    timestamp: new Date().toISOString(),
    status: 'active',
    deliveryStatus: isOffline ? 'queued_offline' : 'dispatching',
    dispatchedAt: isOffline ? undefined : new Date().toISOString(),
    ...alertData,
    childProfileId: resolvedPid,
    profileId: resolvedPid,
    silent: isSilent,
  };
  lastCaregiverAlertObj = alert;

  try {
    localStorage.setItem(ACTIVE_ALERT_KEY, JSON.stringify(alert));
    saveAlertToHistory(alert);
  } catch {}

  // If client is currently offline, queue locally and return immediately
  if (isOffline) {
    queueOfflineAlert(alert);
    return alert;
  }

  // 1. Primary: Direct Firebase Realtime Database Delivery
  let fbSent = false;
  try {
    await publishCloudEvent(code, {
      type: 'CAREGIVER_ALERT',
      alert,
      pairingCode: code,
      childProfileId: resolvedPid,
      profileId: resolvedPid,
    });
    fbSent = true;
    alert.deliveryStatus = 'dispatched';
    alert.dispatchedAt = new Date().toISOString();
    try {
      localStorage.setItem(ACTIVE_ALERT_KEY, JSON.stringify(alert));
    } catch {}
  } catch (fbErr) {
    console.warn('Firebase publish alert notice:', fbErr);
  }

  // 2. Direct Server fallback
  try {
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 3500);

    const token = await getClientAuthToken(code);
    const headers: Record<string, string> = { 'Content-Type': 'application/json' };
    if (token) headers['Authorization'] = `Bearer ${token}`;

    const res = await apiFetch('/api/caregiver/alert', {
      method: 'POST',
      headers,
      body: JSON.stringify({
        id: alertUniqueId,
        pairingCode: code,
        ...alertData,
        childProfileId: resolvedPid,
        profileId: resolvedPid,
      }),
      signal: controller.signal,
    });
    clearTimeout(timeoutId);

    if (res.ok) {
      alert.deliveryStatus = 'dispatched';
      alert.dispatchedAt = new Date().toISOString();
      try {
        localStorage.setItem(ACTIVE_ALERT_KEY, JSON.stringify(alert));
      } catch {}
    } else if (res.status === 401 || res.status === 403) {
      clearClientAuthToken();
      let refreshed = false;
      try {
        const freshToken = await getClientAuthToken(code);
        if (freshToken) {
          const retryHeaders: Record<string, string> = { 
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${freshToken}`
          };
          const retryRes = await apiFetch('/api/caregiver/alert', {
            method: 'POST',
            headers: retryHeaders,
            body: JSON.stringify({
              id: alertUniqueId,
              pairingCode: code,
              ...alertData,
              childProfileId: resolvedPid,
              profileId: resolvedPid,
            }),
            signal: AbortSignal.timeout(3000),
          });
          if (retryRes.ok) {
            refreshed = true;
            alert.deliveryStatus = 'dispatched';
            alert.dispatchedAt = new Date().toISOString();
            try {
              localStorage.setItem(ACTIVE_ALERT_KEY, JSON.stringify(alert));
            } catch {}
          }
        }
      } catch {}
      if (!refreshed && !fbSent) {
        alert.deliveryStatus = 'failed';
        try {
          localStorage.setItem(ACTIVE_ALERT_KEY, JSON.stringify(alert));
        } catch {}
      }
    } else if (!fbSent) {
      alert.deliveryStatus = (res.status >= 400 && res.status < 500) ? 'failed' : 'queued_offline';
      if (alert.deliveryStatus === 'queued_offline') {
        queueOfflineAlert(alert);
      }
      try {
        localStorage.setItem(ACTIVE_ALERT_KEY, JSON.stringify(alert));
      } catch {}
    }
  } catch (err) {
    if (!fbSent) {
      const isActuallyOffline = typeof navigator !== 'undefined' && !navigator.onLine;
      alert.deliveryStatus = isActuallyOffline ? 'queued_offline' : 'failed';
      if (alert.deliveryStatus === 'queued_offline') {
        queueOfflineAlert(alert);
      }
      try {
        localStorage.setItem(ACTIVE_ALERT_KEY, JSON.stringify(alert));
      } catch {}
    }
  }

  return alert;
}

/**
 * Retries an existing caregiver alert that failed or was queued offline
 */
export async function retryCaregiverAlert(alert: CaregiverAlert): Promise<CaregiverAlert> {
  if (typeof navigator !== 'undefined' && !navigator.onLine) {
    alert.deliveryStatus = 'queued_offline';
    queueOfflineAlert(alert);
    try {
      localStorage.setItem(ACTIVE_ALERT_KEY, JSON.stringify(alert));
    } catch {}
    return alert;
  }

  const fam = getStoredFamilyAccount();
  if (!fam || !fam.familyCode || !auth?.currentUser) {
    alert.deliveryStatus = 'failed';
    try {
      localStorage.setItem(ACTIVE_ALERT_KEY, JSON.stringify(alert));
    } catch {}
    return alert;
  }
  const code = fam.familyCode.trim().toUpperCase();
  alert.pairingCode = code;

  let fbSent = false;
  try {
    await publishCloudEvent(code, {
      type: 'CAREGIVER_ALERT',
      alert,
      pairingCode: code,
    });
    fbSent = true;
    alert.deliveryStatus = 'dispatched';
    alert.dispatchedAt = new Date().toISOString();
    removeAlertFromOfflineQueue(alert.id);
  } catch {}

  try {
    const token = await getClientAuthToken(code);
    const headers: Record<string, string> = { 'Content-Type': 'application/json' };
    if (token) headers['Authorization'] = `Bearer ${token}`;

    const res = await apiFetch('/api/caregiver/alert', {
      method: 'POST',
      headers,
      body: JSON.stringify({
        id: alert.id,
        pairingCode: code,
        childName: alert.childName,
        emotion: alert.emotion,
        alertId: alert.alertId,
        label: alert.label,
        location: alert.location,
        note: alert.note,
        silent: alert.silent,
        childProfileId: alert.childProfileId,
        profileId: alert.childProfileId,
      }),
      signal: AbortSignal.timeout(4000),
    });

    if (res.ok) {
      alert.deliveryStatus = 'dispatched';
      alert.dispatchedAt = new Date().toISOString();
      removeAlertFromOfflineQueue(alert.id);
    } else if (!fbSent) {
      alert.deliveryStatus = 'failed';
    }
  } catch {
    if (!fbSent) {
      alert.deliveryStatus = typeof navigator !== 'undefined' && !navigator.onLine ? 'queued_offline' : 'failed';
      if (alert.deliveryStatus === 'queued_offline') {
        queueOfflineAlert(alert);
      }
    }
  }

  try {
    localStorage.setItem(ACTIVE_ALERT_KEY, JSON.stringify(alert));
  } catch {}
  return alert;
}

/**
 * Fires a test alert to verify real-time caregiver delivery, sound, and visual indicators
 */
export async function sendTestCaregiverAlert(pairingCodeOrChildName = 'Child', childName?: string): Promise<CaregiverAlert> {
  const actualName = childName || (pairingCodeOrChildName.length > 10 ? 'Child' : pairingCodeOrChildName) || 'Child';
  return await sendCaregiverAlert({
    childName: actualName,
    emotion: 'need_help',
    alertId: 'need_help',
    label: 'Test Emergency Alert',
    emoji: '',
    location: 'home',
    note: 'Real-time test alert to verify instant notification, sound, and response controls.',
  });
}

/**
 * Caregiver acknowledges the alert and sends predefined response back
 */
export async function acknowledgeCaregiverAlert(
  code: string,
  acknowledgedBy: string,
  responseMessage?: string,
  responseId?: PredefinedCaregiverResponseId,
  alertId?: string
): Promise<void> {
  const fam = getStoredFamilyAccount();
  if (!fam || !fam.familyCode || !auth?.currentUser) return;
  const safeCode = fam.familyCode.trim().toUpperCase();
  const targetAlertId = alertId || safeCode;

  const ackData = {
    alertId: targetAlertId,
    responseMessage: responseMessage || "I'm on my way.",
    responseId,
    by: acknowledgedBy || 'Caregiver',
  };

  // 1. Firebase Cloud & Multi-channel Relay
  await publishCloudEvent(safeCode, {
    type: 'CAREGIVER_ALERT_ACK',
    pairingCode: safeCode,
    ack: ackData,
  });

  // 2. Direct Server fallback
  try {
    const token = await getClientAuthToken(safeCode);
    const headers: Record<string, string> = { 'Content-Type': 'application/json' };
    if (token) headers['Authorization'] = `Bearer ${token}`;

    apiFetch('/api/caregiver/alert/acknowledge', {
      method: 'POST',
      headers,
      body: JSON.stringify({
        pairingCode: safeCode,
        alertId: targetAlertId,
        acknowledgedBy,
        responseMessage,
        responseId,
      }),
    }).catch(() => {});
  } catch (err) {
    console.warn('Acknowledge alert error:', err);
  }
}

/**
 * Caregiver resolves and clears an active alert
 */
export async function resolveCaregiverAlert(code: string, alertId?: string): Promise<void> {
  const fam = getStoredFamilyAccount();
  if (!fam || !fam.familyCode || !auth?.currentUser) return;
  const safeCode = fam.familyCode.trim().toUpperCase();
  resetPolledAlertSignature();
  await resolveFirebaseAlert(safeCode);
  await publishCloudEvent(safeCode, {
    type: 'ALERT_RESOLVED',
    alertId,
    pairingCode: safeCode,
  });
  try {
    const token = await getClientAuthToken(safeCode);
    const headers: Record<string, string> = { 'Content-Type': 'application/json' };
    if (token) headers['Authorization'] = `Bearer ${token}`;

    apiFetch('/api/caregiver/alert/resolve', {
      method: 'POST',
      headers,
      body: JSON.stringify({ pairingCode: safeCode, alertId }),
    }).catch(() => {});
    apiFetch(`/api/family/alert/${encodeURIComponent(safeCode)}/resolve`, {
      method: 'POST',
      headers,
      body: JSON.stringify({ alertId }),
    }).catch(() => {});
  } catch {}
  try {
    localStorage.removeItem(ACTIVE_ALERT_KEY);
  } catch {}
  emitCaregiverAlertResolve(alertId);
}

/**
 * Fires silent real-time safe mode event to caregiver hub over cloud SSE/Firestore
 */
export async function sendEmergencySafeModeEvent(payload: {
  childName: string;
  activatedAt: string;
  reason?: string;
  childProfileId?: string;
}): Promise<void> {
  const code = getPairingCode();
  const alertId = 'safemode-' + Date.now();
  const resolvedPid = resolveActiveProfileId(payload.childProfileId) || undefined;
  
  // 1. Silent alert object for caregiver hub
  const alert: CaregiverAlert = {
    id: alertId,
    pairingCode: code,
    timestamp: payload.activatedAt,
    status: 'active',
    childName: payload.childName,
    childProfileId: resolvedPid,
    profileId: resolvedPid,
    emotion: 'sensory_overload',
    alertId: 'sensory_overload',
    label: 'Sensory Safe Mode Triggered',
    emoji: '',
    note: payload.reason || 'Child entered Emergency Sensory Safe Mode (Overload Protection).',
    location: 'home',
    silent: true,
  };

  try {
    localStorage.setItem(ACTIVE_ALERT_KEY, JSON.stringify(alert));
    saveAlertToHistory(alert);
  } catch {}

  // 2. Dispatch silent event payload over Firestore and SSE channel
  await publishCloudEvent(code, {
    type: 'EMERGENCY_SAFE_MODE_TRIGGERED',
    timestamp: payload.activatedAt,
    payload: {
      ...payload,
      childProfileId: resolvedPid,
      profileId: resolvedPid,
      alertId,
      pairingCode: code,
    },
    alert,
    pairingCode: code,
    childProfileId: resolvedPid,
    profileId: resolvedPid,
  });

  // Direct server fallback
  try {
    const token = await getClientAuthToken(code);
    const headers: Record<string, string> = { 'Content-Type': 'application/json' };
    if (token) headers['Authorization'] = `Bearer ${token}`;

    apiFetch('/api/caregiver/alert', {
      method: 'POST',
      headers,
      body: JSON.stringify(alert),
    }).catch(() => {});
  } catch {}
}
