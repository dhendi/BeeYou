import React, { useState, useEffect } from 'react';
import { Lock, Unlock, ShieldAlert, Check, X, Delete, HelpCircle } from 'lucide-react';
import { t } from '../../services/translator';
import { playChime } from '../../utils/audio';
import { useApp } from '../../context/AppContext';
import { isAdultUser } from '../../utils/personaHelpers';

interface AACKioskModalProps {
  isOpen: boolean;
  onClose: () => void;
  isCurrentlyLocked: boolean;
  onUnlockSuccess: () => void;
  onLockConfirm: (pin: string) => void;
  currentPin?: string;
  onUpdatePin?: (newPin: string) => void;
}

export const AACKioskModal: React.FC<AACKioskModalProps> = ({
  isOpen,
  onClose,
  isCurrentlyLocked,
  onUnlockSuccess,
  onLockConfirm,
  currentPin = '1234',
  onUpdatePin,
}) => {
  const { userPersona, userAgeGroup, userRole } = useApp();
  const isAdult = isAdultUser(userPersona, userAgeGroup, userRole);
  const [enteredPin, setEnteredPin] = useState<string>('');
  const [errorNotice, setErrorNotice] = useState<string | null>(null);
  const [isChangingPin, setIsChangingPin] = useState<boolean>(false);
  const [newPinCandidate, setNewPinCandidate] = useState<string>('');

  // Math challenge recovery fallback
  const [showMathRecovery, setShowMathRecovery] = useState<boolean>(false);
  const [mathA, setMathA] = useState<number>(14);
  const [mathB, setMathB] = useState<number>(19);
  const [mathAnswer, setMathAnswer] = useState<string>('');
  const [mathError, setMathError] = useState<boolean>(false);

  // Adult users: Automatically bypass AAC kiosk locks and PIN requirements
  useEffect(() => {
    if (isOpen && isAdult) {
      if (isCurrentlyLocked) {
        onUnlockSuccess();
      }
      onClose();
    }
  }, [isOpen, isAdult, isCurrentlyLocked, onUnlockSuccess, onClose]);

  useEffect(() => {
    if (isOpen && !isAdult) {
      setEnteredPin('');
      setErrorNotice(null);
      setShowMathRecovery(false);
      setIsChangingPin(false);
      setMathA(Math.floor(Math.random() * 25) + 12);
      setMathB(Math.floor(Math.random() * 25) + 11);
      setMathAnswer('');
      setMathError(false);
    }
  }, [isOpen, isAdult]);

  if (!isOpen || isAdult) return null;

  const handleDigit = (digit: string) => {
    if (enteredPin.length >= 4) return;
    const next = enteredPin + digit;
    setEnteredPin(next);
    setErrorNotice(null);
    playChime('tap');

    // Auto-evaluate when 4 digits reached
    if (next.length === 4) {
      if (isCurrentlyLocked) {
        if (next === currentPin) {
          playChime('complete');
          onUnlockSuccess();
          onClose();
        } else {
          playChime('alert');
          setErrorNotice(t('Incorrect PIN. Please try again.'));
          setTimeout(() => setEnteredPin(''), 500);
        }
      } else if (isChangingPin) {
        setNewPinCandidate(next);
        if (onUpdatePin) onUpdatePin(next);
        playChime('complete');
        setIsChangingPin(false);
        setEnteredPin('');
      } else {
        // Ready to lock
      }
    }
  };

  const handleBackspace = () => {
    if (enteredPin.length > 0) {
      setEnteredPin(enteredPin.slice(0, -1));
      setErrorNotice(null);
      playChime('tap');
    }
  };

  const handleClear = () => {
    setEnteredPin('');
    setErrorNotice(null);
    playChime('clear');
  };

  const handleConfirmLock = () => {
    const pinToUse = enteredPin.length === 4 ? enteredPin : currentPin;
    playChime('complete');
    onLockConfirm(pinToUse);
    onClose();
  };

  const handleMathVerify = (e: React.FormEvent) => {
    e.preventDefault();
    if (parseInt(mathAnswer.trim(), 10) === mathA + mathB) {
      playChime('complete');
      onUnlockSuccess();
      onClose();
    } else {
      playChime('alert');
      setMathError(true);
      setMathAnswer('');
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-slate-900/75 backdrop-blur-sm flex items-center justify-center p-4">
      <div
        className="w-full max-w-sm bg-white rounded-3xl shadow-2xl border-2 border-slate-300 overflow-hidden flex flex-col"
        role="dialog"
        aria-modal="true"
        aria-labelledby="kiosk-modal-title"
      >
        {/* Header */}
        <div className={`px-5 py-4 ${isCurrentlyLocked ? 'bg-amber-600' : 'bg-slate-800'} text-white flex items-center justify-between`}>
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-2xl bg-white/20 backdrop-blur-xs flex items-center justify-center">
              {isCurrentlyLocked ? <Lock className="w-5 h-5 text-white" /> : <ShieldAlert className="w-5 h-5 text-white" />}
            </div>
            <div>
              <h3 id="kiosk-modal-title" className="text-base font-black tracking-tight leading-tight">
                {isCurrentlyLocked ? t('AAC Guided Access Lock') : t('Lock AAC Kiosk Mode')}
              </h3>
              <p className="text-xs text-slate-200 font-medium">
                {isCurrentlyLocked ? t('Enter Caregiver PIN to exit') : t('Prevent leaving AAC during communication')}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-full hover:bg-white/20 text-white/80 hover:text-white transition cursor-pointer"
            aria-label="Close"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Content */}
        <div className="p-5 flex flex-col items-center">
          {showMathRecovery ? (
            /* Caregiver Math Challenge Fallback */
            <form onSubmit={handleMathVerify} className="w-full space-y-4">
              <div className="p-3.5 bg-amber-50 border border-amber-200 rounded-2xl text-center">
                <span className="text-[11px] font-bold uppercase tracking-wider text-amber-800 block">
                  {t('Caregiver Verification Challenge')}
                </span>
                <p className="text-xs text-amber-900 font-medium mt-1">
                  {t('Solve this math question to unlock without PIN:')}
                </p>
                <div className="text-xl font-black text-amber-950 mt-2">
                  {mathA} + {mathB} = ?
                </div>
              </div>

              {mathError && (
                <div className="text-xs text-rose-600 font-bold text-center">
                  {t('Incorrect answer. Please calculate again.')}
                </div>
              )}

              <input
                type="number"
                value={mathAnswer}
                onChange={(e) => {
                  setMathAnswer(e.target.value);
                  setMathError(false);
                }}
                autoFocus
                placeholder={t('Enter answer')}
                className="w-full text-center text-lg font-black py-2.5 rounded-xl border-2 border-slate-300 focus:border-amber-500 outline-none"
              />

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setShowMathRecovery(false)}
                  className="flex-1 py-2 rounded-xl text-xs font-bold text-slate-600 hover:bg-slate-100"
                >
                  {t('Back to PIN')}
                </button>
                <button
                  type="submit"
                  className="flex-1 py-2.5 rounded-xl bg-amber-600 hover:bg-amber-700 text-white text-xs font-black shadow-md"
                >
                  {t('Verify & Unlock')}
                </button>
              </div>
            </form>
          ) : (
            <>
              {/* Guidance text */}
              <p className="text-xs text-slate-600 text-center mb-3">
                {isCurrentlyLocked
                  ? t('Enter 4-digit caregiver PIN (default is 1234)')
                  : isChangingPin
                  ? t('Enter a new 4-digit PIN for future unlocking')
                  : t('Lock device to AAC board. Navigation bars & settings are locked.')}
              </p>

              {/* PIN Dots Display */}
              <div className="flex items-center gap-4 my-2">
                {[0, 1, 2, 3].map((idx) => (
                  <div
                    key={idx}
                    className={`w-4 h-4 rounded-full transition-all duration-150 ${
                      enteredPin.length > idx
                        ? 'bg-amber-600 scale-110 shadow-xs'
                        : 'border-2 border-slate-300 bg-slate-100'
                    }`}
                  />
                ))}
              </div>

              {errorNotice && (
                <div className="text-xs font-bold text-rose-600 my-1 animate-shake">
                  {errorNotice}
                </div>
              )}

              {/* Numeric Keypad */}
              <div className="grid grid-cols-3 gap-2.5 w-full max-w-[240px] mt-3">
                {['1', '2', '3', '4', '5', '6', '7', '8', '9'].map((digit) => (
                  <button
                    key={digit}
                    type="button"
                    onClick={() => handleDigit(digit)}
                    className="h-12 rounded-2xl bg-slate-100 hover:bg-amber-100 active:bg-amber-200 text-slate-800 text-lg font-black transition-colors flex items-center justify-center cursor-pointer shadow-2xs"
                  >
                    {digit}
                  </button>
                ))}

                <button
                  type="button"
                  onClick={handleClear}
                  className="h-12 rounded-2xl bg-slate-100 hover:bg-slate-200 text-slate-500 text-xs font-bold transition-colors flex items-center justify-center cursor-pointer"
                >
                  {t('Clear')}
                </button>

                <button
                  type="button"
                  onClick={() => handleDigit('0')}
                  className="h-12 rounded-2xl bg-slate-100 hover:bg-amber-100 active:bg-amber-200 text-slate-800 text-lg font-black transition-colors flex items-center justify-center cursor-pointer shadow-2xs"
                >
                  0
                </button>

                <button
                  type="button"
                  onClick={handleBackspace}
                  className="h-12 rounded-2xl bg-slate-100 hover:bg-rose-100 text-slate-700 hover:text-rose-700 transition-colors flex items-center justify-center cursor-pointer"
                  aria-label="Backspace"
                >
                  <Delete className="w-5 h-5" />
                </button>
              </div>

              {/* Secondary Options */}
              <div className="mt-4 pt-3 border-t border-slate-200 w-full flex items-center justify-between text-xs">
                {isCurrentlyLocked ? (
                  <button
                    type="button"
                    onClick={() => setShowMathRecovery(true)}
                    className="text-amber-800 hover:text-amber-900 font-bold flex items-center gap-1 cursor-pointer mx-auto"
                  >
                    <HelpCircle className="w-3.5 h-3.5" />
                    <span>{t('Forgot PIN? Adult Math Gate')}</span>
                  </button>
                ) : (
                  <>
                    <button
                      type="button"
                      onClick={() => setIsChangingPin(!isChangingPin)}
                      className="text-slate-600 hover:text-slate-900 font-bold cursor-pointer"
                    >
                      {isChangingPin ? t('Cancel Change') : t('Change PIN (Default 1234)')}
                    </button>
                    <button
                      type="button"
                      onClick={handleConfirmLock}
                      className="px-4 py-2 rounded-xl bg-amber-600 hover:bg-amber-700 text-white font-black shadow-md cursor-pointer flex items-center gap-1"
                    >
                      <Lock className="w-3.5 h-3.5" />
                      <span>{t('Activate Lock')}</span>
                    </button>
                  </>
                )}
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
};
