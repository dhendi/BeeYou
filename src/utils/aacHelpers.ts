import { AACItem, Routine } from '../types';
import { t } from '../services/translator';

export const getGrammaticalCategoryLabel = (colorType: AACItem['colorType']): string => {
  switch (colorType) {
    case 'subject': return t('Person');
    case 'verb': return t('Verb');
    case 'noun': return t('Noun');
    case 'adjective': return t('Descriptor');
    case 'social': return t('Social');
    case 'emergency': return t('Alert');
    default: return t('Word');
  }
};

const DELETED_AAC_IDS_KEY = 'beeyou_deleted_aac_ids';
const DELETED_ROUTINE_IDS_KEY = 'beeyou_deleted_routine_ids';

export function getDeletedAacIds(): Set<string> {
  try {
    const raw = typeof localStorage !== 'undefined' ? localStorage.getItem(DELETED_AAC_IDS_KEY) : null;
    if (raw) {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed)) return new Set(parsed);
    }
  } catch {}
  return new Set();
}

export function recordDeletedAacId(id: string): void {
  if (!id) return;
  try {
    const ids = getDeletedAacIds();
    ids.add(id);
    if (typeof localStorage !== 'undefined') {
      localStorage.setItem(DELETED_AAC_IDS_KEY, JSON.stringify(Array.from(ids)));
    }
  } catch {}
}

export function clearDeletedAacId(id: string): void {
  if (!id) return;
  try {
    const ids = getDeletedAacIds();
    ids.delete(id);
    if (typeof localStorage !== 'undefined') {
      localStorage.setItem(DELETED_AAC_IDS_KEY, JSON.stringify(Array.from(ids)));
    }
  } catch {}
}

export function getDeletedRoutineIds(): Set<string> {
  try {
    const raw = typeof localStorage !== 'undefined' ? localStorage.getItem(DELETED_ROUTINE_IDS_KEY) : null;
    if (raw) {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed)) return new Set(parsed);
    }
  } catch {}
  return new Set();
}

export function recordDeletedRoutineId(id: string): void {
  if (!id) return;
  try {
    const ids = getDeletedRoutineIds();
    ids.add(id);
    if (typeof localStorage !== 'undefined') {
      localStorage.setItem(DELETED_ROUTINE_IDS_KEY, JSON.stringify(Array.from(ids)));
    }
  } catch {}
}

export function clearDeletedRoutineId(id: string): void {
  if (!id) return;
  try {
    const ids = getDeletedRoutineIds();
    ids.delete(id);
    if (typeof localStorage !== 'undefined') {
      localStorage.setItem(DELETED_ROUTINE_IDS_KEY, JSON.stringify(Array.from(ids)));
    }
  } catch {}
}

/**
 * Reconciles local and remote AAC items during synchronization:
 * 1. Prevents duplicate items by merging on item ID and normalized label+category.
 * 2. Prevents data loss: preserves offline custom additions, voice recordings (audioDataUrl),
 *    custom photos, drawings, and pinned/favorite statuses.
 * 3. Honors tombstones so deleted items stay deleted across devices.
 * 4. Reconciles empty collections cleanly.
 * 5. Keeps consistent motor index order for AAC motor-planning consistency.
 */
export function reconcileAacItems(
  localItems: AACItem[] = [],
  remoteItems: AACItem[] = [],
  deletedIds?: Set<string> | string[]
): AACItem[] {
  const tombstoneSet = deletedIds
    ? (deletedIds instanceof Set ? deletedIds : new Set(deletedIds))
    : getDeletedAacIds();

  // If remote is an explicit empty array []
  if (Array.isArray(remoteItems) && remoteItems.length === 0) {
    return (localItems || []).filter((item) => item && item.id && !tombstoneSet.has(item.id) && item.isCustom);
  }

  if (!Array.isArray(localItems) || localItems.length === 0) {
    return (remoteItems || []).filter((item) => item && item.id && !tombstoneSet.has(item.id));
  }

  // Map to hold merged items by ID
  const mapById = new Map<string, AACItem>();

  // 1. Populate remote items first (excluding tombstoned items)
  for (const rItem of remoteItems) {
    if (rItem && rItem.id && !tombstoneSet.has(rItem.id)) {
      mapById.set(rItem.id, { ...rItem });
    }
  }

  // 2. Merge local items:
  // - If item was tombstoned/deleted: DO NOT resurrect it!
  // - If item exists remotely: merge properties (audio recordings, custom photos, favorite status)
  // - If item is an offline custom creation not on remote: preserve it unless deleted!
  for (const lItem of localItems) {
    if (!lItem || !lItem.id || tombstoneSet.has(lItem.id)) continue;

    if (mapById.has(lItem.id)) {
      const existing = mapById.get(lItem.id)!;
      const remoteIsNewer = (existing.updatedAt || 0) > (lItem.updatedAt || 0);
      const primary = remoteIsNewer ? existing : lItem;
      const secondary = remoteIsNewer ? lItem : existing;

      mapById.set(lItem.id, {
        ...secondary,
        ...primary,
        // Always preserve personal voice recordings, drawings, and photos
        audioDataUrl: lItem.audioDataUrl || existing.audioDataUrl,
        audioRecordedBy: lItem.audioRecordedBy || existing.audioRecordedBy,
        audioRecordedAt: lItem.audioRecordedAt || existing.audioRecordedAt,
        customDrawingUrl: lItem.customDrawingUrl || existing.customDrawingUrl,
        photoUrl: lItem.photoUrl || existing.photoUrl,
        isCustom: lItem.isCustom || existing.isCustom,
        isFavorite: lItem.isFavorite !== undefined ? lItem.isFavorite : existing.isFavorite,
        updatedAt: Math.max(existing.updatedAt || 0, lItem.updatedAt || 0) || Date.now(),
      });
    } else if (lItem.isCustom) {
      // Legitimate offline custom creation
      mapById.set(lItem.id, { ...lItem });
    }
  }

  // 3. Deduplicate by normalized label + category to prevent accidental clones
  const seenKeys = new Set<string>();
  const merged: AACItem[] = [];

  for (const item of mapById.values()) {
    const normKey = `${(item.label || '').trim().toLowerCase()}::${item.category || 'general'}`;
    if (!seenKeys.has(normKey)) {
      seenKeys.add(normKey);
      merged.push(item);
    }
  }

  // 4. Guarantee stable motor planning index
  return merged.map((item, index) => ({
    ...item,
    motorIndex: item.motorIndex !== undefined ? item.motorIndex : index,
  }));
}

/**
 * Reconciles local and remote visual schedules / routines during synchronization:
 * 1. Honors tombstones so deleted routines stay deleted across devices.
 * 2. Prevents duplicates and retains offline step completion progress and custom routines.
 * 3. Reconciles empty collections cleanly.
 */
export function reconcileRoutines(
  localRoutines: Routine[] = [],
  remoteRoutines: Routine[] = [],
  deletedIds?: Set<string> | string[]
): Routine[] {
  const tombstoneSet = deletedIds
    ? (deletedIds instanceof Set ? deletedIds : new Set(deletedIds))
    : getDeletedRoutineIds();

  // If remote routines is an explicit empty array []
  if (Array.isArray(remoteRoutines) && remoteRoutines.length === 0) {
    return (localRoutines || []).filter((r) => r && r.id && !tombstoneSet.has(r.id) && r.isCustom);
  }

  if (!Array.isArray(localRoutines) || localRoutines.length === 0) {
    return (remoteRoutines || []).filter((r) => r && r.id && !tombstoneSet.has(r.id));
  }

  const routineMap = new Map<string, Routine>();

  // 1. Add remote routines (skipping tombstoned/deleted)
  for (const r of remoteRoutines) {
    if (r && r.id && !tombstoneSet.has(r.id)) {
      routineMap.set(r.id, { ...r });
    }
  }

  // 2. Merge local routines
  for (const l of localRoutines) {
    if (!l || !l.id || tombstoneSet.has(l.id)) continue;

    if (routineMap.has(l.id)) {
      const existing = routineMap.get(l.id)!;
      const remoteIsNewer = (existing.updatedAt || 0) > (l.updatedAt || 0);
      const base = remoteIsNewer ? l : existing;
      const overlay = remoteIsNewer ? existing : l;

      // Reconcile steps: preserve step completion if completed locally, incorporate remote steps & offline additions
      const existingStepIds = new Set((existing.steps || []).map((s) => s.id || s.title));
      const stepMap = new Map((l.steps || []).map((s) => [s.id || s.title, s]));
      const mergedSteps = (existing.steps || []).map((step) => {
        const localStep = stepMap.get(step.id || step.title);
        return localStep ? { ...step, ...localStep, completed: (localStep.completed || step.completed) ?? false } : step;
      });

      for (const localStep of (l.steps || [])) {
        if (!existingStepIds.has(localStep.id || localStep.title)) {
          mergedSteps.push(localStep);
        }
      }

      routineMap.set(l.id, {
        ...base,
        ...overlay,
        steps: mergedSteps.length > 0 ? mergedSteps : (overlay.steps || base.steps),
        updatedAt: Math.max(existing.updatedAt || 0, l.updatedAt || 0) || Date.now(),
      });
    } else if (l.isCustom) {
      // Local custom routine created offline
      routineMap.set(l.id, { ...l });
    }
  }

  return Array.from(routineMap.values());
}

