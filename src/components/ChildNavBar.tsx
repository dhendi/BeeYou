import React from 'react';
import { useApp } from '../context/AppContext';
import { 
  Home,
  Volume2,
  MessageSquare, 
  Heart,
  CalendarDays, 
  LayoutGrid
} from 'lucide-react';
import { playChime } from '../utils/audio';
import { t } from '../services/translator';
import { AppTheme } from '../types';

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
  } = useApp();

  const effectiveTheme = previewTheme || activeTheme;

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
        return effectiveTheme?.palette?.textAccent?.replace('text-', 'text-') || 'text-amber-600 dark:text-amber-400';
      case 'aac':
        return 'text-sky-600 dark:text-sky-400';
      case 'communicate':
        return 'text-indigo-600 dark:text-indigo-400';
      case 'me':
        return 'text-rose-500 dark:text-rose-400';
      case 'my-routine':
        return 'text-emerald-600 dark:text-emerald-400';
      case 'tools':
        return 'text-purple-600 dark:text-purple-400';
      default:
        return 'text-blue-600 dark:text-blue-400';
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
    {
      id: 'communicate',
      label: 'Communicate',
      icon: MessageSquare,
      show: isAacEnabled,
      desktopOnly: true,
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

  return (
    <nav className="fixed bottom-3 sm:bottom-4 md:bottom-5 left-3 right-3 sm:left-1/2 sm:right-auto sm:-translate-x-1/2 w-auto max-w-md sm:max-w-2xl sm:min-w-[540px] md:min-w-[640px] mx-auto rounded-[32px] sm:rounded-full bg-white/95 dark:bg-slate-900/95 backdrop-blur-xl border-2 border-[#EADFCB] dark:border-slate-800 shadow-[0_14px_35px_-4px_rgba(180,120,40,0.22),0_4px_12px_rgba(0,0,0,0.06)] dark:shadow-[0_14px_35px_-4px_rgba(0,0,0,0.6)] px-2 sm:px-6 py-1.5 sm:py-2 pb-[calc(env(safe-area-inset-bottom,0px)+0.375rem)] sm:pb-2 select-none transition-all z-30">
      <div className="flex items-center justify-around gap-1 sm:gap-4 md:gap-6 w-full">
        {navItems.map((item) => {
          const isActive = isItemActive(item.id);
          const Icon = item.icon;
          const activeColor = getActiveColor(item.id);

          return (
            <button
              key={item.id}
              onClick={() => handleNav(item)}
              aria-current={isActive ? 'page' : undefined}
              className={`${item.desktopOnly ? 'hidden md:flex' : 'flex'} flex-1 sm:flex-initial flex-col items-center justify-center py-1 sm:py-1.5 px-1 sm:px-3 bg-transparent transition-all active:scale-95 cursor-pointer rounded-2xl group`}
            >
              <div className={`w-10 sm:w-12 h-7 sm:h-8 rounded-full flex items-center justify-center transition-all ${
                isActive 
                  ? 'bg-amber-100/90 dark:bg-amber-950/60 shadow-2xs' 
                  : 'group-hover:bg-slate-100/60 dark:group-hover:bg-slate-800/60'
              }`}>
                <Icon
                  className={`w-5 h-5 sm:w-6 sm:h-6 stroke-[2.2] transition-colors ${
                    isActive ? activeColor : 'text-slate-400 dark:text-slate-500 hover:text-slate-600 dark:hover:text-slate-400'
                  }`}
                />
              </div>
              <span
                className={`text-[9px] sm:text-xs tracking-tight mt-0.5 truncate max-w-full transition-colors ${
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
