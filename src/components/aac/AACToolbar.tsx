import React from 'react';
import {
  Home as HomeIcon,
  MessageCircle,
  Eye,
  EyeOff,
  Zap,
  Plus,
  FolderPlus,
  Edit3,
  Globe,
  Info,
  HelpCircle,
  Printer,
  Crown,
  CornerUpLeft,
  Lock,
  Unlock,
  Compass,
  FolderArchive,
} from 'lucide-react';
import { AACCategory, AACFolder } from '../../types';
import { GridStage, AACButtonSize, STORAGE_KEYS } from '../../types/aac';
import { t } from '../../services/translator';
import { playChime as playAudioChime } from '../../utils/audio';
import {
  TRAIN_CATEGORY_ICONS,
  SPACE_CATEGORY_ICONS,
  TURTLE_CATEGORY_ICONS,
  DINO_CATEGORY_ICONS,
  FROG_CATEGORY_ICONS,
  OCEAN_CATEGORY_ICONS,
  FAIRYTALE_CATEGORY_ICONS,
  RACING_CATEGORY_ICONS,
} from '../../data/aacThemeStickers';

export interface CategoryTabItem {
  id: AACCategory | 'all' | 'favorite_sentences';
  label: string;
  iconSrc: string;
}

export interface AACToolbarProps {
  categories: CategoryTabItem[];
  activeCategory: AACCategory | 'all' | 'favorite_sentences';
  gridStage: GridStage;
  searchQuery: string;
  activeSceneData: any;
  displayedItemsCount: number;
  isMaskingMode: boolean;
  isEditMode: boolean;
  instantSpeakMode: boolean;
  buttonSize: AACButtonSize;
  themeCategory?: string;
  themeId?: string;
  onSelectCategory: (catId: AACCategory | 'all' | 'favorite_sentences') => void;
  onOpenQuickChat: () => void;
  onOpenWordFinder?: () => void;
  onToggleMaskingMode: () => void;
  onToggleInstantSpeakMode: () => void;
  onAddWord: () => void;
  onAddFolder?: () => void;
  folders?: AACFolder[];
  onToggleEditMode: () => void;
  onOpenSymbols: () => void;
  onOpenAttribution: () => void;
  onOpenGuide: () => void;
  onPrintBoard?: () => void;
  onOpenBackupSync?: () => void;
  isPremium?: boolean;
  onChangeButtonSize: (size: AACButtonSize) => void;
  onChangeGridStage: (stage: GridStage) => void;
  isSmartFlowAutoReturn?: boolean;
  isFolderLatched?: boolean;
  onToggleFolderLatch?: () => void;
  onToggleAutoReturn?: () => void;
  isKioskLocked?: boolean;
  onToggleKioskLock?: () => void;
  playChime: typeof playAudioChime;
}

export const AACToolbar: React.FC<AACToolbarProps> = ({
  categories,
  activeCategory,
  gridStage,
  searchQuery,
  activeSceneData,
  displayedItemsCount,
  isMaskingMode,
  isEditMode,
  instantSpeakMode,
  buttonSize,
  themeCategory,
  themeId,
  onSelectCategory,
  onOpenQuickChat,
  onOpenWordFinder,
  onToggleMaskingMode,
  onToggleInstantSpeakMode,
  onAddWord,
  onAddFolder,
  folders,
  onToggleEditMode,
  onOpenSymbols,
  onOpenAttribution,
  onOpenGuide,
  onPrintBoard,
  onOpenBackupSync,
  isPremium,
  onChangeButtonSize,
  onChangeGridStage,
  isSmartFlowAutoReturn,
  isFolderLatched,
  onToggleFolderLatch,
  onToggleAutoReturn,
  isKioskLocked,
  onToggleKioskLock,
  playChime,
}) => {
  const isFrogTheme = themeCategory === 'frog' || themeId === 'theme-frog';
  const isDinoTheme = themeCategory === 'dino' || themeId === 'theme-dino';
  const isTurtleTheme = themeCategory === 'turtle' || themeId === 'theme-turtle';
  const isFairytaleTheme = themeCategory === 'fairytale' || themeId === 'theme-fairytale';
  const isRacingTheme = themeCategory === 'racing' || themeId === 'theme-racing';
  const isOceanTheme = themeCategory === 'ocean' || themeId === 'theme-ocean';
  const isTrainTheme = themeCategory === 'train' || themeId === 'theme-train';
  const isSpaceTheme = themeCategory === 'space' || themeId === 'theme-space';

  const getCategoryIconSrc = (cat: CategoryTabItem): string => {
    if (isFairytaleTheme && FAIRYTALE_CATEGORY_ICONS[cat.id]) return FAIRYTALE_CATEGORY_ICONS[cat.id];
    if (isRacingTheme && RACING_CATEGORY_ICONS[cat.id]) return RACING_CATEGORY_ICONS[cat.id];
    if (isOceanTheme && OCEAN_CATEGORY_ICONS[cat.id]) return OCEAN_CATEGORY_ICONS[cat.id];
    if (isSpaceTheme && SPACE_CATEGORY_ICONS[cat.id]) return SPACE_CATEGORY_ICONS[cat.id];
    if (isTrainTheme && TRAIN_CATEGORY_ICONS[cat.id]) return TRAIN_CATEGORY_ICONS[cat.id];
    if (isFrogTheme && FROG_CATEGORY_ICONS[cat.id]) return FROG_CATEGORY_ICONS[cat.id];
    if (isDinoTheme && DINO_CATEGORY_ICONS[cat.id]) return DINO_CATEGORY_ICONS[cat.id];
    if (isTurtleTheme && TURTLE_CATEGORY_ICONS[cat.id]) return TURTLE_CATEGORY_ICONS[cat.id];
    return cat.iconSrc;
  };

  const getActiveTabStyle = (catId: string, isActive: boolean): string => {
    if (isActive) {
      if (isFrogTheme) {
        if (catId === 'core') return 'bg-lime-600 text-white border-2 border-lime-700 shadow-[0_4px_12px_rgba(101,163,13,0.4),inset_0_1px_1px_rgba(255,255,255,0.9)]';
        if (catId === 'favorites') return 'bg-teal-600 text-white border-2 border-teal-700 shadow-[0_4px_12px_rgba(13,148,136,0.4),inset_0_1px_1px_rgba(255,255,255,0.9)]';
        return 'bg-lime-800 text-white border-2 border-lime-900 shadow-[0_4px_12px_rgba(63,98,18,0.3)]';
      }
      if (isDinoTheme) {
        if (catId === 'core') return 'bg-green-600 text-white border-2 border-green-700 shadow-[0_4px_12px_rgba(22,163,74,0.4),inset_0_1px_1px_rgba(255,255,255,0.9)]';
        if (catId === 'favorites') return 'bg-amber-600 text-white border-2 border-amber-700 shadow-[0_4px_12px_rgba(217,119,6,0.4),inset_0_1px_1px_rgba(255,255,255,0.9)]';
        return 'bg-green-800 text-white border-2 border-green-900 shadow-[0_4px_12px_rgba(20,83,45,0.3)]';
      }
      if (isTurtleTheme) {
        if (catId === 'core') return 'bg-emerald-600 text-white border-2 border-emerald-700 shadow-[0_4px_12px_rgba(5,150,105,0.4),inset_0_1px_1px_rgba(255,255,255,0.9)]';
        if (catId === 'favorites') return 'bg-emerald-700 text-white border-2 border-emerald-800 shadow-[0_4px_12px_rgba(4,120,87,0.4),inset_0_1px_1px_rgba(255,255,255,0.9)]';
        return 'bg-emerald-800 text-white border-2 border-emerald-900 shadow-[0_4px_12px_rgba(6,78,59,0.3)]';
      }
      if (isFairytaleTheme) {
        if (catId === 'core') return 'bg-pink-600 text-white border-2 border-pink-700 shadow-[0_4px_12px_rgba(219,39,119,0.4),inset_0_1px_1px_rgba(255,255,255,0.9)]';
        if (catId === 'favorites') return 'bg-rose-600 text-white border-2 border-rose-700 shadow-[0_4px_12px_rgba(225,29,72,0.4),inset_0_1px_1px_rgba(255,255,255,0.9)]';
        return 'bg-pink-800 text-white border-2 border-pink-900 shadow-[0_4px_12px_rgba(157,23,77,0.3)]';
      }
      if (isRacingTheme) {
        if (catId === 'core') return 'bg-zinc-900 text-white border-2 border-black shadow-[0_4px_12px_rgba(0,0,0,0.5),inset_0_1px_1px_rgba(255,255,255,0.3)]';
        if (catId === 'favorites') return 'bg-red-700 text-white border-2 border-red-800 shadow-[0_4px_12px_rgba(185,28,28,0.4),inset_0_1px_1px_rgba(255,255,255,0.9)]';
        return 'bg-zinc-800 text-white border-2 border-zinc-900 shadow-[0_4px_12px_rgba(24,24,27,0.4)]';
      }
      if (isOceanTheme) {
        if (catId === 'core') return 'bg-cyan-600 text-white border-2 border-cyan-700 shadow-[0_4px_12px_rgba(8,145,178,0.4),inset_0_1px_1px_rgba(255,255,255,0.9)]';
        if (catId === 'favorites') return 'bg-teal-600 text-white border-2 border-teal-700 shadow-[0_4px_12px_rgba(13,148,136,0.4),inset_0_1px_1px_rgba(255,255,255,0.9)]';
        return 'bg-cyan-800 text-white border-2 border-cyan-900 shadow-[0_4px_12px_rgba(21,94,117,0.3)]';
      }
      if (catId === 'core') return 'bg-[#F5B865] text-[#4A2F0F] border-2 border-[#E2A44E] shadow-[0_4px_12px_rgba(245,184,101,0.4),inset_0_1px_1px_rgba(255,255,255,0.9)]';
      if (catId === 'favorites') return 'bg-[#E68E8E] text-[#4A1616] border-2 border-[#D57B7B] shadow-[0_4px_12px_rgba(230,142,142,0.4),inset_0_1px_1px_rgba(255,255,255,0.9)]';
      return 'bg-[#4A3E34] text-white border-2 border-[#382F27] shadow-[0_4px_12px_rgba(74,62,52,0.3)]';
    }

    if (isFrogTheme) return 'bg-lime-50/70 hover:bg-lime-50 text-lime-900 hover:text-lime-950 border-2 border-lime-200/80 hover:border-lime-300 shadow-2xs';
    if (isDinoTheme) return 'bg-green-50/70 hover:bg-green-50 text-green-900 hover:text-green-950 border-2 border-green-200/80 hover:border-green-300 shadow-2xs';
    if (isTurtleTheme) return 'bg-emerald-50/70 hover:bg-emerald-50 text-emerald-900 hover:text-emerald-950 border-2 border-emerald-200/80 hover:border-emerald-300 shadow-2xs';
    if (isFairytaleTheme) return 'bg-pink-50/70 hover:bg-pink-50 text-pink-900 hover:text-pink-950 border-2 border-pink-200/80 hover:border-pink-300 shadow-2xs';
    if (isRacingTheme) return 'bg-zinc-100 hover:bg-white text-zinc-900 hover:text-black border-2 border-zinc-300 hover:border-zinc-400 shadow-2xs';
    if (isOceanTheme) return 'bg-cyan-50/70 hover:bg-cyan-50 text-cyan-900 hover:text-cyan-950 border-2 border-cyan-200/80 hover:border-cyan-300 shadow-2xs';
    return 'bg-[#FCF9F2] hover:bg-white text-[#6B5E52] hover:text-[#3E342B] border-2 border-[#E0D8CB] hover:border-[#D1C6B5] shadow-2xs';
  };

  return (
    <>
      {/* 1. Category Breadcrumb Strip (If Inside A Category Folder) */}
      {activeCategory !== 'core' && activeCategory !== 'all' && activeCategory !== 'favorites' && !activeSceneData && (
        <div className="flex items-center justify-between bg-[#FCF9F2] border-2 border-[#E0D8CB] rounded-2xl px-3.5 py-2 shadow-[0_2px_8px_rgba(0,0,0,0.03)] animate-in fade-in">
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => {
                onSelectCategory('core');
                playChime('tap');
              }}
              className="px-4 py-2 sm:py-2.5 rounded-xl sm:rounded-2xl bg-[#F5B865] hover:bg-[#EDA548] text-[#4A2F0F] font-black text-xs sm:text-sm flex items-center gap-2 shadow-[0_2px_6px_rgba(0,0,0,0.05),inset_0_1px_0.5px_rgba(255,255,255,0.8)] border border-[#E2A44E] active:scale-95 transition-all cursor-pointer min-h-[40px] sm:min-h-[44px] touch-manipulation"
            >
              <HomeIcon className="w-4 h-4 sm:w-5 sm:h-5" />
              <span>Core Board</span>
            </button>
            <span className="text-[#C8BCAC] font-bold text-sm">/</span>
            {(() => {
              const currentFolder = folders?.find((f) => f.category === activeCategory);
              const currentLabel = currentFolder?.label || categories.find((c) => c.id === activeCategory)?.label || activeCategory;
              const currentIcon = currentFolder?.photoUrl || currentFolder?.stickerSrc || categories.find((c) => c.id === activeCategory)?.iconSrc;
              return (
                <span className="font-black text-xs sm:text-sm text-[#3E342B] flex items-center gap-1.5">
                  {currentIcon && (
                    <img
                      src={currentIcon}
                      alt=""
                      aria-hidden="true"
                      className="w-4 h-4 sm:w-5 sm:h-5 object-contain pointer-events-none drop-shadow-2xs select-none"
                    />
                  )}
                  <span className="truncate max-w-[140px] sm:max-w-none">
                    {currentLabel}
                  </span>
                </span>
              );
            })()}
          </div>

          <div className="flex items-center gap-1.5 sm:gap-2">
            {/* Quick-Return & Folder Latch Control */}
            {isSmartFlowAutoReturn ? (
              isFolderLatched ? (
                <button
                  type="button"
                  onClick={() => {
                    onToggleFolderLatch?.();
                    playChime('tap');
                  }}
                  className="px-2.5 sm:px-3 py-1.5 rounded-xl bg-amber-100 hover:bg-amber-200 text-amber-950 border-2 border-amber-400 font-black text-xs flex items-center gap-1.5 shadow-2xs active:scale-95 transition-all cursor-pointer touch-manipulation"
                  title="Folder is latched open for multiple picks. Tap to resume Auto-Return."
                >
                  <Lock className="w-3.5 h-3.5 text-amber-800 stroke-[2.5]" />
                  <span className="hidden xs:inline">Latched</span>
                  <span className="px-1.5 py-0.5 rounded-md bg-amber-300 text-[9px] sm:text-[10px] text-amber-950 font-black uppercase">
                    Keep Open
                  </span>
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() => {
                    onToggleFolderLatch?.();
                    playChime('tap');
                  }}
                  className="px-2.5 sm:px-3 py-1.5 rounded-xl bg-indigo-50 hover:bg-indigo-100 text-indigo-950 border border-indigo-200 font-bold text-xs flex items-center gap-1.5 shadow-2xs active:scale-95 transition-all cursor-pointer touch-manipulation"
                  title="SmartFlow Quick-Return is active: tapping a word returns to Core. Tap to latch folder open."
                >
                  <CornerUpLeft className="w-3.5 h-3.5 text-indigo-600 stroke-[2.5]" />
                  <span className="hidden xs:inline">Auto-Return</span>
                  <span className="px-1.5 py-0.5 rounded-md bg-indigo-200/80 text-[9px] sm:text-[10px] text-indigo-900 font-black flex items-center gap-1">
                    <Unlock className="w-2.5 h-2.5" />
                    <span>Latch</span>
                  </span>
                </button>
              )
            ) : (
              <button
                type="button"
                onClick={() => {
                  onToggleAutoReturn?.();
                  playChime('tap');
                }}
                className="px-2.5 sm:px-3 py-1.5 rounded-xl bg-stone-100 hover:bg-stone-200 text-stone-700 border border-stone-300 font-semibold text-xs flex items-center gap-1.5 shadow-2xs active:scale-95 transition-all cursor-pointer touch-manipulation"
                title="SmartFlow Auto-Return is OFF. Tap to enable."
              >
                <CornerUpLeft className="w-3.5 h-3.5 text-stone-400" />
                <span className="hidden xs:inline">Auto-Return Off</span>
              </button>
            )}

            <span className="text-[11px] font-bold text-[#8C7E72] hidden md:inline ml-1">
              {displayedItemsCount} words
            </span>
          </div>
        </div>
      )}

      {/* 2. Category Navigation Pills & Quick Action Tools */}
      <div className="flex items-center justify-between gap-1.5 overflow-x-auto py-1 scrollbar-thin">
        {/* Category Navigation Pills */}
        <div
          data-tour="aac-categories"
          className={`flex items-center gap-2 sm:gap-2.5 shrink-0 ${
            isFrogTheme
              ? 'bg-lime-100/70 border-lime-300/80'
              : isDinoTheme
              ? 'bg-green-100/70 border-green-300/80'
              : isTurtleTheme
              ? 'bg-emerald-100/70 border-emerald-300/80'
              : isFairytaleTheme
              ? 'bg-pink-100/70 border-pink-300/80'
              : isRacingTheme
              ? 'bg-zinc-200/80 border-zinc-400/80'
              : isOceanTheme
              ? 'bg-cyan-100/70 border-cyan-300/80'
              : isTrainTheme
              ? 'bg-sky-100/70 border-sky-300/80'
              : isSpaceTheme
              ? 'bg-purple-100/70 border-purple-300/80'
              : 'bg-[#EFE9DF] border-[#E0D8CB]'
          } p-1.5 sm:p-2 rounded-2xl sm:rounded-3xl border-2 shadow-xs`}
        >
          {categories
            .filter((cat) => gridStage >= 3 || ['core', 'favorite_sentences', 'favorites'].includes(cat.id))
            .map((cat) => {
              const iconSrc = getCategoryIconSrc(cat);
              const isActive = !activeSceneData && activeCategory === cat.id;
              const activeStyle = getActiveTabStyle(cat.id, isActive);

              return (
                <button
                  key={cat.id}
                  onClick={() => {
                    onSelectCategory(cat.id);
                    playChime('tap');
                  }}
                  className={`px-3 sm:px-4 py-1.5 sm:py-2.5 rounded-xl sm:rounded-2xl font-black text-xs sm:text-sm min-h-[40px] sm:min-h-[48px] flex items-center gap-1.5 sm:gap-2 transition-all cursor-pointer select-none active:scale-95 shrink-0 touch-manipulation ${activeStyle}`}
                >
                  <img
                    src={iconSrc}
                    alt=""
                    aria-hidden="true"
                    className="w-5 h-5 sm:w-6 sm:h-6 object-contain pointer-events-none drop-shadow-2xs select-none shrink-0"
                    loading="eager"
                  />
                  <span className="whitespace-nowrap tracking-tight">{cat.label}</span>
                </button>
              );
            })}
        </div>

        {/* Clinical AAC Tools Toolbar */}
        <div className="flex items-center gap-2 shrink-0 ml-auto flex-wrap">
          {/* Quick-Chat Expressions Drawer Button */}
          <button
            data-tour="aac-quickchat"
            type="button"
            onClick={() => {
              onOpenQuickChat();
              playChime('tap');
            }}
            className="px-3.5 sm:px-4 py-2.5 sm:py-3.5 rounded-xl sm:rounded-2xl text-xs sm:text-sm font-black min-h-[46px] sm:min-h-[52px] border-2 border-[#B8B4DC] bg-[#D7D4F0] hover:bg-[#CBC8E8] text-[#2C2954] flex items-center gap-2 transition-all cursor-pointer shadow-[0_2px_6px_rgba(0,0,0,0.04),inset_0_1px_0.5px_rgba(255,255,255,0.8)] active:scale-95 touch-manipulation"
            title="Quick-Chat: Instant expressions that will not clear your sentence"
          >
            <MessageCircle className="w-4 h-4 sm:w-5 sm:h-5 text-[#51488C]" />
            <span className="whitespace-nowrap">{t('Quick Chat')}</span>
            {!isPremium && (
              <span className="px-1.5 py-0.5 rounded-md bg-amber-100/90 border border-amber-400 text-amber-950 text-[9px] font-black flex items-center gap-0.5 shrink-0">
                <Crown className="w-2.5 h-2.5 fill-amber-500 text-amber-600" />
                <span>{t('Plus')}</span>
              </span>
            )}
          </button>

          {/* Word Finder / Motor Path Guide */}
          {onOpenWordFinder && (
            <button
              type="button"
              onClick={() => {
                onOpenWordFinder();
                playChime('tap');
              }}
              className="px-3 sm:px-3.5 py-2.5 sm:py-3.5 rounded-xl sm:rounded-2xl text-xs sm:text-sm font-black min-h-[46px] sm:min-h-[52px] border-2 border-amber-300 bg-amber-100/90 hover:bg-amber-200 text-amber-950 flex items-center gap-1.5 transition-all cursor-pointer shadow-[0_2px_6px_rgba(0,0,0,0.04),inset_0_1px_0.5px_rgba(255,255,255,0.8)] active:scale-95 touch-manipulation"
              title="Word Finder: Search any word and see the exact step-by-step motor path to find it"
            >
              <Compass className="w-4 h-4 sm:w-5 sm:h-5 text-amber-800 stroke-[2.5]" />
              <span className="hidden sm:inline whitespace-nowrap">{t('Find Word')}</span>
            </button>
          )}

          {/* Motor Masking Mode */}
          <button
            type="button"
            onClick={() => {
              onToggleMaskingMode();
              playChime('tap');
            }}
            className={`px-3 sm:px-3.5 py-2.5 sm:py-3.5 rounded-xl sm:rounded-2xl text-xs sm:text-sm font-black min-h-[46px] sm:min-h-[52px] border-2 transition-all cursor-pointer flex items-center gap-1.5 active:scale-95 touch-manipulation ${
              isMaskingMode
                ? 'bg-[#99C2A2] text-[#1C3E25] border-[#85AE8E] shadow-[0_2px_6px_rgba(0,0,0,0.06),inset_0_1px_0.5px_rgba(255,255,255,0.8)]'
                : 'bg-[#FCF9F2] text-[#6B5E52] border-[#E0D8CB] hover:bg-white'
            }`}
            title="Vocabulary Masking: Hide words while preserving exact motor planning coordinates"
          >
            {isMaskingMode ? <EyeOff className="w-4 h-4 sm:w-5 sm:h-5" /> : <Eye className="w-4 h-4 sm:w-5 sm:h-5" />}
            <span className="hidden sm:inline whitespace-nowrap">{isMaskingMode ? t('Masking ON') : t('Mask')}</span>
          </button>

          {/* Instant Speak Mode */}
          <button
            type="button"
            onClick={() => {
              onToggleInstantSpeakMode();
              playChime('tap');
            }}
            className={`px-3 sm:px-3.5 py-2.5 sm:py-3.5 rounded-xl sm:rounded-2xl text-xs sm:text-sm font-black min-h-[46px] sm:min-h-[52px] border-2 transition-all cursor-pointer flex items-center gap-1.5 active:scale-95 touch-manipulation ${
              instantSpeakMode
                ? 'bg-[#F5B865] text-[#4A2F0F] border-[#E2A44E] shadow-[0_2px_6px_rgba(0,0,0,0.06),inset_0_1px_0.5px_rgba(255,255,255,0.8)]'
                : 'bg-[#FCF9F2] text-[#6B5E52] border-[#E0D8CB] hover:bg-white'
            }`}
            title="Instant Speak Mode: Tap any tile to speak it aloud immediately"
          >
            <Zap className="w-4 h-4 sm:w-5 sm:h-5 text-[#A76318]" />
            <span className="hidden sm:inline whitespace-nowrap">{t('Instant')}</span>
          </button>

          {/* Add Word Button */}
          {!isKioskLocked && (
            <button
              type="button"
              onClick={onAddWord}
              className="px-3 sm:px-3.5 py-2.5 sm:py-3.5 rounded-xl sm:rounded-2xl text-xs sm:text-sm font-black min-h-[46px] sm:min-h-[52px] border-2 border-[#E2A44E] bg-[#FDE293] hover:bg-[#FCD876] text-[#4A2F0F] flex items-center gap-1.5 transition-all cursor-pointer shadow-[0_2px_6px_rgba(0,0,0,0.04),inset_0_1px_0.5px_rgba(255,255,255,0.8)] active:scale-95 touch-manipulation"
              title="Add a custom word, photo, or recorded caregiver/child voice"
            >
              <Plus className="w-4 h-4 sm:w-5 sm:h-5 text-[#8B571A]" />
              <span className="hidden sm:inline whitespace-nowrap">{t('Add Word')}</span>
              {!isPremium && (
                <span className="px-1.5 py-0.5 rounded-md bg-amber-100/90 border border-amber-400 text-amber-950 text-[9px] font-black flex items-center gap-0.5 shrink-0">
                  <Crown className="w-2.5 h-2.5 fill-amber-500 text-amber-600" />
                  <span>{t('Plus')}</span>
                </span>
              )}
            </button>
          )}

          {/* Add Folder Button */}
          {!isKioskLocked && onAddFolder && (
            <button
              type="button"
              onClick={onAddFolder}
              className="px-3 sm:px-3.5 py-2.5 sm:py-3.5 rounded-xl sm:rounded-2xl text-xs sm:text-sm font-black min-h-[46px] sm:min-h-[52px] border-2 border-purple-300 bg-purple-100 hover:bg-purple-200 text-purple-950 flex items-center gap-1.5 transition-all cursor-pointer shadow-[0_2px_6px_rgba(0,0,0,0.04),inset_0_1px_0.5px_rgba(255,255,255,0.8)] active:scale-95 touch-manipulation"
              title="Add a custom folder to organize buttons"
            >
              <FolderPlus className="w-4 h-4 sm:w-5 sm:h-5 text-purple-700" />
              <span className="hidden sm:inline whitespace-nowrap">{t('Add Folder')}</span>
              {!isPremium && (
                <span className="px-1.5 py-0.5 rounded-md bg-amber-100 border border-amber-300 text-amber-950 text-[9px] font-black flex items-center gap-0.5 shrink-0">
                  <Crown className="w-2.5 h-2.5 fill-amber-500 text-amber-600" />
                  <span>{t('Plus')}</span>
                </span>
              )}
            </button>
          )}

          {/* Edit Mode Toggle */}
          {!isKioskLocked && (
            <button
              type="button"
              onClick={() => {
                onToggleEditMode();
                playChime('tap');
              }}
              className={`px-3 sm:px-3.5 py-2.5 sm:py-3.5 rounded-xl sm:rounded-2xl text-xs sm:text-sm font-black min-h-[46px] sm:min-h-[52px] border-2 transition-all cursor-pointer flex items-center gap-1.5 active:scale-95 touch-manipulation ${
                isEditMode
                  ? 'bg-indigo-600 text-white border-indigo-700 shadow-xs ring-2 ring-indigo-400'
                  : 'bg-[#FCF9F2] text-[#6B5E52] border-[#E0D8CB] hover:bg-white'
              }`}
              title="Toggle Edit Mode to customize words or set favorites"
            >
              <Edit3 className="w-4 h-4 sm:w-5 sm:h-5" />
              <span className="hidden sm:inline whitespace-nowrap">{isEditMode ? t('Done') : t('Edit')}</span>
            </button>
          )}

          {/* Mulberry Symbols Picker */}
          {!isKioskLocked && (
            <div className="flex items-center gap-1 shrink-0">
              <button
                data-tour="aac-symbols"
                type="button"
                onClick={() => {
                  onOpenSymbols();
                  playChime('tap');
                }}
                className="px-3.5 py-2.5 sm:py-3.5 rounded-xl sm:rounded-2xl text-xs sm:text-sm font-black min-h-[46px] sm:min-h-[52px] border-2 border-indigo-300 bg-indigo-50 hover:bg-indigo-100 text-indigo-900 flex items-center gap-1.5 transition-all cursor-pointer shadow-2xs active:scale-95 touch-manipulation"
                title="Add words from the Mulberry Symbols AAC library (CC BY-SA)"
              >
                <Globe className="w-4 h-4 sm:w-5 sm:h-5 text-indigo-600 shrink-0" />
                <span className="whitespace-nowrap">{t('Symbols')}</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  onOpenAttribution();
                  playChime('tap');
                }}
                className="p-2.5 rounded-xl sm:rounded-2xl text-slate-500 hover:text-indigo-700 hover:bg-indigo-50 transition-all cursor-pointer min-h-[46px] sm:min-h-[52px] flex items-center justify-center border-2 border-transparent hover:border-indigo-200 touch-manipulation"
                title="Mulberry Symbols License & Attribution"
              >
                <Info className="w-4 h-4 sm:w-5 sm:h-5" />
              </button>
            </div>
          )}

          {/* Print Communication Board / PECS Book Button */}
          {onPrintBoard && (
            <button
              type="button"
              onClick={() => {
                onPrintBoard();
                playChime('tap');
              }}
              className="px-3.5 py-2.5 sm:py-3.5 rounded-xl sm:rounded-2xl text-xs sm:text-sm font-black min-h-[46px] sm:min-h-[52px] border-2 border-amber-300 bg-[#FFFDF7] hover:bg-amber-50 text-amber-950 flex items-center gap-1.5 transition-all cursor-pointer shadow-2xs active:scale-95 touch-manipulation"
              title="Print physical AAC Communication Book or PECS Cards"
            >
              <Printer className="w-4 h-4 sm:w-5 sm:h-5 text-amber-700 shrink-0" />
              <span className="whitespace-nowrap">{t('Print Board')}</span>
              {!isPremium && (
                <span className="px-1.5 py-0.5 rounded-md bg-amber-100 border border-amber-300 text-amber-950 text-[9px] font-black flex items-center gap-0.5 shrink-0">
                  <Crown className="w-2.5 h-2.5 fill-amber-500 text-amber-600" />
                  <span>{t('Plus')}</span>
                </span>
              )}
            </button>
          )}

          {/* Backup & Sync Modal Launcher */}
          {onOpenBackupSync && (
            <button
              type="button"
              onClick={() => {
                onOpenBackupSync();
                playChime('tap');
              }}
              className="px-3.5 py-2.5 sm:py-3.5 rounded-xl sm:rounded-2xl text-xs sm:text-sm font-black min-h-[46px] sm:min-h-[52px] border-2 border-indigo-200 bg-[#FFFDF7] hover:bg-indigo-50 text-indigo-950 flex items-center gap-1.5 transition-all cursor-pointer shadow-2xs active:scale-95 touch-manipulation"
              title={t('Backup and Sync AAC Custom Words & Audio')}
            >
              <FolderArchive className="w-4 h-4 sm:w-5 sm:h-5 text-indigo-600 shrink-0" />
              <span className="whitespace-nowrap">{t('Backup & Sync')}</span>
            </button>
          )}

          {/* AAC Guide Button */}
          <button
            type="button"
            onClick={() => {
              onOpenGuide();
              playChime('tap');
            }}
            className="px-3.5 py-2.5 sm:py-3.5 rounded-xl sm:rounded-2xl text-xs sm:text-sm font-black min-h-[46px] sm:min-h-[52px] border-2 border-amber-300 bg-amber-50 hover:bg-amber-100 text-amber-950 flex items-center gap-1.5 transition-all cursor-pointer shadow-2xs active:scale-95 touch-manipulation"
            title="Open Interactive AAC Coach Marks Guide"
          >
            <HelpCircle className="w-4 h-4 sm:w-5 sm:h-5 text-amber-600 shrink-0" />
            <span className="whitespace-nowrap">{t('AAC Guide')}</span>
          </button>

          {/* Guided Access / Kiosk Mode Lock Button */}
          {onToggleKioskLock && (
            <button
              type="button"
              onClick={() => {
                onToggleKioskLock();
                playChime('tap');
              }}
              className={`px-3.5 py-2.5 sm:py-3.5 rounded-xl sm:rounded-2xl text-xs sm:text-sm font-black min-h-[46px] sm:min-h-[52px] border-2 transition-all cursor-pointer shadow-2xs active:scale-95 flex items-center gap-1.5 touch-manipulation ${
                isKioskLocked
                  ? 'bg-amber-600 hover:bg-amber-700 text-white border-amber-700 shadow-md ring-2 ring-amber-400'
                  : 'bg-[#FFFDF7] hover:bg-amber-50 text-slate-700 border-slate-300'
              }`}
              title={isKioskLocked ? t('Guided Access Active - Tap to Unlock') : t('Lock AAC Screen in Guided Access Mode')}
            >
              {isKioskLocked ? (
                <Lock className="w-4 h-4 sm:w-5 sm:h-5 text-white shrink-0" />
              ) : (
                <Unlock className="w-4 h-4 sm:w-5 sm:h-5 text-slate-600 shrink-0" />
              )}
              <span className="whitespace-nowrap">
                {isKioskLocked ? t('Locked') : t('Guided Access')}
              </span>
            </button>
          )}

          {/* Clinical AAC Button Size Selector (Small, Medium, Large) */}
          <div
            data-tour="aac-button-size"
            className="flex items-center gap-1 bg-[#EFE9DF] p-1 rounded-2xl border border-[#E0D8CB] shadow-2xs"
            role="group"
            aria-label="AAC Button Size Selection"
          >
            <span className="text-[10px] font-black uppercase text-stone-500 px-1 hidden md:inline">
              Size:
            </span>
            {[
              { size: 'small' as AACButtonSize, label: 'Small', short: 'S', title: 'Small buttons (High density: 6-8 cols)' },
              { size: 'medium' as AACButtonSize, label: 'Medium', short: 'M', title: 'Medium buttons (Standard balanced grid: 4-6 cols)' },
              { size: 'large' as AACButtonSize, label: 'Large', short: 'L', title: 'Large buttons (Oversized touch targets: 2-4 cols)' },
            ].map((s) => (
              <button
                key={s.size}
                type="button"
                onClick={() => onChangeButtonSize(s.size)}
                className={`px-2 py-0.5 rounded-xl text-[10px] sm:text-xs font-black transition-all cursor-pointer touch-manipulation ${
                  buttonSize === s.size
                    ? 'bg-amber-500 text-white shadow-xs'
                    : 'bg-white hover:bg-stone-50 text-stone-700 border border-stone-200'
                }`}
                title={s.title}
                aria-label={`${s.label} button size`}
                aria-pressed={buttonSize === s.size}
              >
                <span className="hidden sm:inline">{s.label}</span>
                <span className="sm:hidden">{s.short}</span>
              </button>
            ))}
          </div>

          {/* Stage Selector Pills (4 Tiles, 12 Tiles, Full Matrix) */}
          {activeCategory === 'core' && !searchQuery.trim() && (
            <div data-tour="aac-grid-stages" className="flex items-center gap-1 bg-[#EFE9DF] p-1 rounded-2xl border border-[#E0D8CB] shadow-2xs">
              <span className="text-[10px] font-black uppercase text-stone-500 px-1 hidden md:inline">
                Stage:
              </span>
              {[
                { stage: 1 as GridStage, label: '4', title: 'Stage 1: 4 Cause & Effect Tiles' },
                { stage: 2 as GridStage, label: '12', title: 'Stage 2: 12 Early Motor Expansion Tiles' },
                { stage: 3 as GridStage, label: 'Standard', title: 'Stage 3: Standard Core Board (30 Tiles)' },
                { stage: 4 as GridStage, label: '60', title: 'Pro 60: 60-Tile Clinical Core Matrix (6x10)' },
                { stage: 5 as GridStage, label: '84', title: 'Pro 84: 84-Tile Comprehensive Clinical Board (7x12)' },
              ].map((s) => (
                <button
                  key={s.stage}
                  type="button"
                  onClick={() => onChangeGridStage(s.stage)}
                  className={`px-2 py-0.5 rounded-xl text-[10px] sm:text-xs font-black transition-all cursor-pointer touch-manipulation ${
                    gridStage === s.stage
                      ? 'bg-amber-500 text-white shadow-xs'
                      : 'bg-white hover:bg-stone-50 text-stone-700 border border-stone-200'
                  }`}
                  title={s.title}
                >
                  {s.label}
                </button>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* 3. Masking Mode Helper Banner */}
      {isMaskingMode && (
        <div className="bg-emerald-50 border-2 border-emerald-300 rounded-xl p-2 flex items-center justify-between text-emerald-950 animate-in fade-in">
          <div className="flex items-center gap-2">
            <EyeOff className="w-4 h-4 text-emerald-600" />
            <span className="text-xs font-bold">
              <strong>Vocabulary Masking:</strong> Tap any tile to hide/unhide it. Blank slots preserve motor planning!
            </span>
          </div>
          <button
            onClick={onToggleMaskingMode}
            className="px-2.5 py-0.5 rounded-lg bg-emerald-600 text-white text-xs font-bold cursor-pointer touch-manipulation"
          >
            Done
          </button>
        </div>
      )}
    </>
  );
};
