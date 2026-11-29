import { UserAgeGroup } from '../../types';
import { 
  setPairingCode, 
  sendHeartbeat,
} from '../caregiverSync';
import { db } from '../firebaseSync';
import { ref as dbRef, set as dbSet, update as dbUpdate, get as dbGet } from 'firebase/database';
import { 
  signInWithEmailAndPassword, 
  createUserWithEmailAndPassword, 
  signOut,
  onAuthStateChanged,
  signInWithPopup,
  signInWithRedirect,
  getRedirectResult,
  sendEmailVerification,
  User as FirebaseUser
} from 'firebase/auth';
import { hashPin } from '../../utils/security';
import { purgeLegacyApiCaches } from '../../utils/pwaCacheCleaner';
import {
  getSyncSecureAuthToken,
  getSecureAuthToken,
} from '../secureStorageService';
import { auth, googleProvider, appleProvider } from './firebaseAuth';
import {
  FamilyAccount,
  DEMO_FAMILY_ACCOUNT,
  getStoredFamilyAccount,
  saveStoredFamilyAccount,
  getDeterministicFamilyCode,
  sanitizeAuthErrorMessage,
  saveClientAuthToken,
  clearClientAuthToken,
  getClientAuthToken,
  setActiveDeviceView,
} from './authTokens';
import {
  getForeverPremiumDemoSubscription,
  getPermanentPremiumSubscription,
  fetchCloudFamilySubscription,
  saveSecureSubscription,
  isPremiumSubscription,
} from '../subscriptionService';
import { fetchAllEncryptedProfileSnapshots, cancelPendingSnapshotPushes } from '../familyCloudProfileService';
import { invalidateProfileReconciliation } from '../profileReconciliationGate';
import { closeOfflineDB, wipeOfflineStorage, setStorageQuarantined, isStorageQuarantined } from '../../utils/offlineStorage';
import { apiFetch } from '../apiClient';

export const DATA_OWNER_KEY = 'beeyou_data_owner';

/**
 * Returns the current local data owner identity:
 * 'guest' or 'family:<FAMILY_CODE>' (P4-01).
 */
export function getDataOwner(): string {
  if (typeof localStorage === 'undefined') return 'guest';
  try {
    const owner = localStorage.getItem(DATA_OWNER_KEY);
    if (owner) return owner;
    const account = getStoredFamilyAccount();
    if (account?.familyCode) {
      const derived = `family:${account.familyCode.trim().toUpperCase()}`;
      localStorage.setItem(DATA_OWNER_KEY, derived);
      return derived;
    }
  } catch {}
  return 'guest';
}

/**
 * Sets the current local data owner identity.
 */
export function setDataOwner(owner: string): void {
  if (typeof localStorage === 'undefined') return;
  try {
    localStorage.setItem(DATA_OWNER_KEY, owner);
  } catch {}
}

/**
 * Purges all private data belonging to a family session.
 * Used upon logout, account switching, or when an interrupted cleanup is detected (P4-01).
 * Returns true if offline storage was completely and cleanly deleted; false if deletion was blocked or failed.
 */
export async function purgeFamilyLocalData(): Promise<boolean> {
  // 1. Cancel any pending debounced snapshot pushes immediately
  try {
    cancelPendingSnapshotPushes();
  } catch {}

  // 2. Invalidate reconciliation gates to prevent any background writes
  try {
    invalidateProfileReconciliation();
  } catch {}

  // 3. Close open IndexedDB connections and wipe stored offline records
  let wipeOk = true;
  try {
    wipeOk = await wipeOfflineStorage();
  } catch {
    wipeOk = false;
  }

  if (!wipeOk) {
    setStorageQuarantined(true);
  }

  if (typeof localStorage !== 'undefined') {
    try {
      const familyScopedKeys = [
        'beeyou_saved_profiles',
        'beeyou_child_profile',
        'beeyou_app_state_v1',
        'beeyou_routines',
        'beeyou_medications',
        'beeyou_mood_journal_entries',
        'beeyou_cycle_settings',
        'beeyou_cycle_logs',
        'beeyou_spoon_entries',
        'beeyou_daily_recollections',
        'beeyou_calm_strategies',
        'beeyou_breathing_config',
        'beeyou_help_alert_presets',
        'beeyou_caregiver_responses',
        'beeyou_offline_alert_queue',
        'beeyou_alert_history',
        'beeyou_offline_local_index_v1',
        'beeyou_pairing_code',
        'beeyou_pending_pin_reset',
        'beeyou_temporary_pairing_session',
        'beeyou_active_caregiver_alert',
        'beeyou_active_alert',
        'beeyou_settings',
        'beeyou_about_me_id',
        'beeyou_active_device_view',
        'beeyou_user_role',
        'beeyou_family_account',
        'beeyou_offline_family_code',
      ];
      familyScopedKeys.forEach((k) => localStorage.removeItem(k));

      // Also remove dynamic per-profile snapshots and reconciliation gates
      const keysToRemove: string[] = [];
      for (let i = 0; i < localStorage.length; i++) {
        const k = localStorage.key(i);
        if (
          k &&
          (k.startsWith('beeyou_profile_snapshot_') ||
            k.startsWith('beeyou_reconciliation_gate_') ||
            k.startsWith('beeyou_profile_revision_') ||
            k.startsWith('beeyou_reconciliation_conflict_') ||
            k.startsWith('by_sec_') ||
            k === 'beeyou_family_token' ||
            k === 'beeyou_pairing_token')
        ) {
          keysToRemove.push(k);
        }
      }
      keysToRemove.forEach((k) => localStorage.removeItem(k));
    } catch {}
  }

  // Clear in-memory / session caches
  clearClientAuthToken();
  if (typeof sessionStorage !== 'undefined') {
    try {
      sessionStorage.clear();
    } catch {}
  }

  setDataOwner('guest');
  return wipeOk;
}

/**
 * Synchronize user's family membership to Realtime Database
 * Satisfies server-side identity & family authorization rules
 */
export async function syncUserFamilyMembership(uid: string, familyCode: string, isOwner = false): Promise<void> {
  const safeCode = (familyCode || '').trim().toUpperCase();
  if (!uid || !safeCode) return;

  // Real accounts cannot join or poll the demo sandbox
  if (safeCode === 'BEE-DEMO') {
    const stored = getStoredFamilyAccount();
    if (!stored?.isDemoAccount || stored?.email !== 'demo@beeyou.app') {
      console.warn('Real user accounts cannot join the demo sandbox.');
      return;
    }
  }

  try {
    const userRef = dbRef(db, `beeyou/users/${uid}`);
    await dbSet(userRef, {
      uid,
      familyCode: safeCode,
      updatedAt: Date.now(),
    });

    const memberRef = dbRef(db, `beeyou/families/${safeCode}/members/${uid}`);
    await dbSet(memberRef, true);

    if (isOwner) {
      const familyRef = dbRef(db, `beeyou/families/${safeCode}`);
      await dbUpdate(familyRef, {
        familyCode: safeCode,
        ownerUid: uid,
      });
    }
  } catch (err) {
    console.warn('syncUserFamilyMembership notice:', err);
  }
}

/**
 * Ensure an active authenticated Firebase session exists.
 * If demo mode is explicitly active, authenticates with pre-seeded demo credentials.
 */
export async function ensureAuthenticatedSession(): Promise<FirebaseUser | null> {
  if (auth.currentUser) return auth.currentUser;
  const stored = getStoredFamilyAccount();
  if (stored?.isDemoAccount && stored?.email === 'demo@beeyou.app') {
    try {
      const cred = await signInWithEmailAndPassword(auth, 'demo@beeyou.app', 'beeyou2026');
      await syncUserFamilyMembership(cred.user.uid, 'BEE-DEMO', true);
      return cred.user;
    } catch (e) {
      console.warn('ensureAuthenticatedSession demo signin notice:', e);
    }
  }
  return null;
}

// Keep Firebase Auth state and RTDB family membership synchronized across device reloads
if (typeof window !== 'undefined') {
  onAuthStateChanged(auth, async (user) => {
    if (user) {
      const stored = getStoredFamilyAccount();
      if (stored?.familyCode) {
        await syncUserFamilyMembership(user.uid, stored.familyCode, false);
      }
    } else {
      const stored = getStoredFamilyAccount();
      if (stored?.isDemoAccount && stored?.email === 'demo@beeyou.app') {
        try {
          const cred = await signInWithEmailAndPassword(auth, 'demo@beeyou.app', 'beeyou2026');
          await syncUserFamilyMembership(cred.user.uid, 'BEE-DEMO', true);
        } catch {}
      }
    }
  });
}

/**
 * Perform login using Shared Email and Password (or Demo account)
 */
export async function loginWithSharedEmail(
  email: string,
  password?: string
): Promise<{ success: boolean; account?: FamilyAccount; message: string }> {
  if (isStorageQuarantined()) {
    return {
      success: false,
      message: 'Failed to securely isolate previous account offline storage. Cross-account login blocked.',
    };
  }

  const cleanEmail = email.trim().toLowerCase();

  if (!cleanEmail || !cleanEmail.includes('@')) {
    return { success: false, message: 'Please enter a valid email address.' };
  }

  // 1. If Explicit Reviewer Demo Email (App Store & Google Play reviewer sandbox)
  if (cleanEmail === 'demo@beeyou.app') {
    // The reviewer account must still require its documented password.
    // Previously any password was accepted, which let anyone obtain the
    // reviewer's premium session by typing this address.
    if (password !== 'beeyou2026') {
      return {
        success: false,
        message: 'Incorrect email or password. Please verify your credentials or register a new account.',
      };
    }

    const demo = { ...DEMO_FAMILY_ACCOUNT, lastSyncedAt: new Date().toISOString() };
    saveStoredFamilyAccount(demo);

    // Apply signed lifetime Forever-Premium entitlement to storage
    const demoSub = getForeverPremiumDemoSubscription();
    try {
      localStorage.setItem('beeyou_subscription', JSON.stringify(demoSub));
      saveSecureSubscription(demoSub).catch(() => {});
      window.dispatchEvent(new Event('beeyou_subscription_updated'));
      window.dispatchEvent(new Event('beeyou_family_account_changed'));
    } catch {}

    try {
      const cred = await signInWithEmailAndPassword(auth, 'demo@beeyou.app', 'beeyou2026');
      await syncUserFamilyMembership(cred.user.uid, 'BEE-DEMO', true);
    } catch (demoErr) {
      console.warn('Demo sign-in notice:', demoErr);
    }
    try {
      await sendHeartbeat({
        role: 'caregiver',
        name: demo.caregiverName,
        pairingCode: demo.familyCode,
      });
    } catch {}
    return {
      success: true,
      account: demo,
      message: 'Logged into Demo Account with Forever Premium unlocked! All features are ready for legitimate testing.',
    };
  }

  if (!password || password.length === 0) {
    return { success: false, message: 'Please enter your password to sign in.' };
  }

  const deterministicCode = getDeterministicFamilyCode(cleanEmail);
  let firebaseUid: string;
  let isEmailVerified = false;
  let idToken: string = '';

  // 2. Real Firebase Authentication
  try {
    let userCredential;
    try {
      userCredential = await signInWithEmailAndPassword(auth, cleanEmail, password);
    } catch (firstErr: any) {
      // If mobile keyboard appended an accidental trailing space or whitespace, retry with trimmed password
      if (password !== password.trim()) {
        userCredential = await signInWithEmailAndPassword(auth, cleanEmail, password.trim());
      } else {
        throw firstErr;
      }
    }
    firebaseUid = userCredential.user.uid;
    isEmailVerified = userCredential.user.emailVerified;
    idToken = await userCredential.user.getIdToken();
  } catch (err: any) {
    console.warn('Firebase signIn notice:', err?.code, err?.message);
    return {
      success: false,
      message: sanitizeAuthErrorMessage(err),
    };
  }

  // Retrieve existing authoritative family account and token from server
  let serverAccount: any = null;
  if (idToken) {
    try {
      const res = await apiFetch('/api/caregiver/family/login', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${idToken}`,
        },
        body: JSON.stringify({ email: cleanEmail }),
      });
      if (res.ok) {
        const data = await res.json();
        if (data?.account) serverAccount = data.account;
        if (data?.token) saveClientAuthToken(data.token);
      } else if (res.status === 403) {
        return {
          success: false,
          message: 'Access denied. Family membership has been revoked by the account owner.',
        };
      }
    } catch (netErr) {
      console.warn('Server family login notice:', netErr);
    }
  }

  // Preserve existing local account profiles if this user previously signed in here
  const existing = getStoredFamilyAccount();
  const existingMatches = existing && existing.email === cleanEmail;

  const resolvedFamilyCode = serverAccount?.familyCode || (existingMatches ? existing.familyCode : deterministicCode);
  const resolvedChildProfile = serverAccount?.childProfile || (existingMatches ? existing.childProfile : {
    name: 'Child',
    ageGroup: 'kid',
    interests: [],
    pronouns: '',
    pin: '',
  });
  const resolvedCaregiverName = serverAccount?.caregiverName || (existingMatches ? existing.caregiverName : 'Caregiver');
  const resolvedCaregiverRole = serverAccount?.caregiverRole || (existingMatches ? existing.caregiverRole : 'Parent / Caregiver');

  let account: FamilyAccount = {
    id: firebaseUid,
    email: cleanEmail,
    caregiverName: resolvedCaregiverName,
    caregiverRole: resolvedCaregiverRole,
    familyCode: resolvedFamilyCode,
    childProfile: resolvedChildProfile,
    subscriptionTier: serverAccount?.subscriptionTier === 'premium' ? 'premium' : 'free',
    emailVerified: isEmailVerified,
    createdAt: serverAccount?.createdAt || (existingMatches ? existing.createdAt : new Date().toISOString()),
    lastSyncedAt: new Date().toISOString(),
  };

  const previousOwner = getDataOwner();
  const newOwner = `family:${account.familyCode.trim().toUpperCase()}`;
  if (previousOwner !== 'guest' && previousOwner !== newOwner) {
    // Interrupted cleanup or switching from another family: purge previous family data immediately (P4-01)
    const cleanOk = await purgeFamilyLocalData();
    if (!cleanOk) {
      return {
        success: false,
        message: 'Failed to securely isolate previous account offline storage. Cross-account login blocked.',
      };
    }
  }
  setDataOwner(newOwner);

  saveStoredFamilyAccount(account);
  setPairingCode(account.familyCode);
  await syncUserFamilyMembership(firebaseUid, account.familyCode, serverAccount?.ownerUid === firebaseUid);

  // Authoritatively fetch cloud subscription entitlement from server
  try {
    const cloudSub = await fetchCloudFamilySubscription(account.familyCode);
    if (cloudSub && isPremiumSubscription(cloudSub)) {
      account.subscriptionTier = 'premium';
      saveStoredFamilyAccount(account);
    }
    const familySnapshot = await dbGet(dbRef(db, `beeyou/families/${account.familyCode}`));
    if (familySnapshot.exists()) {
      const familyData = familySnapshot.val();
      if (familyData?.savedProfiles && Array.isArray(familyData.savedProfiles) && familyData.savedProfiles.length > 0) {
        account.savedProfiles = familyData.savedProfiles;
        if (familyData.activeProfileId) {
          account.activeProfileId = familyData.activeProfileId;
        }
      }
    }

    // Auto-migrate local guest profiles ONLY if remote family has no profiles yet AND previous session was legitimate guest (P4-01)
    if (previousOwner === 'guest' && (!account.savedProfiles || account.savedProfiles.length === 0)) {
      let localSaved: any[] = [];
      try {
        const raw = localStorage.getItem('beeyou_saved_profiles');
        if (raw) {
          const parsed = JSON.parse(raw);
          if (Array.isArray(parsed) && parsed.length > 0) localSaved = parsed;
        }
      } catch {}

      if (localSaved.length === 0) {
        try {
          const rawChild = localStorage.getItem('beeyou_child_profile');
          if (rawChild) {
            const childObj = JSON.parse(rawChild);
            localSaved = [{
              id: 'profile-1',
              name: childObj.name || 'Primary Profile',
              avatarEmoji: childObj.avatarEmoji || 'bee',
              voicePersona: childObj.voicePersona || 'system',
              profileData: childObj,
            }];
          }
        } catch {}
      }

      if (localSaved.length > 0) {
        account.savedProfiles = localSaved;
        account.activeProfileId = localSaved[0].id;
        account.childProfile = localSaved[0].profileData || account.childProfile;
        try {
          await dbSet(dbRef(db, `beeyou/families/${account.familyCode}/savedProfiles`), localSaved);
          await dbSet(dbRef(db, `beeyou/families/${account.familyCode}/activeProfileId`), account.activeProfileId);
        } catch {}
      }
    }
    saveStoredFamilyAccount(account);
  } catch (err) {
    console.warn('Error fetching family cloud state on login:', err);
  }

  // Pre-fetch & decrypt all profile snapshots (widgets, routines, themes) for instantaneous multi-device hydration
  try {
    await fetchAllEncryptedProfileSnapshots(account.familyCode);
  } catch (err) {
    console.warn('Error prefetching encrypted profile snapshots on login:', err);
  }

  // Send initial heartbeat
  try {
    localStorage.removeItem('beeyou_active_caregiver_alert');
    await sendHeartbeat({
      role: 'caregiver',
      name: account.caregiverName,
      pairingCode: account.familyCode,
    });
  } catch {}

  return {
    success: true,
    account,
    message: `Logged in as ${cleanEmail}. Family sync code is ${account.familyCode}. Both devices link automatically!`,
  };
}

/**
 * Internal helper to process authenticated Google / Apple Firebase user
 */
export async function processSocialUser(
  user: FirebaseUser,
  provider: 'google' | 'apple' = 'google'
): Promise<{ success: boolean; account?: FamilyAccount; message: string }> {
  if (isStorageQuarantined()) {
    return {
      success: false,
      message: 'Failed to securely isolate previous account offline storage. Cross-account login blocked.',
    };
  }

  const email = user.email || user.providerData?.[0]?.email || `${provider}-${user.uid.slice(0, 8)}@beeyou.app`;
  const deterministicCode = getDeterministicFamilyCode(email);
  let idToken = '';
  try {
    idToken = await user.getIdToken();
  } catch {}

  let serverAccount: any = null;
  if (idToken) {
    try {
      const res = await apiFetch('/api/caregiver/family/login', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${idToken}`,
        },
        body: JSON.stringify({ email }),
      });
      if (res.ok) {
        const contentType = res.headers.get('content-type') || '';
        if (contentType.includes('application/json')) {
          const data = await res.json();
          if (data?.account) serverAccount = data.account;
          if (data?.token) saveClientAuthToken(data.token);
        }
      } else if (res.status === 403) {
        return {
          success: false,
          message: 'Access denied. Family membership has been revoked by the account owner.',
        };
      }
    } catch (e) {
      console.warn(`${provider} login server sync notice:`, e);
    }
  }

  const displayName = serverAccount?.caregiverName || user.displayName || (provider === 'apple' ? 'Apple User' : 'Caregiver');
  const resolvedFamilyCode = serverAccount?.familyCode || deterministicCode;
  const resolvedChildProfile = serverAccount?.childProfile || {
    name: 'Child',
    ageGroup: 'kid',
    interests: [],
    pronouns: '',
    pin: '',
  };

  let account: FamilyAccount = {
    id: user.uid,
    email: email,
    caregiverName: displayName,
    caregiverRole: serverAccount?.caregiverRole || 'Parent / Caregiver',
    familyCode: resolvedFamilyCode,
    childProfile: resolvedChildProfile,
    subscriptionTier: serverAccount?.subscriptionTier === 'premium' ? 'premium' : 'free',
    emailVerified: true,
    createdAt: serverAccount?.createdAt || new Date().toISOString(),
    lastSyncedAt: new Date().toISOString(),
  };

  const previousOwner = getDataOwner();
  const newOwner = `family:${account.familyCode.trim().toUpperCase()}`;
  if (previousOwner !== 'guest' && previousOwner !== newOwner) {
    const cleanOk = await purgeFamilyLocalData();
    if (!cleanOk) {
      return {
        success: false,
        message: 'Failed to securely isolate previous account offline storage. Cross-account login blocked.',
      };
    }
  }
  setDataOwner(newOwner);

  saveStoredFamilyAccount(account);
  setPairingCode(account.familyCode);
  await syncUserFamilyMembership(user.uid, account.familyCode, serverAccount?.ownerUid === user.uid);

  // Authoritatively fetch cloud subscription entitlement from server
  try {
    const cloudSub = await fetchCloudFamilySubscription(account.familyCode);
    if (cloudSub && isPremiumSubscription(cloudSub)) {
      account.subscriptionTier = 'premium';
      saveStoredFamilyAccount(account);
    }
    const familySnapshot = await dbGet(dbRef(db, `beeyou/families/${account.familyCode}`));
    if (familySnapshot.exists()) {
      const familyData = familySnapshot.val();
      if (familyData?.savedProfiles && Array.isArray(familyData.savedProfiles) && familyData.savedProfiles.length > 0) {
        account.savedProfiles = familyData.savedProfiles;
        if (familyData.activeProfileId) {
          account.activeProfileId = familyData.activeProfileId;
        }
      }
    }

    // Auto-migrate local guest profiles ONLY if remote family has no profiles yet AND previous session was legitimate guest (P4-01)
    if (previousOwner === 'guest' && (!account.savedProfiles || account.savedProfiles.length === 0)) {
      let localSaved: any[] = [];
      try {
        const raw = localStorage.getItem('beeyou_saved_profiles');
        if (raw) {
          const parsed = JSON.parse(raw);
          if (Array.isArray(parsed) && parsed.length > 0) localSaved = parsed;
        }
      } catch {}

      if (localSaved.length === 0) {
        try {
          const rawChild = localStorage.getItem('beeyou_child_profile');
          if (rawChild) {
            const childObj = JSON.parse(rawChild);
            localSaved = [{
              id: 'profile-1',
              name: childObj.name || 'Primary Profile',
              avatarEmoji: childObj.avatarEmoji || 'bee',
              voicePersona: childObj.voicePersona || 'system',
              profileData: childObj,
            }];
          }
        } catch {}
      }

      if (localSaved.length > 0) {
        account.savedProfiles = localSaved;
        account.activeProfileId = localSaved[0].id;
        account.childProfile = localSaved[0].profileData || account.childProfile;
        try {
          await dbSet(dbRef(db, `beeyou/families/${account.familyCode}/savedProfiles`), localSaved);
          await dbSet(dbRef(db, `beeyou/families/${account.familyCode}/activeProfileId`), account.activeProfileId);
        } catch {}
      }
    }
    saveStoredFamilyAccount(account);
  } catch (err) {
    console.warn(`Error fetching family cloud state on ${provider} login:`, err);
  }

  // Pre-fetch & decrypt all profile snapshots (widgets, routines, themes) for instantaneous multi-device hydration
  try {
    await fetchAllEncryptedProfileSnapshots(account.familyCode);
  } catch (err) {
    console.warn(`Error prefetching encrypted profile snapshots on ${provider} login:`, err);
  }

  try {
    localStorage.removeItem('beeyou_active_caregiver_alert');
    await sendHeartbeat({
      role: 'caregiver',
      name: account.caregiverName,
      pairingCode: account.familyCode,
    });
  } catch {}

  return {
    success: true,
    account,
    message: `Signed in with ${provider === 'apple' ? 'Apple' : 'Google'} as ${email}! Family sync code: ${account.familyCode}.`,
  };
}

export const processGoogleUser = (user: FirebaseUser) => processSocialUser(user, 'google');
export const processAppleUser = (user: FirebaseUser) => processSocialUser(user, 'apple');

/**
 * 1-Click Quick Login / Sign Up with Google
 */
/**
 * Social sign-in can stall indefinitely when the provider window never reports
 * back (blocked popups, cross-origin opener policies, external browser
 * hand-off). This bounds the wait so the UI can always leave its loading state.
 */
const AUTH_POPUP_TIMEOUT_MS = 20000;

function withAuthTimeout<T>(promise: Promise<T>, ms: number, label: string): Promise<T> {
  return new Promise<T>((resolve, reject) => {
    const timer = setTimeout(() => {
      const err: any = new Error(`${label} did not respond in time.`);
      err.code = 'auth/timeout';
      reject(err);
    }, ms);
    promise.then(
      (value) => { clearTimeout(timer); resolve(value); },
      (error) => { clearTimeout(timer); reject(error); }
    );
  });
}

export async function loginWithGoogle(): Promise<{ success: boolean; account?: FamilyAccount; message: string }> {
  try {
    let user: FirebaseUser | null = null;
    try {
      const result = await withAuthTimeout(signInWithPopup(auth, googleProvider), AUTH_POPUP_TIMEOUT_MS, 'Google sign-in');
      user = result.user;
    } catch (popupErr: any) {
      // If popup was blocked (common on mobile browsers/PWAs), attempt redirect fallback
      if (popupErr?.code === 'auth/popup-blocked' && typeof window !== 'undefined') {
        console.warn('Popup blocked, attempting signInWithRedirect fallback...');
        sessionStorage.setItem('beeyou_auth_in_progress', 'google');
        await signInWithRedirect(auth, googleProvider);
        return {
          success: false,
          message: 'Redirecting to Google Sign-In...',
        };
      }
      throw popupErr;
    }

    if (!user) {
      return { success: false, message: 'Google sign-in was not completed.' };
    }

    return await processGoogleUser(user);
  } catch (err: any) {
    console.error('Google Sign-In Error:', err);
    if (err?.code === 'auth/operation-not-allowed') {
      return {
        success: false,
        message: 'Google Sign-In is not enabled for this app. Please create your account with a Family Email & Password below.',
      };
    }
    if (err?.code === 'auth/timeout') {
      return {
        success: false,
        message: 'Google Sign-In did not complete. Please close the sign-in window and try again, or use your Family Email & Password.',
      };
    }
    return {
      success: false,
      message: sanitizeAuthErrorMessage(err),
    };
  }
}

/**
 * 1-Click Quick Login / Sign Up with Apple (Sign in with Apple)
 */
export async function loginWithApple(): Promise<{ success: boolean; account?: FamilyAccount; message: string }> {
  try {
    let user: FirebaseUser | null = null;
    try {
      const result = await withAuthTimeout(signInWithPopup(auth, appleProvider), AUTH_POPUP_TIMEOUT_MS, 'Apple sign-in');
      user = result.user;
    } catch (popupErr: any) {
      // If popup was blocked (common on mobile browsers/PWAs), attempt redirect fallback
      if (popupErr?.code === 'auth/popup-blocked' && typeof window !== 'undefined') {
        console.warn('Popup blocked, attempting signInWithRedirect fallback for Apple...');
        sessionStorage.setItem('beeyou_auth_in_progress', 'apple');
        await signInWithRedirect(auth, appleProvider);
        return {
          success: false,
          message: 'Redirecting to Apple Sign-In...',
        };
      }
      throw popupErr;
    }

    if (!user) {
      return { success: false, message: 'Apple sign-in was not completed.' };
    }

    return await processAppleUser(user);
  } catch (err: any) {
    console.error('Apple Sign-In Error:', err);
    if (err?.code === 'auth/operation-not-allowed') {
      return {
        success: false,
        message: 'Apple Sign-In is not enabled for this app. Please create your account with a Family Email & Password below.',
      };
    }
    if (err?.code === 'auth/timeout') {
      return {
        success: false,
        message: 'Apple Sign-In did not complete. Please close the sign-in window and try again, or use your Family Email & Password.',
      };
    }
    return {
      success: false,
      message: sanitizeAuthErrorMessage(err, 'Apple'),
    };
  }
}

/**
 * Check if user returned from Google / Apple redirect authentication
 */
export async function checkSocialRedirectResult(): Promise<{ success: boolean; account?: FamilyAccount; message: string } | null> {
  if (typeof window === 'undefined') return null;
  try {
    const authType = sessionStorage.getItem('beeyou_auth_in_progress') as 'google' | 'apple' | null;
    const redirectResult = await getRedirectResult(auth);
    if (redirectResult && redirectResult.user) {
      sessionStorage.removeItem('beeyou_auth_in_progress');
      return await processSocialUser(redirectResult.user, authType || 'google');
    }
  } catch (err: any) {
    console.warn('getRedirectResult notice:', err);
    sessionStorage.removeItem('beeyou_auth_in_progress');
    return {
      success: false,
      message: sanitizeAuthErrorMessage(err),
    };
  }
  return null;
}

export const checkGoogleRedirectResult = checkSocialRedirectResult;
export const checkAppleRedirectResult = checkSocialRedirectResult;

/**
 * Register a new Shared Family Account
 */
export async function registerSharedFamilyAccount(params: {
  email: string;
  password?: string;
  backupEmail?: string;
  caregiverName: string;
  caregiverRole: string;
  childName: string;
  childAgeGroup: UserAgeGroup;
  pin?: string;
}): Promise<{ success: boolean; account?: FamilyAccount; message: string }> {
  const cleanEmail = params.email.trim().toLowerCase();
  const cleanBackupEmail = params.backupEmail?.trim().toLowerCase();

  if (!cleanEmail || !cleanEmail.includes('@')) {
    return { success: false, message: 'Please enter a valid email address.' };
  }

  if (!params.password || params.password.length < 8) {
    return { success: false, message: 'Password must be at least 8 characters long.' };
  }

  if (cleanEmail === 'demo@beeyou.app') {
    return { success: false, message: 'demo@beeyou.app is reserved for App Store review and cannot be registered.' };
  }

  const deterministicCode = getDeterministicFamilyCode(cleanEmail);
  if (deterministicCode === 'BEE-DEMO') {
    return { success: false, message: 'BEE-DEMO is reserved for App Store review.' };
  }

  if (isStorageQuarantined()) {
    return {
      success: false,
      message: 'Failed to securely isolate previous account offline storage. Cross-account registration blocked.',
    };
  }

  let firebaseUid: string;
  let idToken = '';

  // 1. Create User in Firebase Auth
  try {
    const userCredential = await createUserWithEmailAndPassword(auth, cleanEmail, params.password);
    firebaseUid = userCredential.user.uid;
    idToken = await userCredential.user.getIdToken();

    // Send automated email verification link for free via Firebase
    try {
      await sendEmailVerification(userCredential.user);
    } catch (verErr: any) {
      console.warn('Firebase sendEmailVerification notice:', verErr?.message);
    }
  } catch (err: any) {
    console.warn('Firebase createUser notice:', err?.code, err?.message);
    return {
      success: false,
      message: sanitizeAuthErrorMessage(err),
    };
  }

  // Auto-migrate any existing local guest profiles on this device ONLY if legitimate guest session (P4-01)
  let migratedSavedProfiles: any[] = [];
  let localChildProfile: any = null;

  const previousOwner = getDataOwner();
  if (previousOwner === 'guest') {
    try {
      const rawSaved = localStorage.getItem('beeyou_saved_profiles');
      if (rawSaved) {
        const parsed = JSON.parse(rawSaved);
        if (Array.isArray(parsed) && parsed.length > 0) {
          migratedSavedProfiles = parsed;
        }
      }
    } catch {}

    try {
      const rawChild = localStorage.getItem('beeyou_child_profile');
      if (rawChild) {
        localChildProfile = JSON.parse(rawChild);
      }
    } catch {}
  } else {
    // Interrupted cleanup or switching from another family: purge previous family data immediately
    const cleanOk = await purgeFamilyLocalData();
    if (!cleanOk) {
      return {
        success: false,
        message: 'Failed to securely isolate previous account offline storage. Cross-account registration blocked.',
      };
    }
  }

  const isAdult = params.childAgeGroup === 'adult';
  const effectiveCaregiverName = (params.caregiverName || '').trim() || (isAdult ? (params.childName || 'Self') : 'Caregiver');
  const effectiveCaregiverRole = (params.caregiverRole || '').trim() || (isAdult ? 'Self' : 'Parent');
  const effectiveChildName = (localChildProfile?.name || params.childName || '').trim() || (isAdult ? effectiveCaregiverName : 'Child');

  // Hash PIN client-side with salted SHA-256 before network transmission (SEC-12)
  const hashedPin = isAdult || !params.pin ? '' : await hashPin(params.pin);

  // Register authoritatively with server (SEC-04)
  let serverAccount: any = null;
  if (!idToken) {
    return {
      success: false,
      message: 'Authentication required. Please complete sign-in before registering family.',
    };
  }

  try {
    const regRes = await apiFetch('/api/caregiver/family/register', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${idToken}`,
      },
      body: JSON.stringify({
        email: cleanEmail,
        caregiverName: effectiveCaregiverName,
        caregiverRole: effectiveCaregiverRole,
        childName: effectiveChildName,
        childAgeGroup: params.childAgeGroup,
        pin: hashedPin,
      }),
    });
    if (regRes.ok) {
      const regData = await regRes.json();
      if (regData?.account) serverAccount = regData.account;
      if (regData?.token) saveClientAuthToken(regData.token);
    } else {
      const errJson = await regRes.json().catch(() => ({}));
      return {
        success: false,
        message: errJson.error || errJson.message || 'Server failed to register family account. Please try again.',
      };
    }
  } catch (netErr: any) {
    return {
      success: false,
      message: `Network error during account registration: ${netErr?.message || 'Please check your connection.'}`,
    };
  }

  const resolvedFamilyCode = serverAccount?.familyCode;
  if (!resolvedFamilyCode) {
    return {
      success: false,
      message: 'Server registration did not return a valid family code.',
    };
  }
  const resolvedChildProfile = localChildProfile || serverAccount?.childProfile || {
    name: effectiveChildName,
    ageGroup: params.childAgeGroup || 'kid',
    interests: [],
    pronouns: '',
    pin: hashedPin,
  };

  // If the device had a child profile but no savedProfiles array yet, wrap it
  if (migratedSavedProfiles.length === 0) {
    migratedSavedProfiles = [
      {
        id: 'profile-1',
        name: effectiveChildName,
        avatarEmoji: resolvedChildProfile.avatarEmoji || 'bee',
        voicePersona: resolvedChildProfile.voicePersona || 'system',
        profileData: resolvedChildProfile,
      },
    ];
  }

  let newAccount: FamilyAccount = {
    id: firebaseUid,
    email: cleanEmail,
    backupEmail: cleanBackupEmail || undefined,
    caregiverName: effectiveCaregiverName,
    caregiverRole: effectiveCaregiverRole,
    familyCode: resolvedFamilyCode,
    childProfile: resolvedChildProfile,
    savedProfiles: migratedSavedProfiles,
    activeProfileId: migratedSavedProfiles[0].id,
    subscriptionTier: serverAccount?.subscriptionTier || 'free',
    emailVerified: false,
    createdAt: serverAccount?.createdAt || new Date().toISOString(),
    lastSyncedAt: new Date().toISOString(),
  };

  saveStoredFamilyAccount(newAccount);
  setDataOwner(`family:${newAccount.familyCode.trim().toUpperCase()}`);
  setPairingCode(newAccount.familyCode);
  await syncUserFamilyMembership(firebaseUid, newAccount.familyCode, true);

  // Sync initial profiles to Firebase Realtime Database immediately
  try {
    const profilesRef = dbRef(db, `beeyou/families/${newAccount.familyCode}/savedProfiles`);
    await dbSet(profilesRef, migratedSavedProfiles);
    const activeRef = dbRef(db, `beeyou/families/${newAccount.familyCode}/activeProfileId`);
    await dbSet(activeRef, newAccount.activeProfileId);
  } catch (err) {
    console.warn('Error syncing initial profiles to RTDB:', err);
  }

  // Send initial heartbeat & sync status
  try {
    localStorage.removeItem('beeyou_active_caregiver_alert');
    await sendHeartbeat({
      role: 'caregiver',
      name: newAccount.caregiverName,
      pairingCode: newAccount.familyCode,
    });
  } catch {}

  return {
    success: true,
    account: newAccount,
    message: `Account created for ${cleanEmail}! A free verification email has been sent to your inbox. You can use the Basic app now, or verify to unlock your 15-day free trial!`,
  };
}

/**
 * Fetch authoritative list of family members from server
 */
export async function fetchFamilyMembers(familyCode: string): Promise<any> {
  const token = await getClientAuthToken();
  if (!token) throw new Error('Authentication required.');
  const res = await apiFetch(`/api/family/members/${encodeURIComponent(familyCode)}`, {
    headers: { 'Authorization': `Bearer ${token}` },
  });
  if (!res.ok) {
    const err = await res.json().catch(() => ({}));
    throw new Error(err?.message || 'Failed to fetch family members.');
  }
  return res.json();
}

/**
 * Owner approves a pending family member
 */
export async function approveFamilyMember(targetUid: string, role = 'caregiver'): Promise<any> {
  const token = await getClientAuthToken();
  if (!token) throw new Error('Authentication required.');
  const res = await apiFetch('/api/family/member/approve', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${token}`,
    },
    body: JSON.stringify({ targetUid, role }),
  });
  if (!res.ok) {
    const err = await res.json().catch(() => ({}));
    throw new Error(err?.message || 'Failed to approve member.');
  }
  return res.json();
}

/**
 * Owner revokes an existing member from the family
 */
export async function revokeFamilyMember(targetUid: string, reason?: string): Promise<any> {
  const token = await getClientAuthToken();
  if (!token) throw new Error('Authentication required.');
  const res = await apiFetch('/api/family/member/revoke', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${token}`,
    },
    body: JSON.stringify({ targetUid, reason }),
  });
  if (!res.ok) {
    const err = await res.json().catch(() => ({}));
    throw new Error(err?.message || 'Failed to revoke member.');
  }
  return res.json();
}

/**
 * 1-Click Quick Launch for Testing (Child Tablet vs Caregiver Phone)
 */
export async function launchDemoMode(asRole: 'child' | 'caregiver'): Promise<{
  account: FamilyAccount;
  role: 'child' | 'caregiver';
}> {
  const demo = { ...DEMO_FAMILY_ACCOUNT, lastSyncedAt: new Date().toISOString() };
  saveStoredFamilyAccount(demo);
  setActiveDeviceView(asRole);

  // Apply signed lifetime Forever-Premium entitlement to storage
  const demoSub = getForeverPremiumDemoSubscription();
  try {
    localStorage.setItem('beeyou_subscription', JSON.stringify(demoSub));
    saveSecureSubscription(demoSub).catch(() => {});
    window.dispatchEvent(new Event('beeyou_subscription_updated'));
    window.dispatchEvent(new Event('beeyou_family_account_changed'));
  } catch {}

  try {
    const cred = await signInWithEmailAndPassword(auth, 'demo@beeyou.app', 'beeyou2026');
    await syncUserFamilyMembership(cred.user.uid, 'BEE-DEMO', true);
  } catch (demoErr) {
    console.warn('Demo sign-in notice in launchDemoMode:', demoErr);
  }

  // Sync initial heartbeat
  await sendHeartbeat({
    role: asRole === 'child' ? 'child_device' : 'caregiver',
    name: asRole === 'child' ? demo.childProfile.name : demo.caregiverName,
    pairingCode: demo.familyCode,
  });

  return { account: demo, role: asRole };
}

/**
 * Log out of family account and clear active pairing credentials,
 * with comprehensive account-scoped private data isolation (P4-01).
 */
export async function logoutFamilyAccount(): Promise<void> {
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
    console.warn('Firebase signOut error:', err);
  }
  saveStoredFamilyAccount(null);
  purgeLegacyApiCaches().catch(() => {});

  // Comprehensive family data isolation & purge
  await purgeFamilyLocalData();

  try {
    if (typeof window !== 'undefined') {
      window.dispatchEvent(new CustomEvent('beeyou_account_updated', { detail: null }));
    }
  } catch {}
}
