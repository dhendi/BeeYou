import React from 'react';
import {
  Wrench,
  X,
  Plus,
  FolderPlus,
  Globe,
  Compass,
  Edit3,
  Eye,
  EyeOff,
  Zap,
  Lightbulb,
  Printer,
  FolderArchive,
  Volume2,
  HelpCircle,
  Lock,
  Unlock,
  HeartHandshake,
} from 'lucide-react';
import { AACButtonSize, GridStage } from '../../types';
import { playChime as playAudioChime } from '../../utils/audio';
import { t } from '../../services/translator';

export interface CaregiverToolsModalProps {
  isOpen: boolean;
  onClose: () => void;
  onAddWord: () => void;
  onAddFolder?: () => void;
  onOpenSymbols: () => void;
  onOpenWordFinder?: () => void;
  isEditMode: boolean;
  onToggleEditMode: () => void;
  gridStage: GridStage;
  onChangeGridStage: (stage: GridStage) => void;
  buttonSize: AACButtonSize;
  onChangeButtonSize: (size: AACButtonSize) => void;
  isMaskingMode: boolean;
  onToggleMaskingMode: () => void;
  instantSpeakMode: boolean;
  onToggleInstantSpeakMode: () => void;
  isSpotlightEnabled?: boolean;
  onToggleSpotlight?: () => void;
  onPrintBoard?: () => void;
  onOpenBackupSync?: () => void;
  onOpenVoiceSettings?: () => void;
  onOpenModelingPrompts?: () => void;
  onOpenGuide: () => void;
  isKioskLocked?: boolean;
  onToggleKioskLock?: () => void;
  playChime: typeof playAudioChime;
}

export const CaregiverToolsModal: React.FC<CaregiverToolsModalProps> = ({
  isOpen,
  onClose,
  onAddWord,
  onAddFolder,
  onOpenSymbols,
  onOpenWordFinder,
  isEditMode,
  onToggleEditMode,
  gridStage,
  onChangeGridStage,
  buttonSize,
  onChangeButtonSize,
  isMaskingMode,
  onToggleMaskingMode,
  instantSpeakMode,
  onToggleInstantSpeakMode,
  isSpotlightEnabled,
  onToggleSpotlight,
  onPrintBoard,
  onOpenBackupSync,
  onOpenVoiceSettings,
  onOpenModelingPrompts,
  onOpenGuide,
  isKioskLocked,
  onToggleKioskLock,
  playChime,
}) => {
  if (!isOpen) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={t('Tools & Settings')}
      className="fixed inset-0 z-[100] flex items-center justify-center p-3 sm:p-6 bg-slate-950/75 backdrop-blur-xs animate-in fade-in select-none"
      onClick={onClose}
    >
      <div
        className="bg-[#FFFDF7] dark:bg-slate-900 rounded-3xl max-w-xl w-full max-h-[90vh] flex flex-col shadow-2xl border-2 sm:border-4 border-indigo-200 dark:border-indigo-900/60 overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Modal Header */}
        <div className="bg-gradient-to-r from-slate-800 via-indigo-900 to-slate-900 p-3 sm:p-4 [@media(max-height:500px)]:p-2 text-white flex items-center justify-between shrink-0">
          <div className="flex items-center gap-2.5">
            <span className="p-2 bg-white/20 rounded-xl flex items-center justify-center shadow-2xs">
              <Wrench className="w-5 h-5" />
            </span>
            <div>
              <h3 className="font-black text-sm sm:text-base">{t('Tools & Settings')}</h3>
              <p className="text-[11px] sm:text-xs text-indigo-100 font-medium">
                {t('Vocabulary management, Model Together Prompts, and display settings')}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-xl bg-white/20 hover:bg-white/30 text-white transition cursor-pointer active:scale-95"
            aria-label={t('Close')}
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Modal Body */}
        <div className="flex-1 overflow-y-auto p-3 sm:p-5 [@media(max-height:500px)]:p-2.5 space-y-3 sm:space-y-4">
          
          {/* FEATURED: MODEL TOGETHER PROMPTS CARD */}
          {onOpenModelingPrompts && (
            <div
              data-testid="tools-model-together-card"
              className="bg-gradient-to-r from-amber-50 to-orange-50 dark:from-amber-950/40 dark:to-orange-950/30 border-2 border-amber-300 dark:border-amber-700/60 rounded-2xl p-3 sm:p-3.5 shadow-2xs flex items-center justify-between gap-3"
            >
              <div className="flex items-center gap-2.5 sm:gap-3 min-w-0">
                <div className="w-10 h-10 rounded-xl bg-amber-100 dark:bg-amber-900/60 border border-amber-300 dark:border-amber-600 flex items-center justify-center text-amber-700 dark:text-amber-300 shrink-0">
                  <HeartHandshake className="w-5 h-5" />
                </div>
                <div className="min-w-0">
                  <h4 className="text-xs sm:text-sm font-black text-amber-950 dark:text-amber-100 leading-tight">
                    {t('Model Together Prompts')}
                  </h4>
                  <p className="text-[10.5px] sm:text-[11px] text-amber-800/90 dark:text-amber-300/80 font-medium">
                    {t('Everyday routine conversation tips & Aided Language Stimulation')}
                  </p>
                </div>
              </div>
              <button
                type="button"
                data-testid="open-model-together-prompts-btn"
                onClick={() => {
                  onClose();
                  onOpenModelingPrompts();
                  playChime('tap');
                }}
                className="px-3 py-1.5 sm:py-2 rounded-xl bg-amber-500 hover:bg-amber-600 active:scale-95 text-slate-950 font-black text-xs shrink-0 shadow-2xs cursor-pointer transition-all whitespace-nowrap"
              >
                {t('Open Prompts')}
              </button>
            </div>
          )}

          {/* SECTION A: VOCABULARY & CONTENT CREATION */}
          <div className="bg-amber-50/70 dark:bg-amber-950/20 border-2 border-amber-200 dark:border-amber-900/50 rounded-2xl p-3.5 space-y-2.5">
            <h4 className="text-xs font-black text-amber-950 dark:text-amber-100 uppercase tracking-wider">
              {t('Vocabulary & Custom Words')}
            </h4>
            
            <div className="grid grid-cols-2 gap-2">
              {!isKioskLocked && (
                <button
                  type="button"
                  onClick={() => {
                    onClose();
                    onAddWord();
                    playChime('tap');
                  }}
                  className="p-2.5 rounded-xl border border-amber-300 bg-white dark:bg-slate-800 text-amber-950 dark:text-amber-100 font-black text-xs flex items-center gap-2 shadow-2xs hover:bg-amber-100 active:scale-95 cursor-pointer touch-manipulation"
                >
                  <Plus className="w-4 h-4 text-amber-700" />
                  <span>{t('Add Word')}</span>
                </button>
              )}

              {!isKioskLocked && onAddFolder && (
                <button
                  type="button"
                  onClick={() => {
                    onClose();
                    onAddFolder();
                    playChime('tap');
                  }}
                  className="p-2.5 rounded-xl border border-purple-300 bg-white dark:bg-slate-800 text-purple-950 dark:text-purple-100 font-black text-xs flex items-center gap-2 shadow-2xs hover:bg-purple-100 active:scale-95 cursor-pointer touch-manipulation"
                >
                  <FolderPlus className="w-4 h-4 text-purple-700" />
                  <span>{t('Add Folder')}</span>
                </button>
              )}

              {!isKioskLocked && (
                <button
                  type="button"
                  onClick={() => {
                    onClose();
                    onOpenSymbols();
                    playChime('tap');
                  }}
                  className="p-2.5 rounded-xl border border-indigo-300 bg-white dark:bg-slate-800 text-indigo-950 dark:text-indigo-100 font-black text-xs flex items-center gap-2 shadow-2xs hover:bg-indigo-100 active:scale-95 cursor-pointer touch-manipulation"
                >
                  <Globe className="w-4 h-4 text-indigo-600" />
                  <span>{t('Mulberry Symbols')}</span>
                </button>
              )}

              {onOpenWordFinder && (
                <button
                  type="button"
                  onClick={() => {
                    onClose();
                    onOpenWordFinder();
                    playChime('tap');
                  }}
                  className="p-2.5 rounded-xl border border-amber-300 bg-white dark:bg-slate-800 text-amber-950 dark:text-amber-100 font-black text-xs flex items-center gap-2 shadow-2xs hover:bg-amber-100 active:scale-95 cursor-pointer touch-manipulation"
                >
                  <Compass className="w-4 h-4 text-amber-700" />
                  <span>{t('Word Finder')}</span>
                </button>
              )}

              {onOpenModelingPrompts && (
                <button
                  type="button"
                  data-testid="tools-modeling-prompts-btn"
                  onClick={() => {
                    onClose();
                    onOpenModelingPrompts();
                    playChime('tap');
                  }}
                  className="p-2.5 rounded-xl border border-amber-300 bg-white dark:bg-slate-800 text-amber-950 dark:text-amber-100 font-black text-xs flex items-center gap-2 shadow-2xs hover:bg-amber-100 active:scale-95 cursor-pointer touch-manipulation col-span-2 sm:col-span-1"
                >
                  <HeartHandshake className="w-4 h-4 text-amber-600" />
                  <span>{t('Model Together Prompts')}</span>
                </button>
              )}

              {!isKioskLocked && (
                <button
                  type="button"
                  onClick={() => {
                    onClose();
                    onToggleEditMode();
                    playChime('tap');
                  }}
                  className={`p-2.5 rounded-xl border font-black text-xs flex items-center gap-2 shadow-2xs active:scale-95 cursor-pointer touch-manipulation col-span-2 ${
                    isEditMode
                      ? 'bg-indigo-600 text-white border-indigo-700'
                      : 'bg-white dark:bg-slate-800 text-slate-800 dark:text-slate-100 border-slate-300 hover:bg-stone-50'
                  }`}
                >
                  <Edit3 className="w-4 h-4" />
                  <span>{isEditMode ? t('Exit Edit Mode') : t('Customize & Rearrange Tiles (Edit Mode)')}</span>
                </button>
              )}
            </div>
          </div>

          {/* SECTION B: CLINICAL MOTOR PLANNING & DISPLAY */}
          <div className="bg-indigo-50/70 dark:bg-indigo-950/20 border-2 border-indigo-200 dark:border-indigo-900/50 rounded-2xl p-3.5 space-y-3">
            <h4 className="text-xs font-black text-indigo-950 dark:text-indigo-100 uppercase tracking-wider">
              {t('Clinical Matrix Stage & Touch Target Size')}
            </h4>

            {/* Core Vocabulary Matrix Stage Selection */}
            <div>
              <label className="text-[11px] font-black text-slate-600 dark:text-slate-300 block mb-1.5">
                {t('Vocabulary Matrix Complexity')}:
              </label>
              <div className="grid grid-cols-5 gap-1 sm:gap-1.5">
                {[
                  { stage: 1 as GridStage, label: '4 Tiles', desc: 'Stage 1' },
                  { stage: 2 as GridStage, label: '12 Tiles', desc: 'Stage 2' },
                  { stage: 3 as GridStage, label: 'Standard', desc: 'Core 30' },
                  { stage: 4 as GridStage, label: 'Pro 60', desc: 'Matrix' },
                  { stage: 5 as GridStage, label: 'Pro 84', desc: 'Full' },
                ].map((s) => (
                  <button
                    key={s.stage}
                    type="button"
                    onClick={() => {
                      onChangeGridStage(s.stage);
                      playChime('tap');
                    }}
                    className={`min-w-0 px-0.5 sm:px-2 py-2 rounded-xl text-[8.5px] min-[360px]:text-[9.5px] min-[400px]:text-[10.5px] sm:text-xs font-black leading-tight text-center flex flex-col items-center justify-center transition-all cursor-pointer touch-manipulation border ${
                      gridStage === s.stage
                        ? 'bg-indigo-600 text-white border-indigo-700 shadow-xs ring-2 ring-indigo-400'
                        : 'bg-white dark:bg-slate-800 hover:bg-stone-50 text-slate-800 dark:text-slate-100 border-slate-200 dark:border-slate-700'
                    }`}
                  >
                    <div className="whitespace-nowrap [overflow-wrap:normal] tracking-tight">{s.label}</div>
                    <div className="text-[7.5px] min-[375px]:text-[8.5px] sm:text-[9px] leading-tight whitespace-nowrap [overflow-wrap:normal] opacity-75 font-normal mt-0.5">{s.desc}</div>
                  </button>
                ))}
              </div>
            </div>

            {/* Touch Target Button Size */}
            <div>
              <label className="text-[11px] font-black text-slate-600 dark:text-slate-300 block mb-1.5">
                {t('Tile Touch Target Size')}:
              </label>
              <div className="grid grid-cols-3 gap-2">
                {[
                  { size: 'small' as AACButtonSize, label: 'Small', desc: 'High density' },
                  { size: 'medium' as AACButtonSize, label: 'Medium', desc: 'Standard balance' },
                  { size: 'large' as AACButtonSize, label: 'Large', desc: 'Oversized target' },
                ].map((s) => (
                  <button
                    key={s.size}
                    type="button"
                    onClick={() => {
                      onChangeButtonSize(s.size);
                      playChime('tap');
                    }}
                    className={`p-2 rounded-xl text-xs font-black text-center transition-all cursor-pointer touch-manipulation border ${
                      buttonSize === s.size
                        ? 'bg-amber-500 text-white border-amber-600 shadow-xs ring-2 ring-amber-400'
                        : 'bg-white dark:bg-slate-800 hover:bg-stone-50 text-slate-800 dark:text-slate-100 border-slate-200 dark:border-slate-700'
                    }`}
                  >
                    <div>{s.label}</div>
                    <div className="text-[9px] opacity-80 font-normal">{s.desc}</div>
                  </button>
                ))}
              </div>
            </div>

            {/* Masking, Instant Speak & Spotlight Toggles */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 pt-1 border-t border-indigo-200 dark:border-indigo-800">
              <button
                type="button"
                onClick={() => {
                  onToggleMaskingMode();
                  playChime('tap');
                }}
                className={`p-2.5 rounded-xl border text-xs font-black flex items-center justify-between cursor-pointer active:scale-95 transition-all ${
                  isMaskingMode
                    ? 'bg-emerald-600 text-white border-emerald-700'
                    : 'bg-white dark:bg-slate-800 text-slate-800 dark:text-slate-100 border-slate-300 hover:bg-stone-50'
                }`}
              >
                <div className="flex items-center gap-1.5">
                  {isMaskingMode ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  <span>{t('Masking')}</span>
                </div>
                <span className="text-[10px] uppercase font-bold">{isMaskingMode ? 'ON' : 'OFF'}</span>
              </button>

              <button
                type="button"
                onClick={() => {
                  onToggleInstantSpeakMode();
                  playChime('tap');
                }}
                className={`p-2.5 rounded-xl border text-xs font-black flex items-center justify-between cursor-pointer active:scale-95 transition-all ${
                  instantSpeakMode
                    ? 'bg-amber-500 text-amber-950 border-amber-600'
                    : 'bg-white dark:bg-slate-800 text-slate-800 dark:text-slate-100 border-slate-300 hover:bg-stone-50'
                }`}
              >
                <div className="flex items-center gap-1.5">
                  <Zap className="w-4 h-4 text-amber-600" />
                  <span>{t('Instant Speak')}</span>
                </div>
                <span className="text-[10px] uppercase font-bold">{instantSpeakMode ? 'ON' : 'OFF'}</span>
              </button>

              {onToggleSpotlight && (
                <button
                  type="button"
                  onClick={() => {
                    onToggleSpotlight();
                    playChime('tap');
                  }}
                  className={`p-2.5 rounded-xl border text-xs font-black flex items-center justify-between cursor-pointer active:scale-95 transition-all ${
                    isSpotlightEnabled
                      ? 'bg-amber-400 text-amber-950 border-amber-500 shadow-amber-200/50'
                      : 'bg-white dark:bg-slate-800 text-slate-800 dark:text-slate-100 border-slate-300 hover:bg-stone-50'
                  }`}
                >
                  <div className="flex items-center gap-1.5">
                    <Lightbulb className={`w-4 h-4 ${isSpotlightEnabled ? 'fill-amber-950 text-amber-950' : 'text-amber-600'}`} />
                    <span>{t('Spotlight Focus')}</span>
                  </div>
                  <span className="text-[10px] uppercase font-bold">{isSpotlightEnabled ? 'ON' : 'OFF'}</span>
                </button>
              )}
            </div>
          </div>

          {/* SECTION C: CAREGIVER & CLINICAL UTILITIES */}
          <div className="bg-stone-100/80 dark:bg-slate-800/80 border-2 border-stone-200 dark:border-slate-700 rounded-2xl p-3.5 space-y-2.5">
            <h4 className="text-xs font-black text-stone-700 dark:text-stone-300 uppercase tracking-wider">
              {t('Caregiver Utilities & Safety')}
            </h4>

            <div className="grid grid-cols-2 gap-2">
              {onPrintBoard && (
                <button
                  type="button"
                  onClick={() => {
                    onClose();
                    onPrintBoard();
                    playChime('tap');
                  }}
                  className="p-2.5 rounded-xl border border-stone-300 dark:border-slate-600 bg-white dark:bg-slate-700 text-stone-900 dark:text-white font-bold text-xs flex items-center gap-2 shadow-2xs hover:bg-stone-50 active:scale-95 cursor-pointer touch-manipulation"
                >
                  <Printer className="w-4 h-4 text-amber-600" />
                  <span>{t('Print Board / PECS')}</span>
                </button>
              )}

              {onOpenVoiceSettings && (
                <button
                  type="button"
                  onClick={() => {
                    onClose();
                    onOpenVoiceSettings();
                    playChime('tap');
                  }}
                  className="p-2.5 rounded-xl border border-stone-300 dark:border-slate-600 bg-white dark:bg-slate-700 text-stone-900 dark:text-white font-bold text-xs flex items-center gap-2 shadow-2xs hover:bg-stone-50 active:scale-95 cursor-pointer touch-manipulation"
                >
                  <Volume2 className="w-4 h-4 text-purple-600" />
                  <span>{t('Voice Settings')}</span>
                </button>
              )}

              {onOpenBackupSync && (
                <button
                  type="button"
                  onClick={() => {
                    onClose();
                    onOpenBackupSync();
                    playChime('tap');
                  }}
                  className="p-2.5 rounded-xl border border-stone-300 dark:border-slate-600 bg-white dark:bg-slate-700 text-stone-900 dark:text-white font-bold text-xs flex items-center gap-2 shadow-2xs hover:bg-stone-50 active:scale-95 cursor-pointer touch-manipulation"
                >
                  <FolderArchive className="w-4 h-4 text-indigo-600" />
                  <span>{t('Backup & Sync')}</span>
                </button>
              )}

              <button
                type="button"
                onClick={() => {
                  onClose();
                  onOpenGuide();
                  playChime('tap');
                }}
                className="p-2.5 rounded-xl border border-stone-300 dark:border-slate-600 bg-white dark:bg-slate-700 text-stone-900 dark:text-white font-bold text-xs flex items-center gap-2 shadow-2xs hover:bg-stone-50 active:scale-95 cursor-pointer touch-manipulation"
              >
                <HelpCircle className="w-4 h-4 text-amber-600" />
                <span>{t('AAC Guide')}</span>
              </button>

              {onToggleKioskLock && (
                <button
                  type="button"
                  onClick={() => {
                    onClose();
                    onToggleKioskLock();
                    playChime('tap');
                  }}
                  className={`p-2.5 rounded-xl border text-xs font-black flex items-center gap-2 shadow-2xs cursor-pointer active:scale-95 touch-manipulation ${
                    isKioskLocked
                      ? 'bg-amber-600 text-white border-amber-700'
                      : 'bg-white dark:bg-slate-700 text-stone-900 dark:text-white border-stone-300 dark:border-slate-600'
                  }`}
                >
                  {isKioskLocked ? <Lock className="w-4 h-4 text-white" /> : <Unlock className="w-4 h-4" />}
                  <span>{isKioskLocked ? t('Unlock Kiosk') : t('Lock Kiosk')}</span>
                </button>
              )}
            </div>
          </div>

        </div>
      </div>
    </div>
  );
};
