import React, { useRef } from 'react';
import { RefreshCw, Trash2, AlertTriangle, Check, X } from 'lucide-react';
import { AccountDeletionResult } from '../../services/authService';
import { useModalFocus } from '../../hooks/useModalFocus';

interface AccountDeletionModalProps {
  isOpen: boolean;
  hasActiveSubscription: boolean;
  deletePassword: string;
  setDeletePassword: (val: string) => void;
  deleteLoading: boolean;
  deleteError: string | null;
  deleteResult: AccountDeletionResult | null;
  acknowledgedSubNotice: boolean;
  setAcknowledgedSubNotice: (val: boolean) => void;
  onClose: () => void;
  onExecuteDelete: (e: React.FormEvent) => void;
  openerRef?: React.RefObject<HTMLElement | null> | HTMLElement | null;
}

export const AccountDeletionModal: React.FC<AccountDeletionModalProps> = ({
  isOpen,
  hasActiveSubscription,
  deletePassword,
  setDeletePassword,
  deleteLoading,
  deleteError,
  deleteResult,
  acknowledgedSubNotice,
  setAcknowledgedSubNotice,
  onClose,
  onExecuteDelete,
  openerRef,
}) => {
  const modalRef = useRef<HTMLDivElement>(null);

  useModalFocus({
    isOpen,
    onClose,
    containerRef: modalRef,
    openerRef,
    modalId: 'account-deletion',
    priority: 50,
  });

  if (!isOpen) return null;

  return (
    <div
      ref={modalRef}
      role="dialog"
      aria-modal="true"
      aria-label="Permanently Delete Account"
      className="fixed inset-0 z-[100050] bg-slate-950/70 backdrop-blur-xs flex items-center justify-center p-3 sm:p-4 overflow-y-auto animate-in fade-in"
    >
      <form onSubmit={onExecuteDelete} className="relative w-full max-w-lg p-5 rounded-3xl bg-rose-50 dark:bg-rose-950 border-2 border-rose-300 dark:border-rose-800 text-rose-950 dark:text-rose-200 space-y-4 shadow-2xl animate-in zoom-in-95">
      <div className="flex items-start justify-between">
        <div>
          <div className="flex items-center gap-1.5">
            <Trash2 className="w-4 h-4 text-rose-600 shrink-0" />
            <span className="text-xs font-black uppercase tracking-wider block text-rose-900 dark:text-rose-200">
              Permanently Delete Account &amp; All Data (Apple Guideline 5.1.1v)
            </span>
          </div>
          <p className="text-[11px] text-rose-800 dark:text-rose-300 font-medium mt-1 leading-relaxed">
            This will permanently delete your family login credentials, uploaded custom icons and media, cloud databases, backend server sessions, and wipe all local storage from this device. <strong>This action cannot be undone.</strong>
          </p>
        </div>
        <button
          type="button"
          onClick={onClose}
          className="text-xs font-bold text-rose-600 hover:text-rose-800 dark:text-rose-300 px-2 py-1 rounded-lg hover:bg-rose-100 dark:hover:bg-rose-900/40 transition cursor-pointer"
        >
          Cancel
        </button>
      </div>

      {/* Active Subscription & Billing Obligations Notice */}
      {hasActiveSubscription && (
        <div className="p-3 rounded-xl bg-amber-50 dark:bg-amber-950/70 border border-amber-300 dark:border-amber-700 text-amber-950 dark:text-amber-100 space-y-2">
          <div className="flex items-start gap-2">
            <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
            <div className="space-y-1 text-xs">
              <p className="font-black text-amber-900 dark:text-amber-200">
                Active Subscription / Free Trial Notice
              </p>
              <p className="text-[11px] text-amber-800 dark:text-amber-300 leading-relaxed font-medium">
                Deleting your account immediately terminates your BeeYou in-app membership. However, subscriptions purchased via Apple App Store or Google Play Billing must be cancelled directly in your device store settings to prevent ongoing recurring billing by Apple or Google.
              </p>
              <div className="flex flex-wrap items-center gap-2 pt-1">
                <a
                  href="https://apps.apple.com/account/subscriptions"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-white dark:bg-slate-800 border border-amber-400 dark:border-amber-700 text-[11px] font-bold text-amber-950 dark:text-amber-200 hover:bg-amber-100 dark:hover:bg-slate-700 transition"
                >
                  <span>Manage Apple Subscriptions</span>
                </a>
                <a
                  href="https://play.google.com/store/account/subscriptions"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-white dark:bg-slate-800 border border-amber-400 dark:border-amber-700 text-[11px] font-bold text-amber-950 dark:text-amber-200 hover:bg-amber-100 dark:hover:bg-slate-700 transition"
                >
                  <span>Manage Google Play Subscriptions</span>
                </a>
              </div>
              <label className="flex items-center gap-2 pt-1.5 cursor-pointer text-[11px] font-bold text-amber-950 dark:text-amber-200">
                <input
                  type="checkbox"
                  checked={acknowledgedSubNotice}
                  onChange={(e) => setAcknowledgedSubNotice(e.target.checked)}
                  className="rounded border-amber-400 text-amber-600 focus:ring-amber-500 cursor-pointer"
                />
                <span>I acknowledge and have reviewed my app store subscription obligations.</span>
              </label>
            </div>
          </div>
        </div>
      )}

      <div className="space-y-1">
        <label className="text-[11px] font-bold text-rose-900 dark:text-rose-200 block">
          Confirm Account Password:
        </label>
        <input
          type="password"
          required
          value={deletePassword}
          onChange={(e) => setDeletePassword(e.target.value)}
          placeholder="Enter account password to confirm permanent deletion"
          className="w-full px-3 py-2 rounded-lg border border-rose-300 dark:border-rose-700 bg-white dark:bg-slate-900 text-slate-800 dark:text-slate-100 text-xs font-medium focus:outline-rose-500"
        />
      </div>

      {deleteError && (
        <p className="text-[11px] font-bold text-rose-700 dark:text-rose-300 bg-rose-100 dark:bg-rose-900/40 p-2.5 rounded-lg border border-rose-300 dark:border-rose-800">
          {deleteError}
        </p>
      )}

      {/* Deletion Step-by-Step Audit Results */}
      {deleteResult && deleteResult.steps && deleteResult.steps.length > 0 && (
        <div className="p-3 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 space-y-2 text-xs">
          <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-800 pb-1.5">
            <span className="font-black text-[11px] uppercase tracking-wider text-slate-700 dark:text-slate-300">
              Deletion Lifecycle Progress
            </span>
            <span className={`text-[10px] font-black px-2 py-0.5 rounded-full ${
              deleteResult.success 
                ? 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300' 
                : 'bg-rose-100 text-rose-800 dark:bg-rose-950 dark:text-rose-300'
            }`}>
              {deleteResult.success ? 'Purge Complete' : 'Action Required'}
            </span>
          </div>

          <div className="space-y-1.5">
            {deleteResult.steps.map((st, idx) => (
              <div key={idx} className="flex items-start justify-between gap-2 text-[11px]">
                <div className="flex items-center gap-1.5">
                  {st.status === 'completed' && <Check className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400 stroke-[3]" />}
                  {st.status === 'failed' && <X className="w-3.5 h-3.5 text-rose-600 dark:text-rose-400 stroke-[3]" />}
                  {st.status === 'skipped' && <span className="text-slate-400 font-bold">—</span>}
                  <span className={st.status === 'failed' ? 'font-bold text-rose-700 dark:text-rose-400' : 'text-slate-700 dark:text-slate-300'}>
                    {st.label}
                  </span>
                </div>
                {st.details && (
                  <span className="text-[10px] text-slate-400 shrink-0">
                    {st.details}
                  </span>
                )}
                {st.error && (
                  <span className="text-[10px] text-rose-600 dark:text-rose-400 font-bold text-right shrink-0 max-w-[200px]">
                    {st.error}
                  </span>
                )}
              </div>
            ))}
          </div>

          {deleteResult.partialFailure && (
            <div className="mt-2 pt-2 border-t border-slate-100 dark:border-slate-800 space-y-1.5">
              <div className="flex items-start gap-1.5 text-amber-700 dark:text-amber-400 font-bold text-[11px]">
                <AlertTriangle className="w-3.5 h-3.5 shrink-0 mt-0.5" />
                <span>Action Required to Complete Deletion</span>
              </div>
              <p className="text-[10px] text-slate-600 dark:text-slate-400 leading-relaxed font-medium">
                {deleteResult.actionRequired || 'Some account items could not be completely purged from remote storage.'}
              </p>
              <button
                type="submit"
                disabled={deleteLoading}
                className="mt-1 px-3 py-1 rounded-lg bg-amber-600 hover:bg-amber-700 text-white font-bold text-[11px] transition cursor-pointer"
              >
                Retry Remaining Steps
              </button>
            </div>
          )}
        </div>
      )}

      <button
        type="submit"
        disabled={deleteLoading || (hasActiveSubscription && !acknowledgedSubNotice)}
        className="w-full py-2.5 rounded-xl bg-rose-600 hover:bg-rose-700 text-white font-black text-xs transition cursor-pointer flex items-center justify-center gap-2 disabled:opacity-50"
      >
        {deleteLoading && <RefreshCw className="w-3.5 h-3.5 animate-spin" />}
        <span>Permanently Delete Account &amp; Wipe Everything</span>
      </button>
    </form>
  </div>
);
};
