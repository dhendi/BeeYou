import React, { useEffect, useRef, useState } from 'react';
import { Camera, Upload, X, AlertCircle, Check, RotateCcw } from 'lucide-react';
import { extractPairingCodeFromScan } from '../../services/caregiverSync';
import { playChime } from '../../utils/audio';
import { triggerHaptic } from '../../services/haptics';
import { useModalFocus } from '../../hooks/useModalFocus';

interface PairingScannerModalProps {
  isOpen: boolean;
  onClose: () => void;
  onCodeScanned: (code: string) => void;
}

export const PairingScannerModal: React.FC<PairingScannerModalProps> = ({
  isOpen,
  onClose,
  onCodeScanned,
}) => {
  const [cameraError, setCameraError] = useState<string | null>(null);
  const [manualCode, setManualCode] = useState('');
  const [isCameraActive, setIsCameraActive] = useState(false);
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const scanTimerRef = useRef<any>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const modalRef = useRef<HTMLDivElement>(null);

  useModalFocus({
    isOpen,
    onClose: () => {
      stopCamera();
      onClose();
    },
    containerRef: modalRef,
    modalId: 'pairing-scanner',
    priority: 25,
  });

  const stopCamera = () => {
    if (scanTimerRef.current) {
      clearInterval(scanTimerRef.current);
      scanTimerRef.current = null;
    }
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((track) => track.stop());
      streamRef.current = null;
    }
    setIsCameraActive(false);
  };

  const handleDetected = (rawText: string) => {
    const clean = extractPairingCodeFromScan(rawText);
    if (clean && clean.length >= 3) {
      playChime('complete');
      triggerHaptic(30);
      stopCamera();
      onCodeScanned(clean);
    }
  };

  const startCamera = async () => {
    setCameraError(null);
    try {
      if (!navigator?.mediaDevices?.getUserMedia) {
        setCameraError('Camera access is not supported on this browser. You can enter the code manually or upload a photo.');
        return;
      }

      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: 'environment', width: { ideal: 1280 }, height: { ideal: 720 } },
      });

      streamRef.current = stream;
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
        await videoRef.current.play().catch(() => {});
      }
      setIsCameraActive(true);

      // Start BarcodeDetector scanning loop if supported
      if (typeof window !== 'undefined' && 'BarcodeDetector' in window) {
        try {
          const barcodeDetector = new (window as any).BarcodeDetector({ formats: ['qr_code'] });
          scanTimerRef.current = setInterval(async () => {
            if (videoRef.current && videoRef.current.readyState >= 2) {
              try {
                const barcodes = await barcodeDetector.detect(videoRef.current);
                if (barcodes && barcodes.length > 0) {
                  const rawValue = barcodes[0].rawValue;
                  if (rawValue) {
                    handleDetected(rawValue);
                  }
                }
              } catch {}
            }
          }, 300);
        } catch {
          // BarcodeDetector not fully initialized
        }
      }
    } catch (err: any) {
      console.warn('Camera access unavailable:', err);
      setCameraError('Camera permission was denied or camera is in use. Please enter code manually below or take a photo.');
      setIsCameraActive(false);
    }
  };

  useEffect(() => {
    if (isOpen) {
      startCamera();
    } else {
      stopCamera();
    }
    return () => {
      stopCamera();
    };
  }, [isOpen]);

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    try {
      if (typeof window !== 'undefined' && 'BarcodeDetector' in window) {
        const barcodeDetector = new (window as any).BarcodeDetector({ formats: ['qr_code'] });
        const img = new Image();
        img.src = URL.createObjectURL(file);
        await new Promise((res) => { img.onload = res; });
        const barcodes = await barcodeDetector.detect(img);
        if (barcodes && barcodes.length > 0) {
          const raw = barcodes[0].rawValue;
          if (raw) {
            handleDetected(raw);
            return;
          }
        }
      }
      setCameraError('Could not detect QR code in photo. Please enter code manually below.');
    } catch {
      setCameraError('Could not process photo. Please enter code manually below.');
    }
  };

  const handleManualSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!manualCode.trim()) return;
    handleDetected(manualCode.trim());
  };

  if (!isOpen) return null;

  return (
    <div
      ref={modalRef}
      className="fixed inset-0 z-[100] bg-slate-950/70 backdrop-blur-xs flex items-center justify-center p-4 animate-in fade-in duration-200"
      role="dialog"
      aria-modal="true"
      aria-labelledby="scanner-modal-title"
    >
      <div className="bg-white dark:bg-slate-900 rounded-3xl max-w-sm w-full p-5 sm:p-6 shadow-2xl border border-stone-200/80 dark:border-slate-800 space-y-4">
        {/* Header */}
        <div className="flex items-center justify-between pb-3 border-b border-stone-100 dark:border-slate-800">
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-xl bg-blue-100 dark:bg-blue-950/60 text-blue-600 dark:text-blue-400 flex items-center justify-center">
              <Camera className="w-4 h-4" />
            </div>
            <div>
              <h3 id="scanner-modal-title" className="text-sm font-black text-slate-900 dark:text-white">
                Scan Tablet QR Code
              </h3>
              <p className="text-[11px] text-stone-500 dark:text-slate-400">
                Point camera at the child's screen
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => {
              stopCamera();
              onClose();
            }}
            className="p-1.5 rounded-xl hover:bg-stone-100 dark:hover:bg-slate-800 text-stone-500 dark:text-slate-400 transition cursor-pointer"
            aria-label="Close scanner"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Viewfinder Window */}
        <div className="relative aspect-square w-full rounded-2xl overflow-hidden bg-slate-950 flex items-center justify-center border-2 border-stone-200 dark:border-slate-700">
          <video
            ref={videoRef}
            playsInline
            autoPlay
            muted
            className={`w-full h-full object-cover ${isCameraActive ? 'block' : 'hidden'}`}
          />

          {isCameraActive && (
            <div className="absolute inset-0 pointer-events-none flex items-center justify-center">
              {/* Target viewfinder box */}
              <div className="w-3/4 h-3/4 rounded-2xl border-2 border-amber-400/90 shadow-2xl relative">
                <div className="absolute top-0 left-0 right-0 h-0.5 bg-amber-400 animate-pulse shadow-md" />
              </div>
            </div>
          )}

          {!isCameraActive && (
            <div className="p-4 text-center space-y-2">
              <Camera className="w-8 h-8 text-stone-400 mx-auto" />
              <p className="text-xs text-stone-300 font-medium">
                {cameraError || 'Camera inactive. Point camera at child tablet or enter code manually.'}
              </p>
              {cameraError && (
                <button
                  type="button"
                  onClick={startCamera}
                  className="px-3 py-1.5 rounded-xl bg-slate-800 text-stone-200 text-xs font-bold hover:bg-slate-700 transition cursor-pointer inline-flex items-center gap-1.5"
                >
                  <RotateCcw className="w-3 h-3" />
                  <span>Retry Camera</span>
                </button>
              )}
            </div>
          )}
        </div>

        {/* Photo Upload & Manual Code Fallback */}
        <div className="space-y-3 pt-1">
          <input
            ref={fileInputRef}
            type="file"
            accept="image/*"
            capture="environment"
            onChange={handleFileUpload}
            className="hidden"
          />

          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            className="w-full py-2 px-3 rounded-xl bg-stone-100 hover:bg-stone-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-300 text-xs font-bold transition active:scale-95 cursor-pointer flex items-center justify-center gap-1.5"
          >
            <Upload className="w-3.5 h-3.5" />
            <span>Upload or Take Photo of QR</span>
          </button>

          <div className="relative flex items-center justify-center my-2">
            <div className="border-t border-stone-200 dark:border-slate-800 w-full" />
            <span className="bg-white dark:bg-slate-900 px-2 text-[10px] font-bold text-stone-400 dark:text-slate-500 uppercase tracking-wider absolute">
              Or Type Code
            </span>
          </div>

          <form onSubmit={handleManualSubmit} className="flex gap-2">
            <input
              type="text"
              value={manualCode}
              onChange={(e) => setManualCode(e.target.value.toUpperCase())}
              placeholder="e.g. BEE-K7P492"
              maxLength={10}
              className="w-full px-3 py-2 rounded-xl bg-stone-50 dark:bg-slate-800 border border-stone-200 dark:border-slate-700 text-xs font-mono uppercase tracking-wider text-slate-900 dark:text-white placeholder:text-stone-400 focus:outline-none focus:ring-2 focus:ring-amber-400"
            />
            <button
              type="submit"
              disabled={!manualCode.trim()}
              className="px-4 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 dark:bg-white dark:hover:bg-stone-200 text-white dark:text-slate-950 font-bold text-xs transition active:scale-95 disabled:opacity-40 shrink-0 cursor-pointer"
            >
              Connect
            </button>
          </form>
        </div>
      </div>
    </div>
  );
};
