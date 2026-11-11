import React from 'react';
import { RefreshCw, Eye, EyeOff } from 'lucide-react';

interface AuthLoginCardProps {
  loginEmail: string;
  setLoginEmail: (val: string) => void;
  loginPassword: string;
  setLoginPassword: (val: string) => void;
  showLoginPassword: boolean;
  setShowLoginPassword: (val: boolean) => void;
  loginDeviceRole: 'child' | 'caregiver';
  setLoginDeviceRole: (val: 'child' | 'caregiver') => void;
  loginLoading: boolean;
  loginError: string | null;
  googleAuthLoading: boolean;
  appleAuthLoading?: boolean;
  onSubmit: (e: React.FormEvent) => void;
  onGoogleAuth: () => void;
  onAppleAuth?: () => void;
  onForgotPassword: () => void;
  onOpenTerms: () => void;
  onOpenPrivacy: () => void;
  onReturnToSetup?: () => void;
}

export const AuthLoginCard: React.FC<AuthLoginCardProps> = ({
  loginEmail,
  setLoginEmail,
  loginPassword,
  setLoginPassword,
  showLoginPassword,
  setShowLoginPassword,
  loginDeviceRole,
  setLoginDeviceRole,
  loginLoading,
  loginError,
  googleAuthLoading,
  appleAuthLoading = false,
  onSubmit,
  onGoogleAuth,
  onAppleAuth,
  onForgotPassword,
  onOpenTerms,
  onOpenPrivacy,
  onReturnToSetup,
}) => {
  return (
    <form onSubmit={onSubmit} name="family_login" method="post" action="#" autoComplete="on" className="space-y-4 animate-in fade-in">
      <div className="p-5 rounded-3xl bg-white dark:bg-slate-800 border-2 border-stone-200 dark:border-slate-700 shadow-xs space-y-4">
        <div>
          <h3 className="text-base font-black text-slate-900 dark:text-white">
            Sign in to Your Family Space
          </h3>
          <p className="text-xs text-slate-500 mt-0.5 font-medium">
            Use the same shared email on both phone and tablet to link them automatically.
          </p>
        </div>

        <div>
          <label htmlFor="login-email" className="text-xs font-black uppercase tracking-wider text-slate-600 dark:text-slate-400 block mb-1">
            Family Email Address:
          </label>
          <input
            id="login-email"
            name="username"
            type="email"
            autoComplete="username"
            autoCapitalize="none"
            autoCorrect="off"
            spellCheck="false"
            value={loginEmail}
            onChange={(e) => setLoginEmail(e.target.value)}
            placeholder="e.g. family@gmail.com"
            className="w-full px-4 py-3 rounded-2xl border-2 border-stone-300 dark:border-slate-600 bg-slate-50 dark:bg-slate-900 font-bold text-sm focus:border-amber-500 outline-none"
            required
          />
        </div>

        <div>
          <div className="flex items-center justify-between mb-1">
            <label htmlFor="login-password" className="text-xs font-black uppercase tracking-wider text-slate-600 dark:text-slate-400">
              Account Password:
            </label>
            <button
              type="button"
              onClick={onForgotPassword}
              className="text-xs font-bold text-indigo-600 hover:text-indigo-800 dark:text-indigo-400 underline cursor-pointer"
            >
              Forgot password?
            </button>
          </div>
          <div className="relative">
            <input
              id="login-password"
              name="password"
              type={showLoginPassword ? 'text' : 'password'}
              autoComplete="current-password"
              autoCapitalize="none"
              autoCorrect="off"
              spellCheck="false"
              value={loginPassword}
              onChange={(e) => setLoginPassword(e.target.value)}
              placeholder="••••••••"
              className="w-full px-4 py-3 pr-12 rounded-2xl border-2 border-stone-300 dark:border-slate-600 bg-slate-50 dark:bg-slate-900 font-bold text-sm focus:border-amber-500 outline-none"
              required
            />
            <button
              type="button"
              onClick={() => setShowLoginPassword(!showLoginPassword)}
              className="absolute right-3.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 cursor-pointer p-1"
              aria-label={showLoginPassword ? 'Hide password' : 'Show password'}
            >
              {showLoginPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
            </button>
          </div>
        </div>

        {/* Select Device Role */}
        <div>
          <label className="text-xs font-black uppercase tracking-wider text-slate-600 dark:text-slate-400 block mb-1.5">
            How are you using this device?
          </label>
          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={() => setLoginDeviceRole('child')}
              className={`p-3 rounded-2xl border-2 text-left transition cursor-pointer ${
                loginDeviceRole === 'child'
                  ? 'border-amber-500 bg-amber-50 dark:bg-slate-700 font-bold text-amber-950 dark:text-amber-200'
                  : 'border-slate-200 dark:border-slate-700 opacity-70'
              }`}
            >
              <span className="text-xs font-black block">Child's Tablet</span>
              <span className="text-[10px] text-slate-500 block">Schedules &amp; AAC</span>
            </button>

            <button
              type="button"
              onClick={() => setLoginDeviceRole('caregiver')}
              className={`p-3 rounded-2xl border-2 text-left transition cursor-pointer ${
                loginDeviceRole === 'caregiver'
                  ? 'border-indigo-500 bg-indigo-50 dark:bg-slate-700 font-bold text-indigo-950 dark:text-indigo-200'
                  : 'border-slate-200 dark:border-slate-700 opacity-70'
              }`}
            >
              <span className="text-xs font-black block">Caregiver's Phone</span>
              <span className="text-[10px] text-slate-500 block">Command Hub &amp; Alerts</span>
            </button>
          </div>
        </div>

        {loginError && (
          <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-800 text-xs font-bold">
            <span>{loginError}</span>
          </div>
        )}

        <button
          type="submit"
          disabled={loginLoading}
          className="w-full py-3.5 rounded-2xl bg-indigo-600 hover:bg-indigo-700 text-white font-black text-sm shadow-md transition active:scale-95 cursor-pointer flex items-center justify-center gap-2"
        >
          {loginLoading && <RefreshCw className="w-4 h-4 animate-spin" />}
          <span>Sign In to Family Space</span>
        </button>

        <div className="relative flex py-1 items-center">
          <div className="flex-grow border-t border-slate-200 dark:border-slate-700"></div>
          <span className="flex-shrink mx-3 text-slate-400 text-xs font-bold uppercase tracking-wider">or</span>
          <div className="flex-grow border-t border-slate-200 dark:border-slate-700"></div>
        </div>

        {/* Social Sign-In Buttons */}
        <div className="space-y-2">
          {/* Apple Sign In Button */}
          {onAppleAuth && (
            <button
              type="button"
              onClick={onAppleAuth}
              disabled={loginLoading || googleAuthLoading || appleAuthLoading}
              className="w-full py-3 rounded-2xl bg-black hover:bg-neutral-900 active:scale-95 text-white font-bold text-xs shadow-2xs transition cursor-pointer flex items-center justify-center gap-2.5"
            >
              {appleAuthLoading ? (
                <RefreshCw className="w-4 h-4 animate-spin text-white" />
              ) : (
                <svg className="w-4 h-4 fill-current" viewBox="0 0 24 24">
                  <path d="M18.71 19.5c-.83 1.24-1.71 2.45-3.05 2.47-1.34.03-1.77-.79-3.29-.79-1.53 0-2 .77-3.27.82-1.31.05-2.3-1.32-3.14-2.53C4.25 17 2.94 12.45 4.7 9.39c.87-1.52 2.43-2.48 4.12-2.51 1.28-.02 2.5.87 3.29.87.78 0 2.26-1.07 3.81-.91.65.03 2.47.26 3.64 1.98-.09.06-2.17 1.28-2.15 3.81.03 3.02 2.65 4.03 2.68 4.04-.03.07-.42 1.44-1.38 2.83M15.97 6.37c.63-.77 1.06-1.84.94-2.91-.91.04-2.02.61-2.67 1.37-.58.67-1.08 1.76-.95 2.8.01 0 .03 0 .04 0 1.02 0 2.01-.49 2.64-1.26z"/>
                </svg>
              )}
              <span>{appleAuthLoading ? 'Connecting with Apple...' : 'Continue with Apple'}</span>
            </button>
          )}

          {/* Google Sign In Button */}
          <button
            type="button"
            onClick={onGoogleAuth}
            disabled={loginLoading || googleAuthLoading || appleAuthLoading}
            className="w-full py-3 rounded-2xl bg-white dark:bg-slate-700 hover:bg-slate-50 dark:hover:bg-slate-600 text-slate-800 dark:text-white font-bold text-xs border-2 border-stone-300 dark:border-slate-600 shadow-2xs transition active:scale-95 cursor-pointer flex items-center justify-center gap-2.5"
          >
            {googleAuthLoading ? (
              <RefreshCw className="w-4 h-4 animate-spin text-indigo-600" />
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
            <span>{googleAuthLoading ? 'Connecting with Google...' : 'Continue with Google'}</span>
          </button>
        </div>

        <div className="flex flex-col items-center justify-center gap-2 pt-1">
          {onReturnToSetup && (
            <button
              type="button"
              onClick={onReturnToSetup}
              className="text-xs font-bold text-slate-500 hover:text-slate-800 dark:hover:text-slate-200 underline cursor-pointer"
            >
              ← Back to setup
            </button>
          )}

          <p className="text-[11px] text-center text-slate-500 dark:text-slate-400 font-medium">
            By signing in, you agree to BeeYou&apos;s{' '}
            <button
              type="button"
              onClick={onOpenPrivacy}
              className="underline text-indigo-600 dark:text-indigo-400 font-bold hover:text-indigo-800 cursor-pointer"
            >
              Privacy Policy (COPPA)
            </button>{' '}
            and{' '}
            <button
              type="button"
              onClick={onOpenTerms}
              className="underline text-indigo-600 dark:text-indigo-400 font-bold hover:text-indigo-800 cursor-pointer"
            >
              Terms of Service
            </button>.
          </p>
        </div>
      </div>
    </form>
  );
};
