import React, { useState, useEffect, useRef } from 'react';
import { createPortal } from 'react-dom';
import { KeyRound, CheckCircle2, X, Lock, ShieldCheck, AlertCircle, Eye, EyeOff } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { playChime } from '../utils/audio';
import { t } from '../services/translator';
import { useModalBackHandler } from '../services/modalBackHandler';
import { updateCaregiverPin } from '../services/authService';
import { verifyPin } from '../utils/security';
import { isAdultUser } from '../utils/personaHelpers';

interface CreatePinModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSuccess?: (newPin: string) => void;
  requireCurrentPin?: boolean;
}

type Step = 'verify_current' | 'enter_new' | 'confirm_new' | 'success';

export const CreatePinModal: React.FC<CreatePinModalProps> = ({
  isOpen,
  onClose,
  onSuccess,
  requireCurrentPin = false,
}) => {
  const { settings, updateSettings, isParentMode, userPersona, userAgeGroup, userRole } = useApp();
  const isAdult = isAdultUser(userPersona, userAgeGroup, userRole);
  const hasCurrentPin = Boolean(settings?.pin && settings.pin.trim());

  // If already in Caregiver mode (isParentMode) or no PIN is set yet, we don't ask for current PIN
  const initialStep: Step = requireCurrentPin && hasCurrentPin && !isParentMode ? 'verify_current' : 'enter_new';
  const [step, setStep] = useState<Step>(initialStep);

  const [currentPin, setCurrentPin] = useState('');
  const [newPin, setNewPin] = useState('');
  const [confirmPin, setConfirmPin] = useState('');
  const [showDigits, setShowDigits] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const currentPinRef = useRef('');
  const newPinRef = useRef('');
  const confirmPinRef = useRef('');
  const prevIsOpenRef = useRef(false);

  useEffect(() => {
    if (isOpen && isAdult) {
      onClose();
      return;
    }
    // Only reset state when transitioning from closed to open
    if (isOpen && !prevIsOpenRef.current) {
      const startStep: Step = requireCurrentPin && hasCurrentPin && !isParentMode ? 'verify_current' : 'enter_new';
      setStep(startStep);
      setCurrentPin('');
      setNewPin('');
      setConfirmPin('');
      setShowDigits(false);
      setErrorMsg(null);
      setIsSubmitting(false);
      currentPinRef.current = '';
      newPinRef.current = '';
      confirmPinRef.current = '';
    }
    prevIsOpenRef.current = isOpen;
  }, [isOpen, isAdult, requireCurrentPin, hasCurrentPin, isParentMode]);

  useModalBackHandler(isOpen && !isAdult, onClose);

  // Keyboard navigation & digit input
  useEffect(() => {
    if (!isOpen || isAdult) return;

    const handleKeyDown = (e: KeyboardEvent) => {
      if (['INPUT', 'TEXTAREA'].includes((e.target as HTMLElement)?.tagName)) return;

      if (e.key === 'Escape') {
        e.preventDefault();
        onClose();
        return;
      }

      if (/^[0-9]$/.test(e.key)) {
        handleDigit(e.key);
      } else if (e.key === 'Backspace') {
        handleDelete();
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, step]);

  if (!isOpen || isAdult || typeof document === 'undefined') return null;

  const handleDigit = async (digit: string) => {
    if (isSubmitting || step === 'success') return;
    setErrorMsg(null);
    playChime('tap');

    if (step === 'verify_current') {
      if (currentPinRef.current.length < 4) {
        const next = currentPinRef.current + digit;
        currentPinRef.current = next;
        setCurrentPin(next);

        if (next.length === 4) {
          setIsSubmitting(true);
          const result = await verifyPin(next, settings.pin);
          setIsSubmitting(false);

          if (result.valid) {
            playChime('complete');
            setStep('enter_new');
          } else {
            setErrorMsg(t('Incorrect current PIN.'));
            playChime('clear');
            setTimeout(() => {
              currentPinRef.current = '';
              setCurrentPin('');
            }, 600);
          }
        }
      }
    } else if (step === 'enter_new') {
      if (newPinRef.current.length < 4) {
        const next = newPinRef.current + digit;
        newPinRef.current = next;
        setNewPin(next);

        if (next.length === 4) {
          playChime('tap');
          setTimeout(() => {
            setStep('confirm_new');
          }, 200);
        }
      }
    } else if (step === 'confirm_new') {
      if (confirmPinRef.current.length < 4) {
        const next = confirmPinRef.current + digit;
        confirmPinRef.current = next;
        setConfirmPin(next);

        if (next.length === 4) {
          if (next === newPinRef.current) {
            // MATCH! Save new PIN
            setIsSubmitting(true);
            try {
              const ok = await updateCaregiverPin(next);
              if (ok) {
                if (updateSettings) {
                  updateSettings({ pin: next });
                }
                playChime('complete');
                setStep('success');
                onSuccess?.(next);
                setTimeout(() => {
                  onClose();
                }, 1300);
              } else {
                setErrorMsg(t('Failed to save PIN. Please try again.'));
                setIsSubmitting(false);
              }
            } catch (err: any) {
              setErrorMsg(err?.message || t('Error saving PIN.'));
              setIsSubmitting(false);
            }
          } else {
            // MISMATCH!
            playChime('clear');
            setErrorMsg(t('PINs do not match. Please re-enter to confirm.'));
            setTimeout(() => {
              confirmPinRef.current = '';
              setConfirmPin('');
            }, 700);
          }
        }
      }
    }
  };

  const handleDelete = () => {
    playChime('tap');
    setErrorMsg(null);
    if (step === 'verify_current') {
      const next = currentPinRef.current.slice(0, -1);
      currentPinRef.current = next;
      setCurrentPin(next);
    } else if (step === 'enter_new') {
      const next = newPinRef.current.slice(0, -1);
      newPinRef.current = next;
      setNewPin(next);
    } else if (step === 'confirm_new') {
      if (confirmPinRef.current.length > 0) {
        const next = confirmPinRef.current.slice(0, -1);
        confirmPinRef.current = next;
        setConfirmPin(next);
      } else {
        setStep('enter_new');
        newPinRef.current = newPinRef.current.slice(0, -1);
        setNewPin(newPinRef.current);
      }
    }
  };

  const handleClear = () => {
    playChime('clear');
    setErrorMsg(null);
    if (step === 'verify_current') {
      currentPinRef.current = '';
      setCurrentPin('');
    } else if (step === 'enter_new') {
      newPinRef.current = '';
      setNewPin('');
    } else if (step === 'confirm_new') {
      confirmPinRef.current = '';
      setConfirmPin('');
    }
  };

  const getActiveDigits = () => {
    if (step === 'verify_current') return currentPin;
    if (step === 'enter_new') return newPin;
    if (step === 'confirm_new') return confirmPin;
    return '••••';
  };

  const activeLength = getActiveDigits().length;

  return createPortal(
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="create-pin-title"
      className="fixed inset-0 z-[99999] bg-slate-950/80 backdrop-blur-md flex items-center justify-center p-2 sm:p-4 overflow-y-auto animate-in fade-in duration-200"
      onClick={onClose}
    >
      <div
        className="bg-white dark:bg-slate-900 rounded-3xl max-w-sm w-full p-3 sm:p-6 [@media(max-height:500px)]:p-2 text-slate-800 dark:text-slate-100 shadow-2xl border-2 border-indigo-200 dark:border-indigo-900/60 text-center relative my-auto max-h-[calc(100dvh-0.75rem)] overflow-y-auto overscroll-contain animate-in zoom-in-95 duration-150"
        onClick={(e) => e.stopPropagation()}
      >
        <button
          type="button"
          onClick={onClose}
          aria-label={t('Close')}
          className="absolute top-2.5 right-2.5 sm:top-4 sm:right-4 p-1 rounded-full bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-500 hover:text-slate-800 dark:text-slate-400 dark:hover:text-slate-200 transition cursor-pointer"
        >
          <X className="w-4 h-4" />
        </button>

        {step === 'success' ? (
          <div className="py-6 space-y-3 animate-in zoom-in-95 duration-200">
            <div className="w-16 h-16 rounded-3xl bg-emerald-100 dark:bg-emerald-950/60 text-emerald-600 dark:text-emerald-400 mx-auto flex items-center justify-center shadow-inner border border-emerald-300 dark:border-emerald-700">
              <CheckCircle2 className="w-8 h-8 stroke-[2.5]" />
            </div>
            <h3 className="text-xl font-black text-slate-900 dark:text-white">
              {t('New PIN Created!')}
            </h3>
            <p className="text-xs text-slate-600 dark:text-slate-300 font-medium max-w-xs mx-auto leading-relaxed">
              {t('Your custom 4-digit Caregiver PIN is now active and protected with secure device encryption.')}
            </p>
          </div>
        ) : (
          <>
            <div className="w-11 h-11 sm:w-14 sm:h-14 hidden [@media(min-height:500px)]:flex rounded-2xl bg-indigo-100 dark:bg-indigo-950/60 text-indigo-700 dark:text-indigo-300 mx-auto items-center justify-center mb-2 sm:mb-3 border border-indigo-200 dark:border-indigo-800/80 shadow-inner shrink-0">
              <KeyRound className="w-5 h-5 sm:w-7 sm:h-7 stroke-[2.2]" />
            </div>

            {/* Step Indicator Badges (Enter vs Confirm) */}
            {(step === 'enter_new' || step === 'confirm_new') && (
              <div className="flex items-center justify-center gap-2 mb-1 sm:mb-2">
                <span className={`px-2.5 py-0.5 rounded-full text-[10px] font-black transition-all ${
                  step === 'enter_new'
                    ? 'bg-indigo-600 text-white shadow-xs'
                    : 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950/70 dark:text-emerald-300'
                }`}>
                  {step === 'enter_new' ? t('1. Choose 4 Digits') : t('✓ Step 1 Set')}
                </span>
                <span className="text-stone-300 dark:text-slate-600 text-xs font-black">→</span>
                <span className={`px-2.5 py-0.5 rounded-full text-[10px] font-black transition-all ${
                  step === 'confirm_new'
                    ? 'bg-indigo-600 text-white shadow-xs ring-2 ring-indigo-400/50'
                    : 'bg-stone-100 text-stone-400 dark:bg-slate-800 dark:text-slate-500'
                }`}>
                  {t('2. Confirm PIN')}
                </span>
              </div>
            )}

            <h3 id="create-pin-title" className="text-sm sm:text-xl font-black text-slate-900 dark:text-white tracking-tight">
              {step === 'verify_current'
                ? t('Enter Current PIN')
                : step === 'enter_new'
                ? t('Choose New 4-Digit PIN')
                : t('Confirm Your 4-Digit PIN')}
            </h3>

            <p className="text-[11px] sm:text-xs text-slate-500 dark:text-slate-400 font-medium mt-0.5 sm:mt-1 mb-1 sm:mb-4 leading-snug hidden [@media(min-height:520px)]:block">
              {step === 'verify_current'
                ? t('Enter your current PIN to authorize this change.')
                : step === 'enter_new'
                ? t('Create a 4-digit PIN to secure Caregiver Hub, routines, and app settings.')
                : t('Type the same 4 digits again to confirm and activate.')}
            </p>

            {/* Visual Passcode Boxes Indicator */}
            <div className="flex justify-center items-center gap-1.5 sm:gap-3 mb-1 sm:mb-2">
              {[0, 1, 2, 3].map((index) => {
                const filled = activeLength > index;
                const char = getActiveDigits()[index];
                return (
                  <div
                    key={index}
                    className={`w-7 h-9 sm:w-10 sm:h-12 rounded-xl sm:rounded-2xl transition-all duration-200 flex items-center justify-center font-black text-sm sm:text-xl ${
                      filled
                        ? 'bg-indigo-50 border-2 border-indigo-600 dark:bg-indigo-950/80 dark:border-indigo-400 text-indigo-950 dark:text-indigo-100 shadow-xs scale-105'
                        : 'bg-stone-100 dark:bg-slate-800 border-2 border-dashed border-stone-300 dark:border-slate-600 text-transparent'
                    } ${errorMsg ? 'border-rose-500 bg-rose-50 text-rose-700 animate-shake' : ''}`}
                  >
                    {filled ? (showDigits ? char : '•') : ''}
                  </div>
                );
              })}
            </div>

            {/* Show / Hide Digits Toggle */}
            <div className="flex justify-center mb-1 sm:mb-2">
              <button
                type="button"
                onClick={() => setShowDigits((prev) => !prev)}
                className="text-[10px] sm:text-[11px] font-bold text-slate-500 hover:text-slate-800 dark:text-slate-400 dark:hover:text-slate-200 flex items-center gap-1 px-2 py-0.5 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 transition cursor-pointer"
              >
                {showDigits ? <EyeOff className="w-3 h-3" /> : <Eye className="w-3 h-3" />}
                <span>{showDigits ? t('Hide Digits') : t('Show Digits')}</span>
              </button>
            </div>

            {/* Error Message */}
            {errorMsg && (
              <div className="mb-1 sm:mb-3 p-1.5 sm:p-2.5 rounded-xl bg-rose-50 dark:bg-rose-950/50 border border-rose-200 dark:border-rose-800 text-rose-800 dark:text-rose-300 text-xs font-bold flex items-center justify-center gap-1.5 animate-in fade-in">
                <AlertCircle className="w-3.5 h-3.5 shrink-0" />
                <span>{errorMsg}</span>
              </div>
            )}

            {/* Numeric Keypad */}
            <div className="grid grid-cols-3 gap-1.5 sm:gap-2.5 max-w-[220px] sm:max-w-[240px] mx-auto mb-1 sm:mb-3">
              {['1', '2', '3', '4', '5', '6', '7', '8', '9'].map((digit) => (
                <button
                  type="button"
                  key={digit}
                  onClick={() => handleDigit(digit)}
                  className="h-8.5 sm:h-12 rounded-xl sm:rounded-2xl bg-stone-100 hover:bg-indigo-100 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-800 hover:text-indigo-950 dark:text-slate-100 font-black text-sm sm:text-lg transition active:scale-95 border border-stone-200/80 dark:border-slate-700 shadow-2xs cursor-pointer"
                >
                  {digit}
                </button>
              ))}
              <button
                type="button"
                onClick={handleClear}
                className="h-8.5 sm:h-12 rounded-xl sm:rounded-2xl bg-stone-100 hover:bg-stone-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-500 dark:text-slate-400 font-bold text-[10px] sm:text-xs transition active:scale-95 border border-stone-200/80 dark:border-slate-700 shadow-2xs cursor-pointer flex items-center justify-center"
              >
                {t('CLEAR')}
              </button>
              <button
                type="button"
                onClick={() => handleDigit('0')}
                className="h-8.5 sm:h-12 rounded-xl sm:rounded-2xl bg-stone-100 hover:bg-indigo-100 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-800 hover:text-indigo-950 dark:text-slate-100 font-black text-sm sm:text-lg transition active:scale-95 border border-stone-200/80 dark:border-slate-700 shadow-2xs cursor-pointer"
              >
                0
              </button>
              <button
                type="button"
                onClick={handleDelete}
                className="h-8.5 sm:h-12 rounded-xl sm:rounded-2xl bg-stone-100 hover:bg-stone-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-600 dark:text-slate-300 font-bold text-[10px] sm:text-xs transition active:scale-95 border border-stone-200/80 dark:border-slate-700 shadow-2xs cursor-pointer flex items-center justify-center"
              >
                DEL
              </button>
            </div>

            {/* Back to Step 1 button */}
            {step === 'confirm_new' && (
              <button
                type="button"
                onClick={() => {
                  setStep('enter_new');
                  confirmPinRef.current = '';
                  setConfirmPin('');
                  newPinRef.current = '';
                  setNewPin('');
                  setErrorMsg(null);
                }}
                className="text-xs text-indigo-600 hover:text-indigo-800 dark:text-indigo-400 font-bold underline cursor-pointer mt-1 inline-flex items-center gap-1"
              >
                ← {t('Change Chosen PIN')}
              </button>
            )}

            {step === 'verify_current' && (
              <p className="text-[11px] text-slate-400 dark:text-slate-500 font-medium pt-2 border-t border-slate-100 dark:border-slate-800">
                {t('Enter your 4-digit caregiver PIN to proceed.')}
              </p>
            )}
          </>
        )}
      </div>
    </div>,
    document.body
  );
};
