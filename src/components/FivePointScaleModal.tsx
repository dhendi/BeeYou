import React, { useState } from 'react';
import { useApp } from '../context/AppContext';
import { X, Check } from 'lucide-react';
import { playChime } from '../utils/audio';
import { t } from '../services/translator';
import { useModalBackHandler } from '../services/modalBackHandler';

export const FivePointScaleModal: React.FC = () => {
  const {
    showFivePointModal,
    setShowFivePointModal,
    fivePointSettings,

    announce,
    activeTheme,
  } = useApp();

  useModalBackHandler(showFivePointModal, () => setShowFivePointModal(false));

  const isTurtleTheme = activeTheme?.category === 'turtle' || activeTheme?.id === 'theme-turtle';
  const isDinoTheme = activeTheme?.category === 'dinosaur' || activeTheme?.id === 'theme-dino';
  const isFrogTheme = activeTheme?.category === 'frog' || activeTheme?.id === 'theme-frog';
  const isTrainTheme = activeTheme?.category === 'train' || activeTheme?.id === 'theme-train';
  const isSpaceTheme = activeTheme?.category === 'space' || activeTheme?.id === 'theme-space';
  const isOceanTheme = activeTheme?.category === 'ocean' || activeTheme?.id === 'theme-ocean';
  const isRacingTheme = activeTheme?.category === 'racing' || activeTheme?.id === 'theme-racing';
  const isFairytaleTheme = activeTheme?.category === 'fantasy' || activeTheme?.id === 'theme-fairytale';

  const [selectedLevel, setSelectedLevel] = useState<number | null>(null);

  if (!showFivePointModal) return null;

  const handleSelect = (level: number) => {
    setSelectedLevel(level);
    playChime('tap');
    const levelCfg = fivePointSettings.levels.find((l) => l.level === level);
    if (levelCfg) {
      announce(`You are at level ${level}. ${levelCfg.label}. ${levelCfg.bodyFeelings}`);
    }
  };

  const selectedCfg = selectedLevel ? fivePointSettings.levels.find((l) => l.level === selectedLevel) : null;

  const getScaleSticker = (level: number) => {
    if (isFrogTheme) return `/assets/stickers/frog_scale_level_${level}.webp`;
    if (isTurtleTheme) return `/assets/stickers/turtle_scale_level_${level}.webp`;
    if (isDinoTheme) return `/assets/stickers/dino_scale_level_${level}.webp`;
    if (isTrainTheme) return `/assets/stickers/train_scale_level_${level}.webp`;
    if (isSpaceTheme) return `/assets/stickers/space_scale_level_${level}.webp`;
    if (isOceanTheme) return `/assets/stickers/ocean_scale_level_${level}.webp`;
    if (isRacingTheme) return `/assets/stickers/racing_scale_level_${level}.webp`;
    if (isFairytaleTheme) return `/assets/stickers/fairytale_scale_level_${level}.webp`;
    return `/assets/stickers/scale_level_${level}.webp`;
  };

  const getShortLevelLabel = (level: number, label: string) => {
    if (level === 1) return t('Calm');
    if (level === 2) return t('Okay');
    if (level === 3) return t('Uneasy');
    if (level === 4) return t('Upset');
    if (level === 5) return t('Overwhelmed');
    const firstWord = label.split('/')[0].split('&')[0].trim();
    return firstWord || label;
  };

  const getLevelStyles = (level: number) => {
    switch (level) {
      case 1:
        return {
          barBg: 'bg-green-400 dark:bg-green-500',
          textColor: 'text-green-950 dark:text-green-950',
          selectedCard: 'border-green-500 bg-green-50/70 dark:bg-green-950/40 ring-2 ring-green-400/40 shadow-sm',
          indicatorBg: 'bg-green-500',
        };
      case 2:
        return {
          barBg: 'bg-lime-400 dark:bg-lime-500',
          textColor: 'text-lime-950 dark:text-lime-950',
          selectedCard: 'border-lime-500 bg-lime-50/70 dark:bg-lime-950/40 ring-2 ring-lime-400/40 shadow-sm',
          indicatorBg: 'bg-lime-500',
        };
      case 3:
        return {
          barBg: 'bg-amber-400 dark:bg-amber-500',
          textColor: 'text-amber-950 dark:text-amber-950',
          selectedCard: 'border-amber-500 bg-amber-50/70 dark:bg-amber-950/40 ring-2 ring-amber-400/40 shadow-sm',
          indicatorBg: 'bg-amber-500',
        };
      case 4:
        return {
          barBg: 'bg-orange-500 dark:bg-orange-600',
          textColor: 'text-white dark:text-white',
          selectedCard: 'border-orange-500 bg-orange-50/70 dark:bg-orange-950/40 ring-2 ring-orange-400/40 shadow-sm',
          indicatorBg: 'bg-orange-500',
        };
      case 5:
      default:
        return {
          barBg: 'bg-rose-600 dark:bg-rose-700',
          textColor: 'text-white dark:text-white',
          selectedCard: 'border-rose-500 bg-rose-50/70 dark:bg-rose-950/40 ring-2 ring-rose-400/40 shadow-sm',
          indicatorBg: 'bg-rose-600',
        };
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={t('Incredible 5-Point Scale')}
      className="fixed inset-0 z-[200] bg-slate-900/60 backdrop-blur-sm flex items-center justify-center p-3 sm:p-4 animate-in fade-in duration-200"
      onClick={() => setShowFivePointModal(false)}
    >
      <div
        className="bg-white dark:bg-slate-900 w-full max-w-lg max-h-[calc(100dvh-2.5rem)] rounded-3xl shadow-2xl border border-slate-200/80 dark:border-slate-800 overflow-hidden flex flex-col animate-in zoom-in-95 duration-150"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="px-4 sm:px-5 pt-2 pb-2.5 sm:py-4 [@media(max-height:500px)]:py-1.5 bg-white dark:bg-slate-900 border-b border-slate-100 dark:border-slate-800 flex flex-col shrink-0">
          {/* Mobile Sheet Grab Handle */}
          <div className="w-10 h-1.5 rounded-full bg-slate-300 dark:bg-slate-700 mx-auto mb-1.5 sm:hidden [@media(max-height:500px)]:hidden shrink-0" aria-hidden="true" />

          <div className="flex items-center justify-between w-full">
            <div className="flex items-center gap-2.5 sm:gap-3 min-w-0 flex-1 pr-2">
              <div className="w-9 h-9 sm:w-12 sm:h-12 [@media(max-height:500px)]:w-7 [@media(max-height:500px)]:h-7 rounded-2xl bg-amber-100/70 dark:bg-slate-800 border border-amber-200 dark:border-slate-700 flex items-center justify-center p-1 shadow-2xs shrink-0">
                <img
                  src={isFrogTheme ? '/assets/stickers/frog_scale_level_1.webp' : isTurtleTheme ? '/assets/stickers/turtle_scale_level_1.webp' : isDinoTheme ? '/assets/stickers/dino_scale_level_1.webp' : isTrainTheme ? '/assets/stickers/train_scale_level_1.webp' : isSpaceTheme ? '/assets/stickers/space_scale_level_1.webp' : isOceanTheme ? '/assets/stickers/ocean_scale_level_1.webp' : isRacingTheme ? '/assets/stickers/racing_scale_level_1.webp' : isFairytaleTheme ? '/assets/stickers/fairytale_scale_level_1.webp' : '/assets/stickers/scale_level_1.webp'}
                  alt=""
                  className="w-7 h-7 sm:w-10 sm:h-10 [@media(max-height:500px)]:w-5 [@media(max-height:500px)]:h-5 object-contain drop-shadow-2xs select-none"
                />
              </div>
              <div className="min-w-0 flex-1">
                <p className={`text-[9px] sm:text-[10px] font-black uppercase tracking-widest truncate ${
                  isFrogTheme ? 'text-lime-800' : isTurtleTheme ? 'text-emerald-800' : isDinoTheme ? 'text-green-800' : isTrainTheme ? 'text-sky-800 dark:text-sky-400' : isSpaceTheme ? 'text-purple-800 dark:text-purple-400' : isOceanTheme ? 'text-cyan-800 dark:text-cyan-400' : isRacingTheme ? 'text-rose-800 dark:text-rose-400' : isFairytaleTheme ? 'text-pink-800 dark:text-pink-400' : 'text-slate-400 dark:text-slate-500'
                }`}>
                  {isFrogTheme
                    ? t('Ribbit Pond Calming Scale')
                    : isTurtleTheme
                    ? t('Wise Turtle Regulation Scale')
                    : isDinoTheme
                      ? t('Dino Kingdom Energy & Volcano Scale')
                      : isTrainTheme
                      ? t('Steam Express Pressure & Energy Scale')
                      : isSpaceTheme
                      ? t('Cosmic Explorer Orbit & Gravity Scale')
                      : isOceanTheme
                      ? t('Ocean Splash Tidal & Energy Scale')
                      : isRacingTheme
                      ? t('Turbo Speedway RPM & Speed Scale')
                      : isFairytaleTheme
                      ? t('Magic Fairytale Wonder & Energy Scale')
                      : t('Incredible 5-Point Scale')}
                </p>
                <h2 className="text-sm sm:text-xl font-black text-slate-800 dark:text-white truncate">{t('How do I feel right now?')}</h2>
              </div>
            </div>
            <button
              type="button"
              aria-label={t('Close emotional scale modal')}
              onClick={() => setShowFivePointModal(false)}
              className={`w-9 h-9 sm:w-10 sm:h-10 rounded-full bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 flex items-center justify-center text-slate-600 dark:text-slate-300 transition-all cursor-pointer active:scale-95 focus-visible:ring-4 ${
                isFrogTheme
                  ? 'focus-visible:ring-lime-500/70'
                  : isTurtleTheme
                  ? 'focus-visible:ring-emerald-500/70'
                  : isDinoTheme
                    ? 'focus-visible:ring-green-500/70'
                    : 'focus-visible:ring-amber-500/70'
              } focus-visible:outline-none shrink-0`}
            >
              <X className="w-5 h-5 text-slate-600 dark:text-slate-300" aria-hidden="true" />
            </button>
          </div>
        </div>

        {/* Content Body */}
        <div className="p-3.5 sm:p-6 [@media(max-height:500px)]:p-2.5 overflow-y-auto flex-1 min-h-0 space-y-2 sm:space-y-3">
        {/* Thermometer bar */}
        <div className="grid grid-cols-5 gap-1.5 sm:gap-2 mb-3" role="group" aria-label="5-Point scale level selector">
          {fivePointSettings.levels.map((l) => {
            const isSelected = selectedLevel === l.level;
            const style = getLevelStyles(l.level);
            const shortLabel = getShortLevelLabel(l.level, l.label);

            return (
              <button
                key={l.level}
                type="button"
                aria-label={`Level ${l.level}: ${l.label}`}
                aria-pressed={isSelected}
                onClick={() => handleSelect(l.level)}
                className={`w-full min-w-0 py-2 px-1 rounded-2xl flex flex-col items-center justify-center text-center transition-all cursor-pointer border-2 font-black overflow-hidden focus-visible:ring-4 focus-visible:ring-amber-500/70 focus-visible:outline-none ${style.barBg} ${
                  isSelected
                    ? 'border-white shadow-md scale-105 ring-4 ring-slate-400/50'
                    : 'border-transparent opacity-90 hover:opacity-100 hover:scale-[1.02]'
                }`}
              >
                <img
                  src={getScaleSticker(l.level)}
                  alt=""
                  className="w-7 h-7 sm:w-8 sm:h-8 object-contain mb-1 drop-shadow-2xs shrink-0 select-none"
                />
                <span className={`text-[10px] sm:text-[11px] font-black ${style.textColor} tracking-tight leading-none text-center block truncate w-full px-0.5`}>
                  L{l.level}
                </span>
                <span className={`text-[9px] sm:text-[10px] font-bold ${style.textColor} tracking-tight text-center truncate w-full px-0.5 leading-tight mt-0.5 block opacity-95`}>
                  {shortLabel}
                </span>
              </button>
            );
          })}
        </div>

        {/* Level cards (full) */}
        {fivePointSettings.levels.map((l) => {
          const isSelected = selectedLevel === l.level;
          const style = getLevelStyles(l.level);

          return (
            <button
              key={l.level}
              type="button"
              aria-label={`Level ${l.level}: ${l.label}. ${l.bodyFeelings}`}
              aria-pressed={isSelected}
              onClick={() => handleSelect(l.level)}
              className={`w-full min-h-[48px] text-left rounded-3xl p-4 border-2 transition-all cursor-pointer focus-visible:ring-4 focus-visible:ring-amber-500/70 focus-visible:outline-none ${
                isSelected
                  ? style.selectedCard
                  : 'bg-slate-50 dark:bg-slate-800/80 border-slate-200 dark:border-slate-700 hover:border-slate-300 dark:hover:border-slate-600'
              }`}
            >
              <div className="flex items-start gap-3.5">
                <img
                  src={getScaleSticker(l.level)}
                  alt={`Level ${l.level}`}
                  className="w-12 h-12 object-contain drop-shadow-2xs shrink-0 select-none mt-0.5"
                />
                <div className="flex-1 min-w-0">
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2 flex-wrap min-w-0">
                      <span className={`text-[10px] font-black uppercase px-2.5 py-0.5 rounded-full ${style.barBg} ${style.textColor} whitespace-nowrap shrink-0 shadow-2xs`}>
                        Level {l.level}
                      </span>
                      <span className="font-black text-sm sm:text-base text-slate-800 dark:text-white truncate">
                        {l.label}
                      </span>
                    </div>
                    {isSelected && (
                      <span className={`w-5 h-5 rounded-full ${style.indicatorBg} text-white flex items-center justify-center shrink-0 shadow-xs`}>
                        <Check className="w-3.5 h-3.5 stroke-3" />
                      </span>
                    )}
                  </div>
                  <p className="text-xs text-slate-600 dark:text-slate-300 font-medium mt-1 leading-snug">
                    {l.bodyFeelings}
                  </p>

                  {/* Recommended Coping Strategies */}
                  {l.actions && l.actions.length > 0 && isSelected && (
                    <div className="mt-2.5 pt-2.5 border-t border-slate-200/80 dark:border-slate-700/80 flex items-center gap-1.5 flex-wrap">
                      <span className="text-[10px] font-black uppercase text-slate-500 dark:text-slate-400">
                        {t('Try')}:
                      </span>
                      {l.actions.map((act, aIdx) => (
                        <span
                          key={aIdx}
                          className="text-[11px] font-bold px-2 py-0.5 rounded-lg bg-white dark:bg-slate-700 border border-slate-200 dark:border-slate-600 text-slate-800 dark:text-slate-200 shadow-2xs"
                        >
                          {act.label}
                        </span>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            </button>
          );
        })}

        </div>

        {/* Footer with Centered Done Button */}
        <div className="p-3 sm:px-6 sm:py-4 [@media(max-height:500px)]:py-1.5 bg-white dark:bg-slate-900 border-t border-slate-100 dark:border-slate-800 flex flex-col sm:flex-row items-center justify-between gap-2 sm:gap-3 shrink-0">
          <div className="text-xs font-bold text-slate-500 dark:text-slate-400 text-center sm:text-left truncate w-full sm:w-auto">
            {selectedCfg ? (
              <span>{t('Selected:')} <strong className="text-slate-800 dark:text-slate-200">Level {selectedCfg.level} - {selectedCfg.label}</strong></span>
            ) : (
              <span>{t('Select your feeling level')}</span>
            )}
          </div>
          <button
            type="button"
            onClick={() => {
              playChime('tap');
              setShowFivePointModal(false);
            }}
            className={`w-full sm:w-auto min-w-[140px] px-8 py-2.5 rounded-2xl font-black text-sm cursor-pointer active:scale-95 transition-all shadow-xs flex items-center justify-center shrink-0 ${
              isFrogTheme
                ? 'bg-lime-600 hover:bg-lime-700 text-white'
                : isTurtleTheme
                ? 'bg-emerald-600 hover:bg-emerald-700 text-white'
                : isDinoTheme
                ? 'bg-green-600 hover:bg-green-700 text-white'
                : 'bg-amber-500 hover:bg-amber-600 text-amber-950'
            }`}
          >
            <span>{t('Done')}</span>
          </button>
        </div>
      </div>
    </div>
  );
};
