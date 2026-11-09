import { Haptics, ImpactStyle, NotificationType } from '@capacitor/haptics';

export type HapticFeedbackType = 
  | 'light'       // Gentle tap (AAC tile tap, sound toggle, subtle UI click)
  | 'medium'      // Distinct click (modals, sub-tabs)
  | 'selection'   // Slider scrub, volume tick, picker step
  | 'success'     // Routine complete, star reward, milestone celebration
  | 'warning'     // Alert notification, timer alert
  | 'error';      // Validation error

export type HapticIntensity = 'off' | 'gentle' | 'crisp' | 'strong';

let cachedHapticsEnabled: boolean | null = null;
let cachedHapticIntensity: HapticIntensity | null = null;

/**
 * Update the in-memory cache of the user's haptics preference.
 */
export function setHapticsEnabled(enabled: boolean): void {
  cachedHapticsEnabled = enabled;
}

/**
 * Checks whether sensory haptics are enabled.
 * Defaults strictly to FALSE per user preference.
 */
export function isHapticsEnabled(): boolean {
  if (cachedHapticsEnabled !== null) {
    return cachedHapticsEnabled;
  }
  if (typeof window === 'undefined') return false;
  try {
    const raw = localStorage.getItem('beeyou_state');
    if (raw) {
      const parsed = JSON.parse(raw);
      if (typeof parsed?.settings?.hapticsEnabled === 'boolean') {
        cachedHapticsEnabled = parsed.settings.hapticsEnabled;
        return parsed.settings.hapticsEnabled;
      }
    }
  } catch (e) {}
  return false;
}

/**
 * Retrieve current haptic intensity setting (Off, Gentle, Crisp, Strong).
 */
export function getHapticIntensity(): HapticIntensity {
  if (cachedHapticIntensity !== null) {
    return cachedHapticIntensity;
  }
  if (typeof window === 'undefined') return 'crisp';
  try {
    const saved = localStorage.getItem('beeyou_haptic_strength') as HapticIntensity | null;
    if (saved && ['off', 'gentle', 'crisp', 'strong'].includes(saved)) {
      cachedHapticIntensity = saved;
      return saved;
    }
  } catch {}
  return 'crisp';
}

/**
 * Save new haptic intensity and notify listening components.
 */
export function setHapticIntensity(level: HapticIntensity): void {
  cachedHapticIntensity = level;
  try {
    if (typeof window !== 'undefined') {
      localStorage.setItem('beeyou_haptic_strength', level);
      window.dispatchEvent(new CustomEvent('beeyou_haptic_intensity_changed', { detail: { intensity: level } }));
    }
  } catch {}
}

/**
 * Calculate duration multiplier for vibration intensity.
 */
export function getHapticMultiplier(intensity?: HapticIntensity): number {
  const level = intensity || getHapticIntensity();
  switch (level) {
    case 'off':
      return 0;
    case 'gentle':
      return 0.5;
    case 'strong':
      return 1.6;
    case 'crisp':
    default:
      return 1.0;
  }
}

/**
 * Trigger sensory tactile haptic feedback.
 * If haptics are disabled and `force` is not set, this is a zero-latency no-op.
 */
export async function triggerHaptic(
  type: HapticFeedbackType | number = 'light',
  force = false
): Promise<void> {
  const intensity = getHapticIntensity();
  if (intensity === 'off' && !force) return;
  const mult = getHapticMultiplier(intensity);
  if (mult === 0 && !force) return;

  const enabled = force || isHapticsEnabled();
  if (!enabled) return;

  const resolvedType: HapticFeedbackType = 
    typeof type === 'number'
      ? (type >= 40 ? 'warning' : type >= 25 ? 'medium' : 'light')
      : type;

  // 1. Primary: Native Capacitor Haptics (iOS Taptic Engine & Android Vibration Motor)
  try {
    // Gentle mode down-steps heavier feedback styles for sensory sensitivity
    if (intensity === 'gentle') {
      if (resolvedType === 'medium') {
        await Haptics.impact({ style: ImpactStyle.Light });
        return;
      }
    } else if (intensity === 'strong') {
      if (resolvedType === 'light') {
        await Haptics.impact({ style: ImpactStyle.Medium });
        return;
      }
      if (resolvedType === 'medium') {
        await Haptics.impact({ style: ImpactStyle.Heavy });
        return;
      }
    }

    switch (resolvedType) {
      case 'selection':
        await Haptics.selectionChanged();
        return;
      case 'medium':
        await Haptics.impact({ style: ImpactStyle.Medium });
        return;
      case 'success':
        await Haptics.notification({ type: NotificationType.Success });
        return;
      case 'warning':
        await Haptics.notification({ type: NotificationType.Warning });
        return;
      case 'error':
        await Haptics.notification({ type: NotificationType.Error });
        return;
      case 'light':
      default:
        await Haptics.impact({ style: ImpactStyle.Light });
        return;
    }
  } catch {
    // Native plugin unavailable (e.g. running in standard browser/PWA)
  }

  // 2. Fallback: Browser Web Vibration API (Android Chrome & compatible mobile browsers)
  try {
    if (typeof navigator !== 'undefined' && 'vibrate' in navigator && typeof navigator.vibrate === 'function') {
      const scale = (val: number) => Math.max(5, Math.round(val * mult));
      if (typeof type === 'number') {
        navigator.vibrate(scale(type));
        return;
      }
      switch (resolvedType) {
        case 'selection':
          navigator.vibrate(scale(10));
          break;
        case 'medium':
          navigator.vibrate(scale(25));
          break;
        case 'success':
          navigator.vibrate([scale(25), scale(40), scale(35)]);
          break;
        case 'warning':
          navigator.vibrate([scale(35), scale(40), scale(35)]);
          break;
        case 'error':
          navigator.vibrate([scale(40), scale(50), scale(40), scale(50), scale(40)]);
          break;
        case 'light':
        default:
          navigator.vibrate(scale(15));
          break;
      }
    }
  } catch {
    // Silent fail if vibration is blocked or unsupported
  }
}
