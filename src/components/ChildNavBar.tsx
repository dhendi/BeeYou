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
import { getThemeFloatingNavStyles } from '../utils/themeWidgetHelper';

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

  const isAacEnabled = 
    enabledFeatures?.aacCommunication !== false && 
    enabledFeatures?.aac !== false && 
    settings?.features?.aacCommunication !== false && 
    settings?.features?.aac !== false;

  const getActiveColor = (itemId: string): string => {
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
      label: userAgeGroup === 'adult' ? 'Toolkit' : 'Toolkit',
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

  return (
    <nav 
      style={{ boxShadow: navStyles.dockShadow }}
      className={`fixed bottom-[max(1.75rem,calc(env(safe-area-inset-bottom,0px)+0.75rem))] sm:bottom-[calc(env(safe-area-inset-bottom,0px)+1rem)] md:bottom-5 left-3 right-3 sm:left-1/2 sm:right-auto sm:-translate-x-1/2 w-auto max-w-md sm:max-w-2xl sm:min-w-[540px] md:min-w-[640px] mx-auto rounded-full ${navStyles.dockBg} backdrop-blur-xl border-2 ${navStyles.dockBorder} px-3 sm:px-6 py-1.5 sm:py-2 select-none transition-all duration-300 z-50`}
    >
      <div className="flex items-center justify-around gap-1 sm:gap-4 md:gap-6 w-full">
        {navItems.map((item) => {
          const isActive = isItemActive(item.id);
          const Icon = item.icon;
          const activeColor = getActiveColor(item.id);

          return (
            <button
              key={item.id}
              onClick={() => handleNav(item)}
              data-compact="true"
              aria-current={isActive ? 'page' : undefined}
              className={`${item.desktopOnly ? 'hidden md:flex' : 'flex'} flex-1 sm:flex-initial min-w-0 flex-col items-center justify-center py-0.5 sm:py-1 px-1 sm:px-3 bg-transparent transition-all active:scale-95 cursor-pointer rounded-full group`}
            >
              <div className={`w-9 sm:w-12 h-6 sm:h-8 rounded-full flex items-center justify-center transition-all ${
                isActive 
                  ? navStyles.activePillBg 
                  : navStyles.hoverBg
              }`}>
                <Icon
                  className={`w-4 h-4 sm:w-6 sm:h-6 stroke-[2.2] transition-colors ${
                    isActive ? activeColor : 'text-slate-400 dark:text-slate-500 hover:text-slate-600 dark:hover:text-slate-400'
                  }`}
                />
              </div>
              <span
                className={`text-[8.5px] xs:text-[9.5px] sm:text-xs leading-tight tracking-tight mt-0.5 truncate max-w-full text-center px-0.5 transition-colors ${
                  isActive
                    ? `${activeColor} font-black`
                    : 'text-slate-400 dark:text-slate-500 font-bold hover:text-slate-600 dark:hover:text-slate-400'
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
