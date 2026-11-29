import { Capacitor } from '@capacitor/core';
import { Purchases } from '@revenuecat/purchases-capacitor';
import { BillingCycle } from '../types';

// Declared locally to avoid a circular import with nativePurchaseBridge.
// These must stay identical to the store product identifiers.
const BEE_PRODUCT_MONTHLY = 'app.beeyou.subscription.monthly';
const BEE_PRODUCT_ANNUAL = 'app.beeyou.subscription.annual';

/**
 * RevenueCat integration boundary.
 *
 * RevenueCat is only ever used to *perform* purchases and to read offerings.
 * It is never the authority for premium access: the Worker signs a
 * `by_ent_v1.*` entitlement after checking RevenueCat server-side, and the
 * client keeps trusting only that signed record.
 *
 * Every function degrades to "unavailable" when the SDK keys are absent, so a
 * build without RevenueCat configuration behaves exactly like a web build:
 * purchases are refused with an honest message instead of fabricating success.
 */

export const REVENUECAT_ENTITLEMENT_ID = 'beeyou_pro';

let configuredFor: string | null = null;

function readApiKey(): string | null {
  try {
    const env = (import.meta as any)?.env || {};
    const platform = Capacitor.getPlatform();
    const platformKey = platform === 'ios'
      ? env.VITE_REVENUECAT_IOS_KEY
      : platform === 'android'
        ? env.VITE_REVENUECAT_ANDROID_KEY
        : null;
    if (typeof platformKey === 'string' && platformKey.trim()) return platformKey.trim();

    // RevenueCat Test Store key (test_...). Works on a device/simulator without
    // App Store Connect or Play Console products.
    //
    // Deliberately NOT gated on `import.meta.env.DEV`: Capacitor debug builds
    // ship a production JS bundle, so DEV is false even in a debug APK. Gating
    // on it would disable Test Store purchases on device.
    //
    // Safety comes from two places instead: the RevenueCat SDK refuses to run a
    // Test Store key in a release-compiled binary, and `npm run check:revenuecat`
    // flags a test key as not-for-release.
    const testKey = env.VITE_REVENUECAT_TEST_KEY;
    if (typeof testKey === 'string' && testKey.trim().startsWith('test_')) return testKey.trim();
    return null;
  } catch {
    return null;
  }
}

export function isNativeStorePlatform(): boolean {
  const platform = Capacitor.getPlatform();
  return platform === 'ios' || platform === 'android';
}

export function isRevenueCatAvailable(): boolean {
  return isNativeStorePlatform() && Boolean(readApiKey());
}

/**
 * Configures the SDK for a Firebase UID. Safe to call repeatedly; re-identifies
 * only when the user actually changes.
 */
export async function configureRevenueCat(appUserId: string): Promise<boolean> {
  const apiKey = readApiKey();
  if (!apiKey || !appUserId) return false;
  try {
    if (configuredFor === null) {
      await Purchases.configure({ apiKey, appUserID: appUserId });
    } else if (configuredFor !== appUserId) {
      await Purchases.logIn({ appUserID: appUserId });
    }
    configuredFor = appUserId;
    return true;
  } catch (err) {
    console.warn('[RevenueCat] configure failed:', err);
    return false;
  }
}

export async function signOutRevenueCat(): Promise<void> {
  if (configuredFor === null) return;
  try {
    await Purchases.logOut();
  } catch {
    // Ignore: logging out an anonymous customer is not an error worth surfacing.
  }
  configuredFor = null;
}

export interface RevenueCatPrices {
  monthly?: string;
  annual?: string;
  lifetime?: string;
}

const PRODUCT_CANDIDATES: Record<BillingCycle, string[]> = {
  monthly: [BEE_PRODUCT_MONTHLY, 'monthly', 'app.beeyou.subscription.monthly'],
  yearly: [BEE_PRODUCT_ANNUAL, 'yearly', 'annual', 'app.beeyou.subscription.annual'],
  lifetime: ['app.beeyou.subscription.lifetime', 'lifetime'],
};

const PACKAGE_TYPES: Record<BillingCycle, string[]> = {
  monthly: ['MONTHLY', '$rc_monthly'],
  yearly: ['ANNUAL', '$rc_annual'],
  lifetime: ['LIFETIME', '$rc_lifetime'],
};

/**
 * Resolves the store package for a billing cycle.
 * Tolerant by design: matches the real store product IDs, the RevenueCat Test
 * Store identifiers (`monthly`/`yearly`/`lifetime`), then package type.
 */
function pickPackage(offering: any, cycle: BillingCycle): any | null {
  const packages = offering?.availablePackages;
  if (!packages?.length) return null;

  const candidates = PRODUCT_CANDIDATES[cycle] || [];
  const byProduct = packages.find((p: any) =>
    candidates.includes(String(p?.product?.identifier || '').toLowerCase())
  );
  if (byProduct) return byProduct;

  const types = PACKAGE_TYPES[cycle] || [];
  const byType = packages.find((p: any) =>
    types.includes(String(p?.packageType || '')) || types.includes(String(p?.identifier || ''))
  );
  if (byType) return byType;

  // Last resort: identifier substring (handles custom Test Store package names).
  const keyword = cycle === 'yearly' ? 'annual' : cycle;
  return packages.find((p: any) => {
    const id = String(p?.identifier || '').toLowerCase();
    return id.includes(keyword) || id.includes(cycle);
  }) || null;
}

/** Localized store prices for the paywall. Returns null when unavailable. */
export async function getRevenueCatPrices(): Promise<RevenueCatPrices | null> {
  if (!isRevenueCatAvailable()) return null;
  try {
    const offerings = await Purchases.getOfferings();
    const current = (offerings as any)?.current;
    if (!current) return null;
    const monthly = pickPackage(current, 'monthly')?.product?.priceString;
    const annual = pickPackage(current, 'yearly')?.product?.priceString;
    const lifetime = pickPackage(current, 'lifetime')?.product?.priceString;
    return { monthly, annual, lifetime };
  } catch (err) {
    console.warn('[RevenueCat] getOfferings failed:', err);
    return null;
  }
}

export interface RevenueCatPurchaseResult {
  success: boolean;
  transactionId?: string;
  productId?: string;
  error?: string;
  errorCode?: string;
}

export async function purchaseWithRevenueCat(cycle: BillingCycle): Promise<RevenueCatPurchaseResult> {
  if (!isRevenueCatAvailable()) {
    return {
      success: false,
      error: 'Purchases are not available on this platform. Please use the BeeYou iOS or Android app.',
      errorCode: 'STORE_UNAVAILABLE',
    };
  }
  try {
    const offerings = await Purchases.getOfferings();
    const current = (offerings as any)?.current;
    const pkg = current ? pickPackage(current, cycle) : null;
    if (!pkg) {
      return {
        success: false,
        error: 'This subscription is not available right now. Please try again later.',
        errorCode: 'STORE_UNAVAILABLE',
      };
    }

    const result: any = await Purchases.purchaseStoreProduct({ product: pkg.product });
    const transaction = result?.transaction;
    return {
      success: true,
      transactionId: transaction?.transactionIdentifier || transaction?.transactionId,
      productId: pkg.product?.identifier,
    };
  } catch (err: any) {
    const cancelled = err?.userCancelled === true || /cancel/i.test(String(err?.code || err?.message || ''));
    return {
      success: false,
      error: cancelled
        ? 'Purchase was cancelled. No charges were made.'
        : (err?.message || 'The purchase could not be completed.'),
      errorCode: cancelled ? 'USER_CANCELLED' : 'UNKNOWN',
    };
  }
}

export async function restoreWithRevenueCat(): Promise<{ success: boolean; restored: boolean; message: string }> {
  if (!isRevenueCatAvailable()) {
    return { success: false, restored: false, message: 'Purchases can only be restored in the BeeYou iOS or Android app.' };
  }
  try {
    const result: any = await Purchases.restorePurchases();
    const info = result?.customerInfo || result;
    const active = Boolean(info?.entitlements?.active?.[REVENUECAT_ENTITLEMENT_ID]);
    return {
      success: true,
      restored: active,
      message: active ? 'Your subscription has been restored.' : 'No previous purchases were found for this store account.',
    };
  } catch (err: any) {
    return { success: false, restored: false, message: err?.message || 'Restore failed. Please try again.' };
  }
}

/** Read-only check used for diagnostics; never used to grant access. */
export async function hasActiveRevenueCatEntitlement(): Promise<boolean> {
  if (!isRevenueCatAvailable()) return false;
  try {
    const info: any = await Purchases.getCustomerInfo();
    return Boolean(info?.customerInfo?.entitlements?.active?.[REVENUECAT_ENTITLEMENT_ID]
      ?? info?.entitlements?.active?.[REVENUECAT_ENTITLEMENT_ID]);
  } catch {
    return false;
  }
}
