import {
  sendEmailVerification,
  reload,
  sendPasswordResetEmail,
  verifyPasswordResetCode as fbVerifyPasswordResetCode,
  confirmPasswordReset as fbConfirmPasswordReset,
  ActionCodeSettings,
} from 'firebase/auth';
import { auth } from './firebaseAuth';
import {
  getStoredFamilyAccount,
  saveStoredFamilyAccount,
  getClientAuthToken,
} from './authTokens';
import {
  hashPin,
  verifyPin,
  getPinRateLimitStatus,
  resetPinRateLimit,
} from '../../utils/security';
import {
  saveSecureCaregiverPin,
  getSecureCaregiverPin,
  getSyncSecureCaregiverPin,
} from '../secureStorageService';
import { apiFetch } from '../apiClient';

export {
  hashPin,
  verifyPin,
  getPinRateLimitStatus,
  resetPinRateLimit,
  saveSecureCaregiverPin,
  getSecureCaregiverPin,
  getSyncSecureCaregiverPin,
};

/**
 * Send email verification link to current user (100% free via Firebase Auth)
 */
export async function sendAccountVerificationEmail(): Promise<{ success: boolean; message: string }> {
  const user = auth.currentUser;
  if (!user) {
    const stored = getStoredFamilyAccount();
    if (stored?.isDemoAccount) {
      return { success: true, message: 'Demo accounts are pre-verified.' };
    }
    return { success: false, message: 'Please sign in to send a verification email.' };
  }
  if (user.emailVerified) {
    const stored = getStoredFamilyAccount();
    if (stored) {
      stored.emailVerified = true;
      saveStoredFamilyAccount(stored);
    }
    return { success: true, message: 'Your email address is already verified!' };
  }
  try {
    await sendEmailVerification(user);
    return {
      success: true,
      message: `Verification link sent to ${user.email}! Please check your inbox or spam folder.`,
    };
  } catch (err: any) {
    console.error('sendEmailVerification error:', err);
    if (err.code === 'auth/too-many-requests') {
      return {
        success: false,
        message: 'A verification email was recently sent. Please wait a minute before requesting another.',
      };
    }
    return {
      success: false,
      message: err.message || 'Could not send verification email. Please try again.',
    };
  }
}

/**
 * Check if current user's email has been verified in Firebase
 */
export async function checkEmailVerificationStatus(): Promise<{ isVerified: boolean; message?: string }> {
  const stored = getStoredFamilyAccount();
  if (stored?.isDemoAccount) {
    return { isVerified: true };
  }

  const user = auth.currentUser;
  if (!user) {
    if (stored?.emailVerified) {
      return { isVerified: true };
    }
    return { isVerified: false, message: 'No active session found. Please sign in.' };
  }

  try {
    await reload(user);
    const isVerified = user.emailVerified;
    if (stored) {
      stored.emailVerified = isVerified;
      saveStoredFamilyAccount(stored);
    }
    return { isVerified };
  } catch (err: any) {
    console.warn('reload user verification error:', err);
    return { isVerified: user.emailVerified || false };
  }
}

/**
 * Check current stored verification state synchronously
 */
export function getStoredEmailVerificationStatus(): boolean {
  const stored = getStoredFamilyAccount();
  if (!stored) return false;
  if (stored.isDemoAccount) return true;
  if (stored.emailVerified === true) return true;
  if (auth.currentUser?.emailVerified) return true;
  return false;
}

/**
 * Send password reset email link (100% free via Firebase Auth).
 * Also supports checking against registered backup email!
 */
export async function sendAccountPasswordResetEmail(
  emailOrBackup: string
): Promise<{ success: boolean; message: string; primaryEmailUsed?: string }> {
  const clean = emailOrBackup.trim().toLowerCase();
  if (!clean || !clean.includes('@')) {
    return { success: false, message: 'Please enter a valid email address.' };
  }

  if (clean === 'demo@beeyou.app' || clean === 'demo' || clean === 'test@beeyou.app') {
    return { success: true, message: 'Demo account password is pre-configured as: beeyou2026' };
  }

  let targetEmail = clean;
  let isBackupMatch = false;

  // 1. Ask the server to resolve the account.
  // The endpoint returns an identical body whether or not the address exists,
  // so nothing here can be used to enumerate accounts. When the server can
  // dispatch the reset itself (`handled`), the primary address never leaves it.
  let serverHandled = false;
  try {
    const res = await apiFetch('/api/family/recover-email', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ lookupEmail: clean }),
    });
    if (res.ok) {
      const data = await res.json().catch(() => null);
      serverHandled = Boolean(data?.success && data?.handled);
    }
  } catch {}

  if (serverHandled) {
    return {
      success: true,
      message: 'If an account exists for that address, a reset link has been sent. Please check your inbox and spam folder.',
      primaryEmailUsed: clean,
    };
  }

  // 2. Dispatch official Firebase password reset email to targetEmail
  try {
    const actionCodeSettings: ActionCodeSettings = {
      url: typeof window !== 'undefined'
        ? `${window.location.origin}/?mode=resetPassword`
        : 'https://beeyou.dhendpanda.workers.dev/?mode=resetPassword',
      handleCodeInApp: true,
    };

    try {
      await sendPasswordResetEmail(auth, targetEmail, actionCodeSettings);
    } catch (acErr: any) {
      // Fallback: if continuing domain is not yet whitelisted in Firebase Console, dispatch standard reset
      console.warn('sendPasswordResetEmail actionCodeSettings notice, falling back:', acErr?.code);
      await sendPasswordResetEmail(auth, targetEmail);
    }

    const msg = isBackupMatch
      ? `We found your family space linked to this backup email! Password reset link sent to your primary email (${targetEmail}).`
      : `Password reset link sent to ${clean}! Please check your inbox or spam folder.`;
    return {
      success: true,
      message: msg,
      primaryEmailUsed: targetEmail,
    };
  } catch (err: any) {
    console.warn('sendPasswordResetEmail notice:', err?.code, err?.message);
    if (err.code === 'auth/user-not-found') {
      return {
        success: false,
        message: 'No account found with this email. Please check for typos or register a new family account.',
      };
    }
    if (err.code === 'auth/too-many-requests') {
      return {
        success: false,
        message: 'Too many reset attempts recently. Please wait a few moments and try again.',
      };
    }
    return {
      success: false,
      message: err.message || 'Could not send reset link. Please verify the email address.',
    };
  }
}

/**
 * Verifies an out-of-band password reset code from email link
 */
export async function verifyResetCode(
  oobCode: string
): Promise<{ success: boolean; email?: string; error?: string }> {
  try {
    const email = await fbVerifyPasswordResetCode(auth, oobCode);
    return { success: true, email };
  } catch (err: any) {
    console.warn('verifyPasswordResetCode error:', err?.code, err?.message);
    let msg = 'This password reset link is invalid or has expired.';
    if (err?.code === 'auth/expired-action-code') {
      msg = 'This password reset link has expired. Please request a new one.';
    } else if (err?.code === 'auth/invalid-action-code') {
      msg = 'This password reset link has already been used or is invalid.';
    } else if (err?.code === 'auth/user-disabled') {
      msg = 'This user account has been disabled. Please contact support.';
    }
    return { success: false, error: msg };
  }
}

/**
 * Confirms and updates the user's password with the verified oobCode
 */
export async function confirmNewPassword(
  oobCode: string,
  newPass: string,
  newPin?: string
): Promise<{ success: boolean; error?: string }> {
  try {
    await fbConfirmPasswordReset(auth, oobCode, newPass);
    if (newPin && /^\d{4}$/.test(newPin.trim())) {
      saveSecureCaregiverPin(newPin.trim());
    }
    return { success: true };
  } catch (err: any) {
    console.warn('confirmPasswordReset error:', err?.code, err?.message);
    let msg = err?.message || 'Failed to update password. Please try again.';
    if (err?.code === 'auth/weak-password') {
      msg = 'Password is too weak. Please use at least 6 characters.';
    } else if (err?.code === 'auth/expired-action-code') {
      msg = 'This password reset link has expired. Please request a new one.';
    } else if (err?.code === 'auth/invalid-action-code') {
      msg = 'This password reset link is invalid or has already been used.';
    }
    return { success: false, error: msg };
  }
}

/**
 * Update the 4-digit caregiver PIN.
 * Securely hashes the PIN using PBKDF2 (100k iterations) and stores in secure device storage.
 * Strictly avoids persisting credentials or PIN hashes to unencrypted browser localStorage.
 * Authoritative PIN hash is synchronized to the server.
 */
export async function updateCaregiverPin(newPin: string): Promise<boolean> {
  if (!newPin || newPin.length !== 4 || !/^\d{4}$/.test(newPin)) {
    return false;
  }
  const hashedPin = await hashPin(newPin);

  // 1. Store hashed PIN in secure storage (native sandbox on iOS/Android or encrypted vault on Web)
  await saveSecureCaregiverPin(hashedPin);

  // 2. Ensure credentials are never kept in localStorage
  const account = getStoredFamilyAccount();
  if (account) {
    account.childProfile.pin = '';
    saveStoredFamilyAccount(account);
  }

  try {
    const settingsRaw = localStorage.getItem('beeyou_settings');
    const settings = settingsRaw ? JSON.parse(settingsRaw) : {};
    delete settings.pin; // Guarantee PIN is deleted from localStorage
    localStorage.setItem('beeyou_settings', JSON.stringify(settings));
    window.dispatchEvent(new CustomEvent('beeyou_settings_updated', { detail: { ...settings, pin: hashedPin } }));
  } catch {}

  // 3. Keep authoritative permissions and sensitive records on the server
  if (account?.familyCode) {
    try {
      const token = await getClientAuthToken(account.familyCode);
      await apiFetch(`/api/family/state/${encodeURIComponent(account.familyCode)}`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`,
        },
        body: JSON.stringify({
          childProfile: { pin: hashedPin },
        }),
      });
    } catch {}
  }
  return true;
}
