import React from 'react';
import { useApp } from '../context/AppContext';
import { Star, Award, ArrowRight, X, Check } from 'lucide-react';
import { playChime } from '../utils/audio';
import { RoutineStickerIcon, TurtleLotusTrophySticker } from './icons/JournalStickers';
import { useModalBackHandler } from '../services/modalBackHandler';

export const RoutineStickerCelebrationModal: React.FC = () => {
  const {
    newlyAwardedSticker,
    dismissStickerCelebration,
    updateChildProfile,
    setChildView,
    activeTheme,
  } = useApp();

  useModalBackHandler(Boolean(newlyAwardedSticker), dismissStickerCelebration);

  const isTurtleTheme = activeTheme?.category === 'turtle' || activeTheme?.id === 'theme-turtle';
  const isDinoTheme = activeTheme?.category === 'dinosaur' || activeTheme?.id === 'theme-dino';
  const isFrogTheme = activeTheme?.category === 'frog' || activeTheme?.id === 'theme-frog';

  if (!newlyAwardedSticker) return null;

  const handleWearSticker = () => {
    updateChildProfile({
      activeSticker: newlyAwardedSticker.emoji,
    });
    playChime('star');
    dismissStickerCelebration();
  };

  const handleGoToRewards = () => {
    dismissStickerCelebration();
    setChildView('rewards');
    playChime('star');
  };

  return (
    <div className="fixed inset-0 z-[160] flex items-center justify-center p-2 sm:p-4 pb-[calc(env(safe-area-inset-bottom,0px)+0.75rem)] bg-slate-900/60 backdrop-blur-sm animate-in fade-in duration-200">
      <div className={`relative w-full max-w-md rounded-3xl border-4 shadow-2xl p-5 sm:p-6 [@media(max-height:500px)]:p-3.5 text-center space-y-3.5 [@media(max-height:500px)]:space-y-2 overflow-y-auto max-h-[calc(100dvh-1.5rem)] ${
        isFrogTheme
          ? 'bg-gradient-to-b from-lime-50 via-white to-teal-50 border-lime-400'
          : isTurtleTheme
          ? 'bg-gradient-to-b from-emerald-50 via-white to-teal-50 border-emerald-300'
          : isDinoTheme
            ? 'bg-gradient-to-b from-green-50 via-white to-amber-50 border-green-400'
            : 'bg-gradient-to-b from-amber-50 via-white to-sky-50 border-amber-300'
      }`}>
        {/* Decorative background glow */}
        <div className={`absolute -top-12 -left-12 w-36 h-36 rounded-full blur-2xl pointer-events-none ${
          isFrogTheme ? 'bg-lime-300/30' : isTurtleTheme ? 'bg-emerald-300/30' : isDinoTheme ? 'bg-green-300/30' : 'bg-amber-300/30'
        }`} />
        <div className={`absolute -bottom-12 -right-12 w-36 h-36 rounded-full blur-2xl pointer-events-none ${
          isFrogTheme ? 'bg-teal-300/30' : isTurtleTheme ? 'bg-teal-300/30' : isDinoTheme ? 'bg-amber-300/30' : 'bg-sky-300/30'
        }`} />

        {/* Close X */}
        <button
          type="button"
          aria-label="Close routine celebration modal"
          onClick={dismissStickerCelebration}
          className={`absolute top-3.5 right-3.5 sm:top-4 sm:right-4 w-9 h-9 sm:w-10 sm:h-10 min-w-[40px] min-h-[40px] rounded-full bg-slate-100 hover:bg-slate-200 text-slate-500 hover:text-slate-800 transition-all cursor-pointer flex items-center justify-center focus-visible:ring-4 focus-visible:outline-none ${
            isFrogTheme ? 'focus-visible:ring-lime-500/70' : isTurtleTheme ? 'focus-visible:ring-emerald-500/70' : isDinoTheme ? 'focus-visible:ring-green-500/70' : 'focus-visible:ring-amber-500/70'
          }`}
          title="Close"
        >
          <X className="w-5 h-5" aria-hidden="true" />
        </button>

        {/* Celebration Header */}
        <div>
          <div className={`inline-flex items-center gap-1.5 px-3 py-0.5 sm:py-1 rounded-full font-black text-xs uppercase tracking-wider mb-1 sm:mb-2 border ${
            isFrogTheme
              ? 'bg-lime-100 border-lime-300 text-lime-900'
              : isTurtleTheme
              ? 'bg-emerald-100 border-emerald-300 text-emerald-900'
              : isDinoTheme
                ? 'bg-green-100 border-green-300 text-green-900'
                : 'bg-amber-100 border-amber-300 text-amber-900'
          }`}>
            <RoutineStickerIcon emoji="reward_trophy" className="w-4 h-4 object-contain inline-block shrink-0" />
            <span>{isFrogTheme ? 'Pond Milestone!' : isTurtleTheme ? 'Sanctuary Milestone!' : isDinoTheme ? 'Jurassic Milestone!' : 'Routine Completed!'}</span>
          </div>
          <h2 className="text-xl sm:text-3xl [@media(max-height:500px)]:text-lg font-black text-slate-800 leading-tight">
            {isFrogTheme ? 'Lily Pad Sticker Earned!' : isTurtleTheme ? 'Sanctuary Sticker Earned!' : isDinoTheme ? 'Prehistoric Sticker Earned!' : 'You Earned a Sticker!'}
          </h2>
          <p className="text-xs sm:text-sm text-slate-600 font-medium mt-0.5 leading-snug">
            Great perseverance finishing your <strong>{newlyAwardedSticker.routineTitle}</strong>!
          </p>
        </div>

        {/* Big Gleaming Digital Sticker Card */}
        <div className={`relative mx-auto w-28 h-28 sm:w-36 sm:h-36 [@media(max-height:500px)]:w-20 [@media(max-height:500px)]:h-20 rounded-3xl border-4 border-white shadow-lg flex items-center justify-center ring-4 my-1 sm:my-2 ${
          isFrogTheme
            ? 'bg-gradient-to-tr from-lime-200 via-emerald-100 to-teal-100 ring-lime-300/50'
            : isTurtleTheme
            ? 'bg-gradient-to-tr from-emerald-200 via-teal-100 to-emerald-100 ring-emerald-300/50'
            : isDinoTheme
              ? 'bg-gradient-to-tr from-green-200 via-emerald-100 to-amber-100 ring-green-300/50'
              : 'bg-gradient-to-tr from-amber-200 via-yellow-100 to-sky-100 ring-amber-300/50'
        }`}>
          <RoutineStickerIcon
            emoji={newlyAwardedSticker.emoji}
            title={newlyAwardedSticker.stickerName}
            size={92}
            className="w-20 h-20 sm:w-26 sm:h-26 [@media(max-height:500px)]:w-14 [@media(max-height:500px)]:h-14 object-contain animate-bounce select-none drop-shadow-md"
          />
          <div className={`absolute -bottom-2.5 px-3 py-0.5 rounded-full text-white font-black text-[10px] sm:text-[11px] shadow-sm flex items-center gap-1 ${
            isFrogTheme ? 'bg-lime-600' : isTurtleTheme ? 'bg-emerald-600' : isDinoTheme ? 'bg-green-600' : 'bg-amber-500'
          }`}>
            <Star className="w-3 h-3 text-white" />
            <span>New Sticker!</span>
          </div>
        </div>

        {/* Sticker Info */}
        <div>
          <h3 className="text-base sm:text-xl [@media(max-height:500px)]:text-sm font-black text-slate-900">
            {newlyAwardedSticker.stickerName}
          </h3>
          <p className="text-xs text-slate-500 font-medium max-w-xs mx-auto mt-0.5 leading-snug [@media(max-height:500px)]:hidden">
            {newlyAwardedSticker.description}
          </p>
        </div>

        {/* Action Buttons */}
        <div className="space-y-1.5 sm:space-y-2 pt-1 sm:pt-2">
          <button
            onClick={handleGoToRewards}
            className={`w-full py-2.5 sm:py-3.5 px-4 font-black text-xs sm:text-base rounded-2xl shadow-md hover:shadow-lg transition-all active:scale-95 cursor-pointer flex items-center justify-center gap-2 ${
              isFrogTheme
                ? 'bg-gradient-to-r from-lime-600 via-emerald-600 to-teal-600 hover:from-lime-700 hover:to-teal-700 text-white shadow-lime-300/50'
                : isTurtleTheme
                ? 'bg-gradient-to-r from-emerald-500 to-teal-600 hover:from-emerald-600 hover:to-teal-700 text-white'
                : isDinoTheme
                  ? 'bg-gradient-to-r from-green-600 via-emerald-600 to-amber-600 hover:from-green-700 hover:to-amber-700 text-white shadow-green-300/50'
                  : 'bg-gradient-to-r from-amber-400 to-amber-500 hover:from-amber-500 hover:to-amber-600 text-amber-950'
            }`}
          >
            <Award className={`w-4 h-4 ${isTurtleTheme || isDinoTheme || isFrogTheme ? 'text-white' : 'text-amber-900'}`} />
            <span>View in Rewards Album</span>
          </button>

          <button
            onClick={handleWearSticker}
            className={`w-full py-2 sm:py-2.5 px-4 font-bold text-xs sm:text-sm rounded-2xl border-2 transition-all active:scale-95 cursor-pointer flex items-center justify-center gap-2 ${
              isFrogTheme
                ? 'bg-white hover:bg-lime-50 text-lime-950 border-lime-200 hover:border-lime-300'
                : isTurtleTheme
                ? 'bg-white hover:bg-emerald-50 text-emerald-950 border-emerald-200 hover:border-emerald-300'
                : isDinoTheme
                  ? 'bg-white hover:bg-green-50 text-green-950 border-green-200 hover:border-green-300'
                  : 'bg-white hover:bg-amber-50 text-amber-900 border-amber-200 hover:border-amber-300'
            }`}
          >
            <span>Wear as Profile Flair</span>
            <RoutineStickerIcon
              emoji={newlyAwardedSticker.emoji}
              title={newlyAwardedSticker.stickerName}
              size={20}
              className="w-5 h-5 object-contain"
            />
          </button>

          <button
            onClick={dismissStickerCelebration}
            className="w-full py-1.5 sm:py-2 text-slate-500 hover:text-slate-800 text-xs font-semibold transition-colors flex items-center justify-center gap-1"
          >
            <Check className="w-3.5 h-3.5" />
            <span>Keep Going</span>
          </button>
        </div>
      </div>
    </div>
  );
};
