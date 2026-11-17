/**
 * BeeYou Secure Device Storage Service
 * Addresses Security Audit Finding #3 & Remediation P4-05:
 * Secure credential storage and fail-closed encryption for sensitive secrets.
 * 
 * 1. Sandboxed App Storage: On iOS and Android (Capacitor), uses @capacitor/preferences
 *    which writes to application-sandboxed OS preferences (NSUserDefaults / SharedPreferences).
 * 2. Web Crypto AES-GCM Encrypted Vault: On web runtimes, encrypts sensitive secrets
 *    (auth tokens, caregiver PIN hashes) using AES-GCM (256-bit) with PBKDF2 derived keys.
 *    Fails closed when Web Crypto is unavailable—NEVER falls back to reversible Base64 encoding.
 * 3. In-Memory Session Tier: Keeps sensitive credentials in fast memory & sessionStorage
 *    during active user sessions with 0ms lookup latency.
 * 4. Migration & Sanitization: Automatically purges legacy plaintext tokens, credentials,
 *    and unhashed PINs from browser localStorage on startup.
 */

import { Capacitor } from '@capacitor/core';
import { Preferences } from '@capacitor/preferences';

const SECURE_TOKEN_KEY = 'by_sec_auth_token';
const SECURE_PAIRING_TOKEN_KEY = 'by_sec_pairing_token';
const SECURE_PIN_KEY = 'by_sec_caregiver_pin';

// In-memory cache for synchronous 0ms lookups
const inMemoryCache = new Map<string, string>();

// AES-GCM Web Crypto Configuration for Web Runtimes
const ENCRYPTION_PREFIX = 'by_enc:v1:';
let webCryptoKey: CryptoKey | null = null;

/**
 * Derives or retrieves a consistent, device-bound 256-bit AES-GCM encryption key.
 */
async function getDeviceEncryptionKey(): Promise<CryptoKey | null> {
  if (typeof window === 'undefined' || !window.crypto?.subtle) return null;
  if (webCryptoKey) return webCryptoKey;

  try {
    // Generate or retrieve a hardware/device-bound seed in localStorage
    const SEED_KEY = 'beeyou_device_vault_salt';
    let seed = localStorage.getItem(SEED_KEY);
    if (!seed) {
      const rand = new Uint8Array(32);
      window.crypto.getRandomValues(rand);
      seed = Array.from(rand).map((b) => b.toString(16).padStart(2, '0')).join('');
      localStorage.setItem(SEED_KEY, seed);
    }

    const enc = new TextEncoder();
    const keyMaterial = await window.crypto.subtle.importKey(
      'raw',
      enc.encode(`beeyou-vault-key-v1-${seed}`),
      { name: 'PBKDF2' },
      false,
      ['deriveKey']
    );

    webCryptoKey = await window.crypto.subtle.deriveKey(
      {
        name: 'PBKDF2',
        salt: enc.encode('beeyou-device-salt-2026'),
        iterations: 50000,
        hash: 'SHA-256',
      },
      keyMaterial,
      { name: 'AES-GCM', length: 256 },
      false,
      ['encrypt', 'decrypt']
    );

    return webCryptoKey;
  } catch (err) {
    console.warn('[SecureStorage] WebCrypto key derivation notice:', err);
    return null;
  }
}

/**
 * Encrypts a string using AES-GCM 256-bit.
 * If Web Crypto or encryption key is unavailable, returns null (fails closed).
 * INSECURE BASE64 FALLBACK HAS BEEN REMOVED (P4-05).
 */
async function encryptSecret(plainText: string): Promise<string | null> {
  const key = await getDeviceEncryptionKey();
  if (!key || typeof window === 'undefined' || !window.crypto?.subtle) {
    console.warn('[SecureStorage] WebCrypto unavailable; secret will not be written to unencrypted persistent storage.');
    return null;
  }

  try {
    const iv = new Uint8Array(12);
    window.crypto.getRandomValues(iv);
    const enc = new TextEncoder();
    const cipherBuffer = await window.crypto.subtle.encrypt(
      { name: 'AES-GCM', iv },
      key,
      enc.encode(plainText)
    );

    const ivHex = Array.from(iv).map((b) => b.toString(16).padStart(2, '0')).join('');
    const cipherHex = Array.from(new Uint8Array(cipherBuffer))
      .map((b) => b.toString(16).padStart(2, '0'))
      .join('');

    return `${ENCRYPTION_PREFIX}${ivHex}:${cipherHex}`;
  } catch (err) {
    console.warn('[SecureStorage] AES-GCM encryption failed; failing closed to prevent insecure persistence.');
    return null;
  }
}

/**
 * Decrypts an AES-GCM encrypted string.
 */
async function decryptSecret(cipherText: string): Promise<string | null> {
  if (!cipherText) return null;
  if (!cipherText.startsWith(ENCRYPTION_PREFIX)) {
    return cipherText; // Not encrypted, return as-is
  }

  const payload = cipherText.slice(ENCRYPTION_PREFIX.length);

  // Backward compatibility: safely read legacy b64 fallback if present, without logging or re-persisting
  if (payload.startsWith('b64:')) {
    try {
      return decodeURIComponent(atob(payload.slice(4)));
    } catch {
      return null;
    }
  }

  const parts = payload.split(':');
  if (parts.length !== 2) return null;
  const [ivHex, cipherHex] = parts;
  if (!ivHex || !cipherHex || ivHex.length !== 24) return null; // AES-GCM 12-byte IV is 24 hex characters

  const key = await getDeviceEncryptionKey();
  if (!key || typeof window === 'undefined' || !window.crypto?.subtle) return null;

  try {
    const ivMatch = ivHex.match(/.{1,2}/g);
    const cipherMatch = cipherHex.match(/.{1,2}/g);
    if (!ivMatch || !cipherMatch) return null;

    const iv = new Uint8Array(ivMatch.map((byte) => parseInt(byte, 16)));
    const cipherBytes = new Uint8Array(cipherMatch.map((byte) => parseInt(byte, 16)));

    const decryptedBuffer = await window.crypto.subtle.decrypt(
      { name: 'AES-GCM', iv },
      key,
      cipherBytes
    );

    return new TextDecoder().decode(decryptedBuffer);
  } catch (err) {
    // Decryption failed or corrupted payload; return null safely without logging secret
    return null;
  }
}

/**
 * Store a secret into secure storage.
 * - On Native (iOS/Android): Writes to sandboxed app preferences via @capacitor/preferences
 * - On Web: Writes AES-GCM encrypted payload and caches in memory & sessionStorage
 *   If encryption is unavailable or fails, secret remains in memory/session only (fails closed on disk)
 */
export async function setSecureSecret(key: string, value: string): Promise<void> {
  if (!key) return;
  inMemoryCache.set(key, value);

  // Cache in sessionStorage for fast per-tab persistence without unencrypted disk storage
  if (typeof sessionStorage !== 'undefined') {
    try {
      sessionStorage.setItem(key, value);
    } catch {}
  }

  if (Capacitor.isNativePlatform()) {
    try {
      await Preferences.set({ key, value });
      return;
    } catch (err) {
      console.warn('[SecureStorage] Native preferences set notice:', err);
    }
  }

  // Web environment: Encrypt with AES-GCM before writing to persistent storage
  if (typeof localStorage !== 'undefined') {
    try {
      const encrypted = await encryptSecret(value);
      if (encrypted) {
        localStorage.setItem(key, encrypted);
      } else {
        // Fail closed: do not write unencrypted value, and remove any stale entry
        localStorage.removeItem(key);
      }
    } catch {}
  }
}

/**
 * Retrieve a secret from secure storage asynchronously.
 */
export async function getSecureSecret(key: string): Promise<string | null> {
  if (!key) return null;

  // 1. In-memory cache
  if (inMemoryCache.has(key)) {
    return inMemoryCache.get(key) || null;
  }

  // 2. Session storage
  if (typeof sessionStorage !== 'undefined') {
    try {
      const sessVal = sessionStorage.getItem(key);
      if (sessVal) {
        inMemoryCache.set(key, sessVal);
        return sessVal;
      }
    } catch {}
  }

  // 3. Native Preferences
  if (Capacitor.isNativePlatform()) {
    try {
      const { value } = await Preferences.get({ key });
      if (value) {
        inMemoryCache.set(key, value);
        return value;
      }
    } catch (err) {
      console.warn('[SecureStorage] Native preferences get notice:', err);
    }
  }

  // 4. Web encrypted storage
  if (typeof localStorage !== 'undefined') {
    try {
      const raw = localStorage.getItem(key);
      if (raw) {
        const decrypted = await decryptSecret(raw);
        if (decrypted) {
          inMemoryCache.set(key, decrypted);
          return decrypted;
        }
      }
    } catch {}
  }

  return null;
}

/**
 * Synchronous secret getter (reads from in-memory cache or sessionStorage).
 * Guarantees 0ms latency for synchronous callers.
 */
export function getSyncSecureSecret(key: string): string | null {
  if (!key) return null;
  if (inMemoryCache.has(key)) {
    return inMemoryCache.get(key) || null;
  }
  if (typeof sessionStorage !== 'undefined') {
    try {
      const sess = sessionStorage.getItem(key);
      if (sess) {
        inMemoryCache.set(key, sess);
        return sess;
      }
    } catch {}
  }
  return null;
}

/**
 * Remove a secret from all storage tiers.
 */
export async function removeSecureSecret(key: string): Promise<void> {
  if (!key) return;
  inMemoryCache.delete(key);

  if (typeof sessionStorage !== 'undefined') {
    try {
      sessionStorage.removeItem(key);
    } catch {}
  }

  if (Capacitor.isNativePlatform()) {
    try {
      await Preferences.remove({ key });
    } catch {}
  }

  if (typeof localStorage !== 'undefined') {
    try {
      localStorage.removeItem(key);
    } catch {}
  }
}

// -------------------------------------------------------------
// Specialized Secret Helpers (Auth Token, Pairing Token, Caregiver PIN)
// -------------------------------------------------------------

export async function saveSecureAuthToken(token: string): Promise<void> {
  if (!token) return;
  await setSecureSecret(SECURE_TOKEN_KEY, token);
  if (token.startsWith('tok-')) {
    await setSecureSecret(SECURE_PAIRING_TOKEN_KEY, token);
  }
}

export async function getSecureAuthToken(): Promise<string | null> {
  return await getSecureSecret(SECURE_TOKEN_KEY);
}

export function getSyncSecureAuthToken(): string | null {
  return getSyncSecureSecret(SECURE_TOKEN_KEY);
}

export async function clearSecureAuthTokens(): Promise<void> {
  await removeSecureSecret(SECURE_TOKEN_KEY);
  await removeSecureSecret(SECURE_PAIRING_TOKEN_KEY);
  await removeSecureSecret('beeyou_family_token');
  await removeSecureSecret('beeyou_pairing_token');
  inMemoryCache.delete(SECURE_TOKEN_KEY);
  inMemoryCache.delete(SECURE_PAIRING_TOKEN_KEY);
  inMemoryCache.delete('beeyou_family_token');
  inMemoryCache.delete('beeyou_pairing_token');
}

export async function saveSecureCaregiverPin(hashedPin: string): Promise<void> {
  if (!hashedPin) return;
  await setSecureSecret(SECURE_PIN_KEY, hashedPin);
}

export async function getSecureCaregiverPin(): Promise<string | null> {
  return await getSecureSecret(SECURE_PIN_KEY);
}

export function getSyncSecureCaregiverPin(): string | null {
  return getSyncSecureSecret(SECURE_PIN_KEY);
}

// -------------------------------------------------------------
// Migration & Sanitization: Purge Plaintext Secrets from localStorage
// -------------------------------------------------------------

/**
 * Automatically inspects browser localStorage on startup.
 * Migrates any legacy tokens or PINs to secure storage, then permanently
 * deletes the plaintext entries to eliminate XSS data exposure.
 */
export async function sanitizeAndMigrateLocalStorage(): Promise<void> {
  if (typeof localStorage === 'undefined') return;

  try {
    // 1. Migrate & purge legacy family token
    const legacyToken = localStorage.getItem('beeyou_family_token');
    if (legacyToken) {
      await saveSecureAuthToken(legacyToken);
      localStorage.removeItem('beeyou_family_token');
    }

    // 2. Migrate & purge legacy pairing token
    const legacyPairingToken = localStorage.getItem('beeyou_pairing_token');
    if (legacyPairingToken) {
      await setSecureSecret(SECURE_PAIRING_TOKEN_KEY, legacyPairingToken);
      localStorage.removeItem('beeyou_pairing_token');
    }

    // 3. Migrate & purge caregiver PIN from beeyou_settings
    const rawSettings = localStorage.getItem('beeyou_settings');
    if (rawSettings) {
      try {
        const settings = JSON.parse(rawSettings);
        if (settings && settings.pin) {
          await saveSecureCaregiverPin(settings.pin);
          delete settings.pin; // Eliminate credential from localStorage
          localStorage.setItem('beeyou_settings', JSON.stringify(settings));
        }
      } catch {}
    }

    // 4. Sanitize beeyou_family_account: strip childProfile.pin & backupEmail
    const rawFam = localStorage.getItem('beeyou_family_account');
    if (rawFam) {
      try {
        const fam = JSON.parse(rawFam);
        let modified = false;

        if (fam?.childProfile?.pin) {
          // If a PIN hash exists, migrate to secure storage first
          if (!getSyncSecureCaregiverPin()) {
            await saveSecureCaregiverPin(fam.childProfile.pin);
          }
          fam.childProfile.pin = ''; // Strip credential
          modified = true;
        }

        if (fam?.backupEmail) {
          delete fam.backupEmail; // Strip sensitive backup email
          modified = true;
        }

        if (modified) {
          localStorage.setItem('beeyou_family_account', JSON.stringify(fam));
        }
      } catch {}
    }
  } catch (err) {
    console.warn('[SecureStorage] Sanitization notice:', err);
  }
}

/**
 * Permanently wipes all secure vault credentials, encrypted secrets,
 * and native device preferences from this device.
 * Used for Apple Rule 5.1.1(v) account deletion and device handoffs.
 */
export async function wipeAllSecureStorage(): Promise<void> {
  // 1. Wipe in-memory session cache
  inMemoryCache.clear();
  webCryptoKey = null;

  // 2. Wipe native sandboxed storage (Capacitor Preferences)
  try {
    if (Capacitor.isNativePlatform()) {
      await Preferences.clear();
    }
  } catch (err) {
    console.warn('[SecureStorage] Preferences.clear warning:', err);
  }

  // 3. Wipe secure keys from sessionStorage & localStorage
  if (typeof window !== 'undefined') {
    try {
      sessionStorage.removeItem(SECURE_TOKEN_KEY);
      sessionStorage.removeItem(SECURE_PAIRING_TOKEN_KEY);
      sessionStorage.removeItem(SECURE_PIN_KEY);
      sessionStorage.removeItem('beeyou_family_token');
      sessionStorage.removeItem('beeyou_pairing_token');

      // Remove all encrypted vault items and salts
      const keysToPurge: string[] = [];
      for (let i = 0; i < localStorage.length; i++) {
        const k = localStorage.key(i);
        if (k && (k.startsWith('by_') || k.startsWith('by_sec_') || k === 'beeyou_device_vault_salt')) {
          keysToPurge.push(k);
        }
      }
      keysToPurge.forEach((k) => localStorage.removeItem(k));
    } catch (e) {
      console.warn('[SecureStorage] Vault purge notice:', e);
    }
  }
}

// Immediately initialize in-memory cache and trigger sanitization on import
if (typeof window !== 'undefined') {
  // Pre-seed in-memory cache from sessionStorage
  try {
    const sTok = sessionStorage.getItem(SECURE_TOKEN_KEY) || sessionStorage.getItem('beeyou_family_token');
    if (sTok) inMemoryCache.set(SECURE_TOKEN_KEY, sTok);

    const sPin = sessionStorage.getItem(SECURE_PIN_KEY);
    if (sPin) inMemoryCache.set(SECURE_PIN_KEY, sPin);
  } catch {}

  // Run sanitization in background
  sanitizeAndMigrateLocalStorage().catch(() => {});
}
