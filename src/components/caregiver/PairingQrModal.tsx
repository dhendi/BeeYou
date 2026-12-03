import React, { useState } from 'react';
import { QRCodeView } from '../QRCodeView';
import { QrCode, Copy, Check, Link, X } from 'lucide-react';
import { playChime } from '../../utils/audio';
import { triggerHaptic } from '../../services/haptics';
import { useModalFocus } from '../../hooks/useModalFocus';

interface PairingQrModalProps {
  isOpen: boolean;
  onClose: () => void;
  pairingCode: string;
  childName?: string;
}

export const PairingQrModal: React.FC<PairingQrModalProps> = ({
  isOpen,
  onClose,
  pairingCode,
  childName = 'Child',
}) => {
  const [copiedLink, setCopiedLink] = useState(false);
  const [copiedCode, setCopiedCode] = useState(false);
  const modalRef = React.useRef<HTMLDivElement>(null);

  useModalFocus({
    isOpen,
    onClose,
    containerRef: modalRef,
    modalId: 'pairing-qr',
    priority: 25,
  });

  if (!isOpen) return null;

  const pairingUrl = typeof window !== 'undefined'
    ? `${window.location.origin}/?role=caregiver&pair=${encodeURIComponent(pairingCode)}`
    : `https://beeyouapp.com/?role=caregiver&pair=${encodeURIComponent(pairingCode)}`;

  const handleCopyLink = () => {
    playChime('tap');
    triggerHaptic(15);
    if (navigator?.clipboard) {
      navigator.clipboard.writeText(pairingUrl);
      setCopiedLink(true);
      setTimeout(() => setCopiedLink(false), 2000);
    }
  };

  const handleCopyCode = () => {
    playChime('tap');
    triggerHaptic(15);
    if (navigator?.clipboard) {
      navigator.clipboard.writeText(pairingCode);
      setCopiedCode(true);
      setTimeout(() => setCopiedCode(false), 2000);
    }
  };

  return (
    <div
      ref={modalRef}
      className="fixed inset-0 z-[100] bg-slate-950/60 backdrop-blur-xs flex items-center justify-center p-4 animate-in fade-in duration-200"
      role="dialog"
      aria-modal="true"
      aria-labelledby="qr-modal-title"
    >
      <div className="bg-white dark:bg-slate-900 rounded-3xl max-w-sm w-full p-6 shadow-2xl border border-stone-200/80 dark:border-slate-800 space-y-4">
        {/* Header */}
        <div className="flex items-center justify-between pb-3 border-b border-stone-100 dark:border-slate-800">
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-xl bg-amber-100 dark:bg-amber-950/60 text-amber-700 dark:text-amber-400 flex items-center justify-center">
              <QrCode className="w-4 h-4" />
            </div>
            <div>
              <h3 id="qr-modal-title" className="text-sm font-black text-slate-900 dark:text-white">
                Pairing QR Code
              </h3>
              <p className="text-[11px] text-stone-500 dark:text-slate-400">
                Link to {childName}'s device
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-xl hover:bg-stone-100 dark:hover:bg-slate-800 text-stone-500 dark:text-slate-400 transition cursor-pointer"
            aria-label="Close modal"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* QR Code Container */}
        <div className="flex flex-col items-center justify-center p-3 rounded-2xl bg-stone-50 dark:bg-slate-800/50 border border-stone-200/60 dark:border-slate-700/60">
          <QRCodeView value={pairingUrl} size={180} />
          <div className="mt-3 text-center">
            <span className="text-[10px] font-bold uppercase tracking-wider text-stone-400 dark:text-slate-500">
              4-Character Pairing Code
            </span>
            <div className="text-xl font-black font-mono tracking-widest text-slate-900 dark:text-white mt-0.5">
              {pairingCode}
            </div>
          </div>
        </div>

        <p className="text-xs text-center text-stone-600 dark:text-slate-300 leading-relaxed">
          Point a phone or tablet camera at this QR code to submit a pairing request. Companion approval is required before live synchronization begins.
        </p>

        {/* Action Buttons */}
        <div className="space-y-2 pt-1">
          <button
            type="button"
            onClick={handleCopyLink}
            className="w-full py-2.5 px-4 rounded-xl bg-slate-900 hover:bg-slate-800 dark:bg-white dark:hover:bg-stone-200 text-white dark:text-slate-950 text-xs font-black transition active:scale-95 cursor-pointer flex items-center justify-center gap-2 shadow-xs"
          >
            {copiedLink ? <Check className="w-3.5 h-3.5 text-emerald-400 dark:text-emerald-600" /> : <Link className="w-3.5 h-3.5" />}
            <span>{copiedLink ? 'Link Copied!' : 'Copy Direct Pairing Link'}</span>
          </button>

          <button
            type="button"
            onClick={handleCopyCode}
            className="w-full py-2.5 px-4 rounded-xl bg-stone-100 hover:bg-stone-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 text-xs font-bold transition active:scale-95 cursor-pointer flex items-center justify-center gap-2"
          >
            {copiedCode ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5" />}
            <span>{copiedCode ? 'Code Copied!' : 'Copy Code Only'}</span>
          </button>
        </div>
      </div>
    </div>
  );
};
