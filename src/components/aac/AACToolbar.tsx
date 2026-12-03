import React from 'react';
import {
  Home as HomeIcon,
  MessageCircle,
  EyeOff,
  Zap,
  Crown,
  CornerUpLeft,
  Lock,
  Unlock,
  Wrench,
} from 'lucide-react';
import { AACCategory, AACFolder } from '../../types';
import { GridStage, AACButtonSize } from '../../types/aac';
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
  onOpenTools: () => void;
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
  activeSceneData,
  displayedItemsCount,
  isMaskingMode,
  instantSpeakMode,
  themeCategory,
  themeId,
  onSelectCategory,
  onOpenQuickChat,
  onOpenTools,
  onToggleMaskingMode,
  onToggleInstantSpeakMode,
  folders,
  isPremium,
  isSmartFlowAutoReturn,
  isFolderLatched,
  onToggleFolderLatch,
  onToggleAutoReturn,
  isKioskLocked,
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
      if (isFrogTheme) return 'bg-[#7EAC85] text-[#0A2E12] border-2 border-[#5E8C65] shadow-xs font-black ring-2 ring-lime-400';
      if (isDinoTheme) return 'bg-[#7CB988] text-[#0F3517] border-2 border-[#5C9968] shadow-xs font-black ring-2 ring-green-400';
      if (isTurtleTheme) return 'bg-[#6CAE7E] text-[#0A2D15] border-2 border-[#4C8E5E] shadow-xs font-black ring-2 ring-emerald-400';
      if (isFairytaleTheme) return 'bg-[#D68BA2] text-[#3D0A1E] border-2 border-[#B66B82] shadow-xs font-black ring-2 ring-pink-400';
      if (isRacingTheme) return 'bg-[#A3A3A3] text-[#171717] border-2 border-[#737373] shadow-xs font-black ring-2 ring-zinc-400';
      if (isOceanTheme) return 'bg-[#67B8C7] text-[#083038] border-2 border-[#4798A7] shadow-xs font-black ring-2 ring-cyan-400';
      if (isTrainTheme) return 'bg-[#73AED4] text-[#0A293E] border-2 border-[#538EB4] shadow-xs font-black ring-2 ring-sky-400';
      if (isSpaceTheme) return 'bg-[#8F82C9] text-[#1E1442] border-2 border-[#6F62A9] shadow-xs font-black ring-2 ring-purple-400';
      return 'bg-[#7FB069] text-[#142B0D] border-2 border-[#5B8C45] shadow-xs font-black ring-2 ring-amber-400';
    }
    return 'bg-white hover:bg-stone-50 text-stone-700 border-2 border-stone-200/90 hover:border-stone-300';
  };

  const currentFolder = folders?.find((f) => f.id === activeCategory);

  return (
    <>
      {/* 1. Folder Navigation Breadcrumb */}
      {activeCategory !== 'core' && (
        <div className="bg-[#FCF9F2] border-2 border-[#E0D8CB] rounded-2xl p-2 flex items-center justify-between text-amber-950 shadow-2xs">
          <div className="flex items-center gap-2">
            <button
              onClick={() => {
                onSelectCategory('core');
                playChime('tap');
              }}
              className="px-3 py-1.5 rounded-xl bg-white hover:bg-amber-100 text-amber-900 border border-amber-300 font-bold text-xs flex items-center gap-1.5 shadow-2xs active:scale-95 transition-all cursor-pointer touch-manipulation"
              title="Return to Core Board"
            >
              <HomeIcon className="w-3.5 h-3.5 text-amber-700" />
              <span>Core Board</span>
            </button>
            <span className="text-stone-300 font-bold">/</span>
            <div className="flex items-center gap-1.5">
              <span className="font-extrabold text-sm text-stone-900">
                {currentFolder ? t((currentFolder as any).name || currentFolder.label) : activeCategory === 'all' ? t('All Words') : activeCategory === 'favorite_sentences' ? t('Favorite Sentences') : t('Favorites')}
              </span>
            </div>
          </div>

          <div className="flex items-center gap-1.5">
            {isSmartFlowAutoReturn ? (
              isFolderLatched ? (
                <button
                  type="button"
                  onClick={() => {
                    onToggleFolderLatch?.();
                    playChime('tap');
                  }}
                  className="px-2.5 sm:px-3 py-1.5 rounded-xl bg-amber-400 hover:bg-amber-500 text-amber-950 border border-amber-600 font-bold text-xs flex items-center gap-1.5 shadow-2xs active:scale-95 transition-all cursor-pointer touch-manipulation"
                  title="Folder is latched open. Tap to unlatch."
                >
                  <Lock className="w-3.5 h-3.5 text-amber-900" />
                  <span className="hidden xs:inline">
                    <span>Latched</span>
                  </span>
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() => {
                    onToggleFolderLatch?.();
                    playChime('tap');
                  }}
                  className="px-2.5 sm:px-3 py-1.5 rounded-xl bg-stone-100 hover:bg-stone-200 text-stone-700 border border-stone-300 font-semibold text-xs flex items-center gap-1.5 shadow-2xs active:scale-95 transition-all cursor-pointer touch-manipulation"
                  title="Folder will auto-return to Home after 1 word. Tap to latch open."
                >
                  <Unlock className="w-3.5 h-3.5 text-stone-500" />
                  <span className="hidden xs:inline">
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

      {/* 2. Unified, STRICTLY NON-SCROLLING 4-Option Navigation Bar */}
      <div className="py-0.5 sm:py-1 shrink-0 select-none w-full min-w-0 overflow-hidden">
        <div
          data-tour="aac-categories"
          className={`grid grid-cols-4 gap-1 sm:gap-2 w-full max-w-full p-0.5 sm:p-1.5 rounded-xl sm:rounded-2xl border-2 shadow-xs overflow-hidden ${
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
          }`}
        >
          {/* Option 1: Quick Chat */}
          <button
            data-tour="aac-quickchat"
            type="button"
            onClick={() => {
              onOpenQuickChat();
              playChime('tap');
            }}
            className="w-full min-w-0 max-w-full px-0.5 sm:px-2.5 py-1 sm:py-2 rounded-lg sm:rounded-xl text-[9.5px] min-[360px]:text-[10.5px] sm:text-xs md:text-sm font-black min-h-[36px] sm:min-h-[46px] border-2 border-[#B8B4DC] bg-[#D7D4F0] hover:bg-[#CBC8E8] text-[#2C2954] flex items-center justify-center gap-1 sm:gap-1.5 transition-all cursor-pointer shadow-2xs active:scale-95 touch-manipulation overflow-hidden"
            title="Quick-Chat: Instant expressions that will not clear your sentence"
          >
            <MessageCircle className="w-3.5 h-3.5 sm:w-4 sm:h-4 md:w-5 md:h-5 text-[#51488C] shrink-0" />
            <span className="truncate">
              <span className="hidden md:inline">{t('Quick Chat')}</span>
              <span className="md:hidden">{t('Quick')}</span>
            </span>
          </button>

          {/* Option 2: Core Board */}
          {(() => {
            const isCoreActive = !activeSceneData && (activeCategory === 'core' || !activeCategory);
            const coreIconSrc = getCategoryIconSrc({
              id: 'core',
              label: t('Core Board'),
              iconSrc: '/assets/stickers/aac_core.webp',
            });
            return (
              <button
                type="button"
                onClick={() => {
                  onSelectCategory('core');
                  playChime('tap');
                }}
                className={`w-full min-w-0 max-w-full px-0.5 sm:px-2.5 py-1 sm:py-2 rounded-lg sm:rounded-xl font-black text-[9.5px] min-[360px]:text-[10.5px] sm:text-xs md:text-sm min-h-[36px] sm:min-h-[46px] flex items-center justify-center gap-1 sm:gap-1.5 transition-all cursor-pointer select-none active:scale-95 touch-manipulation overflow-hidden ${getActiveTabStyle(
                  'core',
                  isCoreActive
                )}`}
                title="Core Communication Board"
              >
                <img
                  src={coreIconSrc}
                  alt=""
                  aria-hidden="true"
                  className="w-3.5 h-3.5 sm:w-4 sm:h-4 md:w-5 md:h-5 object-contain pointer-events-none drop-shadow-2xs select-none shrink-0"
                  loading="eager"
                />
                <span className="truncate">
                  <span className="hidden md:inline">{t('Core Board')}</span>
                  <span className="md:hidden">{t('Core')}</span>
                </span>
              </button>
            );
          })()}

          {/* Option 3: Favorites */}
          {(() => {
            const isFavActive =
              !activeSceneData &&
              (activeCategory === 'favorite_sentences' || activeCategory === 'favorites');
            const favIconSrc = getCategoryIconSrc({
              id: 'favorite_sentences',
              label: t('Favorites'),
              iconSrc: '/assets/stickers/aac_sentences.webp',
            });
            return (
              <button
                type="button"
                onClick={() => {
                  onSelectCategory('favorite_sentences');
                  playChime('tap');
                }}
                className={`w-full min-w-0 max-w-full px-0.5 sm:px-2.5 py-1 sm:py-2 rounded-lg sm:rounded-xl font-black text-[9.5px] min-[360px]:text-[10.5px] sm:text-xs md:text-sm min-h-[36px] sm:min-h-[46px] flex items-center justify-center gap-1 sm:gap-1.5 transition-all cursor-pointer select-none active:scale-95 touch-manipulation overflow-hidden ${getActiveTabStyle(
                  'favorites',
                  isFavActive
                )}`}
                title="Favorite Sentences & Frequent Phrases"
              >
                <img
                  src={favIconSrc}
                  alt=""
                  aria-hidden="true"
                  className="w-3.5 h-3.5 sm:w-4 sm:h-4 md:w-5 md:h-5 object-contain pointer-events-none drop-shadow-2xs select-none shrink-0"
                  loading="eager"
                />
                <span className="truncate">
                  <span className="hidden md:inline">{t('Favorites')}</span>
                  <span className="md:hidden">{t('Favs')}</span>
                </span>
              </button>
            );
          })()}

          {/* Option 4: Tools & Settings */}
          <button
            type="button"
            data-testid="aac-toolbar-tools-settings-btn"
            onClick={() => {
              onOpenTools();
              playChime('tap');
            }}
            className={`w-full min-w-0 max-w-full px-1 sm:px-2.5 py-1 sm:py-2 rounded-lg sm:rounded-xl text-[9.5px] min-[360px]:text-[10.5px] sm:text-xs md:text-sm font-black min-h-[36px] sm:min-h-[46px] border-2 transition-all cursor-pointer shadow-2xs active:scale-95 flex items-center justify-center gap-1 sm:gap-1.5 touch-manipulation overflow-hidden ${
              isKioskLocked
                ? 'bg-amber-100 border-amber-400 text-amber-950'
                : isMaskingMode || instantSpeakMode
                ? 'bg-amber-500 text-slate-950 border-amber-600'
                : 'bg-white hover:bg-stone-50 border-stone-300 text-stone-800'
            }`}
            title="Tools & Settings (Vocabulary, Matrix Stage, Model Together Prompts, Display)"
            aria-label={t('Tools & Settings')}
          >
            <Wrench className="w-3.5 h-3.5 sm:w-4 sm:h-4 md:w-5 md:h-5 text-indigo-600 shrink-0" />
            <span className="truncate min-w-0">
              <span className="hidden md:inline">{t('Tools & Settings')}</span>
              <span className="md:hidden">{t('Tools')}</span>
            </span>
            {isKioskLocked && (
              <Lock className="w-3 h-3 text-amber-600 shrink-0" />
            )}
            {(isMaskingMode || instantSpeakMode) && !isKioskLocked && (
              <span className="w-2 h-2 rounded-full bg-emerald-600 shrink-0 animate-pulse" />
            )}
          </button>
        </div>
      </div>

      {/* 3. Masking Mode Helper Banner (when actively masking) */}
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
