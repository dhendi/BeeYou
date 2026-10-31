import React from 'react';
import { Compass, ChevronDown, ChevronUp, ArrowRightCircle, Lightbulb, Eye, MessageSquare, HelpCircle, Ban, Zap } from 'lucide-react';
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
  if (!predictions || predictions.length === 0) return null;

  return (
    <div className="bg-gradient-to-r from-indigo-50/95 via-purple-50/95 to-amber-50/95 border-2 border-indigo-200/90 rounded-2xl p-2.5 shadow-sm transition-all animate-in fade-in slide-in-from-top-1">
      {/* Header bar */}
      <div className="flex items-center justify-between px-1 mb-2 select-none">
        <div className="flex items-center gap-2">
          <div className="w-5 h-5 rounded-lg bg-indigo-600 text-white flex items-center justify-center shadow-2xs">
            <Compass className="w-3.5 h-3.5" aria-hidden="true" />
          </div>
          <span className="text-[11px] font-black uppercase tracking-wider text-indigo-950 flex items-center gap-1.5">
            <span>{t('SmartFlow Next Words')}</span>
            <span className="text-[10px] font-bold text-indigo-600 bg-indigo-100/80 px-1.5 py-0.5 rounded-full lowercase">
              {isSentenceEmpty ? t('starters') : t('predicted')}
            </span>
          </span>
        </div>

        <div className="flex items-center gap-1.5">
          {/* Spotlight Mode Toggle Button */}
          {isVisible && (
            <button
              type="button"
              onClick={onToggleSpotlight}
              className={`px-2.5 py-1 rounded-xl font-black text-[10px] flex items-center gap-1 transition cursor-pointer border shadow-2xs active:scale-95 ${
                isSpotlightEnabled
                  ? 'bg-amber-400 text-amber-950 border-amber-500 shadow-amber-200/50'
                  : 'bg-white text-slate-600 border-slate-200 hover:bg-slate-50'
              }`}
              title={
                isSpotlightEnabled
                  ? t('Spotlight is ON: Non-predicted tiles are dimmed to make next words pop')
                  : t('Spotlight is OFF: All tiles remain at normal brightness')
              }
              aria-label={t('Toggle Spotlight Focus')}
            >
              <Lightbulb className={`w-3 h-3 ${isSpotlightEnabled ? 'fill-amber-950' : 'text-slate-400'}`} />
              <span>{isSpotlightEnabled ? t('Spotlight ON') : t('Spotlight OFF')}</span>
            </button>
          )}

          {/* Collapse/Expand Ribbon */}
          <button
            type="button"
            onClick={onToggleVisible}
            className="text-indigo-600 hover:text-indigo-800 p-1 rounded-lg hover:bg-white/60 transition cursor-pointer flex items-center gap-1 text-[11px] font-bold"
            title={isVisible ? t('Collapse predictions') : t('Expand predictions')}
            aria-label={isVisible ? t('Collapse predictions') : t('Expand predictions')}
          >
            <span className="text-[10px] hidden sm:inline">{isVisible ? t('Hide') : t('Show')}</span>
            {isVisible ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
          </button>
        </div>
      </div>

      {/* Communicative Intent Filter Bar (Phase 4: Modifiers, Negations & Question Inverters) */}
      {isVisible && (
        <div className="flex items-center gap-1.5 overflow-x-auto pb-1.5 scrollbar-none px-0.5 mb-1.5">
          {[
            { id: 'talk' as const, label: 'Say', icon: MessageSquare, title: 'Statements & core starters' },
            { id: 'ask' as const, label: 'Ask', icon: HelpCircle, title: 'Questions: Can I have, Where is, What is' },
            { id: 'refuse' as const, label: 'Refuse', icon: Ban, title: "Negations & refusal: Don't want, Can't, Not now" },
            { id: 'action' as const, label: 'Action', icon: Zap, title: 'Compound actions: Want to, Going to, Need to' },
          ].map((intent) => {
            const isActive = (activeIntent || 'talk') === intent.id;
            const IntentIcon = intent.icon;
            return (
              <button
                key={intent.id}
                type="button"
                onClick={() => {
                  onChangeIntent?.(intent.id);
                  onPlayChime?.();
                }}
                className={`px-2.5 py-1 rounded-xl text-[10px] font-black flex items-center gap-1.5 transition-all shrink-0 cursor-pointer border ${
                  isActive
                    ? 'bg-indigo-600 text-white border-indigo-700 shadow-2xs scale-102'
                    : 'bg-white/80 hover:bg-white text-indigo-950 border-indigo-200/80 shadow-2xs'
                }`}
                title={intent.title}
              >
                <IntentIcon className="w-3.5 h-3.5 shrink-0" />
                <span>{t(intent.label)}</span>
              </button>
            );
          })}
        </div>
      )}

      {/* Predictions Horizontal Scroll Track */}
      {isVisible && (
        <div className="flex items-center gap-2 overflow-x-auto pb-1 scrollbar-thin scroll-smooth pt-0.5">
          {predictions.map((item, idx) => {
            const imageUrl = resolveAacImageUrl(item);
            return (
              <button
                key={`${item.id}-${idx}`}
                type="button"
                onClick={() => onSelectPrediction(item)}
                className={`flex items-center gap-2 px-3 py-1.5 rounded-xl border-2 shadow-xs active:scale-95 transition-all shrink-0 cursor-pointer touch-manipulation group hover:shadow-md hover:scale-105 ${getColorStyles(
                  item.colorType
                )}`}
                title={`${t(item.label)} (${item.colorType})`}
              >
                <div className="w-7 h-7 rounded-lg bg-white/90 p-0.5 flex items-center justify-center shrink-0 shadow-2xs border border-black/5 overflow-hidden">
                  <img
                    src={imageUrl}
                    alt=""
                    aria-hidden="true"
                    className="w-full h-full object-contain pointer-events-none group-hover:scale-110 transition-transform"
                    loading="lazy"
                    onError={(e) => {
                      (e.currentTarget as HTMLImageElement).src = getMulberrySymbolUrl('want_,_to');
                    }}
                  />
                </div>
                <div className="flex flex-col items-start leading-tight">
                  <span className="font-black text-xs tracking-tight text-slate-900 line-clamp-1">
                    {t(item.label)}
                  </span>
                  <span className="text-[9px] font-bold text-slate-500 uppercase tracking-wider scale-90 -ml-1">
                    {item.colorType}
                  </span>
                </div>
                <ArrowRightCircle className="w-3.5 h-3.5 text-indigo-500 opacity-0 group-hover:opacity-100 transition-opacity ml-0.5 shrink-0 hidden sm:block" />
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
};
