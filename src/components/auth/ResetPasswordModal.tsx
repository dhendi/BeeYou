import React, { useState, useEffect } from 'react';
import { 
  Lock, 
  Eye, 
  EyeOff, 
  Check, 
  AlertCircle, 
  RefreshCw, 
  ShieldCheck, 
  KeyRound, 
  X,
  ArrowRight
} from 'lucide-react';
import { BeeMascot } from '../BeeYouLogo';
import { playChime } from '../../utils/audio';
import { triggerHaptic } from '../../services/haptics';
import { t } from '../../services/translator';
import { verifyResetCode, confirmNewPassword } from '../../services/authService';
import { useModalFocus } from '../../hooks/useModalFocus';

interface ResetPasswordModalProps {
  isOpen: boolean;
  onClose: () => void;
  oobCode?: string;
  onSuccessLogin?: (email: string) => void;
  onRequestNewLink?: () => void;
}

export const ResetPasswordModal: React.FC<ResetPasswordModalProps> = ({
  isOpen,
  onClose,
  oobCode: initialCode,
  onSuccessLogin,
  onRequestNewLink,
}) => {
  const [code, setCode] = useState<string>(initialCode || '');
  const [verifiedEmail, setVerifiedEmail] = useState<string>('');
  const [status, setStatus] = useState<'verifying' | 'ready' | 'submitting' | 'success' | 'error'>('verifying');
  const [errorMessage, setErrorMessage] = useState<string>('');

  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [caregiverPin, setCaregiverPin] = useState('');
  const [includePin, setIncludePin] = useState(false);
  const modalRef = React.useRef<HTMLDivElement>(null);

  useModalFocus({
    isOpen,
    onClose,
    containerRef: modalRef,
    modalId: 'reset-password',
    priority: 40,
  });

  // Extract oobCode from URL on open if not passed directly
  useEffect(() => {
    if (!isOpen) return;

    let targetCode = initialCode;
    if (!targetCode && typeof window !== 'undefined') {
      const params = new URLSearchParams(window.location.search);
      targetCode = params.get('oobCode') || '';
    }

    if (!targetCode) {
      setStatus('error');
      setErrorMessage(t('No password reset security code was found. Please request a new link.'));
      return;
    }

    setCode(targetCode);
    setStatus('verifying');
    setErrorMessage('');

    verifyResetCode(targetCode).then((res) => {
      if (res.success && res.email) {
        setVerifiedEmail(res.email);
        setStatus('ready');
      } else {
        setStatus('error');
        setErrorMessage(res.error || t('This password reset link is invalid or has expired.'));
      }
    });
  }, [isOpen, initialCode]);

  // Clean URL query parameters once consumed
  const cleanUrl = () => {
    if (typeof window !== 'undefined' && window.history?.replaceState) {
      const url = new URL(window.location.href);
      url.searchParams.delete('oobCode');
      url.searchParams.delete('mode');
      url.searchParams.delete('apiKey');
      url.searchParams.delete('continueUrl');
      window.history.replaceState({}, document.title, url.pathname + (url.search ? url.search : ''));
    }
  };

  const handleClose = () => {
    cleanUrl();
    playChime('tap');
    onClose();
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (status === 'submitting') return;

    if (newPassword.length < 6) {
      setErrorMessage(t('Password must be at least 6 characters long.'));
      triggerHaptic('warning');
      return;
    }

    if (newPassword !== confirmPassword) {
      setErrorMessage(t('Passwords do not match. Please re-enter them carefully.'));
      triggerHaptic('warning');
      return;
    }

    if (includePin && caregiverPin && !/^\d{4}$/.test(caregiverPin.trim())) {
      setErrorMessage(t('Caregiver PIN must be exactly 4 numeric digits.'));
      triggerHaptic('warning');
      return;
    }

    setErrorMessage('');
    setStatus('submitting');
    triggerHaptic('light');

    const pinToSave = includePin && caregiverPin ? caregiverPin.trim() : undefined;
    const res = await confirmNewPassword(code, newPassword, pinToSave);

    if (res.success) {
      playChime('complete');
      triggerHaptic('success');
      setStatus('success');
      cleanUrl();
    } else {
      triggerHaptic('error');
      setStatus('ready');
      setErrorMessage(res.error || t('Could not update password. Please try again.'));
    }
  };

  if (!isOpen) return null;

  return (
    <div
      ref={modalRef}
      role="dialog"
      aria-modal="true"
      aria-label={t('Reset Your Password')}
      className="fixed inset-0 z-[250] bg-slate-900/65 backdrop-blur-md flex items-center justify-center p-3 sm:p-4 overflow-y-auto overscroll-contain animate-in fade-in duration-200"
    >
      <div 
        className="bg-[#FFFDF7] dark:bg-slate-900 w-full max-w-md rounded-3xl shadow-2xl border-2 border-amber-300 dark:border-amber-500/50 overflow-hidden flex flex-col animate-in zoom-in-95 duration-150 relative text-left"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Top Header */}
        <div className="bg-gradient-to-r from-amber-500 via-amber-600 to-yellow-500 p-4 sm:p-5 text-white flex items-center justify-between gap-2 shadow-xs">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-10 h-10 rounded-2xl bg-white/20 backdrop-blur-xs border border-white/30 flex items-center justify-center p-1.5 shadow-2xs shrink-0">
              <BeeMascot pose="happy" size={32} />
            </div>
            <div className="min-w-0">
              <h2 className="text-base sm:text-lg font-black text-white leading-tight drop-shadow-2xs">
                {t('Reset Password')}
              </h2>
              <p className="text-[11px] text-amber-100 font-medium leading-tight mt-0.5">
                {t('BeeYou Family Space Security')}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={handleClose}
            className="w-9 h-9 rounded-2xl bg-white/20 hover:bg-white/30 text-white active:scale-95 transition flex items-center justify-center backdrop-blur-xs cursor-pointer shrink-0"
            aria-label="Close"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Modal Body */}
        <div className="p-5 sm:p-6 space-y-4">
          {/* 1. VERIFYING STATE */}
          {status === 'verifying' && (
            <div className="py-8 flex flex-col items-center justify-center text-center space-y-3">
              <div className="w-12 h-12 rounded-full border-4 border-amber-500/20 border-t-amber-500 animate-spin" />
              <p className="text-sm font-black text-slate-800 dark:text-slate-100">
                {t('Verifying security link...')}
              </p>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                {t('Connecting securely to BeeYou authentication')}
              </p>
            </div>
          )}

          {/* 2. ERROR STATE (Expired / Invalid Code) */}
          {status === 'error' && (
            <div className="py-4 space-y-4 text-center">
              <div className="w-14 h-14 mx-auto rounded-3xl bg-rose-100 dark:bg-rose-950/40 text-rose-600 dark:text-rose-400 flex items-center justify-center shadow-inner">
                <AlertCircle className="w-7 h-7" />
              </div>
              <div className="space-y-1">
                <h3 className="text-base font-black text-slate-900 dark:text-white">
                  {t('Link Expired or Invalid')}
                </h3>
                <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed max-w-xs mx-auto">
                  {errorMessage || t('This password reset link is invalid or has expired. For your security, reset links expire after 1 hour or after being used.')}
                </p>
              </div>

              <div className="pt-2 flex flex-col gap-2">
                {onRequestNewLink && (
                  <button
                    type="button"
                    onClick={() => {
                      handleClose();
                      onRequestNewLink();
                    }}
                    className="w-full py-3 px-4 rounded-2xl bg-amber-500 hover:bg-amber-600 text-white font-black text-xs sm:text-sm shadow-md transition active:scale-95 cursor-pointer flex items-center justify-center gap-1.5"
                  >
                    <span>{t('Request New Reset Link')}</span>
                    <ArrowRight className="w-4 h-4" />
                  </button>
                )}
                <button
                  type="button"
                  onClick={handleClose}
                  className="w-full py-2.5 px-4 rounded-2xl bg-stone-100 dark:bg-slate-800 hover:bg-stone-200 text-slate-700 dark:text-slate-200 font-bold text-xs cursor-pointer"
                >
                  {t('Return to BeeYou')}
                </button>
              </div>
            </div>
          )}

          {/* 3. READY / SUBMITTING FORM STATE */}
          {(status === 'ready' || status === 'submitting') && (
            <form onSubmit={handleSubmit} className="space-y-4">
              {/* Account Email Badge */}
              {verifiedEmail && (
                <div className="p-3 rounded-2xl bg-amber-50 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-800/60 flex items-center gap-2.5">
                  <div className="w-8 h-8 rounded-xl bg-amber-500/20 text-amber-700 dark:text-amber-300 flex items-center justify-center shrink-0">
                    <ShieldCheck className="w-4 h-4" />
                  </div>
                  <div className="min-w-0">
                    <span className="text-[10px] font-black uppercase tracking-wider text-amber-800/80 dark:text-amber-400 block leading-tight">
                      {t('Resetting Password For')}
                    </span>
                    <p className="text-xs font-black text-slate-900 dark:text-white truncate">
                      {verifiedEmail}
                    </p>
                  </div>
                </div>
              )}

              {/* New Password Input */}
              <div>
                <label className="text-xs font-black uppercase tracking-wider text-slate-700 dark:text-slate-300 block mb-1">
                  {t('New Password')}
                </label>
                <div className="relative">
                  <input
                    type={showPassword ? 'text' : 'password'}
                    value={newPassword}
                    onChange={(e) => setNewPassword(e.target.value)}
                    placeholder={t('At least 6 characters')}
                    className="w-full pl-3.5 pr-10 py-3 rounded-2xl border-2 border-stone-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white font-bold text-sm focus:border-amber-500 focus:outline-none transition shadow-2xs"
                    required
                    autoFocus
                    minLength={6}
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((p) => !p)}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-stone-400 hover:text-stone-600 dark:hover:text-stone-200 cursor-pointer p-1"
                    aria-label={showPassword ? t('Hide password') : t('Show password')}
                  >
                    {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
              </div>

              {/* Confirm Password Input */}
              <div>
                <label className="text-xs font-black uppercase tracking-wider text-slate-700 dark:text-slate-300 block mb-1">
                  {t('Confirm New Password')}
                </label>
                <input
                  type={showPassword ? 'text' : 'password'}
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  placeholder={t('Re-enter new password')}
                  className={`w-full px-3.5 py-3 rounded-2xl border-2 bg-white dark:bg-slate-800 text-slate-900 dark:text-white font-bold text-sm focus:outline-none transition shadow-2xs ${
                    confirmPassword && confirmPassword !== newPassword
                      ? 'border-rose-400 focus:border-rose-500'
                      : confirmPassword && confirmPassword === newPassword
                      ? 'border-emerald-400 focus:border-emerald-500'
                      : 'border-stone-200 dark:border-slate-700 focus:border-amber-500'
                  }`}
                  required
                  minLength={6}
                />
                {confirmPassword && confirmPassword === newPassword && (
                  <p className="text-[11px] font-bold text-emerald-600 dark:text-emerald-400 mt-1 flex items-center gap-1">
                    <Check className="w-3 h-3 stroke-[3]" />
                    <span>{t('Passwords match')}</span>
                  </p>
                )}
              </div>

              {/* Optional Caregiver PIN reset */}
              <div className="pt-1 border-t border-stone-200/80 dark:border-slate-800">
                <button
                  type="button"
                  onClick={() => setIncludePin((p) => !p)}
                  className="flex items-center gap-2 text-xs font-black text-amber-900 dark:text-amber-300 hover:text-amber-950 cursor-pointer"
                >
                  <KeyRound className="w-3.5 h-3.5" />
                  <span>{includePin ? t('Hide PIN update') : t('+ Also set a new 4-digit Caregiver PIN')}</span>
                </button>

                {includePin && (
                  <div className="mt-2 p-3 rounded-2xl bg-stone-50 dark:bg-slate-800/80 border border-stone-200 dark:border-slate-700 space-y-1 animate-in fade-in">
                    <label className="text-[11px] font-bold text-slate-600 dark:text-slate-300 block">
                      {t('New 4-Digit Caregiver PIN:')}
                    </label>
                    <input
                      type="password"
                      inputMode="numeric"
                      maxLength={4}
                      value={caregiverPin}
                      onChange={(e) => setCaregiverPin(e.target.value.replace(/\D/g, '').slice(0, 4))}
                      placeholder="••••"
                      className="w-32 px-3 py-2 text-center tracking-widest text-base font-black rounded-xl border border-stone-300 dark:border-slate-600 bg-white dark:bg-slate-900 focus:border-amber-500 focus:outline-none"
                    />
                    <p className="text-[10px] text-slate-500 dark:text-slate-400 leading-tight">
                      {t('Used to access Caregiver Mode and change app settings on this device.')}
                    </p>
                  </div>
                )}
              </div>

              {/* Error Banner */}
              {errorMessage && (
                <div className="p-3 rounded-xl bg-rose-50 dark:bg-rose-950/30 border border-rose-200 dark:border-rose-900/60 text-rose-800 dark:text-rose-300 text-xs font-bold flex items-center gap-2">
                  <AlertCircle className="w-4 h-4 shrink-0" />
                  <span>{errorMessage}</span>
                </div>
              )}

              {/* Submit Button */}
              <button
                type="submit"
                disabled={status === 'submitting' || !newPassword || !confirmPassword}
                className="w-full py-3.5 px-4 rounded-2xl bg-gradient-to-r from-amber-500 to-amber-600 hover:from-amber-600 hover:to-amber-700 text-white font-black text-sm shadow-md transition active:scale-98 cursor-pointer flex items-center justify-center gap-2 disabled:opacity-50 disabled:cursor-not-allowed"
              >
                {status === 'submitting' ? (
                  <>
                    <RefreshCw className="w-4 h-4 animate-spin" />
                    <span>{t('Saving New Password...')}</span>
                  </>
                ) : (
                  <>
                    <Lock className="w-4 h-4" />
                    <span>{t('Save New Password')}</span>
                  </>
                )}
              </button>
            </form>
          )}

          {/* 4. SUCCESS CELEBRATION STATE */}
          {status === 'success' && (
            <div className="py-4 space-y-4 text-center animate-in zoom-in-95">
              <div className="w-16 h-16 mx-auto rounded-3xl bg-emerald-100 dark:bg-emerald-950/40 text-emerald-600 dark:text-emerald-400 flex items-center justify-center shadow-lg ring-4 ring-emerald-200/50">
                <Check className="w-8 h-8 stroke-[3]" />
              </div>

              <div className="space-y-1">
                <div className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-emerald-100 text-emerald-800 text-[10px] font-black uppercase tracking-wider mb-1">
                  <ShieldCheck className="w-3 h-3 text-emerald-600" />
                  <span>{t('Secured & Updated')}</span>
                </div>
                <h3 className="text-lg font-black text-slate-900 dark:text-white">
                  {t('Password Successfully Updated!')}
                </h3>
                <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed max-w-xs mx-auto">
                  {t('Your new password is now active. You can sign in immediately to your BeeYou Family Space.')}
                </p>
              </div>

              <div className="pt-2">
                <button
                  type="button"
                  onClick={() => {
                    handleClose();
                    if (onSuccessLogin) {
                      onSuccessLogin(verifiedEmail);
                    }
                  }}
                  className="w-full py-3.5 px-4 rounded-2xl bg-gradient-to-r from-emerald-600 to-teal-700 hover:from-emerald-700 hover:to-teal-800 text-white font-black text-sm shadow-md transition active:scale-95 cursor-pointer flex items-center justify-center gap-2"
                >
                  <span>{t('Sign In with New Password')}</span>
                  <ArrowRight className="w-4 h-4" />
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
