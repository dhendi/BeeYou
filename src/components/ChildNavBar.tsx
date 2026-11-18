import React from 'react';
import { useApp } from '../context/AppContext';
import { 
  Home,
  Volume2,
  Heart,
  CalendarDays, 
  LayoutGrid
} from 'lucide-react';
import { playChime } from '../utils/audio';
import { t } from '../services/translator';
import { AppTheme } from '../types';
import { getThemeFloatingNavStyles, isCviGoldTheme, isDarkAppTheme } from '../utils/themeWidgetHelper';

export interface ChildNavBarProps {
  previewTheme?: AppTheme;
}

export const ChildNavBar: React.FC<ChildNavBarProps> = ({ previewTheme }) => {
  const { 
    childView, 
    setChildView, 
    setActiveAdventureId, 
    setActiveSkillId, 
    setActiveStoryId,
    userAgeGroup,
    enabledFeatures,
    settings,
    activeTheme,
    currentLanguage,
  } = useApp();

  const [isAacEditMode, setIsAacEditMode] = React.useState(false);

  React.useEffect(() => {
    const handler = (e: any) => {
      setIsAacEditMode(Boolean(e.detail?.isEditMode));
    };
    window.addEventListener('beeyou_aac_edit_mode_change', handler);
    return () => window.removeEventListener('beeyou_aac_edit_mode_change', handler);
  }, []);

  const effectiveTheme = previewTheme || activeTheme;
  const navStyles = getThemeFloatingNavStyles(effectiveTheme);
  const isCvi = isCviGoldTheme(effectiveTheme);
  const isDark = isDarkAppTheme(effectiveTheme);

  const isAacEnabled = 
    enabledFeatures?.aacCommunication !== false && 
    enabledFeatures?.aac !== false && 
    settings?.features?.aacCommunication !== false && 
    settings?.features?.aac !== false;

  const getActiveColor = (itemId: string): string => {
    if (isCvi) {
      return 'text-[#FFD600]';
    }
    if (isDark) {
      return 'text-sky-300';
    }
    if (navStyles.activeTextColor) {
      return navStyles.activeTextColor;
    }
    if (userAgeGroup === 'adult') {
      return 'text-blue-600 dark:text-blue-400';
    }
    switch (itemId) {
      case 'home':
        return navStyles.activeTextColor;
      case 'aac':
        return 'text-sky-600 dark:text-sky-400';
      case 'me':
        return 'text-rose-500 dark:text-rose-400';
      case 'my-routine':
        return 'text-emerald-600 dark:text-emerald-400';
      case 'tools':
        return 'text-purple-600 dark:text-purple-400';
      default:
        return navStyles.activeTextColor;
    }
  };

  const allNavItems = [
    {
      id: 'home',
      label: userAgeGroup === 'adult' ? 'Dashboard' : 'Home',
      icon: Home,
      show: true,
      desktopOnly: false,
    },
    {
      id: 'aac',
      label: 'AAC',
      icon: Volume2,
      show: isAacEnabled,
      desktopOnly: false,
    },
    {
      id: 'my-routine',
      label: userAgeGroup === 'adult' ? 'Schedule' : 'Schedule',
      icon: CalendarDays,
      show: true,
      desktopOnly: false,
    },
    {
      id: 'tools',
      label: userAgeGroup === 'adult' ? 'Toolkit' : 'Tools',
      icon: LayoutGrid,
      show: true,
      desktopOnly: false,
    },
    {
      id: 'me',
      label: 'Me',
      icon: Heart,
      show: true,
      desktopOnly: false,
    },
  ];

  const navItems = allNavItems.filter((item) => item.show);

  const handleNav = (item: any) => {
    if (previewTheme) {
      playChime('tap');
      return;
    }
    setActiveAdventureId(null);
    setActiveSkillId(null);
    setActiveStoryId(null);
    setChildView(item.id);
    playChime('tap');

    if (item.id === 'aac') {
      try {
        const promptDone = localStorage.getItem('beeyou_aac_prompt_completed');
        if (promptDone !== 'true') {
          window.dispatchEvent(new CustomEvent('beeyou_open_aac_prompt'));
        }
      } catch {}
    }
  };

  const isItemActive = (itemId: string) => {
    if (childView === itemId) return true;
    if (itemId === 'my-routine' && (childView === 'my-day' || childView === 'adventures' || childView === 'skills')) return true;
    if (itemId === 'me' && (childView === 'feelings')) return true;
    return false;
  };

  // Hide floating child navigation during AAC Edit Mode to prevent overlapping tiles
  if (isAacEditMode && childView === 'aac') {
    return null;
  }

  const isLargeNav = Boolean(settings?.largeNavBar);
  const iconSizeClass = isLargeNav ? 'w-7 h-7 sm:w-7 sm:h-7' : 'w-[22px] h-[22px] sm:w-6 sm:h-6';
  const labelSizeClass = isLargeNav ? 'text-[11px] min-[360px]:text-[12px] sm:text-[13px]' : 'text-[10px] min-[360px]:text-[11px] sm:text-xs';

  return (
    <nav
      aria-label={t('Primary navigation')}
      style={{ boxShadow: navStyles.dockShadow }}
      className={`fixed bottom-[max(1rem,calc(env(safe-area-inset-bottom,0px)+0.5rem))] sm:bottom-[max(1.25rem,calc(env(safe-area-inset-bottom,0px)+0.85rem))] left-2 right-2 sm:left-1/2 sm:right-auto sm:-translate-x-1/2 w-auto sm:min-w-[480px] md:min-w-[560px] max-w-lg sm:max-w-2xl md:max-w-3xl mx-auto rounded-[28px] ${navStyles.dockBg} backdrop-blur-xl border-2 ${navStyles.dockBorder} ${isLargeNav ? 'px-1.5 sm:px-4 py-1.5 sm:py-2' : 'px-1 sm:px-3 py-1 sm:py-1.5'} select-none transition-all duration-300 z-50`}
    >
      <div className="flex items-stretch justify-between gap-1 sm:gap-2 md:gap-3 w-full">
        {navItems.map((item) => {
          const isActive = isItemActive(item.id);
          const Icon = item.icon;
          const activeColor = getActiveColor(item.id);

          return (
            <button
              key={item.id}
              type="button"
              data-testid={`child-nav-${item.id}`}
              onClick={() => handleNav(item)}
              data-compact="true"
              aria-current={isActive ? 'page' : undefined}
              className={`${item.desktopOnly ? 'hidden md:flex' : 'flex'} flex-1 min-w-0 flex-col items-center justify-center ${isLargeNav ? 'py-1.5 px-0.5 sm:px-2' : 'py-1 sm:py-1.5 px-0.5 sm:px-1.5'} rounded-2xl border transition-all active:scale-95 cursor-pointer touch-manipulation group ${
                isActive
                  ? `${navStyles.activePillBg} ${navStyles.cardBorder} shadow-xs`
                  : isCvi
                    ? 'bg-black border-[#FFD600]/60 hover:bg-neutral-900'
                    : isDark
                      ? 'bg-slate-800/90 border-slate-700 hover:bg-slate-800'
                      : `bg-stone-100/80 border-stone-200/90 ${navStyles.hoverBg}`
              }`}
            >
              <div className={`flex items-center justify-center transition-transform group-hover:scale-105 ${isLargeNav ? 'h-7 sm:h-8' : 'h-6 sm:h-7'}`}>
                <Icon
                  className={`${iconSizeClass} stroke-[2.3] transition-colors ${
                    isActive
                      ? isCvi ? 'text-[#FFD600]' : activeColor
                      : isCvi
                        ? 'text-[#FFE55C]'
                        : isDark
                          ? 'text-slate-200 group-hover:text-white'
                          : 'text-stone-700 group-hover:text-stone-900'
                  }`}
                />
              </div>
              <span
                className={`${labelSizeClass} leading-tight tracking-tight mt-0.5 whitespace-nowrap text-center transition-colors ${
                  isActive
                    ? `${isCvi ? 'text-[#FFD600]' : activeColor} font-black`
                    : `${isCvi ? 'text-[#FFE55C]' : isDark ? 'text-slate-200 group-hover:text-white' : 'text-stone-700 group-hover:text-stone-900'} font-bold`
                }`}
              >
                {t(item.label)}
              </span>
            </button>
          );
        })}
      </div>
    </nav>
  );
};
