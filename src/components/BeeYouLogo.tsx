import React from 'react';

export type MascotPose = 
  | 'cozy' 
  | 'waving' 
  | 'happy' 
  | 'gentle' 
  | 'listening' 
  | 'sleepy' 
  | 'celebrating'
  | 'flying'
  | 'thinking'
  | 'reading'
  | 'talking';

interface BeeMascotProps {
  size?: 'xs' | 'sm' | 'md' | 'lg' | 'xl' | '2xl' | number;
  pose?: MascotPose;
  className?: string;
  animate?: boolean;
}

/**
 * Cozy, friendly, modern Bee mascot for BeeYou.
 * Safe, gentle, supportive, and non-clinical.
 */
export const BeeMascot: React.FC<BeeMascotProps> = ({
  size = 'md',
  className = '',
  animate = false,
}) => {
  const getDimensions = (): number => {
    if (typeof size === 'number') return size;
    switch (size) {
      case 'xs': return 24;
      case 'sm': return 32;
      case 'md': return 44;
      case 'lg': return 64;
      case 'xl': return 96;
      case '2xl': return 128;
      default: return 44;
    }
  };

  const dim = getDimensions();

  return (
    <img
      src="/assets/stickers/bee_mascot.webp"
      alt="BeeYou Mascot"
      width={dim}
      height={dim}
      draggable={false}
      className={`select-none rounded-xl object-contain shrink-0 ${animate ? 'hover:scale-105 transition-transform duration-300' : ''} ${className}`}
    />
  );
};

interface BeeYouLogoProps {
  size?: 'sm' | 'md' | 'lg' | 'xl';
  showMascot?: boolean;
  mascotPose?: MascotPose;
  showTagline?: boolean;
  dark?: boolean;
  className?: string;
  onClick?: () => void;
}

/**
 * Official BeeYou Logo:
 * Renders the brand logo artwork (script "BeeYou" wordmark + flying bee) from /logo.png.
 * `showMascot` / `mascotPose` are kept for API compatibility — the bee is part of the artwork.
 */
export const BeeYouLogo: React.FC<BeeYouLogoProps> = ({
  size = 'md',
  showTagline = false,
  dark = false,
  className = '',
  onClick,
}) => {
  const heights: Record<NonNullable<BeeYouLogoProps['size']>, string> = {
    sm: 'h-8',
    md: 'h-11',
    lg: 'h-16',
    xl: 'h-24 sm:h-28',
  };
  const taglineSize = size === 'sm' ? 'text-[9px]' : size === 'md' ? 'text-[10px]' : 'text-xs sm:text-sm';

  if (onClick) {
    return (
      <button
        type="button"
        onClick={onClick}
        aria-label="BeeYou home logo"
        className={`inline-flex flex-col items-center select-none cursor-pointer hover:opacity-95 transition-opacity focus-visible:ring-4 focus-visible:ring-amber-500/70 focus-visible:outline-none rounded-2xl bg-transparent border-0 p-0 ${className}`}
      >
        <span className={dark ? 'bg-white/95 rounded-2xl px-2.5 py-1 shadow-sm' : ''}>
          <img
            src="/logo.png"
            alt="BeeYou"
            draggable={false}
            className={`${heights[size]} w-auto object-contain`}
          />
        </span>
        {showTagline && (
          <span className={`${taglineSize} font-medium tracking-wide text-slate-500 dark:text-slate-300 mt-1`}>
            You can be yourself here.
          </span>
        )}
      </button>
    );
  }

  return (
    <div
      className={`inline-flex flex-col items-center select-none ${className}`}
    >
      <span className={dark ? 'bg-white/95 rounded-2xl px-2.5 py-1 shadow-sm' : ''}>
        <img
          src="/logo.png"
          alt="BeeYou"
          draggable={false}
          className={`${heights[size]} w-auto object-contain`}
        />
      </span>
      {showTagline && (
        <span className={`${taglineSize} font-medium tracking-wide text-slate-500 dark:text-slate-300 mt-1`}>
          You can be yourself here.
        </span>
      )}
    </div>
  );
};
