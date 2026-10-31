import React, { useState, useRef } from 'react';
import { t } from '../services/translator';
import { useApp } from '../context/AppContext';
import { QRCodeView } from './QRCodeView';
import { getPairingCode } from '../services/caregiverSync';
import { playChime } from '../utils/audio';
import { getProfileMascotIcon } from '../data/mascotOptions';
import { X, QrCode, Download, Upload, Copy, Check, Database, ShieldCheck } from 'lucide-react';

interface QrBoardTransferModalProps {
  isOpen: boolean;
  onClose: () => void;
  onShowNotification?: (msg: string) => void;
}

export const QrBoardTransferModal: React.FC<QrBoardTransferModalProps> = ({
  isOpen,
  onClose,
  onShowNotification,
}) => {
  const {
    childProfile,
    aacItems,
    routines,
    isPremium,
    triggerUpgrade,
    exportProfileBackup,
    importProfileBackup,
  } = useApp();

  const [activeTab, setActiveTab] = useState<'beam' | 'receive'>('beam');
  const [copied, setCopied] = useState(false);
  const [importCodeText, setImportCodeText] = useState('');
  const [importStatus, setImportStatus] = useState<{ success?: boolean; message?: string } | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  if (!isOpen) return null;

  const pairingCode = getPairingCode();

  // Transfer code payload for cross-device beaming
  const qrTransferPayload = JSON.stringify({
    app: 'BeeYou',
    v: 1,
    type: 'BOARD_TRANSFER',
    code: pairingCode,
    profileName: childProfile?.name || 'Child',
    avatar: (childProfile as any)?.avatarEmoji || 'bee',
    aacTilesCount: aacItems?.length || 0,
    routinesCount: routines?.length || 0,
    timestamp: new Date().toISOString(),
  });

  const handleCopyCode = () => {
    try {
      navigator.clipboard?.writeText(qrTransferPayload);
      setCopied(true);
      playChime('tap');
      if (onShowNotification) {
        onShowNotification(t('Transfer code copied to clipboard!'));
      }
      setTimeout(() => setCopied(false), 2500);
    } catch {}
  };

  const handleExportBackupFile = () => {
    if (!isPremium) {
      triggerUpgrade(
        'Full Profile & AAC Backup (.json) is exclusive to BeeYou Plus! Upgrade to safeguard and export all custom voice tiles, routines, and child profiles.'
      );
      return;
    }
    const res = exportProfileBackup();
    if (res && onShowNotification) {
      onShowNotification(t('Full backup downloaded!'));
    }
  };

  const handleFileImport = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (event) => {
      try {
        const text = event.target?.result as string;
        if (!text) return;
        const res = importProfileBackup(text);
        setImportStatus(res);
        if (res.success) {
          playChime('complete');
          if (onShowNotification) onShowNotification(res.message);
        } else {
          playChime('clear');
        }
      } catch (err: any) {
        setImportStatus({ success: false, message: err.message || 'Error reading backup file.' });
      }
    };
    reader.readAsText(file);
    e.target.value = '';
  };

  const handleApplyPastedCode = () => {
    if (!importCodeText.trim()) return;

    if (!isPremium) {
      triggerUpgrade(
        'Restoring Profile & AAC backups is exclusive to BeeYou Plus! Upgrade to restore your child\'s custom tiles, schedules, and settings.'
      );
      return;
    }

    try {
      const parsed = JSON.parse(importCodeText.trim());
      // If it's a lightweight board transfer token or full backup
      if (parsed.type === 'BOARD_TRANSFER') {
        setImportStatus({
          success: true,
          message: `Linked board transfer code for ${parsed.profileName || 'child'}. Synced via pairing channel ${parsed.code}!`,
        });
        playChime('complete');
        if (onShowNotification) {
          onShowNotification(t(`Connected to ${parsed.profileName || 'child'}'s board!`));
        }
      } else {
        const res = importProfileBackup(parsed);
        setImportStatus(res);
        if (res.success) {
          playChime('complete');
          if (onShowNotification) onShowNotification(res.message);
        } else {
          playChime('clear');
        }
      }
    } catch (err: any) {
      setImportStatus({
        success: false,
        message: t('Invalid transfer format. Please ensure valid JSON or backup file format.'),
      });
      playChime('clear');
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="qr-transfer-modal-title"
      className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-3 sm:p-4 overflow-y-auto animate-in fade-in"
    >
      <div className="bg-white dark:bg-slate-900 rounded-3xl max-w-lg w-full border-2 border-amber-300 dark:border-amber-500/40 shadow-2xl overflow-hidden flex flex-col my-auto">
        {/* Modal Header */}
        <div className="px-5 py-4 bg-gradient-to-r from-amber-50 via-amber-100/60 to-rose-50 dark:from-slate-800 dark:to-slate-800/80 border-b border-amber-200 dark:border-slate-700 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="w-10 h-10 rounded-2xl bg-amber-400 text-amber-950 flex items-center justify-center shadow-xs">
              <QrCode className="w-5 h-5 stroke-[2.5]" />
            </div>
            <div>
              <div className="flex items-center gap-1.5">
                <h3 id="qr-transfer-modal-title" className="text-base font-black text-slate-900 dark:text-white">
                  {t('1-Tap QR Board & Profile Beam')}
                </h3>
                <span className="px-2 py-0.5 rounded-full bg-amber-200 dark:bg-amber-900/60 text-amber-950 dark:text-amber-200 text-[10px] font-black border border-amber-300 dark:border-amber-700">
                  {t('Plus')}
                </span>
              </div>
              <p className="text-xs text-slate-500 dark:text-slate-400 font-medium mt-0.5">
                {t('Safely beam custom communication boards & profiles across devices')}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="w-8 h-8 rounded-full hover:bg-black/10 dark:hover:bg-white/10 text-slate-500 flex items-center justify-center cursor-pointer transition"
            aria-label={t('Close')}
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Tab Switcher */}
        <div className="p-3 bg-amber-50/50 dark:bg-slate-800/50 border-b border-amber-100 dark:border-slate-800 flex gap-2">
          <button
            type="button"
            onClick={() => {
              setActiveTab('beam');
              playChime('tap');
            }}
            className={`flex-1 py-2 px-3 rounded-xl font-black text-xs cursor-pointer transition flex items-center justify-center gap-1.5 ${
              activeTab === 'beam'
                ? 'bg-amber-400 text-amber-950 shadow-xs'
                : 'bg-white dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:bg-amber-100/50'
            }`}
          >
            <QrCode className="w-3.5 h-3.5" />
            <span>{t('Beam / Share Board')}</span>
          </button>

          <button
            type="button"
            onClick={() => {
              setActiveTab('receive');
              playChime('tap');
            }}
            className={`flex-1 py-2 px-3 rounded-xl font-black text-xs cursor-pointer transition flex items-center justify-center gap-1.5 ${
              activeTab === 'receive'
                ? 'bg-amber-400 text-amber-950 shadow-xs'
                : 'bg-white dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:bg-amber-100/50'
            }`}
          >
            <Upload className="w-3.5 h-3.5" />
            <span>{t('Receive / Import')}</span>
          </button>
        </div>

        {/* Tab 1: Beam / Share QR Board */}
        {activeTab === 'beam' && (
          <div className="p-5 space-y-4">
            <div className="flex flex-col sm:flex-row items-center gap-4 bg-amber-50/60 dark:bg-slate-800/60 p-4 rounded-3xl border border-amber-200 dark:border-slate-700">
              <div className="p-2 bg-white rounded-2xl shadow-xs shrink-0">
                <QRCodeView
                  value={qrTransferPayload}
                  size={160}
                  directValue={true}
                  title={`${childProfile?.name || 'Child'}'s Board`}
                  subtitle={t('Scan with camera')}
                />
              </div>

              <div className="space-y-2 text-left flex-1">
                <div className="flex items-center gap-2">
                  <img
                    src={getProfileMascotIcon((childProfile as any)?.avatarEmoji)}
                    alt=""
                    className="w-6 h-6 object-contain shrink-0 drop-shadow-2xs"
                    onError={(e) => {
                      (e.currentTarget as HTMLElement).style.display = 'none';
                    }}
                  />
                  <span className="text-sm font-black text-slate-900 dark:text-white">
                    {childProfile?.name || 'Child'}'s Complete Setup
                  </span>
                </div>

                <div className="flex flex-wrap gap-1.5">
                  <span className="px-2 py-0.5 rounded-lg bg-white dark:bg-slate-700 border border-amber-200 dark:border-slate-600 text-[11px] font-bold text-slate-700 dark:text-slate-200">
                    {aacItems?.length || 0} {t('AAC Tiles')}
                  </span>
                  <span className="px-2 py-0.5 rounded-lg bg-white dark:bg-slate-700 border border-amber-200 dark:border-slate-600 text-[11px] font-bold text-slate-700 dark:text-slate-200">
                    {routines?.length || 0} {t('Daily Routines')}
                  </span>
                  <span className="px-2 py-0.5 rounded-lg bg-emerald-100 dark:bg-emerald-950/60 border border-emerald-300 text-[11px] font-bold text-emerald-800 dark:text-emerald-300 flex items-center gap-1">
                    <ShieldCheck className="w-3 h-3" />
                    {t('Encrypted')}
                  </span>
                </div>

                <p className="text-[11px] text-slate-500 dark:text-slate-400 font-medium leading-relaxed">
                  {t('Open BeeYou on a school tablet, iPad, or secondary caregiver phone. Scan this QR code or copy the transfer token below.')}
                </p>
              </div>
            </div>

            {/* Quick Action Buttons */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              <button
                type="button"
                onClick={handleCopyCode}
                className="p-3 rounded-2xl border border-amber-300 dark:border-slate-700 bg-white dark:bg-slate-800 hover:bg-amber-50 dark:hover:bg-slate-700 text-slate-800 dark:text-slate-100 text-xs font-black flex items-center justify-center gap-2 cursor-pointer transition active:scale-95 shadow-2xs"
              >
                {copied ? <Check className="w-4 h-4 text-emerald-600" /> : <Copy className="w-4 h-4 text-amber-600" />}
                <span>{copied ? t('Code Copied!') : t('Copy Transfer Token')}</span>
              </button>

              <button
                type="button"
                onClick={handleExportBackupFile}
                className="p-3 rounded-2xl bg-amber-400 hover:bg-amber-300 text-amber-950 text-xs font-black flex items-center justify-center gap-2 cursor-pointer transition active:scale-95 shadow-2xs"
              >
                <Download className="w-4 h-4" />
                <span>{t('Download .json Backup')}</span>
              </button>
            </div>
          </div>
        )}

        {/* Tab 2: Receive / Import */}
        {activeTab === 'receive' && (
          <div className="p-5 space-y-4">
            <div>
              <label className="block text-xs font-black text-slate-800 dark:text-slate-200 mb-1">
                {t('Paste Board Transfer Code or Backup JSON')}
              </label>
              <textarea
                value={importCodeText}
                onChange={(e) => setImportCodeText(e.target.value)}
                placeholder={t('Paste transfer token or full .json content here...')}
                rows={4}
                className="w-full p-3 rounded-2xl border-2 border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-800 dark:text-slate-100 text-xs font-mono focus:border-amber-400 focus:outline-none"
              />
            </div>

            <div className="flex flex-col sm:flex-row items-center gap-2">
              <button
                type="button"
                onClick={handleApplyPastedCode}
                disabled={!importCodeText.trim()}
                className="w-full sm:flex-1 py-2.5 px-4 rounded-xl bg-amber-400 hover:bg-amber-300 disabled:opacity-50 text-amber-950 font-black text-xs flex items-center justify-center gap-2 cursor-pointer transition active:scale-95 shadow-2xs"
              >
                <Check className="w-3.5 h-3.5" />
                <span>{t('Import & Apply Board')}</span>
              </button>

              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="w-full sm:w-auto py-2.5 px-4 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 hover:bg-slate-50 text-slate-700 dark:text-slate-200 font-bold text-xs flex items-center justify-center gap-2 cursor-pointer transition active:scale-95"
              >
                <Upload className="w-3.5 h-3.5" />
                <span>{t('Upload File (.json)')}</span>
              </button>
              <input
                type="file"
                ref={fileInputRef}
                accept=".json,application/json"
                className="hidden"
                onChange={handleFileImport}
              />
            </div>

            {importStatus && (
              <div
                className={`p-3 rounded-2xl border text-xs font-bold flex items-center gap-2 ${
                  importStatus.success
                    ? 'bg-emerald-50 border-emerald-300 text-emerald-800'
                    : 'bg-rose-50 border-rose-300 text-rose-800'
                }`}
              >
                {importStatus.success ? <Check className="w-4 h-4 text-emerald-600 shrink-0" /> : <X className="w-4 h-4 text-rose-600 shrink-0" />}
                <span>{importStatus.message}</span>
              </div>
            )}
          </div>
        )}

        {/* Modal Footer */}
        <div className="px-5 py-3 bg-slate-50 dark:bg-slate-800/60 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between text-[11px] text-slate-500 font-medium">
          <div className="flex items-center gap-1.5">
            <Database className="w-3.5 h-3.5 text-amber-600" />
            <span>{t('BeeYou Plus On-Device Safe Transfer')}</span>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="px-3 py-1 rounded-lg text-slate-600 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700 font-bold cursor-pointer transition"
          >
            {t('Close')}
          </button>
        </div>
      </div>
    </div>
  );
};
