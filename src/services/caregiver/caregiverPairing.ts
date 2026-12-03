import { 
  TemporaryPairingSession, 
  CaregiverPermissions, 
  UserAgeGroup 
} from '../../types';
import { 
  getClientAuthToken, 
  saveClientAuthToken, 
  generateSecureFamilyCode 
} from '../authService';
import { 
  getPairingCode, 
  LOCAL_SESSION_KEY, 
  ACTIVE_ALERT_KEY 
} from './caregiverStorage';
import { 
  subscribeToCloudChannel, 
  publishCloudEvent, 
  setPairingCode, 
  notifyConnectionStatus 
} from './caregiverPeerChannel';
import { apiFetch } from '../apiClient';

/**
 * Permanently deletes family account, sessions, and files from the server.
 * Returns structured results of all purged server components.
 */
export async function deleteServerFamilyAccount(
  familyCode: string,
  email?: string
): Promise<{ success: boolean; message: string; details?: any }> {
  const safeCode = (familyCode || '').trim().toUpperCase();
  if (!safeCode || safeCode === 'BEE-DEMO') {
    return { success: true, message: 'Demo account bypass' };
  }

  try {
    const token = await getClientAuthToken(safeCode);
    const headers: Record<string, string> = { 'Content-Type': 'application/json' };
    if (token) {
      headers['Authorization'] = `Bearer ${token}`;
    }

    const res = await apiFetch('/api/caregiver/family/delete', {
      method: 'POST',
      headers,
      body: JSON.stringify({
        familyCode: safeCode,
        email: email || undefined,
      }),
    });

    const data = await res.json().catch(() => ({}));
    if (res.ok && data.success) {
      return {
        success: true,
        message: data.message || 'Server records permanently deleted.',
        details: data.details,
      };
    }
    return {
      success: false,
      message: data.message || `Server returned error (${res.status})`,
      details: data.partialResults,
    };
  } catch (err: any) {
    console.warn('deleteServerFamilyAccount warning:', err);
    return {
      success: false,
      message: err?.message || 'Network error communicating with family server',
    };
  }
}

/**
 * Creates an unguessable, single-use expirable pairing session (15 min TTL)
 * Requires explicit approval from the companion device to complete connection.
 */
export async function createTemporaryPairingSession(params: {
  initiatedBy: 'child_device' | 'caregiver';
  childName?: string;
  childAge?: number;
  ageGroup?: UserAgeGroup;
  caregiverName?: string;
  caregiverPhone?: string;
  caregiverEmail?: string;
  permissions?: CaregiverPermissions;
}): Promise<TemporaryPairingSession> {
  const now = Date.now();

  // 1. Try server-side registration
  try {
    const res = await apiFetch('/api/caregiver/pairing/create', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(params),
    });
    if (res.ok) {
      const data = await res.json();
      if (data?.session) {
        try {
          localStorage.setItem('beeyou_temporary_pairing_session', JSON.stringify(data.session));
        } catch {}
        subscribeToCloudChannel(data.session.pairingCode);
        return data.session;
      }
    }
  } catch (err) {
    console.warn('Server pairing create offline, generating high-entropy CSPRNG local session:', err);
  }

  // 2. High-entropy CSPRNG local fallback (never BEE-DEMO)
  const freshCode = generateSecureFamilyCode(6);
  const session: TemporaryPairingSession = {
    pairingCode: freshCode,
    token: 'tok-local-' + now + '-' + Math.random().toString(36).substring(2, 8),
    createdAt: now,
    expiresAt: now + 15 * 60 * 1000, // 15 minutes TTL
    status: 'pending',
    initiatedBy: params.initiatedBy,
    childName: params.childName,
    childAge: params.childAge,
    ageGroup: params.ageGroup || 'kid',
    caregiverName: params.caregiverName,
    caregiverPhone: params.caregiverPhone,
    caregiverEmail: params.caregiverEmail,
    permissions: params.permissions || {
      receiveAlerts: true,
      receiveMood: true,
      receiveRoutines: true,
      canEditRoutines: true,
      canEditAac: true,
      allowLocationTag: true,
    },
  };

  try {
    localStorage.setItem('beeyou_temporary_pairing_session', JSON.stringify(session));
  } catch {}

  // Subscribe host device to listen for PAIRING_APPROVAL_REQUESTED
  subscribeToCloudChannel(freshCode);

  await publishCloudEvent(freshCode, {
    type: 'PAIRING_SESSION_CREATED',
    session,
  });

  return session;
}

/**
 * Checks the status of a temporary pairing session
 */
export async function pollPairingSessionStatus(code: string): Promise<TemporaryPairingSession | null> {
  const safeCode = (code || '').trim().toUpperCase();
  if (!safeCode) return null;

  // 1. Check server status
  try {
    const res = await apiFetch(`/api/caregiver/pairing/status/${encodeURIComponent(safeCode)}`);
    if (res.ok) {
      const data = await res.json();
      if (data?.session) {
        try {
          localStorage.setItem('beeyou_temporary_pairing_session', JSON.stringify(data.session));
          if (data.session.status === 'paired' && data.session.targetFamilyCode) {
            setPairingCode(data.session.targetFamilyCode);
            subscribeToCloudChannel(data.session.targetFamilyCode);
          }
        } catch {}
        return data.session;
      }
    }
  } catch {}

  // 2. Check local session
  try {
    const raw = localStorage.getItem('beeyou_temporary_pairing_session');
    if (raw) {
      const parsed: TemporaryPairingSession = JSON.parse(raw);
      if (parsed.pairingCode === safeCode) {
        if (Date.now() > parsed.expiresAt && parsed.status !== 'paired') {
          parsed.status = 'expired';
        }
        return parsed;
      }
    }
  } catch {}

  return null;
}

/**
 * Extracts and sanitizes pairing code from scanned QR string or URL
 */
export function extractPairingCodeFromScan(rawScan: string): string {
  if (!rawScan) return '';
  const trimmed = rawScan.trim();
  try {
    if (trimmed.startsWith('{') && trimmed.endsWith('}')) {
      const parsed = JSON.parse(trimmed);
      const code = parsed.pairingCode || parsed.code || parsed.pair || parsed.id;
      if (code) return String(code).trim().toUpperCase();
    }
    if (trimmed.includes('code=') || trimmed.includes('pair=')) {
      const url = new URL(trimmed.startsWith('http') ? trimmed : `https://beeyouapp.com/${trimmed.startsWith('?') ? '' : '?'}${trimmed}`);
      const code = url.searchParams.get('code') || url.searchParams.get('pair');
      if (code) return code.trim().toUpperCase();
    }
  } catch {}
  return trimmed.toUpperCase();
}

/**
 * Submits a request to pair with a companion device.
 * Enters awaiting_approval state until explicitly approved by the intended account on the host device.
 */
export async function claimPairingSession(params: {
  pairingCode: string;
  claimerRole: 'caregiver' | 'child_device';
  childName?: string;
  childAge?: number;
  ageGroup?: UserAgeGroup;
  caregiverName?: string;
  caregiverPhone?: string;
  caregiverEmail?: string;
  permissions?: CaregiverPermissions;
}): Promise<{ success: boolean; message: string; status?: string; session?: TemporaryPairingSession }> {
  if (!params.pairingCode || !params.pairingCode.trim()) {
    return { 
      success: false, 
      message: 'Pairing code cannot be empty. Please enter or scan a valid code.' 
    };
  }

  const cleanCode = extractPairingCodeFromScan(params.pairingCode);
  const alphanumericOnly = cleanCode.replace(/[^A-Z0-9]/g, '');

  if (alphanumericOnly.length < 3) {
    return { 
      success: false, 
      message: `Invalid pairing code format ("${cleanCode}").` 
    };
  }

  if (cleanCode === 'BEE-DEMO') {
    return {
      success: false,
      message: 'BEE-DEMO is reserved for App Store review and cannot be paired manually.'
    };
  }

  if (typeof navigator !== 'undefined' && !navigator.onLine) {
    return {
      success: false,
      message: 'Your device is currently offline. Please connect to Wi-Fi or cellular data and try again.'
    };
  }

  const safeCode = cleanCode;

  // Subscribe to channel so we can receive approval events (DEVICE_PAIRED / PAIRING_APPROVED)
  subscribeToCloudChannel(safeCode);

  // 1. Send claim/request to server
  try {
    const res = await apiFetch('/api/caregiver/pairing/claim', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        pairingCode: safeCode,
        claimerRole: params.claimerRole,
        childName: params.childName,
        childAge: params.childAge,
        ageGroup: params.ageGroup,
        caregiverName: params.caregiverName,
        caregiverPhone: params.caregiverPhone,
        caregiverEmail: params.caregiverEmail,
        permissions: params.permissions,
      }),
    });

    const data = await res.json();
    if (!res.ok || !data.success) {
      return {
        success: false,
        message: data?.error || data?.message || 'Failed to submit pairing request.',
      };
    }

    if (data.status === 'awaiting_approval') {
      return {
        success: true,
        status: 'awaiting_approval',
        session: data.session,
        message: data.message || 'Pairing request submitted! Please tap Approve on the companion device to complete connection.',
      };
    }

    if (data.status === 'paired') {
      if (data?.token) saveClientAuthToken(data.token);
      setPairingCode(safeCode);
      return {
        success: true,
        status: 'paired',
        session: data.session,
        message: 'Device connected successfully!',
      };
    }
  } catch (err) {
    console.warn('Online claim endpoint unreachable, falling back to direct cloud event dispatch:', err);
  }

  // 2. Direct event dispatch fallback
  const requestedSession: TemporaryPairingSession = {
    pairingCode: safeCode,
    token: 'tok-req-' + Date.now(),
    createdAt: Date.now(),
    expiresAt: Date.now() + 15 * 60 * 1000,
    status: 'awaiting_approval',
    initiatedBy: params.claimerRole === 'caregiver' ? 'child_device' : 'caregiver',
    childName: params.childName || 'Child',
    childAge: params.childAge || 10,
    ageGroup: params.ageGroup || 'kid',
    caregiverName: params.caregiverName || 'Caregiver',
    caregiverPhone: params.caregiverPhone,
    permissions: params.permissions,
    requestingDeviceName: params.claimerRole === 'caregiver' ? (params.caregiverName || 'Caregiver') : (params.childName || 'Child'),
    requestingDeviceRole: params.claimerRole,
    requestedAt: Date.now(),
  };

  await publishCloudEvent(safeCode, {
    type: 'PAIRING_APPROVAL_REQUESTED',
    pairingCode: safeCode,
    session: requestedSession,
  });

  return {
    success: true,
    status: 'awaiting_approval',
    session: requestedSession,
    message: 'Pairing request submitted! Please tap Approve on the companion device to complete connection.',
  };
}

/**
 * Intended account explicitly approves the incoming pairing request
 */
export async function approvePairingSession(code: string): Promise<{ success: boolean; message: string }> {
  const safeCode = (code || '').trim().toUpperCase();
  if (!safeCode) return { success: false, message: 'Invalid pairing code.' };

  let authHeaderToken = '';
  try {
    if (typeof localStorage !== 'undefined') {
      const raw = localStorage.getItem('beeyou_temporary_pairing_session');
      if (raw) {
        const s = JSON.parse(raw);
        if (s?.token) authHeaderToken = s.token;
      }
    }
  } catch {}

  if (!authHeaderToken) {
    try {
      authHeaderToken = await getClientAuthToken(safeCode);
    } catch {}
  }

  const headers: Record<string, string> = { 'Content-Type': 'application/json' };
  if (authHeaderToken) {
    headers['Authorization'] = `Bearer ${authHeaderToken}`;
  }

  let res: Response;
  try {
    res = await apiFetch('/api/caregiver/pairing/approve', {
      method: 'POST',
      headers,
      body: JSON.stringify({ pairingCode: safeCode, sessionToken: authHeaderToken }),
    });
  } catch (netErr: any) {
    return {
      success: false,
      message: netErr?.message
        ? `Network request failed: ${netErr.message}`
        : 'Network error during pairing approval. Please check your connection and try again.',
    };
  }

  if (!res.ok) {
    let errorMsg = `Server error ${res.status}: Failed to approve pairing.`;
    try {
      const errData = await res.json();
      if (errData?.message) {
        errorMsg = errData.message;
      } else if (errData?.error) {
        errorMsg = errData.error;
      }
    } catch {}
    return { success: false, message: errorMsg };
  }

  let data: any = null;
  try {
    data = await res.json();
  } catch {
    return { success: false, message: 'Invalid response from pairing server.' };
  }

  if (!data || data.success === false || (data.status && data.status !== 'paired')) {
    return {
      success: false,
      message: data?.message || data?.error || 'Server did not confirm pairing approval.',
    };
  }

  const effectiveCode = (data.familyCode || safeCode).trim().toUpperCase();

  if (data.token) {
    saveClientAuthToken(data.token);
  }

  // Update local session ONLY after explicit server confirmation
  try {
    if (typeof localStorage !== 'undefined') {
      const raw = localStorage.getItem('beeyou_temporary_pairing_session');
      if (raw) {
        const s = JSON.parse(raw);
        if (s.pairingCode === safeCode) {
          s.status = 'paired';
          s.targetFamilyCode = effectiveCode;
          localStorage.setItem('beeyou_temporary_pairing_session', JSON.stringify(s));
        }
      }
    }
  } catch {}

  setPairingCode(effectiveCode);
  subscribeToCloudChannel(effectiveCode);

  notifyConnectionStatus();

  await publishCloudEvent(effectiveCode, {
    type: 'DEVICE_PAIRED',
    pairingCode: effectiveCode,
  });

  if (effectiveCode !== safeCode) {
    await publishCloudEvent(safeCode, {
      type: 'DEVICE_PAIRED',
      pairingCode: safeCode,
    });
  }

  return { success: true, message: data.message || 'Device paired and connected successfully!' };
}

/**
 * Intended account explicitly declines the incoming pairing request
 */
export async function rejectPairingSession(code: string): Promise<{ success: boolean; message: string }> {
  const safeCode = (code || '').trim().toUpperCase();
  if (!safeCode) return { success: false, message: 'Invalid pairing code.' };

  try {
    await apiFetch('/api/caregiver/pairing/reject', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ pairingCode: safeCode }),
    });
  } catch {}

  try {
    localStorage.removeItem('beeyou_temporary_pairing_session');
  } catch {}

  await publishCloudEvent(safeCode, {
    type: 'PAIRING_REJECTED',
    pairingCode: safeCode,
  });

  return { success: true, message: 'Pairing request declined.' };
}

/**
 * Unlinks a paired device
 */
export async function unlinkDeviceSession(code: string): Promise<boolean> {
  const safeCode = (code || getPairingCode()).trim().toUpperCase();

  // 1. Notify server to revoke tokens and terminate active SSE streams
  try {
    const token = await getClientAuthToken(safeCode);
    const headers: Record<string, string> = { 'Content-Type': 'application/json' };
    if (token) headers['Authorization'] = `Bearer ${token}`;

    await apiFetch('/api/caregiver/device/unlink', {
      method: 'POST',
      headers,
      body: JSON.stringify({ pairingCode: safeCode }),
    });
  } catch (err) {
    console.warn('[Sync] Server unlink call notice:', err);
  }

  // 2. Broadcast cloud event
  await publishCloudEvent(safeCode, {
    type: 'DEVICE_UNLINKED',
    pairingCode: safeCode,
  });

  // 3. Clear local pairing state
  try {
    localStorage.removeItem('beeyou_pairing_code');
    localStorage.removeItem('beeyou_device_linked_code');
    localStorage.removeItem('beeyou_temporary_pairing_session');
    localStorage.removeItem(LOCAL_SESSION_KEY);
    localStorage.removeItem(ACTIVE_ALERT_KEY);
    if (typeof window !== 'undefined') {
      window.dispatchEvent(new CustomEvent('beeyou_device_unlinked', { detail: { pairingCode: safeCode } }));
    }
  } catch {}

  notifyConnectionStatus();

  return true;
}
