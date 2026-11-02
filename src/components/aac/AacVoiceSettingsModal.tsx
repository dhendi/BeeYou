import React, { useState } from 'react';
import {
  X,
  Volume2,
  Mic,
  Sliders,
  Check,
  RotateCcw,
  Play,
  Square,
  ShieldCheck,
  Compass,
  Lightbulb,
  CornerUpLeft,
  Zap,
  User,
  Sparkles as _UnusedSparkles // lint guard
} from 'lucide-react';
import { t } from '../../services/translator';
import { useModalBackHandler } from '../../services/modalBackHandler';
import { playChime } from '../../utils/audio';
import { VOICE_PERSONAS, VoicePersona } from '../../data/voicePersonasData';
import { useApp } from '../../context/AppContext';
import { isVoicePackLoaded } from '../../services/aacPreloadService';

export interface AacVoiceSettingsModalProps {
  isOpen: boolean;
  onClose: () => void;
  isSmartFlowVisible?: boolean;
  onToggleSmartFlowVisible?: () => void;
  isSpotlightEnabled?: boolean;
  onToggleSpotlight?: () => void;
  isSmartFlowConjugation?: boolean;
  onToggleConjugation?: () => void;
  isSmartFlowAutoReturn?: boolean;
  onToggleAutoReturn?: () => void;
}

export const AacVoiceSettingsModal: React.FC<AacVoiceSettingsModalProps> = ({
  isOpen,
  onClose,
  isSmartFlowVisible = true,
  onToggleSmartFlowVisible,
  isSpotlightEnabled = false,
  onToggleSpotlight,
  isSmartFlowConjugation = true,
  onToggleConjugation,
  isSmartFlowAutoReturn = true,
  onToggleAutoReturn,
}) => {
  const { settings, updateSettings, speak, isSpeaking, stopSpeaking, triggerVoicePreload } = useApp();

  const [selectedPersonaId, setSelectedPersonaId] = useState<string>(
    () => settings?.voicePersona || 'system'
  );
  const [speechRate, setSpeechRate] = useState<number>(
    () => (typeof settings?.voiceRate === 'number' ? settings.voiceRate : 1.0)
  );
  const [speechPitch, setSpeechPitch] = useState<number>(
    () => (typeof settings?.voicePitch === 'number' ? settings.voicePitch : 1.0)
  );
  const [speechVolume, setSpeechVolume] = useState<number>(1.0);
  const [isTestingAudio, setIsTestingAudio] = useState<boolean>(false);

  useModalBackHandler(isOpen, onClose);

  if (!isOpen) return null;

  // Filter primary voices for AAC
  const aacPersonas = VOICE_PERSONAS.filter((p) =>
    ['system', 'amy', 'danny', 'bryce', 'ryan', 'kristin', 'cori', 'lessac'].includes(p.id)
  );

  const handleTestVoice = async () => {
    if (isSpeaking || isTestingAudio) {
      stopSpeaking();
      setIsTestingAudio(false);
      return;
    }

    setIsTestingAudio(true);
    playChime('tap');

    const testPhrase =
      selectedPersonaId === 'bryce'
        ? 'Time for a calm, quiet break and a deep breath.'
        : selectedPersonaId === 'danny'
        ? 'Hi there! I want to talk and explore our schedule.'
        : 'Hello! I am ready to communicate with my voice.';

    try {
      await speak(testPhrase, {
        force: true,
        voicePersona: selectedPersonaId,
        rate: speechRate,
        pitch: speechPitch,
        previewAudio: true,
      });
    } catch (err) {
      console.warn('Voice preview playback error:', err);
    } finally {
      setIsTestingAudio(false);
    }
  };

  const handleSave = () => {
    playChime('complete');
    updateSettings({
      voicePersona: selectedPersonaId,
      voiceRate: speechRate,
      voicePitch: speechPitch,
    });
    onClose();
  };

  const handleResetDefaults = () => {
    playChime('tap');
    setSelectedPersonaId('amy');
    setSpeechRate(1.0);
    setSpeechPitch(1.0);
    setSpeechVolume(1.0);
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-slate-950/70 backdrop-blur-xs animate-in fade-in duration-200"
    >
      <div className="relative w-full max-w-xl bg-[#FAF7EE] dark:bg-slate-900 border-2 border-[#E0D8C5] dark:border-slate-800 rounded-3xl shadow-2xl flex flex-col max-h-[92vh] overflow-hidden">
        {/* Header */}
        <div className="px-5 py-4 border-b border-[#E8E2D2] dark:border-slate-800 flex items-center justify-between bg-white/70 dark:bg-slate-900/80 backdrop-blur-md shrink-0">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-2xl bg-indigo-500/15 border border-indigo-500/30 flex items-center justify-center text-indigo-700 dark:text-indigo-400 shadow-2xs">
              <Mic className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-base sm:text-lg font-black text-slate-900 dark:text-white leading-tight">
                {t('AAC Voice & SmartFlow Settings')}
              </h3>
              <p className="text-xs font-semibold text-slate-500 dark:text-slate-400">
                {t('Piper neural on-device voices, speed tuning, and predictive grammar')}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="p-2 rounded-xl text-slate-500 hover:text-slate-800 dark:hover:text-white hover:bg-stone-200/60 dark:hover:bg-slate-800 transition cursor-pointer"
            aria-label="Close"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Scrollable Body */}
        <div className="flex-1 overflow-y-auto px-5 py-4 space-y-5">
          {/* 1. Voice Persona Selection */}
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <label className="text-xs font-black uppercase tracking-wider text-slate-700 dark:text-slate-300">
                {t('1. Select Child / AAC Neural Voice')}
              </label>
              <span className="text-[11px] font-bold text-indigo-700 dark:text-indigo-300 bg-indigo-50 dark:bg-indigo-950/60 px-2 py-0.5 rounded-full border border-indigo-200 dark:border-indigo-800">
                100% Offline Piper Neural
              </span>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
              {aacPersonas.map((persona) => {
                const isSelected = selectedPersonaId === persona.id;
                return (
                  <button
                    key={persona.id}
                    type="button"
                    onClick={() => {
                      playChime('tap');
                      setSelectedPersonaId(persona.id);
                      updateSettings({
                        voicePersona: persona.id,
                        voiceRate: speechRate,
                        voicePitch: speechPitch,
                      });
                      if (triggerVoicePreload) {
                        triggerVoicePreload(persona.id).catch(() => {});
                      }
                    }}
                    className={`p-2.5 rounded-2xl border-2 text-left flex flex-col justify-between transition-all cursor-pointer relative ${
                      isSelected
                        ? 'border-indigo-600 bg-indigo-50/80 dark:bg-indigo-950/40 ring-2 ring-indigo-400/30 shadow-xs'
                        : 'border-stone-200 dark:border-slate-800 bg-white dark:bg-slate-800/40 hover:border-indigo-300'
                    }`}
                  >
                    {isSelected && (
                      <div className="absolute top-2 right-2 w-4 h-4 rounded-full bg-indigo-600 text-white flex items-center justify-center">
                        <Check className="w-3 h-3 stroke-[3]" />
                      </div>
                    )}
                    <div>
                      <div className="flex items-center gap-1.5 mb-1">
                        <User className="w-3.5 h-3.5 text-indigo-700 dark:text-indigo-400" />
                        <span className="text-xs font-black text-slate-900 dark:text-white truncate">
                          {persona.name}
                        </span>
                      </div>
                      <span className="text-[10px] font-bold text-slate-500 dark:text-slate-400 block line-clamp-1">
                        {persona.categoryLabel || 'Voice'}
                      </span>
                    </div>

                    <span className="text-[9.5px] font-medium text-indigo-900 dark:text-indigo-200 bg-indigo-100/60 dark:bg-indigo-900/40 px-1.5 py-0.5 rounded-md mt-2 block truncate">
                      {persona.tagline.split('•')[0].trim()}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* 2. Audio Fine-Tuning Controls */}
          <div className="p-4 rounded-2xl bg-white dark:bg-slate-800/60 border border-stone-200 dark:border-slate-700 shadow-2xs space-y-4">
            <div className="flex items-center justify-between">
              <h4 className="text-xs font-black uppercase tracking-wider text-slate-700 dark:text-slate-300 flex items-center gap-1.5">
                <Sliders className="w-4 h-4 text-slate-600 dark:text-slate-400" />
                <span>{t('2. Speech Cadence & Tone Calibration')}</span>
              </h4>

              {/* Test Voice Button */}
              <button
                type="button"
                onClick={handleTestVoice}
                className={`px-3 py-1.5 rounded-xl font-black text-xs flex items-center gap-1.5 transition-all shadow-xs cursor-pointer active:scale-95 ${
                  isTestingAudio || isSpeaking
                    ? 'bg-rose-500 text-white animate-pulse'
                    : 'bg-indigo-600 hover:bg-indigo-700 text-white'
                }`}
              >
                {isTestingAudio || isSpeaking ? (
                  <>
                    <Square className="w-3.5 h-3.5 fill-current" />
                    <span>{t('Stop')}</span>
                  </>
                ) : (
                  <>
                    <Play className="w-3.5 h-3.5 fill-current" />
                    <span>{t('Test Voice')}</span>
                  </>
                )}
              </button>
            </div>

            {/* Speaking Rate Slider */}
            <div className="space-y-1.5">
              <div className="flex items-center justify-between text-xs font-bold text-slate-700 dark:text-slate-300">
                <span>{t('Speaking Speed (Cadence)')}:</span>
                <span className="font-mono text-indigo-600 dark:text-indigo-400 font-black">
                  {speechRate.toFixed(2)}× {speechRate === 1.0 && `(${t('Default')})`}
                </span>
              </div>
              <input
                type="range"
                min="0.6"
                max="1.4"
                step="0.05"
                value={speechRate}
                onChange={(e) => setSpeechRate(parseFloat(e.target.value))}
                className="w-full h-2 bg-stone-200 dark:bg-slate-700 rounded-lg appearance-none cursor-pointer accent-indigo-600"
              />
              <div className="flex justify-between text-[10px] text-slate-400 font-bold px-0.5">
                <span>0.6× ({t('Deliberate')})</span>
                <span>1.0× ({t('Standard')})</span>
                <span>1.4× ({t('Brisk')})</span>
              </div>
            </div>

            {/* Pitch Tuning Slider */}
            <div className="space-y-1.5">
              <div className="flex items-center justify-between text-xs font-bold text-slate-700 dark:text-slate-300">
                <span>{t('Voice Pitch (Youth / Child)')}:</span>
                <span className="font-mono text-indigo-600 dark:text-indigo-400 font-black">
                  {speechPitch.toFixed(2)}× {speechPitch === 1.0 && `(${t('Natural')})`}
                </span>
              </div>
              <input
                type="range"
                min="0.75"
                max="1.3"
                step="0.05"
                value={speechPitch}
                onChange={(e) => setSpeechPitch(parseFloat(e.target.value))}
                className="w-full h-2 bg-stone-200 dark:bg-slate-700 rounded-lg appearance-none cursor-pointer accent-indigo-600"
              />
              <div className="flex justify-between text-[10px] text-slate-400 font-bold px-0.5">
                <span>0.75× ({t('Deeper')})</span>
                <span>1.0× ({t('Natural')})</span>
                <span>1.3× ({t('Younger Child')})</span>
              </div>
            </div>
          </div>

          {/* 3. SmartFlow Sentence Builder & Grammar Engine */}
          <div className="p-4 rounded-2xl bg-white dark:bg-slate-800/60 border border-stone-200 dark:border-slate-700 shadow-2xs space-y-3">
            <div className="flex items-center justify-between border-b border-stone-100 dark:border-slate-800 pb-2">
              <h4 className="text-xs font-black uppercase tracking-wider text-slate-700 dark:text-slate-300 flex items-center gap-1.5">
                <Compass className="w-4 h-4 text-indigo-600" />
                <span>{t('3. SmartFlow Sentence Builder & Grammar Fluency')}</span>
              </h4>
            </div>

            {/* SmartFlow Next-Word Prediction Ribbon Toggle */}
            {onToggleSmartFlowVisible && (
              <div className="flex items-center justify-between py-1">
                <div>
                  <span className="text-xs font-bold text-slate-800 dark:text-white block">
                    {t('Predictive Next-Word Ribbon')}
                  </span>
                  <span className="text-[11px] text-slate-500 dark:text-slate-400 block font-medium">
                    {t('Dynamically suggests most probable next words as you build phrases')}
                  </span>
                </div>
                <button
                  type="button"
                  onClick={onToggleSmartFlowVisible}
                  className={`w-11 h-6 flex items-center rounded-full p-1 transition-colors cursor-pointer shrink-0 ${
                    isSmartFlowVisible ? 'bg-indigo-600' : 'bg-stone-300 dark:bg-slate-700'
                  }`}
                >
                  <div
                    className={`bg-white w-4 h-4 rounded-full shadow-md transform transition-transform ${
                      isSmartFlowVisible ? 'translate-x-5' : 'translate-x-0'
                    }`}
                  />
                </button>
              </div>
            )}

            {/* SmartFlow Spotlight Focus Mode */}
            {onToggleSpotlight && (
              <div className="flex items-center justify-between py-1 border-t border-stone-100 dark:border-slate-800">
                <div>
                  <span className="text-xs font-bold text-slate-800 dark:text-white block">
                    {t('Spotlight Focus Mode')}
                  </span>
                  <span className="text-[11px] text-slate-500 dark:text-slate-400 block font-medium">
                    {t('Dims non-predicted words to highlight next candidates for cognitive ease')}
                  </span>
                </div>
                <button
                  type="button"
                  onClick={onToggleSpotlight}
                  className={`w-11 h-6 flex items-center rounded-full p-1 transition-colors cursor-pointer shrink-0 ${
                    isSpotlightEnabled ? 'bg-amber-500' : 'bg-stone-300 dark:bg-slate-700'
                  }`}
                >
                  <div
                    className={`bg-white w-4 h-4 rounded-full shadow-md transform transition-transform ${
                      isSpotlightEnabled ? 'translate-x-5' : 'translate-x-0'
                    }`}
                  />
                </button>
              </div>
            )}

            {/* Dynamic Verb Conjugation */}
            {onToggleConjugation && (
              <div className="flex items-center justify-between py-1 border-t border-stone-100 dark:border-slate-800">
                <div>
                  <span className="text-xs font-bold text-slate-800 dark:text-white block">
                    {t('Dynamic Subject-Verb Agreement')}
                  </span>
                  <span className="text-[11px] text-slate-500 dark:text-slate-400 block font-medium">
                    {t('Auto-adapts verb inflections to match subject (e.g., "I eat" vs "He eats")')}
                  </span>
                </div>
                <button
                  type="button"
                  onClick={onToggleConjugation}
                  className={`w-11 h-6 flex items-center rounded-full p-1 transition-colors cursor-pointer shrink-0 ${
                    isSmartFlowConjugation ? 'bg-indigo-600' : 'bg-stone-300 dark:bg-slate-700'
                  }`}
                >
                  <div
                    className={`bg-white w-4 h-4 rounded-full shadow-md transform transition-transform ${
                      isSmartFlowConjugation ? 'translate-x-5' : 'translate-x-0'
                    }`}
                  />
                </button>
              </div>
            )}

            {/* Auto-Return to Core */}
            {onToggleAutoReturn && (
              <div className="flex items-center justify-between py-1 border-t border-stone-100 dark:border-slate-800">
                <div>
                  <span className="text-xs font-bold text-slate-800 dark:text-white block">
                    {t('Auto-Return to Core Vocabulary')}
                  </span>
                  <span className="text-[11px] text-slate-500 dark:text-slate-400 block font-medium">
                    {t('Quickly jumps back to main board after selecting a word in a category folder')}
                  </span>
                </div>
                <button
                  type="button"
                  onClick={onToggleAutoReturn}
                  className={`w-11 h-6 flex items-center rounded-full p-1 transition-colors cursor-pointer shrink-0 ${
                    isSmartFlowAutoReturn ? 'bg-indigo-600' : 'bg-stone-300 dark:bg-slate-700'
                  }`}
                >
                  <div
                    className={`bg-white w-4 h-4 rounded-full shadow-md transform transition-transform ${
                      isSmartFlowAutoReturn ? 'translate-x-5' : 'translate-x-0'
                    }`}
                  />
                </button>
              </div>
            )}
          </div>

          {/* Privacy Guarantee */}
          <div className="p-3 rounded-2xl bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800 flex items-start gap-2.5">
            <ShieldCheck className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
            <div className="text-[11px] text-emerald-950 dark:text-emerald-200 leading-relaxed font-semibold">
              <strong>{t('Zero Cloud Audio Transmission')}:</strong> {t('Piper neural speech generation and SmartFlow semantic prediction run 100% on-device in WebAssembly. Your child’s voice never leaves their device.')}
            </div>
          </div>
        </div>

        {/* Modal Footer */}
        <div className="px-5 py-3 border-t border-[#E8E2D2] dark:border-slate-800 bg-[#FAF7EE]/95 dark:bg-slate-900/95 backdrop-blur-md flex items-center justify-between shrink-0">
          <button
            type="button"
            onClick={handleResetDefaults}
            className="px-3.5 py-2 rounded-xl border border-stone-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-300 font-bold text-xs flex items-center gap-1.5 hover:bg-stone-50 transition cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>{t('Reset Defaults')}</span>
          </button>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded-xl border border-stone-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-300 font-bold text-xs hover:bg-stone-50 transition cursor-pointer"
            >
              {t('Cancel')}
            </button>
            <button
              type="button"
              onClick={handleSave}
              className="px-5 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white font-black text-xs flex items-center gap-1.5 shadow-sm active:scale-95 transition cursor-pointer"
            >
              <Check className="w-3.5 h-3.5 stroke-[3]" />
              <span>{t('Save Preferences')}</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
