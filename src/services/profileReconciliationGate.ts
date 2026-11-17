/**
 * Profile Reconciliation Gate
 *
 * Provides a single, coordinated, per-family and per-profile reconciliation lock
 * across startup, profile switching, real-time sync listeners, and cloud snapshot writers.
 *
 * Guarantees that:
 * 1. A profile defaults to NOT READY for cloud writes until its remote state has been checked
 *    during the current authenticated session.
 * 2. Monotonically increasing request generations reject stale asynchronous responses.
 * 3. Cloud snapshot writers must check the gate before scheduling and immediately before uploading.
 */

export type ReconciliationState =
  | 'pending'
  | 'ready'
  | 'failed'
  | 'conflict';

export interface ProfileGateEntry {
  state: ReconciliationState;
  revision: number;
  generation: number;
  lastCheckedAt: number;
}

// In-memory gate registry: keyed by `${cleanFamilyCode}:${cleanProfileId}`
const gateRegistry = new Map<string, ProfileGateEntry>();

function getGateKey(familyCode: string, profileId: string): string {
  const code = (familyCode || '').trim().toUpperCase();
  const pid = (profileId || '').trim();
  return `${code}:${pid}`;
}

/**
 * Begins reconciliation for a profile.
 * Increments and returns a monotonically increasing request generation.
 * Sets the profile state to 'pending', blocking cloud writes until completed.
 */
export function beginProfileReconciliation(familyCode: string, profileId: string): number {
  const key = getGateKey(familyCode, profileId);
  const existing = gateRegistry.get(key);
  const nextGen = (existing?.generation ?? 0) + 1;

  gateRegistry.set(key, {
    state: 'pending',
    revision: existing?.revision ?? 0,
    generation: nextGen,
    lastCheckedAt: Date.now(),
  });

  if (typeof localStorage !== 'undefined') {
    try {
      localStorage.setItem(`beeyou_profile_reconciliation_state_${profileId}`, 'pending');
      localStorage.setItem(`beeyou_profile_restoration_unresolved_${profileId}`, 'true');
    } catch {}
  }

  return nextGen;
}

/**
 * Completes reconciliation for a profile upon verified cloud snapshot load or confirmed creation.
 * Rejects stale completion attempts if generation does not match the active request.
 * Note: revision 0 represents confirmed cloud absence.
 */
export function completeProfileReconciliation(
  familyCode: string,
  profileId: string,
  revision: number,
  generation?: number
): boolean {
  const key = getGateKey(familyCode, profileId);
  const entry = gateRegistry.get(key);

  if (generation !== undefined && entry && entry.generation !== generation) {
    // Stale generation from previous request - reject completion
    return false;
  }

  const safeRevision = Math.max(0, Math.floor(Number(revision) || 0));
  gateRegistry.set(key, {
    state: 'ready',
    revision: safeRevision,
    generation: entry?.generation ?? 1,
    lastCheckedAt: Date.now(),
  });

  if (typeof localStorage !== 'undefined') {
    try {
      localStorage.setItem(`beeyou_profile_reconciliation_state_${profileId}`, 'ready');
      localStorage.setItem(`beeyou_profile_revision_${profileId}`, String(safeRevision));
      localStorage.setItem(`beeyou_profile_last_ack_rev_${profileId}`, String(safeRevision));
      localStorage.removeItem(`beeyou_profile_restoration_unresolved_${profileId}`);
    } catch {}
  }

  return true;
}

/**
 * Fails reconciliation on network error, decryption failure, or corrupt payload.
 * Keeps cloud writes strictly blocked to prevent blank/stale overwrites.
 */
export function failProfileReconciliation(
  familyCode: string,
  profileId: string,
  generation?: number
): void {
  const key = getGateKey(familyCode, profileId);
  const entry = gateRegistry.get(key);

  if (generation !== undefined && entry && entry.generation !== generation) {
    return; // Ignore stale error for superseded generation
  }

  gateRegistry.set(key, {
    state: 'failed',
    revision: entry?.revision ?? 0,
    generation: entry?.generation ?? 1,
    lastCheckedAt: Date.now(),
  });

  if (typeof localStorage !== 'undefined') {
    try {
      localStorage.setItem(`beeyou_profile_reconciliation_state_${profileId}`, 'failed');
      localStorage.setItem(`beeyou_profile_restoration_unresolved_${profileId}`, 'true');
    } catch {}
  }
}

/**
 * Sets conflict state when both local and remote profiles have independently diverged.
 * Blocks cloud writes until explicit conflict resolution.
 */
export function setProfileConflict(
  familyCode: string,
  profileId: string,
  remoteRevision: number,
  generation?: number
): void {
  const key = getGateKey(familyCode, profileId);
  const entry = gateRegistry.get(key);

  if (generation !== undefined && entry && entry.generation !== generation) {
    return;
  }

  gateRegistry.set(key, {
    state: 'conflict',
    revision: Math.max(1, Math.floor(Number(remoteRevision) || 1)),
    generation: entry?.generation ?? 1,
    lastCheckedAt: Date.now(),
  });

  if (typeof localStorage !== 'undefined') {
    try {
      localStorage.setItem(`beeyou_profile_reconciliation_state_${profileId}`, 'conflict');
      localStorage.setItem(`beeyou_profile_restoration_unresolved_${profileId}`, 'true');
    } catch {}
  }
}

/**
 * Checks if cloud writes are permitted for a profile.
 * Only returns true if reconciliation is in the 'ready' state for the current session.
 */
export function isProfileCloudWriteAllowed(familyCode: string, profileId: string): boolean {
  if (!familyCode || !profileId) return false;
  const key = getGateKey(familyCode, profileId);
  const entry = gateRegistry.get(key);

  if (!entry) {
    // Default to NOT READY until checked during the current authenticated session
    return false;
  }

  if (entry.state !== 'ready') {
    return false;
  }

  if (typeof localStorage !== 'undefined') {
    try {
      if (localStorage.getItem(`beeyou_profile_restoration_unresolved_${profileId}`) === 'true') {
        return false;
      }
    } catch {}
  }

  return true;
}

/**
 * Gets the current reconciliation state for a profile.
 */
export function getProfileReconciliationState(
  familyCode: string,
  profileId: string
): ProfileGateEntry {
  const key = getGateKey(familyCode, profileId);
  const entry = gateRegistry.get(key);
  if (entry) return entry;

  let storedRevision = 0;
  let storedState: ReconciliationState = 'pending';
  if (typeof localStorage !== 'undefined') {
    try {
      const rawRev = localStorage.getItem(`beeyou_profile_revision_${profileId}`);
      if (rawRev !== null) {
        const rev = Number(rawRev);
        if (Number.isSafeInteger(rev) && rev >= 0) storedRevision = rev;
      }
      const st = localStorage.getItem(`beeyou_profile_reconciliation_state_${profileId}`);
      if (st === 'failed' || st === 'conflict' || st === 'pending' || st === 'ready') {
        storedState = st;
      }
      if (localStorage.getItem(`beeyou_profile_restoration_unresolved_${profileId}`) === 'true') {
        storedState = 'pending';
      }
    } catch {}
  }

  return {
    state: storedState,
    revision: storedRevision,
    generation: 0,
    lastCheckedAt: 0,
  };
}

export function setProfileLocalDirty(profileId: string, dirty: boolean): void {
  const pid = (profileId || '').trim();
  if (!pid) return;
  if (typeof localStorage !== 'undefined') {
    try {
      if (dirty) {
        localStorage.setItem(`beeyou_profile_dirty_${pid}`, 'true');
      } else {
        localStorage.removeItem(`beeyou_profile_dirty_${pid}`);
      }
    } catch {}
  }
}

export function isProfileLocalDirty(profileId: string): boolean {
  const pid = (profileId || '').trim();
  if (!pid) return false;
  if (typeof localStorage !== 'undefined') {
    try {
      return localStorage.getItem(`beeyou_profile_dirty_${pid}`) === 'true';
    } catch {}
  }
  return false;
}

export function getLastAcknowledgedRevision(profileId: string): number {
  const pid = (profileId || '').trim();
  if (!pid) return 0;
  if (typeof localStorage !== 'undefined') {
    try {
      const raw = localStorage.getItem(`beeyou_profile_last_ack_rev_${pid}`) ?? localStorage.getItem(`beeyou_profile_revision_${pid}`);
      if (raw !== null) {
        const rev = Number(raw);
        if (Number.isSafeInteger(rev) && rev >= 0) return rev;
      }
    } catch {}
  }
  return 0;
}

export function setLastAcknowledgedRevision(profileId: string, revision: number): void {
  const pid = (profileId || '').trim();
  if (!pid) return;
  if (typeof localStorage !== 'undefined') {
    try {
      localStorage.setItem(`beeyou_profile_last_ack_rev_${pid}`, String(revision));
      localStorage.setItem(`beeyou_profile_revision_${pid}`, String(revision));
    } catch {}
  }
}

/**
 * Invalidates reconciliation state, resetting to pending.
 * Used on sign-out, family switch, or account revocation.
 */
export function invalidateProfileReconciliation(familyCode?: string, profileId?: string): void {
  if (familyCode && profileId) {
    const key = getGateKey(familyCode, profileId);
    const existing = gateRegistry.get(key);
    gateRegistry.set(key, {
      state: 'pending',
      revision: 0,
      generation: (existing?.generation ?? 0) + 1,
      lastCheckedAt: Date.now(),
    });
    if (typeof localStorage !== 'undefined') {
      try {
        localStorage.setItem(`beeyou_profile_reconciliation_state_${profileId}`, 'pending');
        localStorage.removeItem(`beeyou_profile_revision_${profileId}`);
        localStorage.removeItem(`beeyou_profile_last_ack_rev_${profileId}`);
      } catch {}
    }
  } else if (familyCode) {
    const clean = familyCode.trim().toUpperCase();
    for (const k of Array.from(gateRegistry.keys())) {
      if (k.startsWith(`${clean}:`)) {
        const existing = gateRegistry.get(k);
        gateRegistry.set(k, {
          state: 'pending',
          revision: 0,
          generation: (existing?.generation ?? 0) + 1,
          lastCheckedAt: Date.now(),
        });
      }
    }
  } else {
    gateRegistry.clear();
  }
}
