import React from 'react';

export type SoundPodThemeCategory = 
  | 'classic'
  | 'turtle'
  | 'dinosaur'
  | 'frog'
  | 'train'
  | 'space'
  | 'ocean'
  | 'racing'
  | 'fantasy'
  | 'nature'
  | 'custom'
  | string;

export interface ThemedSoundPodShapeProps {
  id: string;
  isPlaying: boolean;
  type: 'wood' | 'frequency' | 'blue';
  isNightMode: boolean;
  themeCategory?: SoundPodThemeCategory;
}

/**
 * Custom Soundboard Pod Shape dynamically adapted to the active BeeYou Theme.
 * All 9 shapes share standard 80x88 viewBox, 100% clean interior clearance for sound icons,
 * and strictly zero sparkles.
 */
export const ThemedSoundPodShape: React.FC<ThemedSoundPodShapeProps> = ({
  id,
  isPlaying,
  type,
  isNightMode,
  themeCategory = 'classic',
}) => {
  // Normalize theme category
  const cat = themeCategory?.toLowerCase() || 'classic';

  return (
    <svg
      viewBox="0 0 80 88"
      className="absolute inset-0 w-full h-full pointer-events-none transition-transform duration-300"
      fill="none"
    >
      <defs>
        {/* ── GRADIENTS FOR ACTIVE PLAYING STATE ── */}

        {/* 1. Classic Honey Bee Glow */}
        <linearGradient id={`grad-classic-${id}`} x1="0%" y1="0%" x2="0%" y2="100%">
          <stop offset="0%" stopColor="#FFFDF7" />
          <stop offset="35%" stopColor="#FEE685" />
          <stop offset="100%" stopColor="#F59E0B" />
        </linearGradient>

        {/* 2. Wise Turtle Sea Green Glow */}
        <linearGradient id={`grad-turtle-${id}`} x1="0%" y1="0%" x2="0%" y2="100%">
          <stop offset="0%" stopColor="#ECFDF5" />
          <stop offset="45%" stopColor="#A7F3D0" />
          <stop offset="100%" stopColor="#34D399" />
        </linearGradient>

        {/* 3. Ribbit Frog Pond Lime Glow */}
        <linearGradient id={`grad-frog-${id}`} x1="0%" y1="0%" x2="0%" y2="100%">
          <stop offset="0%" stopColor="#F7FEE7" />
          <stop offset="45%" stopColor="#D9F99D" />
          <stop offset="100%" stopColor="#84CC16" />
        </linearGradient>

        {/* 4. Dino Kingdom Prehistoric Amber Glow */}
        <linearGradient id={`grad-dino-${id}`} x1="0%" y1="0%" x2="0%" y2="100%">
          <stop offset="0%" stopColor="#FFFBEB" />
          <stop offset="45%" stopColor="#FDE68A" />
          <stop offset="100%" stopColor="#D97706" />
        </linearGradient>

        {/* 5. Cosmic Explorer Stardust Indigo Glow */}
        <linearGradient id={`grad-space-${id}`} x1="0%" y1="0%" x2="0%" y2="100%">
          <stop offset="0%" stopColor="#EEF2FF" />
          <stop offset="45%" stopColor="#C7D2FE" />
          <stop offset="100%" stopColor="#6366F1" />
        </linearGradient>

        {/* 6. Steam Express Railway Blue Glow */}
        <linearGradient id={`grad-train-${id}`} x1="0%" y1="0%" x2="0%" y2="100%">
          <stop offset="0%" stopColor="#EFF6FF" />
          <stop offset="45%" stopColor="#BFDBFE" />
          <stop offset="100%" stopColor="#3B82F6" />
        </linearGradient>

        {/* 7. Ocean Splash Cyan Glow */}
        <linearGradient id={`grad-ocean-${id}`} x1="0%" y1="0%" x2="0%" y2="100%">
          <stop offset="0%" stopColor="#ECFEFF" />
          <stop offset="45%" stopColor="#A5F3FC" />
          <stop offset="100%" stopColor="#06B6D4" />
        </linearGradient>

        {/* 8. Turbo Speedway Silver Glow */}
        <linearGradient id={`grad-racing-${id}`} x1="0%" y1="0%" x2="0%" y2="100%">
          <stop offset="0%" stopColor="#F4F4F5" />
          <stop offset="45%" stopColor="#E4E4E7" />
          <stop offset="100%" stopColor="#A1A1AA" />
        </linearGradient>

        {/* 9. Magic Fairytale Cloud Pink Glow */}
        <linearGradient id={`grad-fantasy-${id}`} x1="0%" y1="0%" x2="0%" y2="100%">
          <stop offset="0%" stopColor="#FDF2F8" />
          <stop offset="45%" stopColor="#FBCFE8" />
          <stop offset="100%" stopColor="#F472B6" />
        </linearGradient>

        {/* Special Frequencies (Electric Cyan) */}
        <linearGradient id={`grad-cyan-${id}`} x1="0%" y1="0%" x2="0%" y2="100%">
          <stop offset="0%" stopColor="#F0FDF4" />
          <stop offset="40%" stopColor="#38BDF8" />
          <stop offset="100%" stopColor="#0284C7" />
        </linearGradient>

        {/* Special Whispers / Sky Blue */}
        <linearGradient id={`grad-blue-${id}`} x1="0%" y1="0%" x2="0%" y2="100%">
          <stop offset="0%" stopColor="#F0F9FF" />
          <stop offset="45%" stopColor="#93C5FD" />
          <stop offset="100%" stopColor="#3B82F6" />
        </linearGradient>

        {/* Racing Clip Path for Checkered Finish Line at Base */}
        <clipPath id={`clip-racing-pod-${id}`}>
          <path d="M 14 12 L 66 12 Q 74 12 73 20 L 70 54 Q 67 70 40 82 Q 13 70 10 54 L 7 20 Q 6 12 14 12 Z" />
        </clipPath>
      </defs>

      {/* ── THEME-SPECIFIC SHAPE RENDERING ── */}
      {(() => {
        // Active Fill Selector
        const getActiveFill = (defaultGradId: string) => {
          if (type === 'frequency') return `url(#grad-cyan-${id})`;
          if (type === 'blue') return `url(#grad-blue-${id})`;
          return `url(#${defaultGradId})`;
        };

        // ══════════════════════════════════════════════════════════
        // 2. WISE TURTLE: Turtle Shell Carapace
        // ══════════════════════════════════════════════════════════
        if (cat === 'turtle') {
          const strokeCol = isPlaying ? '#059669' : isNightMode ? '#10B981' : '#059669';
          return (
            <g>
              <path
                d="M 35 9 Q 40 11 45 9 C 56 7, 65 13, 69 22 C 74 31, 76 41, 75 51 C 76 62, 70 72, 61 78 Q 50 84 45 83 Q 40 81 35 83 Q 30 84 19 78 C 10 72, 4 62, 5 51 C 4 41, 6 31, 11 22 C 15 13, 24 7, 35 9 Z"
                fill={isPlaying ? getActiveFill(`grad-turtle-${id}`) : isNightMode ? '#064E3B' : '#FAF5ED'}
                stroke={strokeCol}
                strokeWidth={isPlaying ? 2.5 : 2.0}
                strokeLinejoin="round"
                className="transition-colors duration-300"
              />
              {/* Subtle outer marginal rim band (strictly near border) */}
              <path
                d="M 36 15 Q 40 17 44 15 C 52 14, 59 19, 63 26 C 67 34, 69 42, 68 50 C 68 58, 63 66, 56 71 Q 48 76 44 75 Q 40 73 36 75 Q 32 76 24 71 C 17 66, 12 58, 12 50 C 11 42, 13 34, 17 26 C 21 19, 28 14, 36 15 Z"
                fill="none"
                stroke={strokeCol}
                strokeWidth={1.1}
                opacity={isPlaying ? 0.45 : 0.28}
              />
            </g>
          );
        }

        // ══════════════════════════════════════════════════════════
        // 3. RIBBIT FROG: Frog Head Silhouette with Eye Domes
        // ══════════════════════════════════════════════════════════
        if (cat === 'frog') {
          return (
            <path
              d="M 33 21 C 30 13, 21 9, 14 14 C 7 19, 8 29, 13 33 C 8 39, 5 48, 6 56 C 8 69, 21 79, 40 79 C 59 79, 72 69, 74 56 C 75 48, 72 39, 67 33 C 72 29, 73 19, 66 14 C 59 9, 50 13, 47 21 C 43 19, 37 19, 33 21 Z"
              fill={isPlaying ? getActiveFill(`grad-frog-${id}`) : isNightMode ? '#14532D' : '#FAF5ED'}
              stroke={isPlaying ? '#65A30D' : isNightMode ? '#84CC16' : '#65A30D'}
              strokeWidth={isPlaying ? 2.5 : 2.0}
              strokeLinejoin="round"
              className="transition-colors duration-300"
            />
          );
        }

        // ══════════════════════════════════════════════════════════
        // 4. DINO KINGDOM: Tactile Dino Egg with Edge Speckles
        // ══════════════════════════════════════════════════════════
        if (cat === 'dinosaur') {
          const eggStroke = isPlaying ? '#B45309' : isNightMode ? '#F59E0B' : '#B45309';
          return (
            <g>
              <path
                d="M 40 7 C 54 7, 70 26, 72 52 C 74 69, 59 82, 40 82 C 21 82, 6 69, 8 52 C 10 26, 26 7, 40 7 Z"
                fill={isPlaying ? getActiveFill(`grad-dino-${id}`) : isNightMode ? '#451A03' : '#FAF5ED'}
                stroke={eggStroke}
                strokeWidth={isPlaying ? 2.5 : 2.0}
                strokeLinejoin="round"
                className="transition-colors duration-300"
              />
              {/* Subtle perimeter speckles (away from center icon) */}
              <ellipse cx="26" cy="22" rx="2" ry="2.8" fill={eggStroke} opacity={0.22} transform="rotate(-15 26 22)" />
              <ellipse cx="55" cy="25" rx="2.2" ry="3.2" fill={eggStroke} opacity={0.22} transform="rotate(20 55 25)" />
            </g>
          );
        }

        // ══════════════════════════════════════════════════════════
        // 5. COSMIC EXPLORER: 5-Point Cosmic Star
        // ══════════════════════════════════════════════════════════
        if (cat === 'space') {
          return (
            <polygon
              points="40,7 50,29 74,33 56,49 61,73 40,61 19,73 24,49 6,33 30,29"
              fill={isPlaying ? getActiveFill(`grad-space-${id}`) : isNightMode ? '#1E1B4B' : '#FAF5ED'}
              stroke={isPlaying ? '#4F46E5' : isNightMode ? '#818CF8' : '#4F46E5'}
              strokeWidth={isPlaying ? 2.5 : 2.0}
              strokeLinejoin="round"
              className="transition-colors duration-300"
            />
          );
        }

        // ══════════════════════════════════════════════════════════
        // 6. STEAM EXPRESS: Conductor Train Ticket
        // ══════════════════════════════════════════════════════════
        if (cat === 'train') {
          const ticketStroke = isPlaying ? '#1E3A8A' : isNightMode ? '#60A5FA' : '#1E3A8A';
          return (
            <g>
              <path
                d="M 18 10 L 62 10 Q 72 10 72 20 L 72 34 A 10 10 0 0 0 72 54 L 72 68 Q 72 78 62 78 L 18 78 Q 8 78 8 68 L 8 54 A 10 10 0 0 0 8 34 L 8 20 Q 8 10 18 10 Z"
                fill={isPlaying ? getActiveFill(`grad-train-${id}`) : isNightMode ? '#172554' : '#FAF5ED'}
                stroke={ticketStroke}
                strokeWidth={isPlaying ? 2.5 : 2.0}
                strokeLinejoin="round"
                className="transition-colors duration-300"
              />
              {/* Vertical ticket perforation line on left */}
              <line
                x1="22"
                y1="14"
                x2="22"
                y2="74"
                stroke={ticketStroke}
                strokeWidth={1.2}
                strokeDasharray="2.5,2.5"
                opacity={0.35}
              />
            </g>
          );
        }

        // ══════════════════════════════════════════════════════════
        // 7. OCEAN SPLASH: Scallop Seashell
        // ══════════════════════════════════════════════════════════
        if (cat === 'ocean') {
          return (
            <path
              d="M 28 80 Q 40 84 52 80 L 57 73 Q 63 68 67 61 C 74 48, 76 34, 71 21 Q 68 14 62 12 Q 55 10 49 13 Q 40 10 31 13 Q 25 10 18 12 Q 12 14 9 21 C 4 34, 6 48, 13 61 Q 17 68 23 73 Z"
              fill={isPlaying ? getActiveFill(`grad-ocean-${id}`) : isNightMode ? '#083344' : '#FAF5ED'}
              stroke={isPlaying ? '#0891B2' : isNightMode ? '#22D3EE' : '#0891B2'}
              strokeWidth={isPlaying ? 2.5 : 2.0}
              strokeLinejoin="round"
              className="transition-colors duration-300"
            />
          );
        }

        // ══════════════════════════════════════════════════════════
        // 8. TURBO SPEEDWAY: Checkered Finish Line Base (Option 2)
        // ══════════════════════════════════════════════════════════
        if (cat === 'racing') {
          const raceStroke = isPlaying ? '#09090B' : isNightMode ? '#D4D4D8' : '#18181B';
          const checkFill = isPlaying ? '#09090B' : isNightMode ? '#D4D4D8' : '#18181B';
          return (
            <g>
              <path
                d="M 14 12 L 66 12 Q 74 12 73 20 L 70 54 Q 67 70 40 82 Q 13 70 10 54 L 7 20 Q 6 12 14 12 Z"
                fill={isPlaying ? getActiveFill(`grad-racing-${id}`) : isNightMode ? '#27272A' : '#FAF5ED'}
                stroke={raceStroke}
                strokeWidth={isPlaying ? 2.5 : 2.0}
                strokeLinejoin="round"
                className="transition-colors duration-300"
              />
              {/* Checkered Finish Line Band at bottom base */}
              <g clipPath={`url(#clip-racing-pod-${id})`}>
                <line x1="8" y1="60" x2="72" y2="60" stroke={raceStroke} strokeWidth={1.8} />
                <line x1="8" y1="68" x2="72" y2="68" stroke={raceStroke} strokeWidth={1.2} />
                {/* Row 1 checks */}
                <rect x="8" y="60" width="9" height="8" fill={checkFill} />
                <rect x="26" y="60" width="9" height="8" fill={checkFill} />
                <rect x="44" y="60" width="9" height="8" fill={checkFill} />
                <rect x="62" y="60" width="9" height="8" fill={checkFill} />
                {/* Row 2 checks */}
                <rect x="17" y="68" width="9" height="8" fill={checkFill} />
                <rect x="35" y="68" width="9" height="8" fill={checkFill} />
                <rect x="53" y="68" width="9" height="8" fill={checkFill} />
              </g>
            </g>
          );
        }

        // ══════════════════════════════════════════════════════════
        // 9. MAGIC FAIRYTALE: Flat-Bottom Cartoon Cloud (Variant 1)
        // ══════════════════════════════════════════════════════════
        if (cat === 'fantasy') {
          return (
            <path
              d="M 18 70 C 8 70, 5 62, 5 50 C 5 40, 13 32, 23 31 C 24 18, 33 11, 42 11 C 51 11, 57 17, 59 25 C 65 25, 72 30, 74 38 C 77 46, 76 56, 71 62 C 68 69, 61 70, 53 70 L 18 70 Z"
              fill={isPlaying ? getActiveFill(`grad-fantasy-${id}`) : isNightMode ? '#4A044E' : '#FAF5ED'}
              stroke={isPlaying ? '#DB2777' : isNightMode ? '#F472B6' : '#DB2777'}
              strokeWidth={isPlaying ? 2.5 : 2.0}
              strokeLinejoin="round"
              className="transition-colors duration-300"
            />
          );
        }

        // ══════════════════════════════════════════════════════════
        // 1. DEFAULT / CLASSIC HONEY BEE: Honeycomb Hexagon
        // ══════════════════════════════════════════════════════════
        return (
          <path
            d="M 34 7 Q 40 4 46 7 L 71 20 Q 76 23 76 29 L 76 59 Q 76 65 71 68 L 46 81 Q 40 84 34 81 L 9 68 Q 4 65 4 59 L 4 29 Q 4 23 9 20 Z"
            fill={
              isPlaying
                ? type === 'frequency'
                  ? `url(#grad-cyan-${id})`
                  : type === 'blue'
                  ? `url(#grad-blue-${id})`
                  : `url(#grad-classic-${id})`
                : isNightMode
                ? type === 'frequency'
                  ? '#152033'
                  : type === 'blue'
                  ? '#232D42'
                  : '#231C2D'
                : type === 'frequency'
                ? '#1E293B'
                : type === 'blue'
                ? '#E2ECF8'
                : '#FAF3E7'
            }
            stroke={
              isPlaying
                ? type === 'frequency'
                  ? '#38BDF8'
                  : type === 'blue'
                  ? '#3B82F6'
                  : '#D97706'
                : isNightMode
                ? type === 'frequency'
                  ? 'rgba(56, 189, 248, 0.4)'
                  : type === 'blue'
                  ? 'rgba(147, 197, 253, 0.3)'
                  : 'rgba(255, 255, 255, 0.14)'
                : type === 'frequency'
                ? '#0284C7'
                : type === 'blue'
                ? '#BACEE8'
                : '#DECCAF'
            }
            strokeWidth={isPlaying ? 2.6 : 1.8}
            className="transition-colors duration-300"
          />
        );
      })()}
    </svg>
  );
};
