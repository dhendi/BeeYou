import {
  signOut,
  EmailAuthProvider,
  reauthenticateWithCredential,
  deleteUser,
} from 'firebase/auth';
import { auth } from './firebaseAuth';
import {
  getStoredFamilyAccount,
  clearClientAuthToken,
} from './authTokens';
import {
  publishCloudEvent,
  deleteServerFamilyAccount,
} from '../caregiverSync';
import { deleteFirebaseFamilyNode } from '../firebaseSync';
import { deleteUserCloudFiles, StorageDeletionResult } from '../firebaseStorageService';
import {
  getSyncSecureAuthToken,
  getSecureAuthToken,
  wipeAllSecureStorage,
  removeSecureSecret,
} from '../secureStorageService';
import { apiFetch } from '../apiClient';
import { closeOfflineDB } from '../../utils/offlineStorage';
import { cancelPendingSnapshotPushes } from '../familyCloudProfileService';

/**
 * Helper to delete an IndexedDB database returning a verifiable Promise.
 * Explicitly tracks onsuccess, onerror, and onblocked events (P4-04).
 */
function deleteDatabaseWithPromise(dbName: string): Promise<boolean> {
  return new Promise((resolve, reject) => {
    if (typeof window === 'undefined' || !window.indexedDB) {
      resolve(true);
      return;
    }
    try {
      const req = window.indexedDB.deleteDatabase(dbName);
      let isSettled = false;

      req.onsuccess = () => {
        if (!isSettled) {
          isSettled = true;
          resolve(true);
        }
      };

      req.onerror = (e: any) => {
        if (!isSettled) {
          isSettled = true;
          reject(new Error(`Failed to delete IndexedDB ${dbName}: ${e?.target?.error?.message || 'unknown error'}`));
        }
      };

      req.onblocked = () => {
        console.warn(`[wipeDeviceStorage] IndexedDB deletion blocked for ${dbName}`);
        setTimeout(() => {
          if (!isSettled) {
            isSettled = true;
            reject(new Error(`IndexedDB deletion blocked for ${dbName}`));
          }
        }, 200);
      };
    } catch (err: any) {
      reject(err);
    }
  });
}

/**
 * Completely purges all local storage, session state, cached credentials,
 * encrypted vault secrets, indexedDB databases, and personal health data from this physical device.
 * Used for school tablet returns, device handoffs, or account deletion (P4-04).
 */
export async function wipeDeviceStorage(): Promise<void> {
  const errors: string[] = [];

  // 1. Cancel background synchronization and close active database handles
  try {
    cancelPendingSnapshotPushes();
  } catch {}

  try {
    closeOfflineDB();
  } catch (e: any) {
    errors.push(`closeOfflineDB: ${e?.message}`);
  }

  // 2. Server session logout if active
  const currentToken = getSyncSecureAuthToken() || (await getSecureAuthToken());
  if (currentToken) {
    try {
      await apiFetch('/api/caregiver/logout', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${currentToken}`,
        },
      });
    } catch {}
  }
  clearClientAuthToken();

  try {
    await signOut(auth);
  } catch (err) {
    console.warn('Firebase signOut during wipe error:', err);
  }

  // 3. Wipe secure vault storage (Capacitor Preferences & inMemoryCache)
  try {
    await wipeAllSecureStorage();
  } catch (e: any) {
    errors.push(`wipeAllSecureStorage: ${e?.message}`);
  }
  await removeSecureSecret('by_sec_caregiver_pin');
  await removeSecureSecret('beeyou_device_vault_salt');

  // 4. Clear localStorage completely of BeeYou, vault, and Firebase items
  try {
    if (typeof window !== 'undefined' && typeof localStorage !== 'undefined') {
      const keysToRemove: string[] = [];
      for (let i = 0; i < localStorage.length; i++) {
        const key = localStorage.key(i);
        if (key && (
          key.startsWith('beeyou') ||
          key.startsWith('by_') ||
          key.startsWith('firebase:') ||
          key.startsWith('CapacitorStorage')
        )) {
          keysToRemove.push(key);
        }
      }
      keysToRemove.forEach((k) => localStorage.removeItem(k));

      // Explicit purge list to guarantee zero remnant keys
      const explicitKeys = [
        'beeyou_family_account',
        'beeyou_data_owner',
        'beeyou_saved_profiles',
        'beeyou_subscription',
        'beeyou_pairing_code',
        'beeyou_offline_alert_queue',
        'beeyou_alert_history',
        'beeyou_pending_pin_reset',
        'beeyou_active_device_view',
        'beeyou_user_role',
        'beeyou_settings',
        'beeyou_daily_recollections',
        'beeyou_medications',
        'beeyou_mood_journal_entries',
        'beeyou_cycle_settings',
        'beeyou_cycle_logs',
        'beeyou_spoon_entries',
        'beeyou_temporary_pairing_session',
        'beeyou_active_caregiver_alert',
        'beeyou_active_alert',
        'beeyou_about_me_id',
        'beeyou_child_profile',
        'beeyou_routines',
        'beeyou_help_alert_presets',
        'beeyou_caregiver_responses',
        'beeyou_calm_strategies',
        'beeyou_breathing_config',
        'beeyou_onboarding_completed',
        'beeyou_user_age_group',
        'beeyou_user_persona',
        'beeyou_app_state_v1',
        'beeyou_offline_local_index_v1',
      ];
      explicitKeys.forEach((k) => localStorage.removeItem(k));
    }
  } catch (e: any) {
    errors.push(`localStorage: ${e?.message}`);
  }

  // 5. Clear sessionStorage
  try {
    if (typeof window !== 'undefined' && typeof sessionStorage !== 'undefined') {
      sessionStorage.clear();
    }
  } catch (e: any) {
    errors.push(`sessionStorage: ${e?.message}`);
  }

  // 6. Delete all known & discovered IndexedDB databases, awaiting results
  if (typeof window !== 'undefined' && window.indexedDB) {
    const dbsToDelete = new Set<string>([
      'beeyou_offline_indexed_db',
      'firebaseLocalStorageDb',
      'beeyou-db',
      'keyval-store',
    ]);

    if (typeof window.indexedDB.databases === 'function') {
      try {
        const dbs = await window.indexedDB.databases();
        for (const dbInfo of dbs) {
          if (dbInfo.name) {
            dbsToDelete.add(dbInfo.name);
          }
        }
      } catch {}
    }

    const dbDeletions = Array.from(dbsToDelete).map(async (dbName) => {
      try {
        await deleteDatabaseWithPromise(dbName);
      } catch (err: any) {
        errors.push(`IndexedDB ${dbName}: ${err?.message}`);
      }
    });

    await Promise.all(dbDeletions);
  }

  // 7. Delete CacheStorage, awaiting completion
  if (typeof window !== 'undefined' && 'caches' in window && (window as any).caches) {
    try {
      const cacheApi = (window as any).caches;
      const keys = await cacheApi.keys();
      const cacheDeletions = keys
        .filter((k: string) => k.includes('beeyou') || k.includes('user'))
        .map(async (k: string) => {
          try {
            await cacheApi.delete(k);
          } catch (err: any) {
            errors.push(`CacheStorage ${k}: ${err?.message}`);
          }
        });
      await Promise.all(cacheDeletions);
    } catch (e: any) {
      errors.push(`caches.keys: ${e?.message}`);
    }
  }

  if (errors.length > 0) {
    throw new Error(`Device storage wipe incomplete: ${errors.join(', ')}`);
  }
}

export type DeletionStepName =
  | 'reauth'
  | 'notify_linked_devices'
  | 'cloud_storage_files'
  | 'server_records'
  | 'cloud_database'
  | 'auth_account'
  | 'subscriptions'
  | 'local_storage';

export interface DeletionStepResult {
  step: DeletionStepName;
  label: string;
  status: 'completed' | 'failed' | 'skipped';
  error?: string;
  details?: string;
}

export interface AccountDeletionResult {
  success: boolean;
  message: string;
  steps: DeletionStepResult[];
  partialFailure?: boolean;
  actionRequired?: string;
}

/**
 * Apple Guideline 5.1.1(v) Compliant In-App Account Deletion
 * Permanently deletes the family account from Firebase Authentication,
 * purges cloud realtime data, deletes uploaded cloud storage files,
 * purges backend server records/sessions/backups, notifies linked devices,
 * cancels subscriptions, and wipes local device data.
 */
export async function deleteFamilyAccount(password: string): Promise<AccountDeletionResult> {
  const steps: DeletionStepResult[] = [];
  const addStep = (
    step: DeletionStepName,
    label: string,
    status: 'completed' | 'failed' | 'skipped',
    error?: string,
    details?: string
  ) => {
    steps.push({ step, label, status, error, details });
  };

  const account = getStoredFamilyAccount();
  const user = auth.currentUser;
  const familyCode = account?.familyCode;
  const email = user?.email || account?.email;

  // Handle Demo Account: reset local device demo state only
  if (account?.isDemoAccount || user?.email === 'demo@beeyou.app' || familyCode === 'BEE-DEMO') {
    await wipeDeviceStorage();
    addStep('reauth', 'Verify Account Identity', 'completed');
    addStep('local_storage', 'Reset Demo Device Data', 'completed');
    return {
      success: true,
      message: 'Demo space has been completely reset on this device.',
      steps,
    };
  }

  // 1. Password confirmation validation
  if (!password || password.trim().length === 0) {
    addStep('reauth', 'Verify Account Password', 'failed', 'Password required');
    return {
      success: false,
      message: 'Please enter your account password to confirm permanent account deletion.',
      steps,
    };
  }

  // Handle case with no active Firebase user session (P4-02)
  if (!user || !user.email) {
    addStep('reauth', 'Verify Account Identity', 'failed', 'Active login session required');
    return {
      success: false,
      message: 'Active authentication session required to permanently delete cloud account. Please log in with your email and password, or use "Reset Device" to wipe local records.',
      steps,
      actionRequired: 'Please log in with your registered account credentials to delete your cloud account permanently.',
    };
  }

  // -------------------------------------------------------------
  // Step 1: Re-authenticate identity
  // -------------------------------------------------------------
  try {
    const credential = EmailAuthProvider.credential(user.email, password);
    await reauthenticateWithCredential(user, credential);
    addStep('reauth', 'Account Identity Verified', 'completed');
  } catch (err: any) {
    console.error('[Delete] Reauthentication error:', err);
    let errMsg = 'Incorrect password. Account deletion cancelled for your protection.';
    if (err.code === 'auth/too-many-requests') {
      errMsg = 'Too many attempts. Please wait a few moments before trying again.';
    }
    addStep('reauth', 'Verify Account Identity', 'failed', errMsg);
    return {
      success: false,
      message: errMsg,
      steps,
    };
  }

  let hasPartialError = false;

  // -------------------------------------------------------------
  // Step 2: Notify linked caregiver devices before destroying nodes
  // -------------------------------------------------------------
  if (familyCode) {
    try {
      await publishCloudEvent(familyCode, {
        type: 'FAMILY_ACCOUNT_DELETED',
        familyCode,
        sentAt: Date.now(),
        message: 'Family account has been permanently deleted.',
      });
      addStep('notify_linked_devices', 'Linked Devices Notified & Unpaired', 'completed');
    } catch (e: any) {
      console.warn('[Delete] Failed to notify linked devices:', e);
      addStep('notify_linked_devices', 'Linked Devices Disconnection Notice', 'skipped', e?.message);
    }
  } else {
    addStep('notify_linked_devices', 'Linked Devices Notification', 'skipped');
  }

  // -------------------------------------------------------------
  // Step 3: Purge uploaded files & custom icons in Cloud Storage (P4-07)
  // -------------------------------------------------------------
  try {
    const uidTarget = user.uid;
    const storageRes1 = await deleteUserCloudFiles(uidTarget);
    let storageRes2: StorageDeletionResult | undefined;
    if (familyCode && familyCode !== uidTarget) {
      storageRes2 = await deleteUserCloudFiles(familyCode);
    }

    const totalCount = storageRes1.count + (storageRes2?.count || 0);
    const totalFailed = storageRes1.failedCount + (storageRes2?.failedCount || 0);
    const isSuccess = storageRes1.success && (!storageRes2 || storageRes2.success);

    if (isSuccess) {
      addStep(
        'cloud_storage_files',
        'Uploaded Files & Custom Icons Purged',
        'completed',
        undefined,
        totalCount > 0 ? `${totalCount} file(s) deleted` : 'No storage files found'
      );
    } else {
      const allErrors = [
        ...(storageRes1.errors || []),
        ...(storageRes2?.errors || []),
      ];
      const errorMsg = allErrors[0] || storageRes1.error || storageRes2?.error || 'Some storage files could not be deleted';
      addStep(
        'cloud_storage_files',
        'Uploaded Files Deletion',
        'failed',
        errorMsg,
        `${totalCount} deleted, ${totalFailed} failed`
      );
      hasPartialError = true;
    }
  } catch (storageErr: any) {
    console.warn('[Delete] Storage files deletion notice:', storageErr);
    addStep('cloud_storage_files', 'Uploaded Files Deletion', 'failed', storageErr?.message);
    hasPartialError = true;
  }

  // -------------------------------------------------------------
  // Step 4: Purge backend server records, sessions & data files
  // -------------------------------------------------------------
  if (familyCode) {
    try {
      const serverRes = await deleteServerFamilyAccount(familyCode, email);
      if (serverRes.success) {
        addStep('server_records', 'Server Records & Sessions Purged', 'completed');
      } else {
        addStep('server_records', 'Server Records Deletion', 'failed', serverRes.message);
        hasPartialError = true;
      }
    } catch (serverErr: any) {
      console.warn('[Delete] Server records deletion notice:', serverErr);
      addStep('server_records', 'Server Records Deletion', 'failed', serverErr?.message);
      hasPartialError = true;
    }
  } else {
    addStep('server_records', 'Server Records Deletion', 'skipped');
  }

  // -------------------------------------------------------------
  // Step 5: Purge Cloud Realtime Database family node
  // -------------------------------------------------------------
  if (familyCode) {
    try {
      const dbSuccess = await deleteFirebaseFamilyNode(familyCode);
      if (dbSuccess) {
        addStep('cloud_database', 'Cloud Realtime Database Purged', 'completed');
      } else {
        addStep('cloud_database', 'Cloud Realtime Database Deletion', 'failed', 'Database node delete returned false');
        hasPartialError = true;
      }
    } catch (dbErr: any) {
      console.warn('[Delete] Realtime database deletion notice:', dbErr);
      addStep('cloud_database', 'Cloud Realtime Database Deletion', 'failed', dbErr?.message);
      hasPartialError = true;
    }
  } else {
    addStep('cloud_database', 'Cloud Realtime Database Deletion', 'skipped');
  }

  // -------------------------------------------------------------
  // Step 6: Delete Firebase Authentication user account
  // -------------------------------------------------------------
  let authFailed = false;
  let authErrorMsg = '';
  try {
    await deleteUser(user);
    addStep('auth_account', 'Firebase Login Credentials Deleted', 'completed');
  } catch (authErr: any) {
    console.error('[Delete] Firebase deleteUser error:', authErr);
    authFailed = true;
    hasPartialError = true;
    if (authErr.code === 'auth/requires-recent-login') {
      authErrorMsg = 'Your session has expired. Please sign out, log back in, and tap Delete Account to finalize removing your login credentials.';
    } else {
      authErrorMsg = authErr.message || 'Firebase Auth failed to delete user profile.';
    }
    addStep('auth_account', 'Firebase Login Credentials Deletion', 'failed', authErrorMsg);
  }

  // -------------------------------------------------------------
  // Step 7: Clear local subscription entitlements (P4-03)
  // -------------------------------------------------------------
  try {
    if (typeof localStorage !== 'undefined') {
      localStorage.removeItem('beeyou_subscription');
    }
    addStep(
      'subscriptions',
      'Local Subscription Entitlements Cleared',
      'completed',
      undefined,
      'In-app access revoked. External Apple/Google subscriptions must be managed via store settings.'
    );
  } catch (subErr: any) {
    addStep('subscriptions', 'Local Subscription Entitlement Clearance', 'skipped', subErr?.message);
  }

  // -------------------------------------------------------------
  // Step 8: Wipe local device storage & secure vault
  // -------------------------------------------------------------
  try {
    cancelPendingSnapshotPushes();
    await wipeDeviceStorage();
    addStep('local_storage', 'Local Device Data & Secure Vault Wiped', 'completed');
  } catch (localErr: any) {
    console.warn('[Delete] Local storage wipe notice:', localErr);
    addStep('local_storage', 'Local Storage Wipe', 'failed', localErr?.message);
    hasPartialError = true;
  }

  if (authFailed) {
    return {
      success: false,
      message: 'Account cloud data, uploaded files, and server records were deleted, but removing your login credentials failed.',
      steps,
      partialFailure: true,
      actionRequired: authErrorMsg,
    };
  }

  if (hasPartialError) {
    return {
      success: false,
      message: 'Account deletion encountered partial issues. Review step details below.',
      steps,
      partialFailure: true,
      actionRequired: 'Some secondary cloud items could not be confirmed. If you have an active Apple or Google subscription, verify cancellation in your device App Store / Google Play account.',
    };
  }

  return {
    success: true,
    message: 'Your family account, cloud data, uploaded files, and server records have been permanently deleted.',
    steps,
  };
}

/**
 * Local device reset: Completely wipes local storage, cached profiles, and vault secrets
 * from this physical device without attempting or claiming cloud account deletion (P4-02).
 */
export async function resetLocalDeviceData(): Promise<AccountDeletionResult> {
  const steps: DeletionStepResult[] = [];
  try {
    cancelPendingSnapshotPushes();
    await wipeDeviceStorage();
    steps.push({
      step: 'local_storage',
      label: 'Local Device Data & Secure Vault Wiped',
      status: 'completed',
    });
    return {
      success: true,
      message: 'Local device data, cached profiles, and secure vault have been completely reset.',
      steps,
    };
  } catch (err: any) {
    steps.push({
      step: 'local_storage',
      label: 'Local Device Wipe',
      status: 'failed',
      error: err?.message,
    });
    return {
      success: false,
      message: 'Local device reset encountered an error.',
      steps,
      partialFailure: true,
    };
  }
}

/**
 * Alias for deleteFamilyAccount ensuring explicit permanent account deletion.
 */
export const deleteFamilyAccountPermanently = deleteFamilyAccount;

