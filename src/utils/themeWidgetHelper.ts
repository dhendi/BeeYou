import { AppTheme } from '../types';

export interface ThemeWidgetStyles {
  // Base card styling for tool widgets
  card: string;
  // Outer container for schedule
  scheduleContainer: string;
  scheduleHeader: string;
  scheduleLink: string;
  // First/Then step items
  firstStep: string;
  thenStep: string;
  stepIconBox: string;
  stepCheckActive: string;
  stepCheckInactive: string;
  // Mascot companion banner
  mascotBanner: string;
  mascotBadge: string;
  mascotButton: string;
  // Top header bar
  headerBar: string;
  headerButton: string;
  headerText: string;
  headerSubtext: string;
  // Bottom customize / reorder button
  dashedButton: string;
  dashedIcon: string;
  // Adventure spotlight
  adventureTag: string;
  // Quick AAC buttons
  quickAacTalk: string;
  quickAacCalm: string;
  quickAacHelp: string;
  // Silicone tray strip
  feedbackStrip: string;
}

/**
 * Returns true if the theme uses a dark or CVI black canvas so cards, headers, and root text invert cleanly.
 */
export function isCviGoldTheme(theme?: AppTheme | null): boolean {
  return theme?.id === 'theme-high-contrast-yellow';
}

export function isDarkAppTheme(theme?: AppTheme | null): boolean {
  if (!theme) return false;
  if (theme.id === 'theme-sensory-night' || theme.id === 'theme-high-contrast-yellow') {
    return true;
  }
  if (theme.palette?.designStyle === 'twilight') return true;
  const appBg = theme.palette?.appBg || '';
  return (
    appBg.includes('bg-black') ||
    appBg.includes('bg-[#0B0F19]') ||
    appBg.includes('bg-slate-9') ||
    appBg.includes('to-slate-950')
  );
}

interface LightThemePaletteTokens {
  border: string;
  softBorder: string;
  surfaceTintHover: string;
  stepActive: string;
  stepInactive: string;
  accentBg: string;
  accentHover: string;
  talkBg: string;
  ink: string;
  subInk: string;
  hoverShadow: string;
  aacShadow: string;
  focusRing: string;
}

const LIGHT_THEME_TOKENS: Record<string, LightThemePaletteTokens> = {
  turtle: {
    border: 'border-emerald-300',
    softBorder: 'border-emerald-200',
    surfaceTintHover: 'hover:bg-emerald-50/95',
    stepActive: 'bg-emerald-500 text-white border-emerald-600 font-black',
    stepInactive: 'bg-white text-emerald-500 border-emerald-300',
    accentBg: 'bg-emerald-100',
    accentHover: 'hover:bg-emerald-200',
    talkBg: 'bg-emerald-200 hover:bg-emerald-300 border-emerald-400',
    ink: 'text-emerald-950',
    subInk: 'text-emerald-900',
    hoverShadow: 'hover:shadow-[0_4px_14px_rgba(5,150,105,0.12)]',
    aacShadow: 'rgba(5,150,105,0.22)',
    focusRing: 'focus-visible:ring-emerald-500/70',
  },
  dinosaur: {
    border: 'border-amber-300',
    softBorder: 'border-amber-200',
    surfaceTintHover: 'hover:bg-amber-50/95',
    stepActive: 'bg-amber-500 text-amber-950 border-amber-600 font-black',
    stepInactive: 'bg-white text-amber-500 border-amber-300',
    accentBg: 'bg-amber-100',
    accentHover: 'hover:bg-amber-200',
    talkBg: 'bg-amber-200 hover:bg-amber-300 border-amber-400',
    ink: 'text-amber-950',
    subInk: 'text-amber-900',
    hoverShadow: 'hover:shadow-[0_4px_14px_rgba(194,100,51,0.12)]',
    aacShadow: 'rgba(180,83,9,0.22)',
    focusRing: 'focus-visible:ring-amber-500/70',
  },
  frog: {
    border: 'border-lime-300',
    softBorder: 'border-lime-200',
    surfaceTintHover: 'hover:bg-lime-50/95',
    stepActive: 'bg-lime-500 text-lime-950 border-lime-600 font-black',
    stepInactive: 'bg-white text-lime-500 border-lime-300',
    accentBg: 'bg-lime-100',
    accentHover: 'hover:bg-lime-200',
    talkBg: 'bg-lime-200 hover:bg-lime-300 border-lime-400',
    ink: 'text-lime-950',
    subInk: 'text-lime-900',
    hoverShadow: 'hover:shadow-[0_4px_14px_rgba(101,163,13,0.12)]',
    aacShadow: 'rgba(101,163,13,0.22)',
    focusRing: 'focus-visible:ring-lime-500/70',
  },
  train: {
    border: 'border-blue-300',
    softBorder: 'border-blue-200',
    surfaceTintHover: 'hover:bg-blue-50/95',
    stepActive: 'bg-blue-800 text-white border-blue-950 font-black',
    stepInactive: 'bg-white text-blue-500 border-blue-200',
    accentBg: 'bg-blue-100',
    accentHover: 'hover:bg-blue-200',
    talkBg: 'bg-blue-200 hover:bg-blue-300 border-blue-400',
    ink: 'text-blue-950',
    subInk: 'text-blue-900',
    hoverShadow: 'hover:shadow-[0_4px_14px_rgba(30,58,138,0.12)]',
    aacShadow: 'rgba(30,58,138,0.22)',
    focusRing: 'focus-visible:ring-blue-500/70',
  },
  space: {
    border: 'border-purple-300',
    softBorder: 'border-purple-200',
    surfaceTintHover: 'hover:bg-purple-50/95',
    stepActive: 'bg-purple-500 text-white border-purple-600 font-black',
    stepInactive: 'bg-white text-purple-500 border-purple-300',
    accentBg: 'bg-purple-100',
    accentHover: 'hover:bg-purple-200',
    talkBg: 'bg-purple-200 hover:bg-purple-300 border-purple-400',
    ink: 'text-purple-950',
    subInk: 'text-purple-900',
    hoverShadow: 'hover:shadow-[0_4px_14px_rgba(124,58,237,0.12)]',
    aacShadow: 'rgba(124,58,237,0.22)',
    focusRing: 'focus-visible:ring-purple-500/70',
  },
  ocean: {
    border: 'border-cyan-300',
    softBorder: 'border-cyan-200',
    surfaceTintHover: 'hover:bg-cyan-50/95',
    stepActive: 'bg-cyan-500 text-white border-cyan-600 font-black',
    stepInactive: 'bg-white text-cyan-500 border-cyan-300',
    accentBg: 'bg-cyan-100',
    accentHover: 'hover:bg-cyan-200',
    talkBg: 'bg-cyan-200 hover:bg-cyan-300 border-cyan-400',
    ink: 'text-cyan-950',
    subInk: 'text-cyan-900',
    hoverShadow: 'hover:shadow-[0_4px_14px_rgba(8,145,178,0.12)]',
    aacShadow: 'rgba(8,145,178,0.22)',
    focusRing: 'focus-visible:ring-cyan-500/70',
  },
  racing: {
    border: 'border-zinc-300',
    softBorder: 'border-zinc-300',
    surfaceTintHover: 'hover:bg-zinc-100',
    stepActive: 'bg-zinc-900 text-white border-black font-black',
    stepInactive: 'bg-white text-zinc-500 border-zinc-300',
    accentBg: 'bg-zinc-100',
    accentHover: 'hover:bg-zinc-200',
    talkBg: 'bg-zinc-900 hover:bg-black text-white border-zinc-800',
    ink: 'text-zinc-950',
    subInk: 'text-zinc-800',
    hoverShadow: 'hover:shadow-[0_4px_14px_rgba(0,0,0,0.10)]',
    aacShadow: 'rgba(0,0,0,0.20)',
    focusRing: 'focus-visible:ring-zinc-500/70',
  },
  fantasy: {
    border: 'border-pink-300',
    softBorder: 'border-pink-200',
    surfaceTintHover: 'hover:bg-pink-50/95',
    stepActive: 'bg-pink-500 text-white border-pink-600 font-black',
    stepInactive: 'bg-white text-pink-500 border-pink-300',
    accentBg: 'bg-pink-100',
    accentHover: 'hover:bg-pink-200',
    talkBg: 'bg-pink-200 hover:bg-pink-300 border-pink-400',
    ink: 'text-pink-950',
    subInk: 'text-pink-900',
    hoverShadow: 'hover:shadow-[0_4px_14px_rgba(219,39,119,0.12)]',
    aacShadow: 'rgba(219,39,119,0.22)',
    focusRing: 'focus-visible:ring-pink-500/70',
  },
  classic: {
    border: 'border-amber-300',
    softBorder: 'border-amber-200',
    surfaceTintHover: 'hover:bg-amber-50/95',
    stepActive: 'bg-amber-500 text-amber-950 border-amber-600 font-black',
    stepInactive: 'bg-white text-amber-500 border-amber-300',
    accentBg: 'bg-amber-100',
    accentHover: 'hover:bg-amber-200',
    talkBg: 'bg-amber-200 hover:bg-amber-300 border-amber-400',
    ink: 'text-amber-950',
    subInk: 'text-amber-900',
    hoverShadow: 'hover:shadow-[0_4px_14px_rgba(245,184,101,0.20)]',
    aacShadow: 'rgba(245,184,101,0.24)',
    focusRing: 'focus-visible:ring-amber-500/70',
  },
};

function buildLightThemeWidgetStyles(tokens: LightThemePaletteTokens): ThemeWidgetStyles {
  // Enforce opaque / 95% solid surfaces so background wallpaper artwork never bleeds behind text or icons
  const talkTextClass = tokens.talkBg.includes('text-white') ? '' : tokens.ink;
  return {
    card: `w-full text-left p-4 sm:p-4.5 rounded-2xl border-2 ${tokens.border} bg-white/95 ${tokens.surfaceTintHover} ${tokens.ink} shadow-[0_2px_10px_rgba(0,0,0,0.05)] ${tokens.hoverShadow} active:scale-[0.98] cursor-pointer transition-all col-span-1 flex items-center justify-between gap-3 group`,
    scheduleContainer: `p-4 sm:p-5 rounded-2xl border-2 ${tokens.border} bg-white/95 ${tokens.ink} shadow-[0_2px_10px_rgba(0,0,0,0.05)] space-y-3`,
    scheduleHeader: `text-xs font-black uppercase tracking-wider ${tokens.subInk}`,
    scheduleLink: `text-xs font-bold ${tokens.subInk} hover:underline flex items-center gap-1 cursor-pointer transition-colors`,
    firstStep: `w-full p-3 rounded-xl ${tokens.accentBg} ${tokens.accentHover} border-2 ${tokens.border} flex items-center justify-between gap-3 text-left transition-all active:scale-[0.99] cursor-pointer`,
    thenStep: `w-full p-3 rounded-xl bg-white ${tokens.surfaceTintHover} border-2 ${tokens.softBorder} flex items-center justify-between gap-3 text-left transition-all active:scale-[0.99] cursor-pointer`,
    stepIconBox: `w-7 h-7 rounded-lg bg-white border ${tokens.border} p-0.5 shadow-2xs flex items-center justify-center overflow-hidden`,
    stepCheckActive: tokens.stepActive,
    stepCheckInactive: tokens.stepInactive,
    mascotBanner: `p-4 sm:p-5 rounded-[28px] border-2 ${tokens.border} bg-white/95 ${tokens.surfaceTintHover} ${tokens.ink} shadow-[0_2px_10px_rgba(0,0,0,0.05)] flex items-center justify-between gap-3 transition-all`,
    mascotBadge: `w-12 h-12 min-w-[48px] min-h-[48px] rounded-2xl ${tokens.accentBg} ${tokens.ink} border-2 ${tokens.border} flex items-center justify-center shadow-[inset_0_1px_2px_rgba(0,0,0,0.04)] shrink-0 text-2xl select-none`,
    mascotButton: `p-2.5 min-w-[48px] min-h-[48px] rounded-2xl ${tokens.accentBg} ${tokens.accentHover} ${tokens.ink} transition-all cursor-pointer shadow-[0_2px_4px_rgba(0,0,0,0.04)] border-2 ${tokens.border} shrink-0 active:scale-95 flex items-center justify-center focus-visible:ring-4 ${tokens.focusRing} focus-visible:outline-none`,
    headerBar: `bg-white/95 border-2 ${tokens.border} rounded-2xl p-3 sm:p-4 shadow-[0_2px_10px_rgba(0,0,0,0.04)] flex flex-col sm:flex-row items-center justify-between gap-3`,
    headerButton: `p-2.5 min-w-[44px] min-h-[44px] rounded-xl ${tokens.accentBg} ${tokens.accentHover} ${tokens.ink} border ${tokens.border} shadow-xs active:scale-95 transition-all cursor-pointer flex items-center justify-center shrink-0 focus-visible:ring-4 ${tokens.focusRing} focus-visible:outline-none`,
    headerText: `text-base sm:text-lg font-black ${tokens.ink} leading-tight`,
    headerSubtext: `text-xs ${tokens.subInk} font-semibold`,
    dashedButton: `w-full py-3 px-4 rounded-2xl bg-white/95 ${tokens.surfaceTintHover} ${tokens.subInk} border-2 border-dashed ${tokens.border} font-bold text-xs flex items-center justify-center gap-2 cursor-pointer transition-all active:scale-[0.98] shadow-2xs`,
    dashedIcon: `w-3.5 h-3.5 ${tokens.subInk}`,
    adventureTag: `text-[10px] font-bold uppercase tracking-wider ${tokens.subInk} ${tokens.accentBg} border ${tokens.softBorder} px-2 py-0.5 rounded-md inline-block mb-1`,
    quickAacTalk: `py-3 px-3 rounded-[24px] ${tokens.talkBg} ${talkTextClass} font-black text-sm flex items-center justify-center gap-2 shadow-[0_4px_12px_${tokens.aacShadow}] active:scale-95 cursor-pointer transition-all border-2`,
    quickAacCalm: `py-3 px-3 rounded-[24px] ${tokens.accentBg} ${tokens.accentHover} ${tokens.ink} font-black text-sm flex items-center justify-center gap-2 shadow-[0_4px_12px_${tokens.aacShadow}] active:scale-95 cursor-pointer transition-all border-2 ${tokens.border}`,
    quickAacHelp: `py-3 px-3 rounded-[24px] ${tokens.accentBg} ${tokens.accentHover} ${tokens.ink} font-black text-sm flex items-center justify-center gap-2 shadow-[0_4px_12px_${tokens.aacShadow}] active:scale-95 cursor-pointer transition-all border-2 ${tokens.border}`,
    feedbackStrip: `flex items-center justify-between p-3 rounded-2xl bg-white/95 border ${tokens.border} text-xs ${tokens.subInk} font-bold transition-all`,
  };
}

/**
 * Returns dynamic theme widget styles based on the active theme.
 * Defaults to the signature sunny yellow / amber Bee theme ('theme-classic').
 */
export function getThemeWidgetStyles(theme?: AppTheme | null): ThemeWidgetStyles {
  const themeId = theme?.id || 'theme-classic';
  const category = theme?.category || 'classic';

  // HIGH CONTRAST CVI (Black background + Luminous Gold ink)
  if (isCviGoldTheme(theme)) {
    return {
      card: 'w-full text-left p-4 sm:p-4.5 rounded-2xl border-2 border-[#FFD600] bg-black hover:bg-neutral-950 text-[#FFD600] shadow-none active:scale-[0.98] cursor-pointer transition-all col-span-1 flex items-center justify-between gap-3 group',
      scheduleContainer: 'p-4 sm:p-5 rounded-2xl border-2 border-[#FFD600] bg-black text-[#FFD600] space-y-3',
      scheduleHeader: 'text-xs font-black uppercase tracking-wider text-[#FFD600]',
      scheduleLink: 'text-xs font-bold text-[#FFD600] hover:underline flex items-center gap-1 cursor-pointer',
      firstStep: 'w-full p-3 rounded-xl bg-neutral-950 hover:bg-neutral-900 border-2 border-[#FFD600] text-[#FFD600] flex items-center justify-between gap-3 text-left transition-all active:scale-[0.99] cursor-pointer',
      thenStep: 'w-full p-3 rounded-xl bg-black hover:bg-neutral-950 border-2 border-[#FFD600]/80 text-[#FFD600] flex items-center justify-between gap-3 text-left transition-all active:scale-[0.99] cursor-pointer',
      stepIconBox: 'w-7 h-7 rounded-lg bg-black border border-[#FFD600] p-0.5 flex items-center justify-center overflow-hidden',
      stepCheckActive: 'bg-[#FFD600] text-black border-[#FFD600] font-black',
      stepCheckInactive: 'bg-black text-[#FFD600] border-[#FFD600]',
      mascotBanner: 'p-4 sm:p-5 rounded-[28px] border-2 border-[#FFD600] bg-black text-[#FFD600] flex items-center justify-between gap-3 transition-all',
      mascotBadge: 'w-12 h-12 min-w-[48px] min-h-[48px] rounded-2xl bg-neutral-950 text-[#FFD600] border-2 border-[#FFD600] flex items-center justify-center shrink-0 text-2xl select-none',
      mascotButton: 'p-2.5 min-w-[48px] min-h-[48px] rounded-2xl bg-[#FFD600] hover:bg-yellow-300 text-black font-black transition-all cursor-pointer border-2 border-[#FFD600] shrink-0 active:scale-95 flex items-center justify-center focus-visible:ring-4 focus-visible:ring-[#FFD600] focus-visible:outline-none',
      headerBar: 'bg-black border-2 border-[#FFD600] rounded-2xl p-3 sm:p-4 text-[#FFD600] flex flex-col sm:flex-row items-center justify-between gap-3',
      headerButton: 'p-2.5 min-w-[44px] min-h-[44px] rounded-xl bg-neutral-950 hover:bg-neutral-900 text-[#FFD600] border-2 border-[#FFD600] active:scale-95 transition-all cursor-pointer flex items-center justify-center shrink-0 focus-visible:ring-4 focus-visible:ring-[#FFD600] focus-visible:outline-none',
      headerText: 'text-base sm:text-lg font-black text-[#FFD600] leading-tight',
      headerSubtext: 'text-xs text-[#FFE55C] font-semibold',
      dashedButton: 'w-full py-3 px-4 rounded-2xl bg-black hover:bg-neutral-950 text-[#FFD600] border-2 border-dashed border-[#FFD600] font-bold text-xs flex items-center justify-center gap-2 cursor-pointer transition-all active:scale-[0.98]',
      dashedIcon: 'w-3.5 h-3.5 text-[#FFD600]',
      adventureTag: 'text-[10px] font-bold uppercase tracking-wider text-black bg-[#FFD600] border border-[#FFD600] px-2 py-0.5 rounded-md inline-block mb-1',
      quickAacTalk: 'py-3 px-3 rounded-[24px] bg-[#FFD600] hover:bg-yellow-300 text-black font-black text-sm flex items-center justify-center gap-2 active:scale-95 cursor-pointer transition-all border-2 border-[#FFD600]',
      quickAacCalm: 'py-3 px-3 rounded-[24px] bg-black hover:bg-neutral-900 text-[#FFD600] font-black text-sm flex items-center justify-center gap-2 active:scale-95 cursor-pointer transition-all border-2 border-[#FFD600]',
      quickAacHelp: 'py-3 px-3 rounded-[24px] bg-black hover:bg-neutral-900 text-[#FFD600] font-black text-sm flex items-center justify-center gap-2 active:scale-95 cursor-pointer transition-all border-2 border-[#FFD600]',
      feedbackStrip: 'flex items-center justify-between p-3 rounded-2xl bg-black border-2 border-[#FFD600] text-xs text-[#FFD600] font-bold transition-all',
    };
  }

  // DARK / SENSORY NIGHT THEMES (Midnight Night, Cosmic Indigo, etc.)
  if (isDarkAppTheme(theme)) {
    return {
      card: 'w-full text-left p-4 sm:p-4.5 rounded-2xl border-2 border-slate-700 bg-slate-900/95 hover:bg-slate-800/95 text-slate-100 shadow-[0_4px_16px_rgba(0,0,0,0.35)] active:scale-[0.98] cursor-pointer transition-all col-span-1 flex items-center justify-between gap-3 group',
      scheduleContainer: 'p-4 sm:p-5 rounded-2xl border-2 border-slate-700 bg-slate-900/95 text-slate-100 shadow-[0_4px_16px_rgba(0,0,0,0.35)] space-y-3',
      scheduleHeader: 'text-xs font-black uppercase tracking-wider text-sky-300',
      scheduleLink: 'text-xs font-bold text-sky-300 hover:text-sky-200 flex items-center gap-1 cursor-pointer transition-colors',
      firstStep: 'w-full p-3 rounded-xl bg-slate-800/95 hover:bg-slate-800 border-2 border-sky-500/60 text-slate-100 flex items-center justify-between gap-3 text-left transition-all active:scale-[0.99] cursor-pointer',
      thenStep: 'w-full p-3 rounded-xl bg-slate-900 hover:bg-slate-800 border-2 border-slate-700 text-slate-100 flex items-center justify-between gap-3 text-left transition-all active:scale-[0.99] cursor-pointer',
      stepIconBox: 'w-7 h-7 rounded-lg bg-slate-800 border border-slate-600 p-0.5 shadow-2xs flex items-center justify-center overflow-hidden',
      stepCheckActive: 'bg-sky-500 text-slate-950 border-sky-400 font-black',
      stepCheckInactive: 'bg-slate-900 text-slate-400 border-slate-600',
      mascotBanner: 'p-4 sm:p-5 rounded-[28px] border-2 border-slate-700 bg-slate-900/95 hover:bg-slate-800/95 text-slate-100 shadow-[0_4px_16px_rgba(0,0,0,0.35)] flex items-center justify-between gap-3 transition-all',
      mascotBadge: 'w-12 h-12 min-w-[48px] min-h-[48px] rounded-2xl bg-slate-800 text-sky-200 border-2 border-slate-600 flex items-center justify-center shrink-0 text-2xl select-none',
      mascotButton: 'p-2.5 min-w-[48px] min-h-[48px] rounded-2xl bg-slate-800 hover:bg-slate-700 text-sky-200 transition-all cursor-pointer border-2 border-slate-600 shrink-0 active:scale-95 flex items-center justify-center focus-visible:ring-4 focus-visible:ring-sky-400/70 focus-visible:outline-none',
      headerBar: 'bg-slate-900/95 border-2 border-slate-700 rounded-2xl p-3 sm:p-4 text-slate-100 shadow-[0_4px_16px_rgba(0,0,0,0.35)] flex flex-col sm:flex-row items-center justify-between gap-3',
      headerButton: 'p-2.5 min-w-[44px] min-h-[44px] rounded-xl bg-slate-800 hover:bg-slate-700 text-sky-200 border border-slate-600 shadow-xs active:scale-95 transition-all cursor-pointer flex items-center justify-center shrink-0 focus-visible:ring-4 focus-visible:ring-sky-400/70 focus-visible:outline-none',
      headerText: 'text-base sm:text-lg font-black text-slate-100 leading-tight',
      headerSubtext: 'text-xs text-slate-300 font-semibold',
      dashedButton: 'w-full py-3 px-4 rounded-2xl bg-slate-900/95 hover:bg-slate-800 text-slate-200 border-2 border-dashed border-slate-600 font-bold text-xs flex items-center justify-center gap-2 cursor-pointer transition-all active:scale-[0.98]',
      dashedIcon: 'w-3.5 h-3.5 text-sky-300',
      adventureTag: 'text-[10px] font-bold uppercase tracking-wider text-sky-200 bg-sky-950 border border-sky-700 px-2 py-0.5 rounded-md inline-block mb-1',
      quickAacTalk: 'py-3 px-3 rounded-[24px] bg-sky-500 hover:bg-sky-400 text-slate-950 font-black text-sm flex items-center justify-center gap-2 shadow-[0_4px_12px_rgba(56,189,248,0.28)] active:scale-95 cursor-pointer transition-all border-2 border-sky-300',
      quickAacCalm: 'py-3 px-3 rounded-[24px] bg-slate-800 hover:bg-slate-700 text-sky-200 font-black text-sm flex items-center justify-center gap-2 shadow-sm active:scale-95 cursor-pointer transition-all border-2 border-slate-600',
      quickAacHelp: 'py-3 px-3 rounded-[24px] bg-slate-800 hover:bg-slate-700 text-amber-300 font-black text-sm flex items-center justify-center gap-2 shadow-sm active:scale-95 cursor-pointer transition-all border-2 border-slate-600',
      feedbackStrip: 'flex items-center justify-between p-3 rounded-2xl bg-slate-900/95 border border-slate-700 text-xs text-slate-200 font-bold transition-all',
    };
  }

  if (themeId === 'theme-turtle' || category === 'turtle') {
    return buildLightThemeWidgetStyles(LIGHT_THEME_TOKENS.turtle);
  }
  if (themeId === 'theme-dino' || category === 'dinosaur') {
    return buildLightThemeWidgetStyles(LIGHT_THEME_TOKENS.dinosaur);
  }
  if (themeId === 'theme-frog' || category === 'frog') {
    return buildLightThemeWidgetStyles(LIGHT_THEME_TOKENS.frog);
  }
  if (themeId === 'theme-trains' || category === 'train') {
    return buildLightThemeWidgetStyles(LIGHT_THEME_TOKENS.train);
  }
  if (themeId === 'theme-space' || category === 'space') {
    return buildLightThemeWidgetStyles(LIGHT_THEME_TOKENS.space);
  }
  if (themeId === 'theme-ocean' || category === 'ocean') {
    return buildLightThemeWidgetStyles(LIGHT_THEME_TOKENS.ocean);
  }
  if (themeId === 'theme-racing' || category === 'racing') {
    return buildLightThemeWidgetStyles(LIGHT_THEME_TOKENS.racing);
  }
  if (
    themeId === 'theme-fantasy' ||
    themeId?.includes('fantasy') ||
    themeId?.includes('fairytale') ||
    themeId?.includes('magic') ||
    category === 'fantasy'
  ) {
    return buildLightThemeWidgetStyles(LIGHT_THEME_TOKENS.fantasy);
  }

  return buildLightThemeWidgetStyles(LIGHT_THEME_TOKENS.classic);
}

export interface ThemeCustomizerHeaderStyles {
  modalBorder: string;
  topBarGradient: string;
  topBarBorder: string;
  topBarText: string;
  topBarSubtext: string;
  bannerGradient: string;
  bannerBorder: string;
  bannerText: string;
  bannerSubtext: string;
  tabContainerBg: string;
  activeTabStyle: string;
  inactiveTabStyle: string;
  equippedCardBorder: string;
  equippedBadgeBg: string;
}

export function getThemeCustomizerHeaderStyles(theme?: AppTheme | null): ThemeCustomizerHeaderStyles {
  const themeId = theme?.id || 'theme-classic';
  const category = theme?.category || 'classic';

  if (isCviGoldTheme(theme)) {
    return {
      modalBorder: 'border-[#FFD600]',
      topBarGradient: 'bg-black text-[#FFD600]',
      topBarBorder: 'border-[#FFD600]',
      topBarText: 'text-[#FFD600]',
      topBarSubtext: 'text-[#FFE55C]',
      bannerGradient: 'bg-black text-[#FFD600]',
      bannerBorder: 'border-[#FFD600]',
      bannerText: 'text-[#FFD600]',
      bannerSubtext: 'text-[#FFE55C]',
      tabContainerBg: 'bg-neutral-900 border border-[#FFD600]/60',
      activeTabStyle: 'bg-[#FFD600] text-black shadow-sm',
      inactiveTabStyle: 'text-[#FFD600] hover:bg-neutral-800',
      equippedCardBorder: 'border-[#FFD600]',
      equippedBadgeBg: 'bg-neutral-950 border-[#FFD600]',
    };
  }

  if (isDarkAppTheme(theme)) {
    return {
      modalBorder: 'border-slate-700',
      topBarGradient: 'bg-gradient-to-r from-slate-900 via-indigo-950 to-slate-900 text-slate-100',
      topBarBorder: 'border-slate-700',
      topBarText: 'text-slate-100',
      topBarSubtext: 'text-sky-200',
      bannerGradient: 'bg-gradient-to-r from-slate-900 via-indigo-950 to-slate-900 text-slate-100',
      bannerBorder: 'border-slate-700',
      bannerText: 'text-slate-100',
      bannerSubtext: 'text-sky-200',
      tabContainerBg: 'bg-slate-950/60',
      activeTabStyle: 'bg-sky-400 text-slate-950 shadow-sm',
      inactiveTabStyle: 'text-sky-200 hover:bg-white/10',
      equippedCardBorder: 'border-sky-500/60',
      equippedBadgeBg: 'bg-slate-800 border-slate-700',
    };
  }

  // 1. TURTLE SANCTUARY (Emerald / Teal)
  if (themeId === 'theme-turtle' || category === 'turtle') {
    return {
      modalBorder: 'border-emerald-300',
      topBarGradient: 'bg-gradient-to-r from-emerald-600 via-teal-600 to-emerald-500 text-white',
      topBarBorder: 'border-emerald-400',
      topBarText: 'text-white',
      topBarSubtext: 'text-emerald-100',
      bannerGradient: 'bg-gradient-to-r from-emerald-600 via-teal-600 to-emerald-500 text-white',
      bannerBorder: 'border-emerald-400',
      bannerText: 'text-white',
      bannerSubtext: 'text-emerald-100',
      tabContainerBg: 'bg-emerald-950/25',
      activeTabStyle: 'bg-white text-emerald-950 shadow-sm',
      inactiveTabStyle: 'text-emerald-100 hover:bg-white/15',
      equippedCardBorder: 'border-emerald-300',
      equippedBadgeBg: 'bg-emerald-100/70 border-emerald-300',
    };
  }

  // 2. DINOSAUR KINGDOM (Warm Terracotta / Orangy Dirt)
  if (themeId === 'theme-dino' || category === 'dinosaur') {
    return {
      modalBorder: 'border-amber-400',
      topBarGradient: 'bg-gradient-to-r from-amber-700 via-orange-700 to-amber-600 text-white',
      topBarBorder: 'border-amber-500',
      topBarText: 'text-white',
      topBarSubtext: 'text-amber-100',
      bannerGradient: 'bg-gradient-to-r from-amber-700 via-orange-700 to-amber-600 text-white',
      bannerBorder: 'border-amber-500',
      bannerText: 'text-white',
      bannerSubtext: 'text-amber-100',
      tabContainerBg: 'bg-amber-950/25',
      activeTabStyle: 'bg-white text-amber-950 shadow-sm',
      inactiveTabStyle: 'text-amber-100 hover:bg-white/15',
      equippedCardBorder: 'border-amber-400',
      equippedBadgeBg: 'bg-amber-100/70 border-amber-300',
    };
  }

  // 3. FROG POND (Fresh Lime / Lily Pad Green)
  if (themeId === 'theme-frog' || category === 'frog') {
    return {
      modalBorder: 'border-lime-400',
      topBarGradient: 'bg-gradient-to-r from-lime-600 via-emerald-600 to-lime-500 text-white',
      topBarBorder: 'border-lime-500',
      topBarText: 'text-white',
      topBarSubtext: 'text-lime-100',
      bannerGradient: 'bg-gradient-to-r from-lime-600 via-emerald-600 to-lime-500 text-white',
      bannerBorder: 'border-lime-500',
      bannerText: 'text-white',
      bannerSubtext: 'text-lime-100',
      tabContainerBg: 'bg-lime-950/25',
      activeTabStyle: 'bg-white text-lime-950 shadow-sm',
      inactiveTabStyle: 'text-lime-100 hover:bg-white/15',
      equippedCardBorder: 'border-lime-300',
      equippedBadgeBg: 'bg-lime-100/70 border-lime-300',
    };
  }

  // 4. STEAM EXPRESS (Classic Navy Blue / Railroad Conductor)
  if (themeId === 'theme-trains' || category === 'train') {
    return {
      modalBorder: 'border-blue-400',
      topBarGradient: 'bg-gradient-to-r from-blue-900 via-slate-900 to-blue-950 text-white',
      topBarBorder: 'border-blue-800',
      topBarText: 'text-white',
      topBarSubtext: 'text-blue-200',
      bannerGradient: 'bg-gradient-to-r from-blue-900 via-slate-900 to-blue-950 text-white',
      bannerBorder: 'border-blue-700',
      bannerText: 'text-white',
      bannerSubtext: 'text-blue-200',
      tabContainerBg: 'bg-blue-950/40',
      activeTabStyle: 'bg-white text-blue-950 shadow-sm',
      inactiveTabStyle: 'text-blue-200 hover:bg-white/15',
      equippedCardBorder: 'border-blue-300',
      equippedBadgeBg: 'bg-blue-100/70 border-blue-300',
    };
  }

  // 3. COSMIC SPACE (Deep Indigo / Violet)
  if (themeId === 'theme-space' || category === 'space') {
    return {
      modalBorder: 'border-indigo-400',
      topBarGradient: 'bg-gradient-to-r from-indigo-900 via-purple-900 to-slate-900 text-white',
      topBarBorder: 'border-indigo-700',
      topBarText: 'text-white',
      topBarSubtext: 'text-indigo-200',
      bannerGradient: 'bg-gradient-to-r from-indigo-900 via-purple-900 to-slate-900 text-white',
      bannerBorder: 'border-indigo-600',
      bannerText: 'text-white',
      bannerSubtext: 'text-indigo-200',
      tabContainerBg: 'bg-slate-950/40',
      activeTabStyle: 'bg-white text-indigo-950 shadow-sm',
      inactiveTabStyle: 'text-indigo-200 hover:bg-white/15',
      equippedCardBorder: 'border-indigo-300',
      equippedBadgeBg: 'bg-indigo-100/70 border-indigo-300',
    };
  }

  // 4. OCEAN LAGOON (Cyan / Teal)
  if (themeId === 'theme-ocean' || category === 'ocean') {
    return {
      modalBorder: 'border-cyan-300',
      topBarGradient: 'bg-gradient-to-r from-cyan-600 via-teal-600 to-blue-600 text-white',
      topBarBorder: 'border-cyan-400',
      topBarText: 'text-white',
      topBarSubtext: 'text-cyan-100',
      bannerGradient: 'bg-gradient-to-r from-cyan-600 via-teal-600 to-blue-600 text-white',
      bannerBorder: 'border-cyan-400',
      bannerText: 'text-white',
      bannerSubtext: 'text-cyan-100',
      tabContainerBg: 'bg-cyan-950/25',
      activeTabStyle: 'bg-white text-cyan-950 shadow-sm',
      inactiveTabStyle: 'text-cyan-100 hover:bg-white/15',
      equippedCardBorder: 'border-cyan-300',
      equippedBadgeBg: 'bg-cyan-100/70 border-cyan-300',
    };
  }

  // 7. SPEEDWAY RACING (Asphalt Black / Carbon)
  if (
    themeId === 'theme-racing' ||
    themeId?.includes('racing') ||
    themeId?.includes('speed') ||
    category === 'racing'
  ) {
    return {
      modalBorder: 'border-zinc-700',
      topBarGradient: 'bg-gradient-to-r from-zinc-900 via-neutral-900 to-black text-white',
      topBarBorder: 'border-zinc-800',
      topBarText: 'text-white',
      topBarSubtext: 'text-zinc-300',
      bannerGradient: 'bg-gradient-to-r from-zinc-900 via-neutral-900 to-black text-white',
      bannerBorder: 'border-zinc-700',
      bannerText: 'text-white',
      bannerSubtext: 'text-zinc-300',
      tabContainerBg: 'bg-white/10',
      activeTabStyle: 'bg-white text-zinc-950 shadow-sm',
      inactiveTabStyle: 'text-zinc-300 hover:bg-white/15',
      equippedCardBorder: 'border-zinc-700',
      equippedBadgeBg: 'bg-zinc-800 text-white border-zinc-600',
    };
  }

  // 8. MAGIC FAIRYTALE (Pastel Rose / Enchanted Lavender Pink)
  if (
    themeId === 'theme-fantasy' ||
    themeId?.includes('fantasy') ||
    themeId?.includes('fairytale') ||
    themeId?.includes('magic') ||
    category === 'fantasy'
  ) {
    return {
      modalBorder: 'border-pink-300',
      topBarGradient: 'bg-gradient-to-r from-pink-600 via-rose-500 to-purple-600 text-white',
      topBarBorder: 'border-pink-400',
      topBarText: 'text-white',
      topBarSubtext: 'text-pink-100',
      bannerGradient: 'bg-gradient-to-r from-pink-600 via-rose-500 to-purple-600 text-white',
      bannerBorder: 'border-pink-400',
      bannerText: 'text-white',
      bannerSubtext: 'text-pink-100',
      tabContainerBg: 'bg-pink-950/25',
      activeTabStyle: 'bg-white text-pink-950 shadow-sm',
      inactiveTabStyle: 'text-pink-100 hover:bg-white/15',
      equippedCardBorder: 'border-pink-300',
      equippedBadgeBg: 'bg-pink-100/70 border-pink-300',
    };
  }

  // 9. CUSTOM USER THEMES (Using user's configured palette)
  if (theme?.isCustom && theme.palette) {
    return {
      modalBorder: theme.palette.primaryBorder || 'border-amber-300',
      topBarGradient: `${theme.palette.primaryBg} text-white`,
      topBarBorder: theme.palette.primaryBorder || 'border-amber-400',
      topBarText: 'text-white',
      topBarSubtext: 'text-white/80',
      bannerGradient: `${theme.palette.primaryBg} text-white`,
      bannerBorder: theme.palette.primaryBorder || 'border-amber-400',
      bannerText: 'text-white',
      bannerSubtext: 'text-white/80',
      tabContainerBg: 'bg-black/20',
      activeTabStyle: 'bg-white text-slate-900 shadow-sm',
      inactiveTabStyle: 'text-white/80 hover:bg-white/15',
      equippedCardBorder: theme.palette.primaryBorder || 'border-amber-300',
      equippedBadgeBg: theme.palette.primaryLight || 'bg-amber-100',
    };
  }

  // 10. DEFAULT BEE CLASSIC (Sunny Amber / Yellow)
  return {
    modalBorder: 'border-amber-200',
    topBarGradient: 'bg-gradient-to-r from-amber-400 via-yellow-400 to-amber-300 text-amber-950',
    topBarBorder: 'border-amber-300/80',
    topBarText: 'text-amber-950',
    topBarSubtext: 'text-amber-900/80',
    bannerGradient: 'bg-gradient-to-r from-amber-400 via-yellow-400 to-amber-500 text-amber-950',
    bannerBorder: 'border-amber-300',
    bannerText: 'text-amber-950',
    bannerSubtext: 'text-amber-950/80',
    tabContainerBg: 'bg-amber-950/15',
    activeTabStyle: 'bg-white text-amber-950 shadow-sm',
    inactiveTabStyle: 'text-amber-950/80 hover:bg-white/20',
    equippedCardBorder: 'border-amber-200/90',
    equippedBadgeBg: 'bg-amber-100/70 border-amber-200',
  };
}

export interface ThemeFloatingNavStyles {
  // Capsule dock border
  dockBorder: string;
  // Capsule dock elevated ambient glow shadow
  dockShadow: string;
  // Capsule dock subtle background
  dockBg: string;
  // Active nav item pill background
  activePillBg: string;
  // Active nav item text & icon color
  activeTextColor: string;
  // Inactive button hover background
  hoverBg: string;
  // Mobile header island border
  headerBorder: string;
  // Mobile header island ambient shadow
  headerShadow: string;
  // Mobile header island button background & border
  headerButton: string;
  // Mobile header island button icon color
  headerIconColor: string;
  // Floating cards & tiles border
  cardBorder: string;
  // Badge / Pill tag background & text color
  badgeBg: string;
}

const hexToRgbTuple = (hex: string): [number, number, number] | null => {
  const clean = hex.replace('#', '').trim();
  if (clean.length === 3) {
    const r = parseInt(clean[0] + clean[0], 16);
    const g = parseInt(clean[1] + clean[1], 16);
    const b = parseInt(clean[2] + clean[2], 16);
    return [r, g, b];
  }
  if (clean.length === 6) {
    const r = parseInt(clean.substring(0, 2), 16);
    const g = parseInt(clean.substring(2, 4), 16);
    const b = parseInt(clean.substring(4, 6), 16);
    return [r, g, b];
  }
  return null;
};

export function getThemeFloatingNavStyles(theme?: AppTheme | null): ThemeFloatingNavStyles {
  const themeId = theme?.id || 'theme-classic';
  const category = theme?.category || 'classic';

  // CVI GOLD HIGH CONTRAST
  if (isCviGoldTheme(theme)) {
    return {
      dockBorder: 'border-[#FFD600]',
      dockShadow: '0 8px 24px rgba(0, 0, 0, 0.75)',
      dockBg: 'bg-black/95',
      activePillBg: 'bg-[#FFD600]/20',
      activeTextColor: 'text-[#FFD600]',
      hoverBg: 'hover:bg-neutral-900',
      headerBorder: 'border-[#FFD600]',
      headerShadow: '0 4px 16px rgba(0, 0, 0, 0.65)',
      headerButton: 'bg-black border-[#FFD600] text-[#FFD600]',
      headerIconColor: 'text-[#FFD600]',
      cardBorder: 'border-[#FFD600]',
      badgeBg: 'bg-[#FFD600] text-black',
    };
  }

  // MIDNIGHT NIGHT / COSMIC DARK
  if (isDarkAppTheme(theme)) {
    return {
      dockBorder: 'border-slate-700',
      dockShadow: '0 14px 35px -4px rgba(15, 23, 42, 0.65)',
      dockBg: 'bg-slate-900/95',
      activePillBg: 'bg-sky-950/90 shadow-2xs',
      activeTextColor: 'text-sky-300',
      hoverBg: 'hover:bg-slate-800',
      headerBorder: 'border-slate-700',
      headerShadow: '0 8px 24px -4px rgba(15, 23, 42, 0.45)',
      headerButton: 'bg-slate-800 border-slate-700 text-slate-100',
      headerIconColor: 'text-sky-300',
      cardBorder: 'border-sky-500/60',
      badgeBg: 'bg-slate-800 text-sky-300',
    };
  }

  // 1. WISE TURTLE SANCTUARY (Emerald / Teal)
  if (themeId === 'theme-turtle' || category === 'turtle') {
    return {
      dockBorder: 'border-emerald-300/80 dark:border-emerald-800/60',
      dockShadow: '0 14px 35px -4px rgba(5, 150, 105, 0.22), 0 4px 12px rgba(0, 0, 0, 0.05)',
      dockBg: 'bg-white/95 dark:bg-slate-900/95',
      activePillBg: 'bg-emerald-100/90 dark:bg-emerald-950/70 shadow-2xs',
      activeTextColor: 'text-emerald-700 dark:text-emerald-400',
      hoverBg: 'hover:bg-emerald-50/70 dark:hover:bg-emerald-950/40',
      headerBorder: 'border-emerald-300/80 dark:border-emerald-800/60',
      headerShadow: '0 8px 24px -4px rgba(5, 150, 105, 0.14)',
      headerButton: 'bg-emerald-50/90 dark:bg-slate-800 border-emerald-200 dark:border-emerald-800/60',
      headerIconColor: 'text-emerald-800 dark:text-emerald-300',
      cardBorder: 'border-emerald-200/90 dark:border-emerald-800/50',
      badgeBg: 'bg-emerald-100 dark:bg-emerald-950/80 text-emerald-800 dark:text-emerald-400',
    };
  }

  // 2. DINOSAUR KINGDOM (Terracotta & Warm Clay)
  if (themeId === 'theme-dino' || category === 'dinosaur') {
    return {
      dockBorder: 'border-amber-400/80 dark:border-amber-800/60',
      dockShadow: '0 14px 35px -4px rgba(194, 100, 51, 0.22), 0 4px 12px rgba(0, 0, 0, 0.05)',
      dockBg: 'bg-white/95 dark:bg-slate-900/95',
      activePillBg: 'bg-amber-100/90 dark:bg-amber-950/70 shadow-2xs',
      activeTextColor: 'text-amber-800 dark:text-amber-400',
      hoverBg: 'hover:bg-amber-50/70 dark:hover:bg-amber-950/40',
      headerBorder: 'border-amber-400/80 dark:border-amber-800/60',
      headerShadow: '0 8px 24px -4px rgba(194, 100, 51, 0.14)',
      headerButton: 'bg-amber-50/90 dark:bg-slate-800 border-amber-200 dark:border-amber-800/60',
      headerIconColor: 'text-amber-800 dark:text-amber-300',
      cardBorder: 'border-amber-200/90 dark:border-amber-800/50',
      badgeBg: 'bg-amber-100 dark:bg-amber-950/80 text-amber-800 dark:text-amber-400',
    };
  }

  // 3. RIBBIT POND / TREE FROG (Vibrant Lime & Lily Pad)
  if (themeId === 'theme-frog' || category === 'frog') {
    return {
      dockBorder: 'border-lime-300/80 dark:border-lime-800/60',
      dockShadow: '0 14px 35px -4px rgba(101, 163, 13, 0.22), 0 4px 12px rgba(0, 0, 0, 0.05)',
      dockBg: 'bg-white/95 dark:bg-slate-900/95',
      activePillBg: 'bg-lime-100/90 dark:bg-lime-950/70 shadow-2xs',
      activeTextColor: 'text-lime-700 dark:text-lime-400',
      hoverBg: 'hover:bg-lime-50/70 dark:hover:bg-lime-950/40',
      headerBorder: 'border-lime-300/80 dark:border-lime-800/60',
      headerShadow: '0 8px 24px -4px rgba(101, 163, 13, 0.14)',
      headerButton: 'bg-lime-50/90 dark:bg-slate-800 border-lime-200 dark:border-lime-800/60',
      headerIconColor: 'text-lime-800 dark:text-lime-300',
      cardBorder: 'border-lime-200/90 dark:border-lime-800/50',
      badgeBg: 'bg-lime-100 dark:bg-lime-950/80 text-lime-800 dark:text-lime-400',
    };
  }

  // 4. STEAM EXPRESS / TRAINS (Royal Navy & Locomotive Blue)
  if (themeId === 'theme-trains' || category === 'train') {
    return {
      dockBorder: 'border-blue-200/90 dark:border-blue-800/60',
      dockShadow: '0 14px 35px -4px rgba(30, 58, 138, 0.20), 0 4px 12px rgba(0, 0, 0, 0.05)',
      dockBg: 'bg-white/95 dark:bg-slate-900/95',
      activePillBg: 'bg-blue-100/90 dark:bg-blue-950/70 shadow-2xs',
      activeTextColor: 'text-blue-700 dark:text-blue-400',
      hoverBg: 'hover:bg-blue-50/70 dark:hover:bg-blue-950/40',
      headerBorder: 'border-blue-200/90 dark:border-blue-800/60',
      headerShadow: '0 8px 24px -4px rgba(30, 58, 138, 0.14)',
      headerButton: 'bg-blue-50/90 dark:bg-slate-800 border-blue-200 dark:border-blue-800/60',
      headerIconColor: 'text-blue-800 dark:text-blue-300',
      cardBorder: 'border-blue-200/90 dark:border-blue-800/50',
      badgeBg: 'bg-blue-100 dark:bg-blue-950/80 text-blue-800 dark:text-blue-400',
    };
  }

  // 5. COSMIC EXPLORER (Galactic Purple & Violet)
  if (themeId === 'theme-space' || category === 'space') {
    return {
      dockBorder: 'border-purple-300/80 dark:border-purple-800/60',
      dockShadow: '0 14px 35px -4px rgba(124, 58, 237, 0.22), 0 4px 12px rgba(0, 0, 0, 0.05)',
      dockBg: 'bg-white/95 dark:bg-slate-900/95',
      activePillBg: 'bg-purple-100/90 dark:bg-purple-950/70 shadow-2xs',
      activeTextColor: 'text-purple-700 dark:text-purple-400',
      hoverBg: 'hover:bg-purple-50/70 dark:hover:bg-purple-950/40',
      headerBorder: 'border-purple-300/80 dark:border-purple-800/60',
      headerShadow: '0 8px 24px -4px rgba(124, 58, 237, 0.14)',
      headerButton: 'bg-purple-50/90 dark:bg-slate-800 border-purple-200 dark:border-purple-800/60',
      headerIconColor: 'text-purple-800 dark:text-purple-300',
      cardBorder: 'border-purple-200/90 dark:border-purple-800/50',
      badgeBg: 'bg-purple-100 dark:bg-purple-950/80 text-purple-800 dark:text-purple-400',
    };
  }

  // 6. OCEAN SPLASH (Dolphin Cyan & Coral Azure)
  if (themeId === 'theme-ocean' || category === 'ocean') {
    return {
      dockBorder: 'border-cyan-300/80 dark:border-cyan-800/60',
      dockShadow: '0 14px 35px -4px rgba(8, 145, 178, 0.22), 0 4px 12px rgba(0, 0, 0, 0.05)',
      dockBg: 'bg-white/95 dark:bg-slate-900/95',
      activePillBg: 'bg-cyan-100/90 dark:bg-cyan-950/70 shadow-2xs',
      activeTextColor: 'text-cyan-700 dark:text-cyan-400',
      hoverBg: 'hover:bg-cyan-50/70 dark:hover:bg-cyan-950/40',
      headerBorder: 'border-cyan-300/80 dark:border-cyan-800/60',
      headerShadow: '0 8px 24px -4px rgba(8, 145, 178, 0.14)',
      headerButton: 'bg-cyan-50/90 dark:bg-slate-800 border-cyan-200 dark:border-cyan-800/60',
      headerIconColor: 'text-cyan-800 dark:text-cyan-300',
      cardBorder: 'border-cyan-200/90 dark:border-cyan-800/50',
      badgeBg: 'bg-cyan-100 dark:bg-cyan-950/80 text-cyan-800 dark:text-cyan-400',
    };
  }

  // 7. SPEEDWAY RACING (Bold Red & Carbon Zinc)
  if (themeId === 'theme-racing' || category === 'racing') {
    return {
      dockBorder: 'border-red-300/80 dark:border-red-900/60',
      dockShadow: '0 14px 35px -4px rgba(220, 38, 38, 0.18), 0 4px 12px rgba(0, 0, 0, 0.05)',
      dockBg: 'bg-white/95 dark:bg-slate-900/95',
      activePillBg: 'bg-red-100/90 dark:bg-red-950/70 shadow-2xs',
      activeTextColor: 'text-red-700 dark:text-red-400',
      hoverBg: 'hover:bg-red-50/70 dark:hover:bg-red-950/40',
      headerBorder: 'border-red-300/80 dark:border-red-900/60',
      headerShadow: '0 8px 24px -4px rgba(220, 38, 38, 0.14)',
      headerButton: 'bg-red-50/90 dark:bg-slate-800 border-red-200 dark:border-red-900/60',
      headerIconColor: 'text-red-800 dark:text-red-300',
      cardBorder: 'border-red-200/90 dark:border-red-900/50',
      badgeBg: 'bg-red-100 dark:bg-red-950/80 text-red-800 dark:text-red-400',
    };
  }

  // 8. FANTASY MAGIC (Enchanted Fairy Rose & Lavender)
  if (themeId === 'theme-fantasy' || category === 'fantasy') {
    return {
      dockBorder: 'border-pink-300/80 dark:border-pink-800/60',
      dockShadow: '0 14px 35px -4px rgba(219, 39, 119, 0.22), 0 4px 12px rgba(0, 0, 0, 0.05)',
      dockBg: 'bg-white/95 dark:bg-slate-900/95',
      activePillBg: 'bg-pink-100/90 dark:bg-pink-950/70 shadow-2xs',
      activeTextColor: 'text-pink-700 dark:text-pink-400',
      hoverBg: 'hover:bg-pink-50/70 dark:hover:bg-pink-950/40',
      headerBorder: 'border-pink-300/80 dark:border-pink-800/60',
      headerShadow: '0 8px 24px -4px rgba(219, 39, 119, 0.14)',
      headerButton: 'bg-pink-50/90 dark:bg-slate-800 border-pink-200 dark:border-pink-800/60',
      headerIconColor: 'text-pink-800 dark:text-pink-300',
      cardBorder: 'border-pink-200/90 dark:border-pink-800/50',
      badgeBg: 'bg-pink-100 dark:bg-pink-950/80 text-pink-800 dark:text-pink-400',
    };
  }

  // 9. CUSTOM USER THEMES
  if (theme?.isCustom && theme.palette) {
    const rgb = theme.palette.primary ? hexToRgbTuple(theme.palette.primary) : null;
    const shadowColor = rgb ? `rgba(${rgb[0]}, ${rgb[1]}, ${rgb[2]}, 0.22)` : 'rgba(180, 120, 40, 0.22)';
    const headerShadowColor = rgb ? `rgba(${rgb[0]}, ${rgb[1]}, ${rgb[2]}, 0.14)` : 'rgba(180, 120, 40, 0.12)';

    return {
      dockBorder: theme.palette.primaryBorder || 'border-amber-300/80',
      dockShadow: `0 14px 35px -4px ${shadowColor}, 0 4px 12px rgba(0, 0, 0, 0.05)`,
      dockBg: 'bg-white/95 dark:bg-slate-900/95',
      activePillBg: `${theme.palette.primaryLight || 'bg-amber-100/90'} shadow-2xs`,
      activeTextColor: theme.palette.textAccent || 'text-amber-800 dark:text-amber-400',
      hoverBg: 'hover:bg-slate-100/60 dark:hover:bg-slate-800/60',
      headerBorder: theme.palette.primaryBorder || 'border-amber-300/80',
      headerShadow: `0 8px 24px -4px ${headerShadowColor}`,
      headerButton: `${theme.palette.primaryLight || 'bg-amber-50'} border ${theme.palette.primaryBorder || 'border-amber-200'}`,
      headerIconColor: theme.palette.textAccent || 'text-amber-900',
      cardBorder: theme.palette.primaryBorder || 'border-amber-200/90',
      badgeBg: `${theme.palette.badgeBg || 'bg-amber-100'} ${theme.palette.textAccent || 'text-amber-800'}`,
    };
  }

  // 10. DEFAULT SIGNATURE HONEY AMBER (Bee Classic)
  return {
    dockBorder: 'border-[#EADFCB] dark:border-slate-800',
    dockShadow: '0 14px 35px -4px rgba(180, 120, 40, 0.22), 0 4px 12px rgba(0, 0, 0, 0.06)',
    dockBg: 'bg-white/95 dark:bg-slate-900/95',
    activePillBg: 'bg-amber-100/90 dark:bg-amber-950/60 shadow-2xs',
    activeTextColor: 'text-amber-800 dark:text-amber-400',
    hoverBg: 'hover:bg-amber-50/60 dark:hover:bg-slate-800/60',
    headerBorder: 'border-[#EADFCB] dark:border-slate-800',
    headerShadow: '0 8px 24px -4px rgba(180, 120, 40, 0.12)',
    headerButton: 'bg-[#FCF9F2] dark:bg-slate-800 border-[#E8DFC2] dark:border-slate-700',
    headerIconColor: 'text-stone-600 dark:text-stone-300',
    cardBorder: 'border-[#EADFCB] dark:border-slate-800',
    badgeBg: 'bg-amber-100 dark:bg-amber-950/80 text-amber-700 dark:text-amber-400',
  };
}
