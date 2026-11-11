import React from 'react';
import { 
  RefreshCw, 
  AlertTriangle, 
  Eye, 
  EyeOff, 
  Check, 
  ArrowRight,
  ChevronRight
} from 'lucide-react';

interface AuthRegisterStep1Props {
  regEmail: string;
  setRegEmail: (val: string) => void;
  regPassword: string;
  setRegPassword: (val: string) => void;
  regConfirmPassword: string;
  setRegConfirmPassword: (val: string) => void;
  showRegPassword: boolean;
  setShowRegPassword: (val: boolean) => void;
  showRegConfirmPassword: boolean;
  setShowRegConfirmPassword: (val: boolean) => void;
  regBackupEmail: string;
  setRegBackupEmail: (val: string) => void;
  regLoading: boolean;
  regError: string | null;
  googleAuthLoading: boolean;
  appleAuthLoading?: boolean;
  onGoogleAuth: () => void;
  onAppleAuth?: () => void;
  onProceedToStep2: () => void;
  onOpenTerms: () => void;
  onOpenPrivacy: () => void;
}

export const AuthRegisterStep1: React.FC<AuthRegisterStep1Props> = ({
  regEmail,
  setRegEmail,
  regPassword,
  setRegPassword,
  regConfirmPassword,
  setRegConfirmPassword,
  showRegPassword,
  setShowRegPassword,
  showRegConfirmPassword,
  setShowRegConfirmPassword,
  regBackupEmail,
  setRegBackupEmail,
  regLoading,
  regError,
  googleAuthLoading,
  appleAuthLoading = false,
  onGoogleAuth,
  onAppleAuth,
  onProceedToStep2,
  onOpenTerms,
  onOpenPrivacy,
}) => {
  return (
    <div className="space-y-4 animate-in fade-in">
      {/* Step Progress Tracker */}
      <div className="flex items-center justify-between pb-3 border-b border-stone-200 dark:border-slate-700">
        <div className="flex items-center gap-2">
          <span className="w-6 h-6 rounded-full flex items-center justify-center text-xs font-black bg-amber-500 text-white shadow-xs">
            1
          </span>
          <span className="text-xs font-bold text-slate-900 dark:text-white">
            Account
          </span>
          <ChevronRight className="w-3.5 h-3.5 text-slate-400" />
          <span className="w-6 h-6 rounded-full flex items-center justify-center text-xs font-black bg-slate-200 dark:bg-slate-700 text-slate-500 dark:text-slate-400">
            2
          </span>
          <span className="text-xs font-bold text-slate-400 dark:text-slate-500">
            Profile &amp; Setup
          </span>
        </div>

        <span className="text-[11px] font-bold text-slate-400">
          Step 1 of 2
        </span>
      </div>

      <div>
        <h3 className="text-base font-black text-slate-900 dark:text-white">
          Create Your BeeYou Account
        </h3>
        <p className="text-xs text-slate-500 mt-0.5 font-medium">
          Fast and secure. Use Google or your email to sync your schedules and routines.
        </p>
      </div>

      {/* Social Quick Sign Up */}
      <div className="space-y-2">
        {/* Apple Quick Sign Up */}
        {onAppleAuth && (
          <button
            type="button"
            onClick={onAppleAuth}
            disabled={regLoading || googleAuthLoading || appleAuthLoading}
            className="w-full py-3 rounded-2xl bg-black hover:bg-neutral-900 active:scale-95 text-white font-bold text-xs shadow-2xs transition cursor-pointer flex items-center justify-center gap-2.5"
          >
            {appleAuthLoading ? (
              <RefreshCw className="w-4 h-4 animate-spin text-white" />
            ) : (
              <svg className="w-4 h-4 fill-current" viewBox="0 0 24 24">
                <path d="M18.71 19.5c-.83 1.24-1.71 2.45-3.05 2.47-1.34.03-1.77-.79-3.29-.79-1.53 0-2 .77-3.27.82-1.31.05-2.3-1.32-3.14-2.53C4.25 17 2.94 12.45 4.7 9.39c.87-1.52 2.43-2.48 4.12-2.51 1.28-.02 2.5.87 3.29.87.78 0 2.26-1.07 3.81-.91.65.03 2.47.26 3.64 1.98-.09.06-2.17 1.28-2.15 3.81.03 3.02 2.65 4.03 2.68 4.04-.03.07-.42 1.44-1.38 2.83M15.97 6.37c.63-.77 1.06-1.84.94-2.91-.91.04-2.02.61-2.67 1.37-.58.67-1.08 1.76-.95 2.8.01 0 .03 0 .04 0 1.02 0 2.01-.49 2.64-1.26z"/>
              </svg>
            )}
            <span>{appleAuthLoading ? 'Connecting with Apple...' : 'Quick Sign Up with Apple'}</span>
          </button>
        )}

        {/* Google Quick Sign Up */}
        <button
          type="button"
          onClick={onGoogleAuth}
          disabled={regLoading || googleAuthLoading || appleAuthLoading}
          className="w-full py-3 rounded-2xl bg-white dark:bg-slate-700 hover:bg-slate-50 dark:hover:bg-slate-600 text-slate-800 dark:text-white font-bold text-xs border-2 border-stone-300 dark:border-slate-600 shadow-2xs transition active:scale-95 cursor-pointer flex items-center justify-center gap-2.5"
        >
          {googleAuthLoading ? (
            <RefreshCw className="w-4 h-4 animate-spin text-amber-500" />
          ) : (
            <svg className="w-4 h-4" viewBox="0 0 24 24">
              <path
                fill="#4285F4"
                d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
              />
              <path
                fill="#34A853"
                d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
              />
              <path
                fill="#FBBC05"
                d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.06H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.94l2.85-2.22.81-.63z"
              />
              <path
                fill="#EA4335"
                d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.06l3.66 2.84c.87-2.6 3.3-4.52 6.16-4.52z"
              />
            </svg>
          )}
          <span>{googleAuthLoading ? 'Connecting with Google...' : 'Quick Sign Up with Google'}</span>
        </button>
      </div>

      <div className="relative flex py-0.5 items-center">
        <div className="flex-grow border-t border-slate-200 dark:border-slate-700"></div>
        <span className="flex-shrink mx-3 text-slate-400 text-[11px] font-bold uppercase tracking-wider">or register with email</span>
        <div className="flex-grow border-t border-slate-200 dark:border-slate-700"></div>
      </div>

      <div>
        <label htmlFor="reg-email" className="text-xs font-black uppercase tracking-wider text-slate-600 dark:text-slate-400 block mb-1">
          Email Address *
        </label>
        <input
          id="reg-email"
          name="email"
          type="email"
          autoComplete="email"
          value={regEmail}
          onChange={(e) => setRegEmail(e.target.value)}
          placeholder="e.g. name@example.com"
          className="w-full px-3.5 py-2.5 rounded-xl border border-stone-300 dark:border-slate-600 bg-slate-50 dark:bg-slate-900 font-bold text-xs outline-none focus:border-amber-500"
          required
        />
      </div>

      {/* Password and Confirm Password */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        <div>
          <label htmlFor="reg-password" className="text-xs font-black uppercase tracking-wider text-slate-600 dark:text-slate-400 block mb-1">
            Account Password *
          </label>
          <div className="relative">
            <input
              id="reg-password"
              name="new-password"
              type={showRegPassword ? 'text' : 'password'}
              autoComplete="new-password"
              value={regPassword}
              onChange={(e) => setRegPassword(e.target.value)}
              placeholder="Min. 8 characters"
              className="w-full px-3.5 py-2.5 pr-10 rounded-xl border border-stone-300 dark:border-slate-600 bg-slate-50 dark:bg-slate-900 font-bold text-xs focus:border-amber-500 outline-none"
              required
              minLength={8}
            />
            <button
              type="button"
              onClick={() => setShowRegPassword(!showRegPassword)}
              className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 cursor-pointer p-0.5"
              aria-label={showRegPassword ? 'Hide password' : 'Show password'}
            >
              {showRegPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
            </button>
          </div>
        </div>

        <div>
          <div className="flex items-center justify-between mb-1">
            <label htmlFor="reg-confirm-password" className="text-xs font-black uppercase tracking-wider text-slate-600 dark:text-slate-400 block">
              Confirm Password *
            </label>
            {regConfirmPassword && regPassword === regConfirmPassword && (
              <span className="text-[10px] font-black text-emerald-600 dark:text-emerald-400 flex items-center gap-0.5">
                <Check className="w-3 h-3" /> Match
              </span>
            )}
            {regConfirmPassword && regPassword !== regConfirmPassword && (
              <span className="text-[10px] font-black text-rose-500">
                Does Not Match
              </span>
            )}
          </div>
          <div className="relative">
            <input
              id="reg-confirm-password"
              name="confirm-new-password"
              type={showRegConfirmPassword ? 'text' : 'password'}
              autoComplete="new-password"
              value={regConfirmPassword}
              onChange={(e) => setRegConfirmPassword(e.target.value)}
              placeholder="Re-enter password"
              className={`w-full px-3.5 py-2.5 pr-10 rounded-xl border font-bold text-xs outline-none transition-colors ${
                regConfirmPassword
                  ? regPassword === regConfirmPassword
                    ? 'border-emerald-400 bg-emerald-50/30 dark:bg-emerald-950/20'
                    : 'border-rose-400 bg-rose-50/30 dark:bg-rose-950/20'
                  : 'border-stone-300 dark:border-slate-600 bg-slate-50 dark:bg-slate-900 focus:border-amber-500'
              }`}
              required
              minLength={8}
            />
            <button
              type="button"
              onClick={() => setShowRegConfirmPassword(!showRegConfirmPassword)}
              className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 cursor-pointer p-0.5"
              aria-label={showRegConfirmPassword ? 'Hide password' : 'Show password'}
            >
              {showRegConfirmPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
            </button>
          </div>
        </div>
      </div>

      <div>
        <label htmlFor="reg-backup-email" className="text-xs font-black uppercase tracking-wider text-slate-600 dark:text-slate-400 block mb-1">
          Backup Recovery Email (Optional)
        </label>
        <input
          id="reg-backup-email"
          name="backup-email"
          type="email"
          autoComplete="email"
          value={regBackupEmail}
          onChange={(e) => setRegBackupEmail(e.target.value)}
          placeholder="e.g. secondary@gmail.com"
          className="w-full px-3.5 py-2.5 rounded-xl border border-stone-300 dark:border-slate-600 bg-slate-50 dark:bg-slate-900 font-bold text-xs outline-none focus:border-amber-500"
        />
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
        id="btn-step1-next"
        onClick={onProceedToStep2}
        className="w-full py-3.5 rounded-2xl bg-amber-500 hover:bg-amber-600 active:scale-95 text-white font-black text-sm shadow-md transition cursor-pointer flex items-center justify-center gap-2"
      >
        <span>Continue to Profile &amp; Setup</span>
        <ArrowRight className="w-4 h-4" />
      </button>

      <p className="text-[11px] text-center text-slate-500 dark:text-slate-400 font-medium pt-1">
        By continuing, you agree to BeeYou&apos;s{' '}
        <button
          type="button"
          onClick={onOpenTerms}
          className="underline text-amber-700 dark:text-amber-400 font-bold hover:text-amber-900 cursor-pointer"
        >
          Terms of Service
        </button>{' '}
        and{' '}
        <button
          type="button"
          onClick={onOpenPrivacy}
          className="underline text-amber-700 dark:text-amber-400 font-bold hover:text-amber-900 cursor-pointer"
        >
          Privacy Policy
        </button>.
      </p>
    </div>
  );
};
