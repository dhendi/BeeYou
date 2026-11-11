import React from 'react';
import { 
  RefreshCw, 
  AlertTriangle, 
  ArrowLeft, 
  Check, 
  ChevronRight,
  MessageSquare,
  Smile
} from 'lucide-react';
import { SUPPORTED_LANGUAGES } from '../LanguageDropdown';
import { AppLanguage, UserAgeGroup } from '../../types';
import { playChime } from '../../utils/audio';

interface AuthRegisterStep2Props {
  isGoogleSignup?: boolean;
  socialProvider?: 'google' | 'apple';
  googleEmail?: string;
  regChildAgeGroup: UserAgeGroup;
  setRegChildAgeGroup: (val: UserAgeGroup) => void;
  regChildName: string;
  setRegChildName: (val: string) => void;
  regCaregiverName: string;
  setRegCaregiverName: (val: string) => void;
  regCaregiverRole: string;
  setRegCaregiverRole: (val: string) => void;
  regLanguage: AppLanguage;
  setRegLanguage: (val: AppLanguage) => void;
  regNeedsAac: boolean;
  setRegNeedsAac: (val: boolean) => void;
  regPin: string;
  setRegPin: (val: string) => void;
  regParentalConsent: boolean;
  setRegParentalConsent: (val: boolean) => void;
  regLoading: boolean;
  regError: string | null;
  onBackToStep1: () => void;
  onSubmit: (e: React.FormEvent) => void;
  updateSettings?: (settings: any) => void;
}

export const AuthRegisterStep2: React.FC<AuthRegisterStep2Props> = ({
  isGoogleSignup,
  socialProvider = 'google',
  googleEmail,
  regChildAgeGroup,
  setRegChildAgeGroup,
  regChildName,
  setRegChildName,
  regCaregiverName,
  setRegCaregiverName,
  regCaregiverRole,
  setRegCaregiverRole,
  regLanguage,
  setRegLanguage,
  regNeedsAac,
  setRegNeedsAac,
  regPin,
  setRegPin,
  regParentalConsent,
  setRegParentalConsent,
  regLoading,
  regError,
  onBackToStep1,
  onSubmit,
  updateSettings,
}) => {
  const isAdult = regChildAgeGroup === 'adult';

  return (
    <div className="space-y-4 animate-in fade-in">
      {/* Step Progress Tracker */}
      <div className="flex items-center justify-between pb-3 border-b border-stone-200 dark:border-slate-700">
        <div className="flex items-center gap-2">
          <span className="w-6 h-6 rounded-full flex items-center justify-center text-xs font-black bg-emerald-500 text-white">
            <Check className="w-3.5 h-3.5" />
          </span>
          <span className="text-xs font-bold text-slate-500 dark:text-slate-400">
            Account
          </span>
          <ChevronRight className="w-3.5 h-3.5 text-slate-400" />
          <span className="w-6 h-6 rounded-full flex items-center justify-center text-xs font-black bg-amber-500 text-white shadow-xs">
            2
          </span>
          <span className="text-xs font-bold text-slate-900 dark:text-white">
            Profile &amp; Setup
          </span>
        </div>

        <span className="text-[11px] font-bold text-slate-400">
          Step 2 of 2
        </span>
      </div>

      {/* Back button or Social Account Indicator */}
      {isGoogleSignup ? (
        <div className="p-3 rounded-2xl bg-indigo-50 dark:bg-indigo-950/40 border border-indigo-200 dark:border-indigo-800 flex items-center justify-between text-xs">
          <div className="flex items-center gap-2">
            {socialProvider === 'apple' ? (
              <svg className="w-4 h-4 shrink-0 fill-current text-black dark:text-white" viewBox="0 0 24 24">
                <path d="M18.71 19.5c-.83 1.24-1.71 2.45-3.05 2.47-1.34.03-1.77-.79-3.29-.79-1.53 0-2 .77-3.27.82-1.31.05-2.3-1.32-3.14-2.53C4.25 17 2.94 12.45 4.7 9.39c.87-1.52 2.43-2.48 4.12-2.51 1.28-.02 2.5.87 3.29.87.78 0 2.26-1.07 3.81-.91.65.03 2.47.26 3.64 1.98-.09.06-2.17 1.28-2.15 3.81.03 3.02 2.65 4.03 2.68 4.04-.03.07-.42 1.44-1.38 2.83M15.97 6.37c.63-.77 1.06-1.84.94-2.91-.91.04-2.02.61-2.67 1.37-.58.67-1.08 1.76-.95 2.8.01 0 .03 0 .04 0 1.02 0 2.01-.49 2.64-1.26z"/>
              </svg>
            ) : (
              <svg className="w-4 h-4 shrink-0" viewBox="0 0 24 24">
                <path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z" />
                <path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" />
                <path fill="#FBBC05" d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.06H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.94l2.85-2.22.81-.63z" />
                <path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.06l3.66 2.84c.87-2.6 3.3-4.52 6.16-4.52z" />
              </svg>
            )}
            <span className="font-bold text-indigo-950 dark:text-indigo-200">
              {socialProvider === 'apple' ? 'Apple' : 'Google'} Account: <strong>{googleEmail}</strong>
            </span>
          </div>
          <button
            type="button"
            onClick={onBackToStep1}
            className="text-[11px] font-bold text-indigo-700 dark:text-indigo-300 underline cursor-pointer hover:text-indigo-900"
          >
            Change
          </button>
        </div>
      ) : (
        <button
          type="button"
          onClick={onBackToStep1}
          className="inline-flex items-center gap-1.5 text-xs font-bold text-slate-500 hover:text-slate-800 dark:hover:text-slate-200 cursor-pointer transition mb-1"
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          <span>Back to Account Details</span>
        </button>
      )}

      <div>
        <h3 className="text-base font-black text-slate-900 dark:text-white">
          Personalize Your Profile
        </h3>
        <p className="text-xs text-slate-500 mt-0.5 font-medium">
          Tailor BeeYou to your routine and communication needs.
        </p>
      </div>

      {/* Who is this account for? (Age Group) */}
      <div>
        <label htmlFor="reg-age-group" className="text-xs font-black uppercase tracking-wider text-slate-600 dark:text-slate-400 block mb-1">
          Who is this account for? (Age Group) *
        </label>
        <select
          id="reg-age-group"
          value={regChildAgeGroup}
          onChange={(e) => setRegChildAgeGroup(e.target.value as any)}
          className="w-full px-3.5 py-2.5 rounded-xl border border-stone-300 dark:border-slate-600 bg-slate-50 dark:bg-slate-900 font-bold text-xs"
        >
          <option value="kid">Kid (Ages 4-11)</option>
          <option value="teen">Teen (Ages 12-17)</option>
          <option value="adult">Adult (18+)</option>
        </select>
      </div>

      {isAdult ? (
        <div>
          <label htmlFor="reg-adult-name" className="text-xs font-black uppercase tracking-wider text-slate-600 dark:text-slate-400 block mb-1">
            Your Name *
          </label>
          <input
            id="reg-adult-name"
            type="text"
            value={regChildName}
            onChange={(e) => setRegChildName(e.target.value)}
            placeholder="e.g. Alex"
            className="w-full px-3.5 py-2.5 rounded-xl border border-stone-300 dark:border-slate-600 bg-slate-50 dark:bg-slate-900 font-bold text-xs"
            required
          />
        </div>
      ) : (
        <>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label htmlFor="reg-caregiver-name" className="text-xs font-black uppercase tracking-wider text-slate-600 dark:text-slate-400 block mb-1">
                Caregiver Name *
              </label>
              <input
                id="reg-caregiver-name"
                type="text"
                value={regCaregiverName}
                onChange={(e) => setRegCaregiverName(e.target.value)}
                placeholder="e.g. Parent or Guardian"
                className="w-full px-3.5 py-2.5 rounded-xl border border-stone-300 dark:border-slate-600 bg-slate-50 dark:bg-slate-900 font-bold text-xs"
                required
              />
            </div>

            <div>
              <label htmlFor="reg-child-name" className="text-xs font-black uppercase tracking-wider text-slate-600 dark:text-slate-400 block mb-1">
                Child's Name *
              </label>
              <input
                id="reg-child-name"
                type="text"
                value={regChildName}
                onChange={(e) => setRegChildName(e.target.value)}
                placeholder="e.g. Sam"
                className="w-full px-3.5 py-2.5 rounded-xl border border-stone-300 dark:border-slate-600 bg-slate-50 dark:bg-slate-900 font-bold text-xs"
                required
              />
            </div>
          </div>

          <div>
            <label className="text-xs font-black uppercase tracking-wider text-slate-600 dark:text-slate-400 block mb-1">
              Caregiver Role
            </label>
            <input
              type="text"
              value={regCaregiverRole}
              onChange={(e) => setRegCaregiverRole(e.target.value)}
              placeholder="Parent / Caregiver"
              className="w-full px-3.5 py-2.5 rounded-xl border border-stone-300 dark:border-slate-600 bg-slate-50 dark:bg-slate-900 font-bold text-xs"
            />
          </div>
        </>
      )}

      {/* Preferred Language Picker */}
      <div className="p-3 rounded-2xl bg-amber-50/70 dark:bg-slate-700/50 border border-amber-200 dark:border-slate-600">
        <label className="text-xs font-black uppercase tracking-wider text-amber-950 dark:text-amber-200 block mb-1.5">
          <span>App &amp; AAC Language / Idioma / Langue *</span>
        </label>
        <select
          value={regLanguage}
          onChange={(e) => {
            const newLang = e.target.value as AppLanguage;
            setRegLanguage(newLang);
            if (updateSettings) {
              updateSettings({ language: newLang });
            }
          }}
          className="w-full px-3.5 py-2.5 rounded-xl border border-amber-300 dark:border-slate-500 bg-white dark:bg-slate-900 font-bold text-xs cursor-pointer shadow-xs"
        >
          {SUPPORTED_LANGUAGES.map((lang) => (
            <option key={lang.code} value={lang.code}>
              {lang.name} — {lang.nativeName}
            </option>
          ))}
        </select>
        <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-1 font-medium">
          Sets the voice, AAC tiles, and app navigation to your preferred language.
        </p>
      </div>

      {/* AAC Communication Choice Card */}
      <div className="p-3.5 sm:p-4 rounded-2xl bg-amber-50/70 dark:bg-slate-700/50 border border-amber-200 dark:border-slate-600 space-y-2.5">
        <div>
          <label className="text-xs font-black uppercase tracking-wider text-amber-950 dark:text-amber-200 block">
            Does the person using this app need AAC (Speech Board &amp; Voices)? *
          </label>
          <p className="text-[11px] text-slate-500 dark:text-slate-400 font-medium mt-0.5">
            Choose whether to include the speech communication board and voice engine.
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
          <button
            type="button"
            onClick={() => {
              setRegNeedsAac(true);
              try { playChime('tap'); } catch {}
            }}
            className={`p-3 rounded-2xl border-2 text-left transition cursor-pointer relative ${
              regNeedsAac
                ? 'border-amber-500 bg-white dark:bg-slate-800 shadow-sm ring-2 ring-amber-400/30'
                : 'border-slate-200 dark:border-slate-700 bg-white/60 dark:bg-slate-800/40 opacity-70 hover:opacity-100'
            }`}
          >
            <div className="flex items-start gap-2.5">
              <div className="p-2 bg-amber-100 dark:bg-amber-950/60 rounded-xl shrink-0">
                <MessageSquare className="w-5 h-5 text-amber-700 dark:text-amber-400" />
              </div>
              <div className="min-w-0">
                <div className="flex items-center gap-1.5">
                  <span className="text-xs font-black text-slate-900 dark:text-white block">
                    Yes, Include AAC
                  </span>
                  {regNeedsAac && (
                    <span className="w-2 h-2 rounded-full bg-amber-500 shrink-0" />
                  )}
                </div>
                <p className="text-[10px] text-slate-500 dark:text-slate-400 font-medium mt-0.5 leading-snug">
                  Speech board, symbol talker &amp; voice engine for non-speaking users.
                </p>
              </div>
            </div>
          </button>

          <button
            type="button"
            onClick={() => {
              setRegNeedsAac(false);
              try { playChime('tap'); } catch {}
            }}
            className={`p-3 rounded-2xl border-2 text-left transition cursor-pointer relative ${
              !regNeedsAac
                ? 'border-indigo-500 bg-white dark:bg-slate-800 shadow-sm ring-2 ring-indigo-400/30'
                : 'border-slate-200 dark:border-slate-700 bg-white/60 dark:bg-slate-800/40 opacity-70 hover:opacity-100'
            }`}
          >
            <div className="flex items-start gap-2.5">
              <div className="p-2 bg-indigo-100 dark:bg-indigo-950/60 rounded-xl shrink-0">
                <Smile className="w-5 h-5 text-indigo-700 dark:text-indigo-400" />
              </div>
              <div className="min-w-0">
                <div className="flex items-center gap-1.5">
                  <span className="text-xs font-black text-slate-900 dark:text-white block">
                    No, Skip AAC
                  </span>
                  {!regNeedsAac && (
                    <span className="w-2 h-2 rounded-full bg-indigo-500 shrink-0" />
                  )}
                </div>
                <p className="text-[10px] text-slate-500 dark:text-slate-400 font-medium mt-0.5 leading-snug">
                  Lighter app with faster load time. AAC can be enabled anytime in settings.
                </p>
              </div>
            </div>
          </button>
        </div>
      </div>

      {/* PIN Field - Active only for minor child accounts */}
      {!isAdult && (
        <div>
          <div className="flex items-center justify-between mb-1">
            <label htmlFor="reg-pin-numeric" className="text-xs font-black uppercase tracking-wider text-slate-600 dark:text-slate-400">
              Caregiver PIN (to protect settings):
            </label>
            <span className="text-[11px] font-bold text-slate-400">
              {regPin.length}/4 digits
            </span>
          </div>
          <input
            id="reg-pin-numeric"
            name="caregiver_pin_numeric"
            type="password"
            inputMode="numeric"
            pattern="[0-9]*"
            maxLength={4}
            autoComplete="off"
            data-1p-ignore="true"
            data-lpignore="true"
            data-form-type="other"
            value={regPin}
            onChange={(e) => setRegPin(e.target.value.replace(/\D/g, '').slice(0, 4))}
            placeholder="Choose 4-digit PIN (default: 1234)"
            className="w-full px-3.5 py-2.5 rounded-xl border border-stone-300 dark:border-slate-600 bg-slate-50 dark:bg-slate-900 font-bold text-sm tracking-widest font-mono text-slate-900 dark:text-white"
          />
          <p className="text-[11px] text-slate-500 dark:text-slate-400 font-medium mt-1">
            Used to unlock Caregiver Hub, routines setup, and exit guided access. Default is 1234.
          </p>
        </div>
      )}

      {/* Verified Consent & Safety Compliance Checkbox */}
      <div className="p-3.5 rounded-2xl bg-slate-50 dark:bg-slate-700/60 border border-slate-200 dark:border-slate-600 space-y-2">
        <label className="flex items-start gap-3 cursor-pointer select-none">
          <input
            id="reg-consent-checkbox"
            type="checkbox"
            checked={regParentalConsent}
            onChange={(e) => setRegParentalConsent(e.target.checked)}
            className="mt-0.5 w-4 h-4 rounded border-slate-300 text-amber-500 focus:ring-amber-400 cursor-pointer"
            required
          />
          <div className="space-y-0.5">
            <span className="text-xs font-black text-slate-800 dark:text-slate-100 block">
              {isAdult
                ? 'Verified Age & Safety Compliance (18+) *'
                : 'Verified Parental Consent & Safety Compliance (COPPA / GDPR-K) *'}
            </span>
            <p className="text-[11px] text-slate-500 dark:text-slate-400 font-medium leading-relaxed">
              {isAdult
                ? 'I declare that I am 18 years of age or older, creating my personal account, and I agree to the Terms of Service and Privacy Policy.'
                : 'I declare that I am the parent, legal guardian, or authorized caregiver (18+), and I grant verified consent for this child profile and encrypted family sync in compliance with Apple Kids Category and Google Play Families guidelines.'}
            </p>
          </div>
        </label>
      </div>

      {regError && (
        <div className="p-3.5 rounded-2xl bg-rose-50 dark:bg-rose-950/40 border border-rose-300 dark:border-rose-800 text-rose-800 dark:text-rose-200 text-xs font-bold leading-relaxed space-y-1 animate-in fade-in">
          <div className="flex items-start gap-2">
            <AlertTriangle className="w-4 h-4 shrink-0 text-rose-600 mt-0.5" />
            <div className="flex-1">
              <p>{regError}</p>
            </div>
          </div>
        </div>
      )}

      <button
        type="button"
        onClick={onSubmit as any}
        disabled={regLoading}
        className="w-full py-3.5 rounded-2xl bg-amber-500 hover:bg-amber-600 active:scale-95 text-white font-black text-sm shadow-md transition cursor-pointer flex items-center justify-center gap-2"
      >
        {regLoading && <RefreshCw className="w-4 h-4 animate-spin" />}
        <span>{isAdult ? 'Complete & Create Account' : 'Complete & Create Family Space'}</span>
      </button>
    </div>
  );
};
