/**
 * Device detection utility for adaptive UI and platform-specific capabilities.
 * Distinguishes between Phones and Tablets across iOS and Android.
 */

export function isTabletDevice(): boolean {
  if (typeof window === 'undefined') return false;

  const ua = navigator.userAgent || '';

  // 1. Apple iPad / iPadOS detection
  // Modern iPadOS Safari reports navigator.platform as 'MacIntel' with touch points > 1
  const isIpad = /iPad/.test(ua) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
  if (isIpad) return true;

  // 2. Android Tablet detection
  // Official Android Chrome standard: Android without "Mobile" token is an Android Tablet
  const isAndroidTablet = /Android/.test(ua) && !/Mobile/.test(ua);
  if (isAndroidTablet) return true;

  // 3. Viewport dimension heuristics
  // Standard phones: shortest dimension < 600px (e.g. 360-430px wide).
  // Standard tablets: shortest dimension >= 600px (e.g. iPad mini 744px, Galaxy Tab 800px).
  const minDim = Math.min(window.innerWidth, window.innerHeight);
  const maxDim = Math.max(window.innerWidth, window.innerHeight);

  if (minDim >= 600 && maxDim >= 900) {
    return true;
  }

  // 4. Large desktop screens previewing the app can view tablet mode (>= 1024px)
  return window.innerWidth >= 1024;
}

/**
 * Returns true if the device is a mobile phone (iOS iPhone or Android Phone).
 */
export function isPhoneDevice(): boolean {
  return !isTabletDevice();
}
