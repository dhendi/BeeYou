import { CaregiverAlert, EmergencySupportContact } from '../../types';
import { pushNotificationService } from '../pushNotificationService';

export const PAIRING_KEY = 'beeyou_caregiver_pairing_code';
export const LOCAL_SESSION_KEY = 'beeyou_caregiver_local_session';
export const ACTIVE_ALERT_KEY = 'beeyou_active_caregiver_alert';
export const EMERGENCY_CONTACT_KEY = 'beeyou_emergency_support_contact';
export const CAREGIVER_ACCOUNT_KEY = 'beeyou_caregiver_account_data';
export const DEVICE_ID_KEY = 'beeyou_device_id';
export const ALERT_HISTORY_KEY = 'beeyou_alert_history';
export const OFFLINE_ALERT_QUEUE_KEY = 'beeyou_offline_alert_queue';

let sessionTabId = '';

export function getTabId(): string {
  if (typeof window === 'undefined') return 'tab-server';
  if (!sessionTabId) {
    try {
      let tid = sessionStorage.getItem('beeyou_tab_id');
      if (!tid) {
        tid = 'tab-' + Math.random().toString(36).substring(2, 9) + '-' + Date.now();
        sessionStorage.setItem('beeyou_tab_id', tid);
      }
      sessionTabId = tid;
    } catch {
      sessionTabId = 'tab-' + Math.random().toString(36).substring(2, 9) + '-' + Date.now();
    }
  }
  return sessionTabId;
}

export function getAlertHistory(): CaregiverAlert[] {
  if (typeof localStorage === 'undefined') return [];
  try {
    const raw = localStorage.getItem(ALERT_HISTORY_KEY);
    if (raw) return JSON.parse(raw);
  } catch {}
  return [];
}

export function saveAlertToHistory(alert: CaregiverAlert): void {
  if (typeof localStorage === 'undefined' || !alert) return;
  try {
    const history = getAlertHistory();
    const updated = [alert, ...history.filter((a) => a.id !== alert.id)].slice(0, 50);
    localStorage.setItem(ALERT_HISTORY_KEY, JSON.stringify(updated));
  } catch {}
}

export const SUPPORT_CHAT_HISTORY_PREFIX = 'beeyou_support_chat_feed_';

export interface SupportChatFeedItem {
  id: string;
  type: 'message' | 'alert';
  senderRole: 'caregiver' | 'child' | 'system';
  senderName: string;
  text: string;
  timestamp: string;
  alertId?: string;
  alertStatus?: 'active' | 'acknowledged' | 'resolved';
  read?: boolean;
  childProfileId?: string;
  profileId?: string;
  deliveryStatus?: 'sending' | 'sent_to_server' | 'delivered' | 'failed';
}

export function getSupportChatHistory(profileId: string = 'default'): SupportChatFeedItem[] {
  if (typeof localStorage === 'undefined') return [];
  try {
    const raw = localStorage.getItem(`${SUPPORT_CHAT_HISTORY_PREFIX}${profileId}`);
    if (raw) {
      const parsed: SupportChatFeedItem[] = JSON.parse(raw);
      if (Array.isArray(parsed)) {
        // Strip legacy demo/placeholder seeds if previously persisted
        const cleaned = parsed.filter(
          (item) => item && item.id !== 'welcome-alert-1' && item.id !== 'welcome-msg-1' && item.id !== 'init-1'
        );
        if (cleaned.length !== parsed.length) {
          localStorage.setItem(`${SUPPORT_CHAT_HISTORY_PREFIX}${profileId}`, JSON.stringify(cleaned));
        }
        return cleaned;
      }
    }
  } catch {}
  return [];
}

export function saveSupportChatItem(profileId: string = 'default', item: SupportChatFeedItem): void {
  if (typeof localStorage === 'undefined' || !item) return;
  // Never save legacy placeholder entries
  if (item.id === 'welcome-alert-1' || item.id === 'welcome-msg-1' || item.id === 'init-1') return;
  try {
    const history = getSupportChatHistory(profileId);
    const exists = history.some((h) => h.id === item.id);
    const updated = exists ? history.map((h) => (h.id === item.id ? item : h)) : [...history, item];
    localStorage.setItem(`${SUPPORT_CHAT_HISTORY_PREFIX}${profileId}`, JSON.stringify(updated.slice(-100)));
  } catch {}
}

export function clearSupportChatHistory(profileId: string = 'default'): void {
  if (typeof localStorage === 'undefined') return;
  try {
    localStorage.removeItem(`${SUPPORT_CHAT_HISTORY_PREFIX}${profileId}`);
  } catch {}
}

export function clearAlertHistory(): void {
  if (typeof localStorage === 'undefined') return;
  try {
    localStorage.removeItem(ALERT_HISTORY_KEY);
  } catch {}
}

export function getOfflineAlertQueue(): CaregiverAlert[] {
  if (typeof localStorage === 'undefined') return [];
  try {
    const raw = localStorage.getItem(OFFLINE_ALERT_QUEUE_KEY);
    if (raw) return JSON.parse(raw);
  } catch {}
  return [];
}

export type AlertQueueListener = (queue: CaregiverAlert[]) => void;
const alertQueueListeners: Set<AlertQueueListener> = new Set();

export function onAlertQueueUpdated(listener: AlertQueueListener): () => void {
  alertQueueListeners.add(listener);
  return () => alertQueueListeners.delete(listener);
}

export function notifyAlertQueueListeners(queue: CaregiverAlert[]): void {
  alertQueueListeners.forEach((fn) => fn(queue));
}

export function queueOfflineAlert(alert: CaregiverAlert): void {
  if (typeof window === 'undefined' || !alert) return;
  try {
    const queue = getOfflineAlertQueue();
    const updated = [alert, ...queue.filter((a) => a.id !== alert.id)].slice(0, 10);
    localStorage.setItem(OFFLINE_ALERT_QUEUE_KEY, JSON.stringify(updated));
    notifyAlertQueueListeners(updated);
  } catch {}
}

export function removeAlertFromOfflineQueue(alertId: string): void {
  if (typeof window === 'undefined' || !alertId) return;
  try {
    const queue = getOfflineAlertQueue();
    const updated = queue.filter((a) => a.id !== alertId);
    localStorage.setItem(OFFLINE_ALERT_QUEUE_KEY, JSON.stringify(updated));
    notifyAlertQueueListeners(updated);
  } catch {}
}

// Generate or retrieve unique Device ID for echo suppression
export function getDeviceId(): string {
  if (typeof window === 'undefined') return 'dev-server';
  let devId = localStorage.getItem(DEVICE_ID_KEY);
  if (!devId) {
    devId = 'dev-' + Math.random().toString(36).substring(2, 10) + '-' + Date.now().toString(36);
    try {
      localStorage.setItem(DEVICE_ID_KEY, devId);
    } catch {}
  }
  return devId;
}

/**
 * Trigger a high-priority browser Web Push Notification with vibration and interaction
 */
export function triggerWebNotification(title: string, options?: NotificationOptions): void {
  if (typeof window === 'undefined') return;

  pushNotificationService.triggerAlertNotification({
    title,
    body: (options?.body as string) || 'BeeYou Alert Received',
    tag: options?.tag,
    icon: options?.icon || '/pwa-192x192.png',
    priority: 'emergency',
    data: options?.data,
  });
}

/**
 * Launches device's native phone dialer for saved contact
 */
export function launchNativePhoneCall(phoneNumber: string): void {
  if (!phoneNumber) return;
  const clean = phoneNumber.replace(/[^0-9+]/g, '');
  if (clean) {
    window.location.href = `tel:${clean}`;
  }
}

/**
 * Launches device's native SMS messaging app for saved contact
 */
export function launchNativeSms(phoneNumber: string, prefillMessage?: string): void {
  if (!phoneNumber) return;
  const clean = phoneNumber.replace(/[^0-9+]/g, '');
  if (clean) {
    const bodyParam = prefillMessage ? `?body=${encodeURIComponent(prefillMessage)}` : '';
    window.location.href = `sms:${clean}${bodyParam}`;
  }
}

/**
 * Gets the current active pairing code.
 * Returns empty string ('') if device is standalone / unpaired.
 * Never defaults to BEE-DEMO to ensure real family devices remain strictly separate.
 */
export function getPairingCode(): string {
  if (typeof window === 'undefined' && typeof localStorage === 'undefined') return '';
  try {
    if (localStorage.getItem('beeyou_caregiver_unlinked') === 'true') {
      return '';
    }
    const stored = localStorage.getItem(PAIRING_KEY) || localStorage.getItem('beeyou_device_linked_code');
    if (stored && typeof stored === 'string') {
      const clean = stored.trim().toUpperCase();
      if (clean.length >= 3) {
        return clean;
      }
    }
  } catch {}
  return '';
}

export function getStoredEmergencyContact(): EmergencySupportContact | null {
  if (typeof window === 'undefined') return null;
  try {
    const raw = localStorage.getItem(EMERGENCY_CONTACT_KEY);
    if (raw) return JSON.parse(raw);
  } catch {}
  return null;
}

export function saveStoredEmergencyContact(contact: EmergencySupportContact | null): void {
  if (typeof window === 'undefined') return;
  try {
    if (contact) {
      localStorage.setItem(EMERGENCY_CONTACT_KEY, JSON.stringify(contact));
    } else {
      localStorage.removeItem(EMERGENCY_CONTACT_KEY);
    }
  } catch {}
}

/**
 * Checks whether the current session has permission to edit routines.
 * Enforced at the hook and handler layer to prevent unauthorized caregiver edits.
 */
export function canCaregiverEditRoutines(): boolean {
  if (typeof window === 'undefined' && typeof localStorage === 'undefined') return true;
  try {
    const view = typeof localStorage !== 'undefined' ? localStorage.getItem('beeyou_active_device_view') : null;
    if (view !== 'caregiver') return true;

    // Check temporary pairing session permissions
    const rawSession = typeof localStorage !== 'undefined'
      ? (localStorage.getItem('beeyou_temporary_pairing_session') || localStorage.getItem(LOCAL_SESSION_KEY))
      : null;
    if (rawSession) {
      const parsed = JSON.parse(rawSession);
      if (parsed?.permissions && (parsed.permissions.canEditRoutines === false || parsed.permissions.canEditSchedules === false)) {
        return false;
      }
    }

    // Check explicitly saved caregiver permissions
    const rawPerms = typeof localStorage !== 'undefined' ? localStorage.getItem('beeyou_caregiver_permissions') : null;
    if (rawPerms) {
      const perms = JSON.parse(rawPerms);
      if (perms?.canEditRoutines === false || perms?.canEditSchedules === false) {
        return false;
      }
    }
  } catch {}
  return true;
}

/**
 * Checks whether the current session has permission to edit AAC words, tiles, and categories.
 */
export function canCaregiverEditAac(): boolean {
  if (typeof window === 'undefined' && typeof localStorage === 'undefined') return true;
  try {
    const view = typeof localStorage !== 'undefined' ? localStorage.getItem('beeyou_active_device_view') : null;
    if (view !== 'caregiver') return true;

    const rawSession = typeof localStorage !== 'undefined'
      ? (localStorage.getItem('beeyou_temporary_pairing_session') || localStorage.getItem(LOCAL_SESSION_KEY))
      : null;
    if (rawSession) {
      const parsed = JSON.parse(rawSession);
      if (parsed?.permissions && (parsed.permissions.canEditAac === false || parsed.permissions.canEditAAC === false)) {
        return false;
      }
    }

    const rawPerms = typeof localStorage !== 'undefined' ? localStorage.getItem('beeyou_caregiver_permissions') : null;
    if (rawPerms) {
      const perms = JSON.parse(rawPerms);
      if (perms?.canEditAac === false || perms?.canEditAAC === false) {
        return false;
      }
    }
  } catch {}
  return true;
}
