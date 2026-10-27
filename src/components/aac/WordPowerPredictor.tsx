import React from 'react';
import { Compass, ChevronDown, ChevronUp, ArrowRightCircle } from 'lucide-react';
import { AACItem } from '../../types';
import { resolveAacImageUrl, getMulberrySymbolUrl } from '../../services/symbolService';
import { t } from '../../services/translator';

export interface WordPowerPredictorProps {
  predictions: AACItem[];
  onSelectPrediction: (item: AACItem) => void;
  getColorStyles: (colorType: AACItem['colorType']) => string;
  isVisible: boolean;
  onToggleVisible: () => void;
  isSentenceEmpty: boolean;
  themeCategory?: string;
}

export const WordPowerPredictor: React.FC<WordPowerPredictorProps> = ({
  predictions,
  onSelectPrediction,
  getColorStyles,
  isVisible,
  onToggleVisible,
  isSentenceEmpty,
}) => {
  if (!predictions || predictions.length === 0) return null;

  return (
    <div className="bg-gradient-to-r from-indigo-50/90 via-purple-50/90 to-amber-50/90 border border-indigo-200/80 rounded-2xl p-2 shadow-xs transition-all animate-in fade-in slide-in-from-top-1">
      {/* Header bar */}
      <div className="flex items-center justify-between px-1 mb-1.5 select-none">
        <div className="flex items-center gap-1.5">
          <div className="w-5 h-5 rounded-lg bg-indigo-600 text-white flex items-center justify-center shadow-2xs">
            <Compass className="w-3.5 h-3.5" aria-hidden="true" />
          </div>
          <span className="text-[11px] font-black uppercase tracking-wider text-indigo-950 flex items-center gap-1">
            <span>{t('WordPower Next Words')}</span>
            <span className="text-[10px] font-bold text-indigo-500 lowercase">
              ({isSentenceEmpty ? t('starters') : t('predicted')})
            </span>
          </span>
        </div>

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
                className={`flex items-center gap-2 px-2.5 py-1.5 rounded-xl border-2 shadow-xs active:scale-95 transition-all shrink-0 cursor-pointer touch-manipulation group hover:shadow-md ${getColorStyles(
                  item.colorType
                )}`}
                title={`${t(item.label)} (${item.colorType})`}
              >
                <div className="w-7 h-7 rounded-lg bg-white/80 p-0.5 flex items-center justify-center shrink-0 shadow-2xs border border-black/5 overflow-hidden">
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
                <ArrowRightCircle className="w-3.5 h-3.5 text-indigo-400 opacity-0 group-hover:opacity-100 transition-opacity ml-0.5 shrink-0 hidden sm:block" />
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
};
