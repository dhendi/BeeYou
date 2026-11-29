import { UserAgeGroup, SavedChildProfile } from '../../types';
import { auth } from './firebaseAuth';
import {
  saveSecureAuthToken,
  getSecureAuthToken,
  getSyncSecureAuthToken,
  clearSecureAuthTokens,
  getSyncSecureCaregiverPin,
  getSecureCaregiverPin,
} from '../secureStorageService';
import {
  setPairingCode,
  subscribeToCloudChannel,
} from '../caregiverSync';
import { apiFetch } from '../apiClient';

export interface FamilyAccount {
  id: string;
  email: string;
  caregiverName: string;
  caregiverRole: string; // e.g. 'Mom', 'Dad', 'Caregiver', 'Educator'
  familyCode: string; // e.g. 'BEE-DEMO' or 7-char family sync code
  childProfile: {
    name: string;
    ageGroup: UserAgeGroup;
    interests: string[];
    pronouns: string;
    pin: string;
  };
  subscriptionTier: 'free' | 'premium';
  createdAt: string;
  lastSyncedAt: string;
  isDemoAccount?: boolean;
  emailVerified?: boolean;
  backupEmail?: string;
  savedProfiles?: SavedChildProfile[];
  activeProfileId?: string;
}

const FAMILY_ACCOUNT_KEY = 'beeyou_family_account';
const ACTIVE_DEVICE_VIEW_KEY = 'beeyou_active_device_view'; // 'child' | 'caregiver'

export const DEMO_FAMILY_ACCOUNT: FamilyAccount = {
  id: 'fam-demo-2026',
  email: 'demo@beeyou.app',
  caregiverName: 'Caregiver',
  caregiverRole: 'Parent / Caregiver',
  familyCode: 'BEE-DEMO',
  childProfile: {
    name: '',
    ageGroup: 'kid',
    interests: [],
    pronouns: '',
    pin: '',
  },
  subscriptionTier: 'premium',
  createdAt: '2026-10-01T00:00:00.000Z',
  lastSyncedAt: new Date().toISOString(),
  isDemoAccount: true,
  emailVerified: true,
};

// Check if user is currently signed in with a Family Account (sanitized - credentials stripped)
export function getStoredFamilyAccount(): FamilyAccount | null {
  if (typeof window === 'undefined') return null;
  try {
    const raw = localStorage.getItem(FAMILY_ACCOUNT_KEY);
    if (raw) {
      const acc = JSON.parse(raw);
      if (acc && typeof acc === 'object') {
        // Guarantee credentials and sensitive records never leak into runtime
        if (acc.childProfile) {
          acc.childProfile.pin = '';
        }
        delete acc.backupEmail;
        return acc;
      }
    }
  } catch {}
  return null;
}

export const FAMILY_TOKEN_KEY = 'beeyou_family_token';
export const PAIRING_TOKEN_KEY = 'beeyou_pairing_token';

/**
 * Decodes base64url or base64 JSON payload cross-platform (Node or browser).
 */
export function decodeBase64Json<T = any>(str: string): T | null {
  try {
    const base64 = str.replace(/-/g, '+').replace(/_/g, '/');
    const pad = base64.length % 4;
    const padded = pad ? base64 + '='.repeat(4 - pad) : base64;
    let decoded = '';
    if (typeof atob === 'function') {
      decoded = atob(padded);
    } else if (typeof Buffer !== 'undefined') {
      decoded = Buffer.from(padded, 'base64').toString('utf-8');
    } else {
      return null;
    }
    return JSON.parse(decoded);
  } catch {
    return null;
  }
}

/**
 * Validates whether a token string is non-expired, properly structured,
 * and matches the expected family code if specified.
 */
export function isClientTokenValid(token: string, familyCode?: string): boolean {
  if (!token || typeof token !== 'string') return false;
  const trimmed = token.trim();

  // Reviewer Demo Token
  if (trimmed === 'by_demo_reviewer_token_2026') {
    const code = (familyCode || getStoredFamilyAccount()?.familyCode || '').trim().toUpperCase();
    const stored = getStoredFamilyAccount();
    return (code === 'BEE-DEMO' || code === 'DEMO') && stored?.isDemoAccount === true && stored?.email === 'demo@beeyou.app';
  }

  // by_tok format: by_tok.<payload>.<sig>
  if (trimmed.startsWith('by_tok.')) {
    const parts = trimmed.split('.');
    if (parts.length !== 3) return false;

    const payload = decodeBase64Json<{ familyCode?: string; exp?: number; iat?: number; role?: string }>(parts[1]);
    if (!payload || typeof payload !== 'object') return false;

    // Reject legacy tokens without valid expiration or issue timestamp
    if (!payload.iat || typeof payload.iat !== 'number' || !payload.exp || typeof payload.exp !== 'number') {
      return false;
    }

    const now = Date.now();
    // 30-second buffer for clock skew and network transit
    if (now >= payload.exp - 30_000) {
      return false;
    }

    if (familyCode) {
      const cleanReq = familyCode.trim().toUpperCase();
      const cleanPayload = (payload.familyCode || '').trim().toUpperCase();
      if (cleanReq && cleanPayload && cleanReq !== cleanPayload) {
        return false;
      }
    }

    return true;
  }

  // Pairing session token (tok-...)
  if (trimmed.startsWith('tok-')) {
    return true;
  }

  // Raw Firebase JWT token (3 parts, not by_tok)
  if (trimmed.split('.').length === 3) {
    const payload = decodeBase64Json<{ exp?: number; iat?: number }>(trimmed.split('.')[1]);
    if (payload?.exp && typeof payload.exp === 'number') {
      const expMs = payload.exp * 1000;
      if (Date.now() >= expMs - 30_000) {
        return false;
      }
    }
    return true;
  }

  return false;
}

/**
 * Synchronous client auth token lookup.
 * Returns cached token immediately (0ms) from secure storage in-memory cache
 * only if non-expired and valid.
 */
export function getSyncClientAuthToken(familyCode?: string): string {
  const code = (familyCode || getStoredFamilyAccount()?.familyCode || '').trim().toUpperCase();
  if (!code) return '';

  // 1. Reviewer Demo Account (strictly isolated sandbox)
  if (code === 'BEE-DEMO' || code === 'DEMO') {
    const stored = getStoredFamilyAccount();
    if (stored?.isDemoAccount && stored?.email === 'demo@beeyou.app') {
      return 'by_demo_reviewer_token_2026';
    }
    return '';
  }

  // 2. Read from secure storage synchronous memory cache
  const secureTok = getSyncSecureAuthToken();
  if (secureTok) {
    if (isClientTokenValid(secureTok, code)) {
      return secureTok;
    } else {
      clearClientAuthToken();
    }
  }

  // 3. Fallback: check sessionStorage during active tab session
  if (typeof sessionStorage !== 'undefined') {
    try {
      const sessTok = sessionStorage.getItem(FAMILY_TOKEN_KEY) || sessionStorage.getItem(PAIRING_TOKEN_KEY);
      if (sessTok && isClientTokenValid(sessTok, code)) {
        return sessTok;
      } else if (sessTok) {
        sessionStorage.removeItem(FAMILY_TOKEN_KEY);
        sessionStorage.removeItem(PAIRING_TOKEN_KEY);
      }
    } catch {}
  }

  return '';
}

/**
 * Asynchronously retrieve or exchange a verified family token using secure storage.
 * Enforces token expiration validation and secure renewal via Firebase authentication.
 */
export async function getClientAuthToken(familyCode?: string): Promise<string> {
  const code = (familyCode || getStoredFamilyAccount()?.familyCode || '').trim().toUpperCase();
  if (!code) return '';

  // 1. Reviewer Demo Account (strictly isolated sandbox)
  if (code === 'BEE-DEMO' || code === 'DEMO') {
    const stored = getStoredFamilyAccount();
    if (stored?.isDemoAccount && stored?.email === 'demo@beeyou.app') {
      return 'by_demo_reviewer_token_2026';
    }
    return '';
  }

  // 2. Fast synchronous cache check
  const syncTok = getSyncClientAuthToken(code);
  if (syncTok) return syncTok;

  // 3. Asynchronous secure storage lookup
  const secTok = await getSecureAuthToken();
  if (secTok) {
    if (isClientTokenValid(secTok, code)) {
      return secTok;
    } else {
      clearClientAuthToken();
    }
  }

  // 4. If Firebase user is authenticated, force-refresh ID token and renew family token
  if (auth.currentUser) {
    try {
      const fbToken = await auth.currentUser.getIdToken(true);
      if (fbToken) {
        try {
          const res = await apiFetch('/api/family/auth/token', {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json',
              'Authorization': `Bearer ${fbToken}`,
            },
            body: JSON.stringify({ familyCode: code }),
          });
          if (res.ok) {
            const data = await res.json();
            if (data?.token && isClientTokenValid(data.token, code)) {
              saveClientAuthToken(data.token);
              return data.token;
            }
          }
        } catch {}
        if (isClientTokenValid(fbToken)) {
          return fbToken;
        }
      }
    } catch {}
  }

  // 5. Stored family account credentials exchange with secure PIN if available
  const account = getStoredFamilyAccount();
  if (account && account.familyCode === code) {
    try {
      const secPin = getSyncSecureCaregiverPin() || (await getSecureCaregiverPin());
      const res = await apiFetch('/api/family/auth/token', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          familyCode: code,
          pin: secPin || undefined,
          email: account.email,
        }),
      });
      if (res.ok) {
        const data = await res.json();
        if (data?.token && isClientTokenValid(data.token, code)) {
          saveClientAuthToken(data.token);
          return data.token;
        }
      }
    } catch {}
  }

  return '';
}

export function saveClientAuthToken(token: string): void {
  if (typeof window === 'undefined' || !token) return;
  saveSecureAuthToken(token).catch(() => {});
  try {
    sessionStorage.setItem(FAMILY_TOKEN_KEY, token);
    if (token.startsWith('tok-')) {
      sessionStorage.setItem(PAIRING_TOKEN_KEY, token);
    }
  } catch {}
}

export function clearClientAuthToken(): void {
  if (typeof window === 'undefined') return;
  clearSecureAuthTokens().catch(() => {});
  try {
    sessionStorage.removeItem(FAMILY_TOKEN_KEY);
    sessionStorage.removeItem(PAIRING_TOKEN_KEY);
    localStorage.removeItem(FAMILY_TOKEN_KEY);
    localStorage.removeItem(PAIRING_TOKEN_KEY);
  } catch {}
}

export function saveStoredFamilyAccount(account: FamilyAccount | null): void {
  if (typeof window === 'undefined') return;
  try {
    if (account) {
      // Data Minimization: Store only the minimum necessary data locally, stripping credentials
      const sanitizedAccount: FamilyAccount = {
        id: account.id,
        email: account.email,
        caregiverName: account.caregiverName || 'Caregiver',
        caregiverRole: account.caregiverRole || 'Parent',
        familyCode: account.familyCode,
        childProfile: {
          name: account.childProfile?.name || 'Child',
          ageGroup: account.childProfile?.ageGroup || 'kid',
          interests: account.childProfile?.interests || [],
          pronouns: '',
          pin: '', // Never persist PIN or credentials in localStorage
        },
        subscriptionTier: account.subscriptionTier || 'premium',
        createdAt: account.createdAt || new Date().toISOString(),
        lastSyncedAt: new Date().toISOString(),
        isDemoAccount: account.isDemoAccount,
        emailVerified: account.emailVerified,
      };

      localStorage.setItem(FAMILY_ACCOUNT_KEY, JSON.stringify(sanitizedAccount));
      localStorage.setItem('beeyou_pairing_code', account.familyCode);
      localStorage.setItem('beeyou_device_linked_code', account.familyCode);

      if (account.isDemoAccount || account.familyCode === 'BEE-DEMO') {
        saveClientAuthToken('by_demo_reviewer_token_2026');
      }
      setPairingCode(account.familyCode);
      subscribeToCloudChannel(account.familyCode);
      window.dispatchEvent(new Event('beeyou_family_account_changed'));
      window.dispatchEvent(new CustomEvent('beeyou_account_updated', { detail: sanitizedAccount }));
    } else {
      localStorage.removeItem(FAMILY_ACCOUNT_KEY);
      clearClientAuthToken();
      window.dispatchEvent(new Event('beeyou_family_account_changed'));
      window.dispatchEvent(new CustomEvent('beeyou_account_updated', { detail: null }));
    }
  } catch {}
}

// Get active device persona ('child' or 'caregiver')
export function getActiveDeviceView(): 'child' | 'caregiver' {
  if (typeof window === 'undefined') return 'child';
  try {
    // 1. Port 3001 is dedicated Caregiver Controller
    if (window.location.port === '3001') return 'caregiver';

    // 2. URL Path /caregiver is dedicated Caregiver Controller
    if (window.location.pathname.startsWith('/caregiver')) return 'caregiver';
    if (window.location.pathname.startsWith('/child')) return 'child';

    // 3. URL Query Parameter ?role=caregiver or ?role=child
    const params = new URLSearchParams(window.location.search);
    const roleParam = params.get('role') || params.get('mode') || (params.get('caregiver') === 'true' ? 'caregiver' : null);
    if (roleParam === 'caregiver') return 'caregiver';
    if (roleParam === 'child') return 'child';

    // 4. Per-tab sessionStorage (isolated per tab so separate tabs never conflict)
    const sess = sessionStorage.getItem(ACTIVE_DEVICE_VIEW_KEY);
    if (sess === 'caregiver' || sess === 'child') return sess;

    // 5. Port 3000 defaults to child
    if (window.location.port === '3000') return 'child';

    // 6. Fallback to localStorage
    const v = localStorage.getItem(ACTIVE_DEVICE_VIEW_KEY);
    if (v === 'caregiver' || v === 'child') return v;
  } catch {}
  return 'child';
}

export function setActiveDeviceView(view: 'child' | 'caregiver'): void {
  if (typeof window === 'undefined') return;
  try {
    const currentView = sessionStorage.getItem(ACTIVE_DEVICE_VIEW_KEY) || localStorage.getItem(ACTIVE_DEVICE_VIEW_KEY);
    sessionStorage.setItem(ACTIVE_DEVICE_VIEW_KEY, view);
    sessionStorage.setItem('beeyou_user_role', view === 'caregiver' ? 'caregiver' : 'child_dependent');
    localStorage.setItem(ACTIVE_DEVICE_VIEW_KEY, view);
    localStorage.setItem('beeyou_user_role', view === 'caregiver' ? 'caregiver' : 'child_dependent');
    if (currentView !== view) {
      window.dispatchEvent(new CustomEvent('beeyou_role_change', { detail: { role: view } }));
    }
  } catch {}
}

/**
 * Generate a cryptographically random, unguessable pairing code.
 * E.g., 'BEE-7K9M4X2' (over 34 billion unique combinations with 7 characters).
 * Uses unambiguous uppercase alphanumeric characters (no confusing 0/O, 1/I/L).
 */
export function generateSecureFamilyCode(length: number = 7): string {
  const chars = '23456789ABCDEFGHJKLMNPQRSTUVWXYZ';
  let randomPart = '';
  if (typeof crypto !== 'undefined' && crypto.getRandomValues) {
    const bytes = new Uint8Array(length);
    crypto.getRandomValues(bytes);
    for (let i = 0; i < length; i++) {
      randomPart += chars[bytes[i] % chars.length];
    }
  } else {
    for (let i = 0; i < length; i++) {
      randomPart += chars.charAt(Math.floor(Math.random() * chars.length));
    }
  }
  return `BEE-${randomPart}`;
}

export function getDeterministicFamilyCode(email: string): string {
  const clean = email.trim().toLowerCase();
  if (clean === 'demo@beeyou.app' || clean === 'reviewer@beeyou.app') {
    return 'BEE-DEMO';
  }
  // If this device already has an existing saved family account with a valid code, preserve it
  const existing = getStoredFamilyAccount();
  if (existing && existing.email === clean && existing.familyCode && existing.familyCode !== 'BEE-DEMO') {
    return existing.familyCode;
  }
  // Deterministic fallback derived from email so fresh second devices resolve identical family code
  let hash = 0;
  for (let i = 0; i < clean.length; i++) {
    hash = (hash << 5) - hash + clean.charCodeAt(i);
    hash |= 0;
  }
  const chars = '23456789ABCDEFGHJKLMNPQRSTUVWXYZ';
  let code = '';
  let h = Math.abs(hash);
  for (let i = 0; i < 7; i++) {
    code += chars[h % chars.length];
    h = Math.floor(h / chars.length) || (h + 13);
  }
  return `BEE-${code}`;
}

/**
 * Sanitizes raw authentication, network, and pairing errors into clear,
 * empathetic user-facing messages.
 * Guarantees zero leakage of stack traces, internal database URLs, API keys, or private tokens.
 */
export function sanitizeAuthErrorMessage(err: any, provider: 'Google' | 'Apple' = 'Google'): string {
  if (!err) return 'An unexpected issue occurred. Please try again or reach out to support@beeyouapp.com.';

  const code = (typeof err === 'object' && err?.code ? String(err.code) : '').toLowerCase();
  const rawMsg = (typeof err === 'string' ? err : err?.message ? String(err.message) : '').trim();

  // 1. Standard Firebase Auth error codes
  if (
    code === 'auth/invalid-credential' ||
    code === 'auth/user-not-found' ||
    code === 'auth/wrong-password' ||
    code === 'auth/invalid-login-credentials'
  ) {
    return 'Incorrect email or password. Please verify your credentials or register a new account.';
  }
  if (code === 'auth/too-many-requests') {
    return 'Access temporarily disabled due to too many failed login attempts. Please wait a few moments and try again.';
  }
  if (code === 'auth/network-request-failed') {
    return 'Network connection error. Please check your internet connection and try again.';
  }
  if (code === 'auth/email-already-in-use') {
    return 'An account with this email already exists. Please sign in instead.';
  }
  if (code === 'auth/weak-password') {
    return 'The password is too weak. Please choose a password with at least 8 characters.';
  }
  if (code === 'auth/invalid-email') {
    return 'Please enter a valid email address.';
  }
  if (code === 'auth/popup-closed-by-user' || code === 'auth/cancelled-popup-request') {
    return `${provider} sign-in popup was closed before completion.`;
  }
  if (code === 'auth/unauthorized-domain') {
    const currentHost = typeof window !== 'undefined' ? window.location.hostname : 'this domain';
    return `This domain (${currentHost}) is not authorized in Firebase OAuth. To enable ${provider} sign-in here, please add "${currentHost}" in Firebase Console -> Authentication -> Settings -> Authorized domains. You can also sign up with Family Email & Password right below!`;
  }
  if (code === 'auth/popup-blocked') {
    return `${provider} sign-in popup was blocked by your browser. Please allow popups for this site, or sign up with Family Email & Password below.`;
  }
  if (code === 'auth/operation-not-allowed') {
    return `${provider} Sign-In is not enabled in Firebase Authentication console. Please enable the ${provider} provider under Authentication -> Sign-in method, or sign up with email below.`;
  }
  if (code === 'auth/account-exists-with-different-credential') {
    return 'An account already exists with this email using a different sign-in method. Please sign in with your email and password.';
  }
  if (code === 'auth/requires-recent-login') {
    return 'For your security, please sign in again before completing this action.';
  }
  if (code === 'auth/user-disabled') {
    return 'This family account has been deactivated. Please contact support@beeyouapp.com for assistance.';
  }

  // 2. Scrub technical strings, runtime exception names, or stack traces
  const isTechnicalException =
    rawMsg.includes('\n') ||
    rawMsg.includes(' at ') ||
    /^[A-Za-z]+Error:/.test(rawMsg) ||
    rawMsg.includes('TypeError') ||
    rawMsg.includes('ReferenceError') ||
    rawMsg.includes('SyntaxError') ||
    rawMsg.includes('EvalError') ||
    rawMsg.toLowerCase().includes('stack') ||
    rawMsg.toLowerCase().includes('trace');

  if (isTechnicalException) {
    return 'We encountered a temporary connection issue. Please check your network or try again.';
  }

  let cleaned = rawMsg
    .replace(/^Firebase:\s*Error\s*\(([^)]+)\)\.?/i, '')
    .replace(/https?:\/\/[^\s]+/g, '')
    .replace(/[a-zA-Z0-9_-]{20,}/g, '')
    .trim();

  if (!cleaned || cleaned.includes('{') || cleaned.length < 5) {
    return 'We encountered a temporary connection issue. Please check your network or try again.';
  }

  return cleaned.charAt(0).toUpperCase() + cleaned.slice(1);
}
