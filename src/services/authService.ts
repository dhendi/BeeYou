/**
 * Authentication & Family Account Service
 * Modularized facade delegating to dedicated sub-modules in ./auth/
 *
 * Provides DEMO_FAMILY_ACCOUNT with pre-configured demo credentials (demo@beeyou.app),
 * local and cloud wipeDeviceStorage, and GDPR/Apple-compliant deleteFamilyAccount.
 */

export * from './auth';

export {
  DEMO_FAMILY_ACCOUNT,
  wipeDeviceStorage,
  deleteFamilyAccount,
  deleteFamilyAccountPermanently,
} from './auth';
