/**
 * BeeYou Envelope Encrypted Family Cloud Profile Synchronization Service
 * 
 * Provides secure, encrypted cloud persistence for multi-profile child settings:
 * 1. Synchronizes full profile state (routines, themes, widgets, AAC, medications, mood journal)
 * 2. Encrypts payload with Web Crypto AES-GCM 256-bit envelope encryption before transmitting to Firebase Cloud
 * 3. Cryptographic 256-bit vault keys are managed per family, access-controlled via Firebase Authentication and Realtime Database Security Rules
 * 4. Restores exact profile configuration across verified family devices (Phone, Tablet, Web)
 * 5. Zero sensitive user data or credentials stored in the codebase; fails closed on revoked or unauthorized access
 */

import { ref, get, set, update, runTransaction, onValue, Unsubscribe } from 'firebase/database';
import { db } from './firebaseSync';
import { auth, getStoredFamilyAccount } from './authService';
import { ProfileSnapshot, applySnapshotToLocalStorage } from '../context/profileSnapshotManager';

const ENCRYPTION_PREFIX = 'by_enc:v1:';

// Key cache to avoid re-deriving on every single write
let cachedCryptoKey: { key: CryptoKey; cacheKey: string } | null = null;
const cachedVaultKeys = new Map<string, string>();

export interface RtdbAdapterForTesting {
  get: (path: string) => Promise<{ exists: () => boolean; val: () => any }>;
  set: (path: string, val: any) => Promise<void>;
  update?: (path: string, updates: Record<string, any>) => Promise<void>;
  runTransaction?: (path: string, transactionUpdate: (current: any) => any) => Promise<{ committed: boolean; snapshot: { exists: () => boolean; val: () => any } }>;
}

let rtdbAdapterForTesting: RtdbAdapterForTesting | null = null;

export function _setRtdbAdapterForTesting(adapter: RtdbAdapterForTesting | null): void {
  rtdbAdapterForTesting = adapter;
}

export function _clearVaultKeyCacheForTesting(): void {
  cachedCryptoKey = null;
  cachedVaultKeys.clear();
}

/**
 * Gets or creates the cryptographic 256-bit vault key for the family.
 * Stored in RTDB under beeyou/families/{familyCode}/vaultKey and protected by Firebase Security Rules.
 * Accessible to all authorized family members and companion devices; inaccessible to revoked members.
 * Uses atomic Realtime Database transactions (runTransaction) to guarantee conflict-free single-key initialization.
 */
export async function getOrCreateFamilyVaultKey(familyCode: string): Promise<string | null> {
  const cleanCode = (familyCode || '').trim().toUpperCase();
  if (!cleanCode || cleanCode.length < 3) return null;

  // 1. In-memory cache
  if (cachedVaultKeys.has(cleanCode)) {
    return cachedVaultKeys.get(cleanCode)!;
  }

  // 2. Local storage cache
  if (typeof localStorage !== 'undefined') {
    try {
      const stored = localStorage.getItem(`beeyou_family_vault_key_${cleanCode}`);
      if (stored && stored.length >= 32) {
        cachedVaultKeys.set(cleanCode, stored);
        return stored;
      }
    } catch {}
  }

  // 3. Cloud RTDB lookup & atomic creation
  try {
    const vaultPath = `beeyou/families/${cleanCode}/vaultKey`;
    const snap = rtdbAdapterForTesting ? await rtdbAdapterForTesting.get(vaultPath) : await get(ref(db, vaultPath));
    if (snap.exists() && typeof snap.val() === 'string' && snap.val().length >= 32) {
      const cloudKey = snap.val();
      cachedVaultKeys.set(cleanCode, cloudKey);
      try {
        localStorage.setItem(`beeyou_family_vault_key_${cleanCode}`, cloudKey);
      } catch {}
      return cloudKey;
    }

    // 4. If absent in cloud and crypto is available, atomically initialize via RTDB transaction
    const cryptoObj = typeof window !== 'undefined' ? window.crypto : (globalThis as any).crypto;
    if (cryptoObj && cryptoObj.getRandomValues) {
      const randomBytes = new Uint8Array(32);
      cryptoObj.getRandomValues(randomBytes);
      const candidateKeyHex = Array.from(randomBytes).map((b) => b.toString(16).padStart(2, '0')).join('');

      let committedKey: string | null = null;
      try {
        const txnResult = rtdbAdapterForTesting?.runTransaction
          ? await rtdbAdapterForTesting.runTransaction(vaultPath, (currentVal) => {
              if (typeof currentVal === 'string' && currentVal.length >= 32) {
                return; // Abort: valid key already committed
              }
              return candidateKeyHex;
            })
          : await runTransaction(ref(db, vaultPath), (currentVal) => {
              if (typeof currentVal === 'string' && currentVal.length >= 32) {
                return; // Abort: valid key already committed
              }
              return candidateKeyHex;
            });

        const snapVal = txnResult?.snapshot?.val();
        if (typeof snapVal === 'string' && snapVal.length >= 32) {
          committedKey = snapVal;
        }
      } catch (txnErr) {
        console.warn('[FamilyCloudProfileService] Vault key transaction warning:', txnErr);
      }

      if (committedKey) {
        cachedVaultKeys.set(cleanCode, committedKey);
        try {
          localStorage.setItem(`beeyou_family_vault_key_${cleanCode}`, committedKey);
        } catch {}
        return committedKey;
      }
    }
  } catch (err) {
    console.warn('[FamilyCloudProfileService] Vault key lookup notice:', err);
  }

  // Fail closed safely: strictly NEVER derive encryption keys from predictable identifiers or account IDs
  return null;
}

/**
 * Derives a consistent AES-GCM 256-bit encryption key bound to the authenticated family session.
 * Authorized members of the same family share the same vault key and derive the identical encryption key.
 */
async function getFamilyEncryptionKey(familyCode: string, legacyUid?: string): Promise<CryptoKey | null> {
  const cryptoObj = typeof window !== 'undefined' ? window.crypto : (globalThis as any).crypto;
  if (!cryptoObj?.subtle) return null;

  const cleanCode = familyCode.trim().toUpperCase();
  const secretMaterial = legacyUid || (await getOrCreateFamilyVaultKey(cleanCode));
  if (!secretMaterial) return null;

  const cacheKey = `${cleanCode}:${secretMaterial}`;
  if (cachedCryptoKey && cachedCryptoKey.cacheKey === cacheKey) {
    return cachedCryptoKey.key;
  }

  try {
    const enc = new TextEncoder();
    const keyMaterial = await cryptoObj.subtle.importKey(
      'raw',
      enc.encode(`beeyou-cloud-vault-${cacheKey}`),
      { name: 'PBKDF2' },
      false,
      ['deriveKey']
    );

    const derivedKey = await cryptoObj.subtle.deriveKey(
      {
        name: 'PBKDF2',
        salt: enc.encode(`beeyou-family-cloud-salt-${cleanCode}`),
        iterations: 50000,
        hash: 'SHA-256',
      },
      keyMaterial,
      { name: 'AES-GCM', length: 256 },
      false,
      ['encrypt', 'decrypt']
    );

    cachedCryptoKey = { key: derivedKey, cacheKey };
    return derivedKey;
  } catch (err) {
    console.warn('[FamilyCloudProfileService] WebCrypto key derivation warning:', err);
    return null;
  }
}

/**
 * Encrypts a profile snapshot payload into AES-GCM 256-bit ciphertext.
 * Zero Base64 pseudo-encryption fallback: fails closed with an error if secure crypto is unavailable.
 */
export async function encryptProfilePayload(plainText: string, familyCode: string): Promise<string> {
  const cryptoObj = typeof window !== 'undefined' ? window.crypto : (globalThis as any).crypto;
  if (!cryptoObj?.subtle) {
    throw new Error('WebCrypto subtle is required for profile encryption.');
  }

  const key = await getFamilyEncryptionKey(familyCode);
  if (!key) {
    throw new Error('Unable to derive secure family encryption key.');
  }

  const iv = new Uint8Array(12);
  cryptoObj.getRandomValues(iv);
  const enc = new TextEncoder();
  const cipherBuffer = await cryptoObj.subtle.encrypt(
    { name: 'AES-GCM', iv },
    key,
    enc.encode(plainText)
  );

  const ivHex = Array.from(iv).map((b) => b.toString(16).padStart(2, '0')).join('');
  const cipherHex = Array.from(new Uint8Array(cipherBuffer))
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');

  return `${ENCRYPTION_PREFIX}${ivHex}:${cipherHex}`;
}

/**
 * Decrypts an AES-GCM 256-bit ciphertext into the plain string payload.
 * First tries the shared family vault key; falls back to legacy UID-derived key if needed for migration.
 * Never deletes or overwrites records that cannot be decrypted.
 */
export async function decryptProfilePayload(cipherText: string, familyCode: string, legacyUid?: string): Promise<string | null> {
  if (!cipherText || !cipherText.startsWith(ENCRYPTION_PREFIX)) {
    // Plain unencrypted payload (backward compatibility)
    return cipherText;
  }

  const payload = cipherText.slice(ENCRYPTION_PREFIX.length);

  // Backward compatibility for legacy Base64 test artifacts
  if (payload.startsWith('b64:')) {
    try {
      return decodeURIComponent(atob(payload.slice(4)));
    } catch {
      return null;
    }
  }

  const [ivHex, cipherHex] = payload.split(':');
  if (!ivHex || !cipherHex) return null;

  const cryptoObj = typeof window !== 'undefined' ? window.crypto : (globalThis as any).crypto;
  if (!cryptoObj?.subtle) return null;

  const iv = new Uint8Array(ivHex.match(/.{1,2}/g)!.map((byte) => parseInt(byte, 16)));
  const cipherBytes = new Uint8Array(cipherHex.match(/.{1,2}/g)!.map((byte) => parseInt(byte, 16)));

  // 1. Primary: Decrypt using shared family vault key
  try {
    const primaryKey = await getFamilyEncryptionKey(familyCode);
    if (primaryKey) {
      const decryptedBuffer = await cryptoObj.subtle.decrypt(
        { name: 'AES-GCM', iv },
        primaryKey,
        cipherBytes
      );
      return new TextDecoder().decode(decryptedBuffer);
    }
  } catch (primaryErr) {
    // Primary decrypt failed; attempt legacy fallback
  }

  // 2. Legacy fallback: Try decrypting with user-UID derived key (for existing legacy records)
  const cleanUid = legacyUid || auth?.currentUser?.uid || getStoredFamilyAccount()?.id;
  if (cleanUid) {
    try {
      const legacyKey = await getFamilyEncryptionKey(familyCode, cleanUid);
      if (legacyKey) {
        const decryptedBuffer = await cryptoObj.subtle.decrypt(
          { name: 'AES-GCM', iv },
          legacyKey,
          cipherBytes
        );
        return new TextDecoder().decode(decryptedBuffer);
      }
    } catch (legacyErr) {
      // Legacy decrypt also failed
    }
  }

  return null;
}

// In-flight push debounce map to coalesce rapid sticker / routine tapping
const pendingSnapshotPushes = new Map<string, { timer: any; snapshot: ProfileSnapshot }>();
let lastLocalWriteTimestamps = new Map<string, number>();

/**
 * Pushes an encrypted profile snapshot to Firebase Realtime Database.
 * Debounced across 300ms to coalesce rapid user interactions.
 * Saving a profile persists its state without altering the family's active profile selection.
 */
export async function pushEncryptedProfileSnapshot(
  familyCode: string,
  profileId: string,
  snapshot: ProfileSnapshot
): Promise<boolean> {
  const cleanCode = familyCode.trim().toUpperCase();
  if (!cleanCode || cleanCode.length < 3 || !profileId) return false;

  const queueKey = `${cleanCode}:${profileId}`;
  lastLocalWriteTimestamps.set(profileId, Date.now());

  return new Promise((resolve) => {
    const existing = pendingSnapshotPushes.get(queueKey);
    if (existing?.timer) {
      clearTimeout(existing.timer);
    }

    const timer = setTimeout(async () => {
      pendingSnapshotPushes.delete(queueKey);

      try {
        const plainJson = JSON.stringify(snapshot);
        const encryptedData = await encryptProfilePayload(plainJson, cleanCode);
        if (!encryptedData || !encryptedData.startsWith(ENCRYPTION_PREFIX)) {
          throw new Error('Encrypted payload creation failed; aborting cloud write to prevent data corruption');
        }

        const record = {
          profileId,
          updatedAt: snapshot.updatedAt || new Date().toISOString(),
          encryptedData,
        };

        const snapshotPath = `beeyou/families/${cleanCode}/encryptedProfileSnapshots/${profileId}`;
        if (rtdbAdapterForTesting) {
          await rtdbAdapterForTesting.set(snapshotPath, record);
        } else {
          const snapshotRef = ref(db, snapshotPath);
          await set(snapshotRef, record);
        }

        resolve(true);
      } catch (err) {
        console.warn(`[FamilyCloudProfileService] Error pushing snapshot ${profileId}:`, err);
        resolve(false);
      }
    }, 300);

    pendingSnapshotPushes.set(queueKey, { timer, snapshot });
  });
}

/**
 * Sets the active profile ID pointer in Firebase Cloud explicitly and intentionally.
 */
export async function setActiveFamilyCloudProfileId(
  familyCode: string,
  profileId: string
): Promise<boolean> {
  const cleanCode = (familyCode || '').trim().toUpperCase();
  const cleanPid = (profileId || '').trim();
  if (!cleanCode || cleanCode.length < 3 || !cleanPid) return false;

  try {
    const activeIdRef = ref(db, `beeyou/families/${cleanCode}/activeProfileId`);
    await set(activeIdRef, cleanPid);
    return true;
  } catch (err) {
    console.warn('[FamilyCloudProfileService] Failed to set active profile in cloud:', err);
    return false;
  }
}

export type ProfileRetrievalStatus = 'confirmed_missing' | 'loaded' | 'failed';

export interface ProfileRetrievalResult {
  status: ProfileRetrievalStatus;
  snapshot: ProfileSnapshot | null;
  error?: string;
}

/**
 * Fetches and decrypts a profile snapshot from Firebase Cloud with explicit outcome status.
 * Distinguishes three states: confirmed missing, successfully loaded, and retrieval/decryption failed.
 */
export async function fetchProfileSnapshotWithStatus(
  familyCode: string,
  profileId: string
): Promise<ProfileRetrievalResult> {
  const cleanCode = (familyCode || '').trim().toUpperCase();
  if (!cleanCode || !profileId) {
    return { status: 'failed', snapshot: null, error: 'Invalid parameters' };
  }

  try {
    const snapshotPath = `beeyou/families/${cleanCode}/encryptedProfileSnapshots/${profileId}`;
    const snap = rtdbAdapterForTesting ? await rtdbAdapterForTesting.get(snapshotPath) : await get(ref(db, snapshotPath));

    if (!snap.exists()) {
      return { status: 'confirmed_missing', snapshot: null };
    }

    const record = snap.val();
    if (record && record.encryptedData) {
      const decryptedJson = await decryptProfilePayload(record.encryptedData, cleanCode);
      if (decryptedJson) {
        try {
          const parsed = JSON.parse(decryptedJson) as ProfileSnapshot;
          if (parsed && parsed.id) {
            try {
              localStorage.setItem(`beeyou_profile_snapshot_${profileId}`, JSON.stringify(parsed));
            } catch {}
            return { status: 'loaded', snapshot: parsed };
          }
        } catch {
          return { status: 'failed', snapshot: null, error: 'Corrupt snapshot JSON structure' };
        }
      }
      return { status: 'failed', snapshot: null, error: 'Decryption failed for profile payload' };
    }
    return { status: 'failed', snapshot: null, error: 'Encrypted payload missing on snapshot record' };
  } catch (err: any) {
    console.warn(`[FamilyCloudProfileService] Error fetching snapshot ${profileId}:`, err);
    return { status: 'failed', snapshot: null, error: err?.message || 'Network failure fetching profile snapshot' };
  }
}

/**
 * Fetches and decrypts a single profile snapshot from Firebase Cloud.
 */
export async function fetchEncryptedProfileSnapshot(
  familyCode: string,
  profileId: string
): Promise<ProfileSnapshot | null> {
  const res = await fetchProfileSnapshotWithStatus(familyCode, profileId);
  return res.status === 'loaded' ? res.snapshot : null;
}

/**
 * Fetches and decrypts ALL profile snapshots for the family from Firebase Cloud.
 * Caches all snapshots into local storage and synchronizes active profile data.
 */
export async function fetchAllEncryptedProfileSnapshots(
  familyCode: string
): Promise<Record<string, ProfileSnapshot>> {
  const cleanCode = familyCode.trim().toUpperCase();
  const results: Record<string, ProfileSnapshot> = {};
  if (!cleanCode || cleanCode.length < 3) return results;

  try {
    const snapshotsRef = ref(db, `beeyou/families/${cleanCode}/encryptedProfileSnapshots`);
    const snap = await get(snapshotsRef);

    if (snap.exists()) {
      const remoteMap = snap.val();
      if (remoteMap && typeof remoteMap === 'object') {
        const profileIds = Object.keys(remoteMap);

        await Promise.all(
          profileIds.map(async (pId) => {
            const entry = remoteMap[pId];
            if (entry && entry.encryptedData) {
              try {
                const decryptedJson = await decryptProfilePayload(entry.encryptedData, cleanCode);
                if (decryptedJson) {
                  const parsed = JSON.parse(decryptedJson) as ProfileSnapshot;
                  if (parsed && parsed.id) {
                    results[pId] = parsed;
                    // Persist to local cache
                    try {
                      localStorage.setItem(`beeyou_profile_snapshot_${pId}`, JSON.stringify(parsed));
                    } catch {}
                  }
                }
              } catch (decErr) {
                console.warn(`[FamilyCloudProfileService] Decrypt error for ${pId}:`, decErr);
              }
            }
          })
        );
      }
    }

    // Check if active profile snapshot can be applied to localStorage
    const fam = getStoredFamilyAccount();
    const activeId = fam?.activeProfileId || localStorage.getItem('beeyou_active_profile_id_v1') || Object.keys(results)[0];
    if (activeId && results[activeId]) {
      applySnapshotToLocalStorage(results[activeId]);
    }
  } catch (err) {
    console.warn('[FamilyCloudProfileService] Error fetching all snapshots:', err);
  }

  return results;
}

/**
 * Subscribes to real-time cloud updates for profile snapshots across devices.
 */
export function listenToRemoteProfileSnapshots(
  familyCode: string,
  onRemoteUpdate: (profileId: string, snapshot: ProfileSnapshot) => void
): Unsubscribe {
  const cleanCode = familyCode.trim().toUpperCase();
  if (!cleanCode || cleanCode.length < 3) return () => {};

  try {
    const snapshotsRef = ref(db, `beeyou/families/${cleanCode}/encryptedProfileSnapshots`);
    return onValue(snapshotsRef, async (snap) => {
      if (!snap.exists()) return;
      const remoteMap = snap.val();
      if (!remoteMap || typeof remoteMap !== 'object') return;

      for (const pId of Object.keys(remoteMap)) {
        const entry = remoteMap[pId];
        if (!entry || !entry.encryptedData) continue;

        // Ignore updates originated by this device within the last 800ms
        const lastWrite = lastLocalWriteTimestamps.get(pId) || 0;
        if (Date.now() - lastWrite < 800) continue;

        try {
          const decryptedJson = await decryptProfilePayload(entry.encryptedData, cleanCode);
          if (decryptedJson) {
            const parsed = JSON.parse(decryptedJson) as ProfileSnapshot;
            if (parsed && parsed.id) {
              try {
                localStorage.setItem(`beeyou_profile_snapshot_${pId}`, JSON.stringify(parsed));
              } catch {}
              onRemoteUpdate(pId, parsed);
            }
          }
        } catch {}
      }
    });
  } catch (err) {
    console.warn('[FamilyCloudProfileService] Error setting up listener:', err);
    return () => {};
  }
}
