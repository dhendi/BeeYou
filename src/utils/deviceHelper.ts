/**
 * Device detection utility for adaptive UI and platform-specific capabilities.
 * Distinguishes between Phones and Tablets across iOS and Android.
 */

export function isTabletDevice(): boolean {
  if (typeof window === 'undefined') return false;

  // 1. Viewport width safeguard: screens under 768px wide are strictly phones
  if (window.innerWidth < 768) {
    return false;
  }

  const ua = navigator.userAgent || '';

  // 2. Apple iPad / iPadOS detection
  // Modern iPadOS Safari reports navigator.platform as 'MacIntel' with touch points > 1
  const isIpad = /iPad/.test(ua) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
  if (isIpad) return true;

  // 3. Android Tablet detection
  // Official Android Chrome standard: Android without "Mobile" token is an Android Tablet
  const isAndroidTablet = /Android/.test(ua) && !/Mobile/.test(ua);
  if (isAndroidTablet) return true;

  // 4. Viewport dimension heuristics for tablet devices
  const minDim = Math.min(window.innerWidth, window.innerHeight);
  const maxDim = Math.max(window.innerWidth, window.innerHeight);

  if (minDim >= 600 && maxDim >= 900) {
    return true;
  }

  // 5. Large desktop screens previewing the app can view tablet mode (>= 1024px)
  return window.innerWidth >= 1024;
}

/**
 * Returns true if the device is a mobile phone (iOS iPhone or Android Phone).
 */
export function isPhoneDevice(): boolean {
  return !isTabletDevice();
}
