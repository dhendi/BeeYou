/**
 * Central Profile Attribution Resolver
 *
 * Ensures truthful child profile attribution across:
 * - Caregiver alerts and responses
 * - Cloud synchronization
 * - Support hub messages
 * - Daily recollections, routine completion history, and sensory spoon entries
 *
 * Eliminates fabricated 'default' IDs and aligns on canonical storage keys:
 * - beeyou_active_profile_id_v1
 * - beeyou_saved_profiles_v1
 */

export const CANONICAL_ACTIVE_PROFILE_KEY = 'beeyou_active_profile_id_v1';
export const CANONICAL_SAVED_PROFILES_KEY = 'beeyou_saved_profiles_v1';

/**
 * Resolves the authenticated active child profile ID.
 * Returns null or undefined if no reliable ID is known; NEVER returns "default".
 */
export function resolveActiveProfileId(explicitId?: string | null): string | null {
  if (explicitId && typeof explicitId === 'string') {
    const trimmed = explicitId.trim();
    if (trimmed && trimmed !== 'default') {
      return trimmed;
    }
  }

  if (typeof localStorage !== 'undefined') {
    try {
      const storedActiveId = localStorage.getItem(CANONICAL_ACTIVE_PROFILE_KEY);
      if (storedActiveId && typeof storedActiveId === 'string') {
        const trimmed = storedActiveId.trim();
        if (trimmed && trimmed !== 'default') {
          // Validate against saved profiles if available
          const rawSaved = localStorage.getItem(CANONICAL_SAVED_PROFILES_KEY);
          if (rawSaved) {
            const parsed = JSON.parse(rawSaved);
            if (Array.isArray(parsed) && parsed.length > 0) {
              const matched = parsed.find((p: any) => p && p.id === trimmed);
              if (matched) return matched.id;
              // If single profile exists, return its ID
              if (parsed.length === 1 && parsed[0]?.id) {
                return parsed[0].id;
              }
            }
          }
          return trimmed;
        }
      }

      // If active key is absent, check if there is exactly one saved profile
      const rawSaved = localStorage.getItem(CANONICAL_SAVED_PROFILES_KEY);
      if (rawSaved) {
        const parsed = JSON.parse(rawSaved);
        if (Array.isArray(parsed) && parsed.length === 1 && parsed[0]?.id) {
          return parsed[0].id;
        }
      }
    } catch {}
  }

  // Strictly return null for unknown attribution; NEVER fabricate "default"
  return null;
}
