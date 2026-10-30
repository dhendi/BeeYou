import React from 'react';
import { RefreshCw } from 'lucide-react';

interface AuthForgotPasswordCardProps {
  forgotInput: string;
  setForgotInput: (val: string) => void;
  forgotLoading: boolean;
  forgotError: string | null;
  forgotSuccess: string | null;
  onSubmit: (e: React.FormEvent) => void;
  onReturnToLogin: () => void;
}

export const AuthForgotPasswordCard: React.FC<AuthForgotPasswordCardProps> = ({
  forgotInput,
  setForgotInput,
  forgotLoading,
  forgotError,
  forgotSuccess,
  onSubmit,
  onReturnToLogin,
}) => {
  return (
    <form onSubmit={onSubmit} className="space-y-4 animate-in fade-in">
      <div className="p-5 rounded-3xl bg-white dark:bg-slate-800 border-2 border-stone-200 dark:border-slate-700 shadow-xs space-y-4">
        <div>
          <h3 className="text-base font-black text-slate-900 dark:text-white">
            Recover Family Account &amp; PIN
          </h3>
          <p className="text-xs text-slate-500 mt-0.5 font-medium leading-relaxed">
            Enter your primary family email or your registered backup recovery email. We will send you a secure link to reset your password and choose a new Caregiver PIN.
          </p>
        </div>

        <div>
          <label className="text-xs font-black uppercase tracking-wider text-slate-600 dark:text-slate-400 block mb-1">
            Primary or Backup Recovery Email:
          </label>
          <input
            type="email"
            value={forgotInput}
            onChange={(e) => setForgotInput(e.target.value)}
            placeholder="e.g. family@gmail.com or secondary@gmail.com"
            className="w-full px-4 py-3 rounded-2xl border-2 border-stone-300 dark:border-slate-600 bg-slate-50 dark:bg-slate-900 font-bold text-sm focus:border-indigo-500 outline-none"
            required
            autoFocus
          />
          <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-1 font-medium">
            Forgot your primary email? Enter your backup email and we will locate your family space.
          </p>
        </div>

        {forgotError && (
          <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-800 text-xs font-bold">
            <span>{forgotError}</span>
          </div>
        )}

        {forgotSuccess && (
          <div className="p-3.5 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-900 text-xs font-bold space-y-1">
            <p className="font-black text-emerald-950">Reset Link Dispatched</p>
            <p className="font-normal text-emerald-800 leading-snug">{forgotSuccess}</p>
            <p className="font-normal text-emerald-700 text-[11px] pt-1">
              Check your inbox or spam folder. When you click the link and sign back in, you will be prompted to set a new 4-digit PIN!
            </p>
          </div>
        )}

        <button
          type="submit"
          disabled={forgotLoading}
          className="w-full py-3.5 rounded-2xl bg-indigo-600 hover:bg-indigo-700 text-white font-black text-sm shadow-md transition active:scale-95 cursor-pointer flex items-center justify-center gap-2"
        >
          {forgotLoading && <RefreshCw className="w-4 h-4 animate-spin" />}
          <span>Send Password &amp; PIN Reset Link</span>
        </button>

        <div className="flex items-center justify-center pt-2">
          <button
            type="button"
            onClick={onReturnToLogin}
            className="text-xs font-bold text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white underline cursor-pointer"
          >
            Return to Sign In
          </button>
        </div>
      </div>
    </form>
  );
};
