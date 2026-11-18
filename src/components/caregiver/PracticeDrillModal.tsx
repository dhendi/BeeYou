import React, { useState } from 'react';
import {
  ShieldCheck,
  ShieldAlert,
  AlertTriangle,
  Volume2,
  CheckCircle2,
  ArrowRight,
  RotateCcw,
  X,
  Smartphone,
  Tablet,
  Check
} from 'lucide-react';
import { playChime } from '../../utils/audio';
import { triggerHaptic } from '../../services/haptics';
import { useModalFocus } from '../../hooks/useModalFocus';

interface PracticeDrillModalProps {
  isOpen: boolean;
  onClose: () => void;
  childName: string;
  onDrillCompleted: () => void;
}

const DRILL_REASSURANCES = [
  { id: 'on_my_way', label: "I'm on my way", text: "I'm on my way right now. Stay right there." },
  { id: 'breathe', label: "Take slow breaths", text: "Take slow deep breaths with me. You are safe." },
  { id: 'you_are_safe', label: "You are safe", text: "You are safe. I am right here with you." },
  { id: 'hear_you', label: "I hear you", text: "I hear you. Help is coming immediately." },
];

export const PracticeDrillModal: React.FC<PracticeDrillModalProps> = ({
  isOpen,
  onClose,
  childName,
  onDrillCompleted,
}) => {
  const [step, setStep] = useState<1 | 2 | 3 | 4>(1);
  const [sosFired, setSosFired] = useState(false);
  const [selectedReply, setSelectedReply] = useState<string>("I'm on my way right now. Stay right there.");
  const [isSpeaking, setIsSpeaking] = useState(false);
  const modalRef = React.useRef<HTMLDivElement>(null);

  useModalFocus({
    isOpen,
    onClose,
    containerRef: modalRef,
    modalId: 'practice-drill',
    priority: 25,
  });

  if (!isOpen) return null;

  const handleSimulateSos = () => {
    playChime('alert');
    triggerHaptic(50);
    setSosFired(true);
  };

  const handleSelectReply = (text: string) => {
    playChime('tap');
    triggerHaptic(15);
    setSelectedReply(text);
  };

  const handleSpeechPreview = () => {
    playChime('tap');
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      window.speechSynthesis.cancel();
      const utterance = new SpeechSynthesisUtterance(`Caregiver says: ${selectedReply}`);
      utterance.rate = 0.9;
      utterance.pitch = 1.0;
      setIsSpeaking(true);
      utterance.onend = () => setIsSpeaking(false);
      utterance.onerror = () => setIsSpeaking(false);
      window.speechSynthesis.speak(utterance);
    }
  };

  const handleFinishDrill = () => {
    playChime('complete');
    triggerHaptic(35);
    onDrillCompleted();
    onClose();
  };

  const handleRestart = () => {
    playChime('tap');
    setStep(1);
    setSosFired(false);
    setSelectedReply("I'm on my way right now. Stay right there.");
    setIsSpeaking(false);
  };

  return (
    <div
      ref={modalRef}
      className="fixed inset-0 z-[100] bg-slate-950/70 backdrop-blur-xs flex items-center justify-center p-4 animate-in fade-in duration-200"
      role="dialog"
      aria-modal="true"
      aria-labelledby="practice-drill-title"
    >
      <div className="bg-white dark:bg-slate-900 rounded-3xl max-w-lg w-full p-5 sm:p-6 shadow-2xl border border-stone-200/80 dark:border-slate-800 space-y-5">
        {/* Header & Progress Indicator */}
        <div className="space-y-3 pb-3 border-b border-stone-100 dark:border-slate-800">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <div className="w-8 h-8 rounded-xl bg-emerald-100 dark:bg-emerald-950/60 text-emerald-600 dark:text-emerald-400 flex items-center justify-center">
                <ShieldCheck className="w-4 h-4" />
              </div>
              <div>
                <h3 id="practice-drill-title" className="text-sm sm:text-base font-black text-slate-900 dark:text-white">
                  Safe Emergency SOS Drill
                </h3>
                <p className="text-[11px] text-stone-500 dark:text-slate-400">
                  Step {step} of 4 • Rehearsal with {childName}
                </p>
              </div>
            </div>

            <button
              type="button"
              onClick={onClose}
              className="p-1.5 rounded-xl hover:bg-stone-100 dark:hover:bg-slate-800 text-stone-500 dark:text-slate-400 transition cursor-pointer"
              aria-label="Close practice drill"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          {/* 4-Step Progress Dots */}
          <div className="grid grid-cols-4 gap-1.5">
            {[1, 2, 3, 4].map((s) => (
              <div
                key={s}
                className={`h-1.5 rounded-full transition-all ${
                  s < step
                    ? 'bg-emerald-500'
                    : s === step
                    ? 'bg-slate-900 dark:bg-white'
                    : 'bg-stone-200 dark:bg-slate-800'
                }`}
              />
            ))}
          </div>
        </div>

        {/* STEP 1: SIMULATED SOS TRIGGER */}
        {step === 1 && (
          <div className="space-y-4 animate-in fade-in duration-150">
            <div>
              <span className="text-[10px] font-black uppercase tracking-wider text-rose-600 dark:text-rose-400">
                Step 1: Child Triggers SOS
              </span>
              <h4 className="text-sm sm:text-base font-black text-slate-900 dark:text-white mt-0.5">
                Simulate an Incoming Emergency Alert
              </h4>
              <p className="text-xs text-stone-600 dark:text-slate-300 mt-1 leading-relaxed">
                When {childName} taps the red SOS button or selects "I need help" on their tablet, this caregiver app immediately sounds an alarm and triggers vibration.
              </p>
            </div>

            {!sosFired ? (
              <div className="p-5 rounded-2xl bg-stone-50 dark:bg-slate-800/60 border border-dashed border-stone-300 dark:border-slate-700 text-center space-y-3">
                <Tablet className="w-8 h-8 text-stone-400 mx-auto" />
                <p className="text-xs text-stone-600 dark:text-slate-300 font-medium">
                  Tap the button below to test the emergency alert notification:
                </p>
                <button
                  type="button"
                  onClick={handleSimulateSos}
                  className="px-5 py-2.5 rounded-xl bg-rose-600 hover:bg-rose-700 text-white font-black text-xs transition active:scale-95 cursor-pointer shadow-sm inline-flex items-center gap-2"
                >
                  <AlertTriangle className="w-4 h-4" />
                  <span>Simulate SOS Alert</span>
                </button>
              </div>
            ) : (
              <div className="p-4 rounded-2xl bg-rose-50 dark:bg-rose-950/40 border-2 border-rose-500 dark:border-rose-800 shadow-sm space-y-3 animate-in zoom-in-95">
                <div className="flex items-start gap-3">
                  <div className="w-9 h-9 rounded-xl bg-rose-600 text-white flex items-center justify-center shrink-0">
                    <AlertTriangle className="w-5 h-5 animate-pulse" />
                  </div>
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="text-xs font-black uppercase text-rose-950 dark:text-rose-100">
                        Emergency SOS Fired
                      </span>
                      <span className="text-[10px] font-black px-1.5 py-0.5 rounded-md bg-rose-200 dark:bg-rose-900 text-rose-900 dark:text-rose-200">
                        High Priority
                      </span>
                    </div>
                    <p className="text-xs text-rose-800 dark:text-rose-300 mt-0.5">
                      From: {childName}'s Tablet • Just now
                    </p>
                  </div>
                </div>

                <p className="text-xs font-bold text-rose-950 dark:text-rose-100 bg-white/80 dark:bg-slate-900/80 p-2.5 rounded-xl border border-rose-200 dark:border-rose-900/60">
                  "I need help right now."
                </p>

                <div className="pt-2 flex justify-end">
                  <button
                    type="button"
                    onClick={() => {
                      playChime('tap');
                      setStep(2);
                    }}
                    className="px-4 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 dark:bg-white dark:hover:bg-stone-200 text-white dark:text-slate-950 font-black text-xs transition active:scale-95 cursor-pointer flex items-center gap-1.5 shadow-xs"
                  >
                    <span>Next: Caregiver Response</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            )}
          </div>
        )}

        {/* STEP 2: CAREGIVER 1-TAP REASSURANCE */}
        {step === 2 && (
          <div className="space-y-4 animate-in fade-in duration-150">
            <div>
              <span className="text-[10px] font-black uppercase tracking-wider text-blue-600 dark:text-blue-400">
                Step 2: Caregiver Response
              </span>
              <h4 className="text-sm sm:text-base font-black text-slate-900 dark:text-white mt-0.5">
                Select a 1-Tap Quick Reassurance
              </h4>
              <p className="text-xs text-stone-600 dark:text-slate-300 mt-1 leading-relaxed">
                During a real crisis, you do not need to type. Tap one of these pre-built reassurance messages to comfort {childName} instantly:
              </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              {DRILL_REASSURANCES.map((item) => {
                const isSelected = selectedReply === item.text;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => handleSelectReply(item.text)}
                    className={`p-3 rounded-2xl text-left border transition active:scale-95 cursor-pointer flex items-start gap-2.5 ${
                      isSelected
                        ? 'bg-amber-50 dark:bg-amber-950/40 border-amber-400 dark:border-amber-700 shadow-xs'
                        : 'bg-white dark:bg-slate-800 border-stone-200 dark:border-slate-700 hover:border-amber-300'
                    }`}
                  >
                    <div
                      className={`w-5 h-5 rounded-lg flex items-center justify-center shrink-0 mt-0.5 ${
                        isSelected
                          ? 'bg-amber-500 text-slate-950'
                          : 'bg-stone-100 dark:bg-slate-700 text-stone-400'
                      }`}
                    >
                      <Check className="w-3 h-3" />
                    </div>
                    <div>
                      <div className="text-xs font-black text-slate-900 dark:text-white">
                        {item.label}
                      </div>
                      <div className="text-[11px] text-stone-500 dark:text-slate-400 line-clamp-1 mt-0.5">
                        {item.text}
                      </div>
                    </div>
                  </button>
                );
              })}
            </div>

            <div className="pt-2 flex items-center justify-between">
              <button
                type="button"
                onClick={() => setStep(1)}
                className="text-xs font-bold text-stone-500 dark:text-slate-400 hover:underline cursor-pointer"
              >
                Back to Alert
              </button>
              <button
                type="button"
                onClick={() => {
                  playChime('tap');
                  setStep(3);
                }}
                className="px-4 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 dark:bg-white dark:hover:bg-stone-200 text-white dark:text-slate-950 font-black text-xs transition active:scale-95 cursor-pointer flex items-center gap-1.5 shadow-xs"
              >
                <span>Send to Child Tablet</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
        )}

        {/* STEP 3: CHILD TABLET PREVIEW (SCREEN + TTS VOICE) */}
        {step === 3 && (
          <div className="space-y-4 animate-in fade-in duration-150">
            <div>
              <span className="text-[10px] font-black uppercase tracking-wider text-emerald-600 dark:text-emerald-400">
                Step 3: Child Tablet Preview
              </span>
              <h4 className="text-sm sm:text-base font-black text-slate-900 dark:text-white mt-0.5">
                What {childName} Sees & Hears
              </h4>
              <p className="text-xs text-stone-600 dark:text-slate-300 mt-1 leading-relaxed">
                Your reassurance appears on {childName}'s tablet screen with both visual text and clear speech synthesis so non-verbal or distressed children are comforted immediately.
              </p>
            </div>

            {/* Mock Tablet Screen */}
            <div className="p-4 rounded-2xl bg-stone-900 text-white border-2 border-stone-800 shadow-md space-y-3">
              <div className="flex items-center justify-between text-[10px] font-mono text-stone-400 pb-2 border-b border-stone-800">
                <span className="flex items-center gap-1.5">
                  <Tablet className="w-3.5 h-3.5 text-amber-400" />
                  <span>{childName}'s Tablet Screen</span>
                </span>
                <span>Live Feed</span>
              </div>

              {/* Child Reassurance Toast Banner */}
              <div className="p-3.5 rounded-xl bg-emerald-950/80 border border-emerald-500/80 text-emerald-100 space-y-2">
                <div className="flex items-center gap-2">
                  <div className="w-6 h-6 rounded-lg bg-emerald-500 text-slate-950 flex items-center justify-center font-bold text-xs shrink-0">
                    <ShieldCheck className="w-3.5 h-3.5" />
                  </div>
                  <span className="text-xs font-black text-emerald-300">
                    Caregiver Reassurance Received
                  </span>
                </div>
                <p className="text-xs font-bold text-white bg-emerald-900/50 p-2 rounded-lg">
                  "{selectedReply}"
                </p>
              </div>

              <div className="pt-1 flex items-center justify-between">
                <span className="text-[11px] text-stone-400">Test voice readout:</span>
                <button
                  type="button"
                  onClick={handleSpeechPreview}
                  className="px-3 py-1.5 rounded-xl bg-stone-800 hover:bg-stone-700 text-amber-300 text-xs font-bold transition active:scale-95 cursor-pointer flex items-center gap-1.5"
                >
                  <Volume2 className={`w-3.5 h-3.5 ${isSpeaking ? 'animate-bounce text-amber-400' : ''}`} />
                  <span>{isSpeaking ? 'Playing Voice...' : 'Hear Child Voice Alert'}</span>
                </button>
              </div>
            </div>

            <div className="pt-2 flex items-center justify-between">
              <button
                type="button"
                onClick={() => setStep(2)}
                className="text-xs font-bold text-stone-500 dark:text-slate-400 hover:underline cursor-pointer"
              >
                Back to Reply
              </button>
              <button
                type="button"
                onClick={() => {
                  playChime('tap');
                  setStep(4);
                }}
                className="px-4 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 dark:bg-white dark:hover:bg-stone-200 text-white dark:text-slate-950 font-black text-xs transition active:scale-95 cursor-pointer flex items-center gap-1.5 shadow-xs"
              >
                <span>Verify & Complete</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
        )}

        {/* STEP 4: VERIFICATION & COMPLETION */}
        {step === 4 && (
          <div className="space-y-4 text-center py-2 animate-in zoom-in-95 duration-150">
            <div className="w-14 h-14 rounded-3xl bg-emerald-100 dark:bg-emerald-950/60 text-emerald-600 dark:text-emerald-400 flex items-center justify-center mx-auto shadow-sm">
              <CheckCircle2 className="w-8 h-8" />
            </div>

            <div className="space-y-1">
              <h4 className="text-base sm:text-lg font-black text-slate-900 dark:text-white">
                Emergency SOS Drill Verified!
              </h4>
              <p className="text-xs text-stone-600 dark:text-slate-300 max-w-sm mx-auto leading-relaxed">
                Both your device and {childName}'s tablet are verified. You know how to receive alerts, and {childName} will hear your reassuring voice in real time.
              </p>
            </div>

            <div className="bg-stone-50 dark:bg-slate-800/60 p-4 rounded-2xl border border-stone-200/80 dark:border-slate-700/80 text-left space-y-2 text-xs">
              <div className="flex items-center gap-2 text-emerald-700 dark:text-emerald-400 font-bold">
                <Check className="w-4 h-4 shrink-0" />
                <span>Child SOS alert trigger confirmed</span>
              </div>
              <div className="flex items-center gap-2 text-emerald-700 dark:text-emerald-400 font-bold">
                <Check className="w-4 h-4 shrink-0" />
                <span>Caregiver 1-tap quick reassurance verified</span>
              </div>
              <div className="flex items-center gap-2 text-emerald-700 dark:text-emerald-400 font-bold">
                <Check className="w-4 h-4 shrink-0" />
                <span>Speech readout and visual banner confirmed</span>
              </div>
            </div>

            <div className="pt-2 flex items-center justify-center gap-3">
              <button
                type="button"
                onClick={handleRestart}
                className="px-3.5 py-2.5 rounded-xl bg-stone-100 hover:bg-stone-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-300 text-xs font-bold transition active:scale-95 cursor-pointer flex items-center gap-1.5"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span>Re-run Drill</span>
              </button>

              <button
                type="button"
                onClick={handleFinishDrill}
                className="px-6 py-2.5 rounded-xl bg-slate-900 hover:bg-slate-800 dark:bg-white dark:hover:bg-stone-200 text-white dark:text-slate-950 font-black text-xs transition active:scale-95 cursor-pointer flex items-center gap-1.5 shadow-md"
              >
                <Check className="w-4 h-4" />
                <span>Finish Practice Drill</span>
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
