/**
 * Tactile Wrist Haptics & Feedback Engine for Smartwatches
 * Provides rich vibration patterns and auditory feedback optimized for wrist wearables.
 */

import { Haptics, ImpactStyle, NotificationType } from '@capacitor/haptics';
import { playChime } from './audio/chimes';

export type WatchFeedbackType =
  | 'aac_tap'
  | 'routine_done'
  | 'timer_tick'
  | 'grace_tick'
  | 'partner_flip'
  | 'breathe_inhale'
  | 'breathe_hold'
  | 'breathe_exhale'
  | 'sos_trigger'
  | 'mode_switch';

/**
 * Trigger wrist-optimized haptic feedback with auditory cues.
 */
export async function triggerWatchFeedback(type: WatchFeedbackType): Promise<void> {
  const hasVibrate = typeof navigator !== 'undefined' && 'vibrate' in navigator;

  try {
    switch (type) {
      case 'aac_tap':
        // Strong, crisp tap confirming communication button was pressed
        try {
          await Haptics.impact({ style: ImpactStyle.Heavy });
        } catch {
          if (hasVibrate) navigator.vibrate([45]);
        }
        break;

      case 'routine_done':
        // Double success celebration pulse
        try {
          await Haptics.notification({ type: NotificationType.Success });
        } catch {
          if (hasVibrate) navigator.vibrate([70, 50, 120]);
        }
        playChime('star').catch(() => {});
        break;

      case 'timer_tick':
        // Subtle countdown tick
        try {
          await Haptics.impact({ style: ImpactStyle.Light });
        } catch {
          if (hasVibrate) navigator.vibrate([15]);
        }
        break;

      case 'grace_tick':
        // Gentle reassuring +1 min grace pulse
        try {
          await Haptics.impact({ style: ImpactStyle.Medium });
        } catch {
          if (hasVibrate) navigator.vibrate([40, 30, 40]);
        }
        playChime('tap').catch(() => {});
        break;

      case 'partner_flip':
        // Distinct rotation click
        try {
          await Haptics.selectionChanged();
        } catch {
          if (hasVibrate) navigator.vibrate([30]);
        }
        break;

      case 'breathe_inhale':
        // Swelling, rising tactile wave
        if (hasVibrate) {
          navigator.vibrate([30, 40, 60, 40, 90]);
        } else {
          try {
            await Haptics.impact({ style: ImpactStyle.Medium });
          } catch {}
        }
        break;

      case 'breathe_hold':
        // Brief steady tactile pause cue
        if (hasVibrate) {
          navigator.vibrate([20]);
        }
        break;

      case 'breathe_exhale':
        // Gentle descending release wave
        if (hasVibrate) {
          navigator.vibrate([80, 50, 40, 60, 20]);
        } else {
          try {
            await Haptics.impact({ style: ImpactStyle.Light });
          } catch {}
        }
        break;

      case 'sos_trigger':
        // Strong urgent double warning pulse
        try {
          await Haptics.notification({ type: NotificationType.Warning });
        } catch {
          if (hasVibrate) navigator.vibrate([100, 60, 150]);
        }
        playChime('alert').catch(() => {});
        break;

      case 'mode_switch':
        try {
          await Haptics.selectionChanged();
        } catch {
          if (hasVibrate) navigator.vibrate([25]);
        }
        break;
    }
  } catch (err) {
    console.debug('[WatchHaptics] Feedback no-op:', err);
  }
}
