import React, { useState } from 'react';
import { Compass, Lightbulb, MessageSquare, HelpCircle, Ban, Zap, ChevronDown, ChevronUp } from 'lucide-react';
import { AACItem } from '../../types';
import { resolveAacImageUrl, getMulberrySymbolUrl } from '../../services/symbolService';
import { t } from '../../services/translator';
import { SmartFlowIntentMode } from '../../utils/smartFlowPredictor';

export interface SmartFlowPredictorProps {
  predictions: AACItem[];
  onSelectPrediction: (item: AACItem) => void;
  getColorStyles: (colorType: AACItem['colorType']) => string;
  isVisible: boolean;
  onToggleVisible: () => void;
  isSpotlightEnabled: boolean;
  onToggleSpotlight: () => void;
  isSentenceEmpty: boolean;
  themeCategory?: string;
  activeIntent?: SmartFlowIntentMode;
  onChangeIntent?: (intent: SmartFlowIntentMode) => void;
  onPlayChime?: () => void;
}

const INTENT_OPTIONS: { id: SmartFlowIntentMode; label: string; icon: any; title: string }[] = [
  { id: 'talk', label: 'Say', icon: MessageSquare, title: 'Statements & core starters' },
  { id: 'ask', label: 'Ask', icon: HelpCircle, title: 'Questions: Can I have, Where is' },
  { id: 'refuse', label: 'Refuse', icon: Ban, title: "Negations: Don't want, Not now" },
  { id: 'action', label: 'Action', icon: Zap, title: 'Compound actions: Want to, Going to' },
];

export const SmartFlowPredictor: React.FC<SmartFlowPredictorProps> = ({
  predictions,
  onSelectPrediction,
  getColorStyles,
  isVisible,
  onToggleVisible,
  isSpotlightEnabled,
  onToggleSpotlight,
  isSentenceEmpty,
  activeIntent = 'talk',
  onChangeIntent,
  onPlayChime,
}) => {
  const [showIntentMenu, setShowIntentMenu] = useState(false);

  if (!predictions || predictions.length === 0) return null;

  const currentIntentConfig = INTENT_OPTIONS.find((o) => o.id === activeIntent) || INTENT_OPTIONS[0];
  const CurrentIntentIcon = currentIntentConfig.icon;

  // When minimized by clicking ^, do NOT disappear! Render a sleek, compact collapsed bar with an expand button.
  if (!isVisible) {
    return (
      <div className="relative z-10 shrink-0">
        <div className="flex items-center justify-between py-1 px-2.5 bg-gradient-to-r from-indigo-50/90 via-purple-50/80 to-amber-50/80 dark:from-slate-800 dark:via-indigo-950 dark:to-slate-800 border-2 border-dashed border-indigo-200/90 dark:border-indigo-800/80 rounded-2xl shadow-2xs">
          <div className="flex items-center gap-1.5 text-xs font-black text-indigo-950 dark:text-indigo-200 select-none">
            <div className="w-5 h-5 rounded-lg bg-indigo-600 text-white flex items-center justify-center shadow-2xs">
              <Compass className="w-3.5 h-3.5" aria-hidden="true" />
            </div>
            <span>{t('Word Predictions')}</span>
            <span className="text-[10px] px-1.5 py-0.5 rounded-full bg-indigo-100 text-indigo-800 font-bold">
              {predictions.length}
            </span>
          </div>

          <div className="flex items-center gap-1.5">
            {/* Spotlight Mode Toggle accessible directly in collapsed state */}
            <button
              type="button"
              onClick={() => {
                onToggleSpotlight();
                onPlayChime?.();
              }}
              className={`px-2 py-1 rounded-xl border text-[10px] font-black flex items-center gap-1 transition cursor-pointer shadow-2xs active:scale-95 ${
                isSpotlightEnabled
                  ? 'bg-amber-400 text-amber-950 border-amber-500 shadow-amber-200/50'
                  : 'bg-white/90 dark:bg-slate-800 text-slate-600 dark:text-slate-300 border-slate-200 dark:border-slate-700 hover:bg-white'
              }`}
              title={isSpotlightEnabled ? t('Spotlight is ON: Non-predicted tiles dimmed') : t('Spotlight is OFF: All tiles active')}
              aria-label={t('Toggle Spotlight Focus')}
            >
              <Lightbulb className={`w-3.5 h-3.5 ${isSpotlightEnabled ? 'fill-amber-950 text-amber-950' : 'text-slate-400'}`} />
              <span>{isSpotlightEnabled ? t('Spotlight ON') : t('Spotlight')}</span>
            </button>

            {/* Expand Ribbon Button */}
            <button
              type="button"
              onClick={() => {
                onToggleVisible();
                onPlayChime?.();
              }}
              className="px-2.5 py-1 rounded-xl text-xs font-black text-indigo-700 hover:text-indigo-950 hover:bg-indigo-100/80 border border-indigo-200 transition flex items-center gap-1 cursor-pointer active:scale-95 shadow-2xs bg-white/90"
              title={t('Expand word predictions')}
              aria-label={t('Expand word predictions')}
            >
              <span>{t('Show')}</span>
              <ChevronDown className="w-3.5 h-3.5 text-indigo-600" />
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className={`relative shrink-0 ${showIntentMenu ? 'z-50' : 'z-20'}`}>
      {/* Sleek, 1-Row Unified Predictive Ribbon (Mobile, Tablet & Desktop) */}
      <div className="flex items-center gap-1.5 py-1 px-1.5 bg-gradient-to-r from-indigo-50/95 via-purple-50/90 to-amber-50/90 dark:from-slate-800 dark:via-indigo-950 dark:to-slate-800 border-2 border-indigo-200/90 dark:border-indigo-800/80 rounded-2xl shadow-2xs">
        
        {/* Left Indicator */}
        <div className="flex items-center gap-1 text-[11px] font-black uppercase text-indigo-950 dark:text-indigo-200 shrink-0 pl-1 select-none">
          <div className="w-5 h-5 rounded-lg bg-indigo-600 text-white flex items-center justify-center shadow-2xs">
            <Compass className="w-3.5 h-3.5" aria-hidden="true" />
          </div>
          <span className="hidden xs:inline">{isSentenceEmpty ? t('Starters') : t('Predict')}:</span>
        </div>

        {/* Predictive Word Chips Track */}
        <div className="flex items-center gap-1.5 flex-1 min-w-0 overflow-x-auto scrollbar-none py-0.5">
          {predictions.slice(0, 10).map((item, idx) => (
            <button
              key={`pred-${item.id}-${idx}`}
              type="button"
              onClick={() => {
                onSelectPrediction(item);
                onPlayChime?.();
              }}
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-xl border-2 text-xs font-black shrink-0 shadow-2xs active:scale-95 transition-all cursor-pointer touch-manipulation hover:scale-102 ${getColorStyles(
                item.colorType
              )}`}
              title={`${t(item.label)} (${item.colorType})`}
            >
              <img
                src={resolveAacImageUrl(item)}
                alt=""
                className="w-4 h-4 object-contain shrink-0 pointer-events-none"
                onError={(e) => {
                  (e.currentTarget as HTMLImageElement).src = getMulberrySymbolUrl('want_,_to');
                }}
              />
              <span className="truncate max-w-[90px] font-black">{t(item.label)}</span>
            </button>
          ))}
        </div>

        {/* Right Action Tools: Intent Selector & Spotlight */}
        <div className="flex items-center gap-1 shrink-0 pr-0.5">
          
          {/* Intent Mode Toggle Chip */}
          {onChangeIntent && (
            <div className="relative">
              <button
                type="button"
                onClick={() => {
                  setShowIntentMenu((prev) => !prev);
                  onPlayChime?.();
                }}
                className="px-2 py-1 rounded-xl text-[10px] font-black flex items-center gap-1 border border-indigo-300 dark:border-indigo-700 bg-white/90 dark:bg-slate-800 text-indigo-950 dark:text-indigo-200 shadow-2xs cursor-pointer active:scale-95 hover:bg-white"
                title={`${t('Intent')}: ${currentIntentConfig.title}`}
              >
                <CurrentIntentIcon className="w-3 h-3 text-indigo-600 dark:text-indigo-400" />
                <span className="hidden sm:inline">{t(currentIntentConfig.label)}</span>
                <ChevronDown className="w-3 h-3 text-indigo-400" />
              </button>

              {/* Invisible Click-Outside Backdrop */}
              {showIntentMenu && (
                <div
                  className="fixed inset-0 z-40"
                  onClick={() => setShowIntentMenu(false)}
                  aria-hidden="true"
                />
              )}

              {/* Intent Dropdown Menu */}
              {showIntentMenu && (
                <div 
                  className="absolute right-0 top-full mt-2 bg-white dark:bg-slate-800 rounded-2xl shadow-2xl border-2 border-indigo-300 dark:border-indigo-700 p-1.5 min-w-[140px] z-50 flex flex-col gap-1 animate-in fade-in zoom-in-95"
                  onClick={() => setShowIntentMenu(false)}
                >
                  {INTENT_OPTIONS.map((intent) => {
                    const IntentIcon = intent.icon;
                    const isSelected = activeIntent === intent.id;
                    return (
                      <button
                        key={intent.id}
                        type="button"
                        onClick={() => {
                          onChangeIntent(intent.id);
                          setShowIntentMenu(false);
                          onPlayChime?.();
                        }}
                        className={`px-2.5 py-1.5 rounded-xl text-xs font-black flex items-center gap-2 cursor-pointer transition-colors text-left ${
                          isSelected
                            ? 'bg-indigo-600 text-white'
                            : 'text-indigo-950 dark:text-indigo-100 hover:bg-indigo-50 dark:hover:bg-slate-700'
                        }`}
                      >
                        <IntentIcon className="w-3.5 h-3.5 shrink-0" />
                        <span>{t(intent.label)}</span>
                      </button>
                    );
                  })}
                </div>
              )}
            </div>
          )}

          {/* Spotlight Mode Toggle */}
          <button
            type="button"
            onClick={() => {
              onToggleSpotlight();
              onPlayChime?.();
            }}
            className={`px-2 py-1 rounded-xl border text-[10px] font-black flex items-center gap-1 transition cursor-pointer shadow-2xs active:scale-95 ${
              isSpotlightEnabled
                ? 'bg-amber-400 text-amber-950 border-amber-500 shadow-amber-200/50'
                : 'bg-white/90 dark:bg-slate-800 text-slate-600 dark:text-slate-300 border-slate-200 dark:border-slate-700 hover:bg-white'
            }`}
            title={isSpotlightEnabled ? t('Spotlight is ON: Non-predicted tiles dimmed') : t('Spotlight is OFF: All tiles active')}
            aria-label={t('Toggle Spotlight Focus')}
          >
            <Lightbulb className={`w-3.5 h-3.5 ${isSpotlightEnabled ? 'fill-amber-950 text-amber-950' : 'text-slate-400'}`} />
            <span>{isSpotlightEnabled ? t('Spotlight ON') : t('Spotlight')}</span>
          </button>

          {/* Collapse Ribbon Button */}
          <button
            type="button"
            onClick={() => {
              onToggleVisible();
              onPlayChime?.();
            }}
            className="p-1 rounded-lg text-indigo-500 hover:text-indigo-800 dark:hover:text-indigo-300 hover:bg-white/60 dark:hover:bg-slate-700 transition cursor-pointer"
            title={t('Minimize predictions (tap to collapse)')}
            aria-label={t('Minimize predictions')}
          >
            <ChevronUp className="w-3.5 h-3.5" />
          </button>
        </div>

      </div>
    </div>
  );
};
