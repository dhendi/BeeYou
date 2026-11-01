/**
 * Caregiver & Therapist Daily Activity Log Service
 *
 * Records real-time child mood check-ins, routine completions, and sensory states
 * directly into the daily file accessible by caregivers and therapists.
 *
 * Output format: "[ChildName] is [mood] at [time]" (e.g. "Alex is happy at 10:15 AM").
 */

export interface CaregiverMoodCheckin {
  id: string;
  timestamp: number;
  date: string; // YYYY-MM-DD
  time: string; // e.g. "10:15 AM"
  childName: string;
  mood: string; // e.g. "happy", "calm", "anxious", "tired"
  formattedText: string; // e.g. "Alex is happy at 10:15 AM"
}

export const CAREGIVER_ACTIVITY_LOG_KEY = 'beeyou_caregiver_activity_log';

export function getChildName(): string {
  if (typeof window === 'undefined') return 'Alex';
  try {
    const raw = localStorage.getItem('beeyou_child_profile');
    if (raw) {
      const parsed = JSON.parse(raw);
      if (parsed?.name?.trim()) {
        return parsed.name.trim();
      }
    }
  } catch {}
  return 'Alex';
}

export function getCaregiverMoodCheckins(filterDate?: string): CaregiverMoodCheckin[] {
  if (typeof window === 'undefined') return [];
  try {
    const raw = localStorage.getItem(CAREGIVER_ACTIVITY_LOG_KEY);
    if (!raw) return [];
    const entries: CaregiverMoodCheckin[] = JSON.parse(raw);
    if (!Array.isArray(entries)) return [];
    if (filterDate) {
      return entries.filter((e) => e.date === filterDate);
    }
    return entries;
  } catch (err) {
    console.warn('Failed to load caregiver mood checkins:', err);
    return [];
  }
}

export function logCaregiverMoodCheckin(
  mood: string,
  childNameOverride?: string
): CaregiverMoodCheckin {
  const now = new Date();
  const date = now.toISOString().split('T')[0];
  const time = now.toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' });
  const childName = childNameOverride || getChildName();

  const cleanMood = mood.trim().toLowerCase();
  const formattedText = `${childName} is ${cleanMood} at ${time}`;

  const entry: CaregiverMoodCheckin = {
    id: `mood-log-${Date.now()}-${Math.random().toString(36).substring(2, 6)}`,
    timestamp: now.getTime(),
    date,
    time,
    childName,
    mood: cleanMood,
    formattedText,
  };

  if (typeof window !== 'undefined') {
    try {
      const existing = getCaregiverMoodCheckins();
      const updated = [entry, ...existing].slice(0, 100);
      localStorage.setItem(CAREGIVER_ACTIVITY_LOG_KEY, JSON.stringify(updated));

      // Dispatch event for reactive UI updates across open tabs and parent portals
      window.dispatchEvent(
        new CustomEvent('beeyou_caregiver_log_updated', {
          detail: entry,
        })
      );
    } catch (err) {
      console.error('Failed to save caregiver mood check-in:', err);
    }
  }

  return entry;
}

export function clearCaregiverMoodCheckins(): void {
  if (typeof window === 'undefined') return;
  try {
    localStorage.removeItem(CAREGIVER_ACTIVITY_LOG_KEY);
    window.dispatchEvent(new CustomEvent('beeyou_caregiver_log_updated'));
  } catch {}
}
