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
import { ProfileSnapshot } from '../context/profileSnapshotManager';
import {
  isProfileCloudWriteAllowed,
  completeProfileReconciliation,
  getProfileReconciliationState,
  setProfileConflict,
  failProfileReconciliation,
  setProfileLocalDirty,
  setLastAcknowledgedRevision,
} from './profileReconciliationGate';

const ENCRYPTION_PREFIX = 'by_enc:v1:';

// Key cache bound to authenticated UID and family code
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
 * Invalidates the vault key and crypto caches when signing out, switching accounts, or upon revocation.
 */
export function invalidateVaultKeyCache(familyCode?: string): void {
  cachedCryptoKey = null;
  if (familyCode) {
    const clean = familyCode.trim().toUpperCase();
    for (const k of Array.from(cachedVaultKeys.keys())) {
      if (k.endsWith(`:${clean}`)) {
        cachedVaultKeys.delete(k);
      }
    }
  } else {
    cachedVaultKeys.clear();
  }
}

// Invalidate cache on account changes or window storage events
if (typeof window !== 'undefined') {
  window.addEventListener('beeyou_family_account_changed', () => invalidateVaultKeyCache());
  window.addEventListener('beeyou_account_revoked', () => invalidateVaultKeyCache());
}

/**
 * Gets or creates the cryptographic 256-bit vault key for the family.
 * Stored in RTDB under beeyou/families/{familyCode}/vaultKey and protected by Firebase Security Rules.
 * Accessible to all authorized family members and companion devices; inaccessible to revoked members.
 * Uses atomic Realtime Database transactions (runTransaction) to guarantee conflict-free single-key initialization.
 */
export async function getOrCreateFamilyVaultKey(
  familyCode: string,
  customDb?: any,
  customUid?: string
): Promise<string | null> {
  const cleanCode = (familyCode || '').trim().toUpperCase();
  if (!cleanCode || cleanCode.length < 3) return null;

  // Bind active cache state to authenticated UID and family session
  const currentUid = customUid || auth?.currentUser?.uid || (rtdbAdapterForTesting ? 'test-user' : null);
  const cacheKey = currentUid ? `${currentUid}:${cleanCode}` : null;

  // 1. In-memory cache checked ONLY for verified authenticated session
  if (cacheKey && cachedVaultKeys.has(cacheKey)) {
    return cachedVaultKeys.get(cacheKey)!;
  }

  // 2. Cloud RTDB lookup & atomic creation (passes through Firebase Security Rules)
  try {
    const targetDb = customDb || db;
    const vaultPath = `beeyou/families/${cleanCode}/vaultKey`;
    const snap = (!customDb && rtdbAdapterForTesting) ? await rtdbAdapterForTesting.get(vaultPath) : await get(ref(targetDb, vaultPath));
    if (snap.exists() && typeof snap.val() === 'string' && /^[a-f0-9]{64}$/i.test(snap.val())) {
      const cloudKey = snap.val().toLowerCase();
      if (cacheKey) {
        cachedVaultKeys.set(cacheKey, cloudKey);
      }
      return cloudKey;
    }

    // 3. If absent in cloud and crypto is available, atomically initialize via RTDB transaction
    const cryptoObj = typeof window !== 'undefined' ? window.crypto : (globalThis as any).crypto;
    if (cryptoObj && cryptoObj.getRandomValues) {
      const randomBytes = new Uint8Array(32);
      cryptoObj.getRandomValues(randomBytes);
      const candidateKeyHex = Array.from(randomBytes)
        .map((b) => b.toString(16).padStart(2, '0'))
        .join('')
        .toLowerCase();

      let committedKey: string | null = null;
      try {
        const txnResult = (!customDb && rtdbAdapterForTesting?.runTransaction)
          ? await rtdbAdapterForTesting.runTransaction(vaultPath, (currentVal) => {
              if (typeof currentVal === 'string' && /^[a-f0-9]{64}$/i.test(currentVal)) {
                return; // Abort: valid 64-hex key already committed
              }
              return candidateKeyHex;
            })
          : await runTransaction(ref(targetDb, vaultPath), (currentVal) => {
              if (typeof currentVal === 'string' && /^[a-f0-9]{64}$/i.test(currentVal)) {
                return; // Abort: valid 64-hex key already committed
              }
              return candidateKeyHex;
            });

        const snapVal = txnResult?.snapshot?.val();
        if (typeof snapVal === 'string' && /^[a-f0-9]{64}$/i.test(snapVal)) {
          committedKey = snapVal.toLowerCase();
        }
      } catch (txnErr) {
        console.warn('[FamilyCloudProfileService] Vault key transaction warning:', txnErr);
      }

      if (committedKey) {
        if (cacheKey) {
          cachedVaultKeys.set(cacheKey, committedKey);
        }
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
async function getFamilyEncryptionKey(
  familyCode: string,
  legacyUid?: string,
  customDb?: any,
  customUid?: string
): Promise<CryptoKey | null> {
  const cryptoObj = typeof window !== 'undefined' ? window.crypto : (globalThis as any).crypto;
  if (!cryptoObj?.subtle) return null;

  const cleanCode = familyCode.trim().toUpperCase();
  const secretMaterial = legacyUid || (await getOrCreateFamilyVaultKey(cleanCode, customDb, customUid));
  if (!secretMaterial) return null;

  const cacheKey = `${cleanCode}:${secretMaterial}`;
  if (cachedCryptoKey && cachedCryptoKey.cacheKey === cacheKey) {
    return cachedCryptoKey.key;
  }

  try {
    const enc = new TextEncoder();
    const keyMaterial = await cryptoObj.subtle.importKey(
      'raw',
      enc.encode(`beeyou-cloud-vault-${cleanCode}:${secretMaterial}`),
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
export async function encryptProfilePayload(
  plainText: string,
  familyCode: string,
  customDb?: any,
  customUid?: string
): Promise<string> {
  const cryptoObj = typeof window !== 'undefined' ? window.crypto : (globalThis as any).crypto;
  if (!cryptoObj?.subtle) {
    throw new Error('WebCrypto subtle is required for profile encryption.');
  }

  const key = await getFamilyEncryptionKey(familyCode, undefined, customDb, customUid);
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
export async function decryptProfilePayload(
  cipherText: string,
  familyCode: string,
  legacyUid?: string,
  customDb?: any,
  customUid?: string
): Promise<string | null> {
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
    const primaryKey = await getFamilyEncryptionKey(familyCode, undefined, customDb, customUid);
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
      const legacyKey = await getFamilyEncryptionKey(familyCode, cleanUid, customDb, customUid);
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
const pendingSnapshotPushes = new Map<string, { timer: any; snapshot: ProfileSnapshot; resolve?: (val: boolean) => void }>();
let lastLocalWriteTimestamps = new Map<string, number>();

/**
 * Cancels all pending debounced snapshot uploads and clears local write timestamps.
 * Essential when logging out or deleting an account to prevent post-logout writes (P4-01, P4-02).
 */
export function cancelPendingSnapshotPushes(): void {
  for (const [key, item] of pendingSnapshotPushes.entries()) {
    if (item.timer) {
      clearTimeout(item.timer);
    }
    if (item.resolve) {
      item.resolve(false);
    }
  }
  pendingSnapshotPushes.clear();
  lastLocalWriteTimestamps.clear();
}

/**
 * Pushes an encrypted profile snapshot to Firebase Realtime Database.
 * Debounced across 300ms to coalesce rapid user interactions.
 * Protected by the Profile Reconciliation Gate and atomic revision-checked Firebase transactions.
 */
export async function pushEncryptedProfileSnapshot(
  familyCode: string,
  profileId: string,
  snapshot: ProfileSnapshot
): Promise<boolean> {
  const cleanCode = familyCode.trim().toUpperCase();
  if (!cleanCode || cleanCode.length < 3 || !profileId) return false;

  // 1. Reconciliation gate check before scheduling upload
  if (!isProfileCloudWriteAllowed(cleanCode, profileId)) {
    console.warn(`[FamilyCloudProfileService] Cloud write blocked for ${profileId}: reconciliation gate is closed`);
    return false;
  }

  const queueKey = `${cleanCode}:${profileId}`;
  lastLocalWriteTimestamps.set(profileId, Date.now());

  return new Promise((resolve) => {
    const existing = pendingSnapshotPushes.get(queueKey);
    if (existing?.timer) {
      clearTimeout(existing.timer);
    }
    if (existing?.resolve) {
      existing.resolve(false);
    }

    const timer = setTimeout(async () => {
      pendingSnapshotPushes.delete(queueKey);

      try {
        // 2. Reconciliation gate check immediately before executing upload
        if (!isProfileCloudWriteAllowed(cleanCode, profileId)) {
          console.warn(`[FamilyCloudProfileService] Cloud write cancelled before upload for ${profileId}: reconciliation gate is closed`);
          resolve(false);
          return;
        }

        const gateState = getProfileReconciliationState(cleanCode, profileId);
        const expectedRevision = Number.isSafeInteger(Number(gateState.revision)) ? Number(gateState.revision) : 0;

        // Encrypt the new payload BEFORE the transaction callback (no async crypto inside transaction)
        const plainJson = JSON.stringify(snapshot);
        const encryptedData = await encryptProfilePayload(plainJson, cleanCode);
        if (!encryptedData || !encryptedData.startsWith(ENCRYPTION_PREFIX)) {
          throw new Error('Encrypted payload creation failed; aborting cloud write to prevent data corruption');
        }

        const snapshotPath = `beeyou/families/${cleanCode}/encryptedProfileSnapshots/${profileId}`;
        let uploadSucceeded = false;
        let conflictDetected = false;
        let committedRevision = expectedRevision === 0 ? 1 : expectedRevision + 1;
        let remoteRevisionSeen = expectedRevision;

        const transactionUpdate = (currentRecord: any) => {
          // Recheck authentication and gate inside transaction attempt
          if (!isProfileCloudWriteAllowed(cleanCode, profileId)) {
            return;
          }

          if (currentRecord === null || currentRecord === undefined) {
            // Allowed ONLY after confirmed remote absence and when expectedRevision === 0
            if (expectedRevision !== 0) {
              conflictDetected = true;
              return; // Abort. Preserve existing state.
            }
            committedRevision = 1;
            return {
              profileId,
              revision: 1,
              updatedAt: snapshot.updatedAt || new Date().toISOString(),
              encryptedData,
            };
          }

          const currentRevision = Number(currentRecord.revision);
          remoteRevisionSeen = Number.isSafeInteger(currentRevision) ? currentRevision : 0;

          if (
            !Number.isSafeInteger(currentRevision) ||
            currentRevision !== expectedRevision
          ) {
            conflictDetected = true;
            return; // Abort. Preserve existing data.
          }

          committedRevision = expectedRevision + 1;
          return {
            profileId,
            revision: committedRevision,
            updatedAt: snapshot.updatedAt || new Date().toISOString(),
            encryptedData,
          };
        };

        if (rtdbAdapterForTesting?.runTransaction) {
          const txnResult = await rtdbAdapterForTesting.runTransaction(snapshotPath, transactionUpdate);
          uploadSucceeded = Boolean(txnResult?.committed);
          if (uploadSucceeded && txnResult?.snapshot?.val()?.revision) {
            committedRevision = txnResult.snapshot.val().revision;
          }
        } else {
          const snapshotRef = ref(db, snapshotPath);
          const txnResult = await runTransaction(snapshotRef, transactionUpdate);
          uploadSucceeded = Boolean(txnResult?.committed);
          if (uploadSucceeded && txnResult?.snapshot?.val()?.revision) {
            committedRevision = txnResult.snapshot.val().revision;
          }
        }

        if (conflictDetected) {
          setProfileConflict(cleanCode, profileId, remoteRevisionSeen || (expectedRevision + 1));
          console.warn(`[FamilyCloudProfileService] Conflict detected for ${profileId}: remote revision changed since reconciliation`);
          resolve(false);
          return;
        }

        if (uploadSucceeded) {
          completeProfileReconciliation(cleanCode, profileId, committedRevision);
          setProfileLocalDirty(profileId, false);
          setLastAcknowledgedRevision(profileId, committedRevision);
        }

        resolve(uploadSucceeded);
      } catch (err) {
        console.warn(`[FamilyCloudProfileService] Error pushing snapshot ${profileId}:`, err);
        resolve(false);
      }
    }, 300);

    pendingSnapshotPushes.set(queueKey, { timer, snapshot, resolve });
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
  revision?: number;
  error?: string;
}

/**
 * Fetches and decrypts a profile snapshot from Firebase Cloud with explicit outcome status.
 * Distinguishes three states: confirmed missing, successfully loaded, and retrieval/decryption failed.
 * NOTE: Does NOT write downloaded snapshot to localStorage prematurely; caller reconciles safely.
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
      return { status: 'confirmed_missing', snapshot: null, revision: 0 };
    }

    const record = snap.val();
    if (record && record.encryptedData) {
      const decryptedJson = await decryptProfilePayload(record.encryptedData, cleanCode);
      if (decryptedJson) {
        try {
          const parsed = JSON.parse(decryptedJson) as ProfileSnapshot;
          if (parsed && parsed.id) {
            const rev = Math.max(1, Math.floor(Number(record.revision) || 1));
            // Removed premature localStorage write: caller reconciles through gate
            return { status: 'loaded', snapshot: parsed, revision: rev };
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
 * NOTE: Returns raw validated snapshots without unconditionally overwriting local active state.
 */
export async function fetchAllEncryptedProfileSnapshots(
  familyCode: string
): Promise<Record<string, { snapshot: ProfileSnapshot; revision: number }>> {
  const cleanCode = familyCode.trim().toUpperCase();
  const results: Record<string, { snapshot: ProfileSnapshot; revision: number }> = {};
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
                    const rev = Math.max(1, Math.floor(Number(entry.revision) || 1));
                    results[pId] = { snapshot: parsed, revision: rev };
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
  } catch (err) {
    console.warn('[FamilyCloudProfileService] Error fetching all snapshots:', err);
  }

  return results;
}

/**
 * Subscribes to real-time cloud updates for profile snapshots across devices.
 * Emits validated snapshots without independently overwriting local storage.
 */
export function listenToRemoteProfileSnapshots(
  familyCode: string,
  onRemoteUpdate: (profileId: string, snapshot: ProfileSnapshot, revision: number) => void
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
              const rev = Math.max(1, Math.floor(Number(entry.revision) || 1));
              onRemoteUpdate(pId, parsed, rev);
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
