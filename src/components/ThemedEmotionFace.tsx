/**
 * ThemedEmotionFace — Authentic Themed Mascot Feelings System
 *
 * Replaces generic/Unicode emojis with authentic, sensory-friendly
 * hand-drawn watercolor mascot stickers from `public/assets/stickers/`.
 *
 * Seamlessly adapts across all themes:
 * - Wise Turtle Sanctuary -> Shelly the Turtle feelings
 * - Dino Kingdom -> Rex the T-Rex feelings
 * - Ribbit Pond -> Hoppy the Frog feelings
 * - Steam Express -> Conductor Leo Locomotive feelings
 * - Cosmic Explorer -> Orion the Astro-Pup feelings
 * - Ocean Splash -> Baby Shark / Dolphin feelings
 * - Turbo Speedway -> Turbo Racer feelings
 * - Fairytale Kingdom -> Magic Dragon / Castle feelings
 * - Tactile Silicone & Oat Milk (Default) -> Classic round face feelings
 */

import React, { useState } from 'react';
import { AppTheme } from '../data/themesData';

export type EmotionId =
  | 'happy'
  | 'calm'
  | 'excited'
  | 'tired'
  | 'worried'
  | 'sad'
  | 'angry'
  | 'frustrated'
  | 'overwhelmed'
  | 'scared'
  | 'confused'
  | 'surprised';

export interface ThemedEmotionFaceProps {
  emotionId: EmotionId | string;
  theme?: AppTheme | null;
  hairStyle?: string;
  gender?: 'boy' | 'girl' | 'neutral';
  skinTone?: string;
  hairColor?: string;
  /** CSS size class e.g. "w-16 h-16" */
  className?: string;
}

/**
 * Returns the exact themed watercolor mascot sticker path for a given emotion and theme category or theme object.
 */
export function getThemedEmotionStickerSrc(emotionId: string, themeCategoryOrTheme?: string | AppTheme | null): string {
  const normId = (emotionId || 'happy').toLowerCase().trim();
  
  let category = '';
  if (typeof themeCategoryOrTheme === 'string') {
    category = themeCategoryOrTheme.toLowerCase();
  } else if (themeCategoryOrTheme && typeof themeCategoryOrTheme === 'object') {
    category = (themeCategoryOrTheme.category || themeCategoryOrTheme.id || '').toLowerCase();
  }

  let prefix = '';
  if (category.includes('turtle')) prefix = 'turtle';
  else if (category.includes('dino')) prefix = 'dino';
  else if (category.includes('frog')) prefix = 'frog';
  else if (category.includes('train')) prefix = 'train';
  else if (category.includes('space') || category.includes('cosmic')) prefix = 'space';
  else if (category.includes('ocean')) prefix = 'ocean';
  else if (category.includes('racing') || category.includes('speedway')) prefix = 'racing';
  else if (category.includes('fantasy') || category.includes('fairytale')) prefix = 'fairytale';

  // Default / classic oat milk fallback
  if (!prefix) {
    if (normId === 'calm' || normId === 'peaceful' || normId === 'relaxed') return '/assets/stickers/mood_calm.webp';
    if (normId === 'happy' || normId === 'joy' || normId === 'content' || normId === 'grateful' || normId === 'confident') return '/assets/stickers/mood_happy.webp';
    if (normId === 'excited' || normId === 'inspired' || normId === 'energized') return '/assets/stickers/mood_excited.webp';
    if (normId === 'worried' || normId === 'scared' || normId === 'anxious') return '/assets/stickers/mood_worried.webp';
    if (normId === 'frustrated' || normId === 'mad' || normId === 'angry') return '/assets/stickers/scale_level_4.webp';
    if (normId === 'overwhelmed') return '/assets/stickers/scale_level_5.webp';
    if (normId === 'tired' || normId === 'sleepy' || normId === 'exhausted') return '/assets/stickers/mood_tired.webp';
    if (normId === 'sad') return '/assets/stickers/mood_sad.webp';
    if (normId === 'surprised' || normId === 'unsure' || normId === 'confused') return '/assets/stickers/mood_unsure.webp';
    return '/assets/stickers/mood_happy.webp';
  }

  // Themed mascot stickers
  if (normId === 'calm' || normId === 'peaceful' || normId === 'relaxed') return `/assets/stickers/${prefix}_mood_calm.webp`;
  if (normId === 'happy' || normId === 'joy' || normId === 'content' || normId === 'grateful' || normId === 'confident') return `/assets/stickers/${prefix}_mood_happy.webp`;
  if (normId === 'excited' || normId === 'inspired' || normId === 'energized') return `/assets/stickers/${prefix}_mood_excited.webp`;
  if (normId === 'worried' || normId === 'scared' || normId === 'anxious') return `/assets/stickers/${prefix}_mood_worried.webp`;
  if (normId === 'frustrated' || normId === 'mad' || normId === 'angry') return `/assets/stickers/${prefix}_scale_level_4.webp`;
  if (normId === 'overwhelmed') return `/assets/stickers/${prefix}_scale_level_5.webp`;
  if (normId === 'tired' || normId === 'sleepy' || normId === 'exhausted') return `/assets/stickers/${prefix}_mood_sleepy.webp`;
  if (normId === 'sad') return `/assets/stickers/${prefix}_mood_sad.webp`;
  if (normId === 'surprised' || normId === 'unsure' || normId === 'confused') return `/assets/stickers/${prefix}_mood_unsure.webp`;
  return `/assets/stickers/${prefix}_mood_happy.webp`;
}

export const ThemedEmotionFace: React.FC<ThemedEmotionFaceProps> = ({
  emotionId,
  theme,
  className = 'w-16 h-16',
}) => {
  const stickerSrc = getThemedEmotionStickerSrc(emotionId, theme);
  const label = emotionId.charAt(0).toUpperCase() + emotionId.slice(1);
  const [hasError, setHasError] = useState(false);

  return (
    <span
      className={`${className} inline-flex items-center justify-center select-none shrink-0 drop-shadow-xs relative overflow-hidden`}
      aria-hidden="true"
    >
      {!hasError ? (
        <img
          key={`${theme?.id || 'classic'}-${emotionId}`}
          src={stickerSrc}
          alt={label}
          onError={() => setHasError(true)}
          className="w-full h-full object-contain transition-transform hover:scale-105 active:scale-95"
          loading="lazy"
        />
      ) : (
        <span className="w-full h-full rounded-full bg-amber-100 flex items-center justify-center text-amber-800 font-bold text-xs">
          {label.slice(0, 2)}
        </span>
      )}
    </span>
  );
};
