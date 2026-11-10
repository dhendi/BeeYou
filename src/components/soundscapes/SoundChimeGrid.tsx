import React, { useState, useEffect } from 'react';
import { 
  Square, 
  Volume2, 
  X, 
  Moon, 
  Sun,
  LayoutGrid,
  Trees,
  PawPrint,
  Building2,
  Headphones,
  Waves,
  Flame,
  CloudRain,
  Sunset,
  Palmtree,
  Wind,
  CloudLightning,
  Fish,
  Cat,
  Bird,
  Bug,
  Coffee,
  Train,
  Car,
  Clock,
  BookOpen,
  AudioLines,
  AudioWaveform,
  Activity,
  Infinity,
  MessageSquareHeart,
  Fan,
  Heart,
  WashingMachine,
  Droplets,
  Sprout,
  Umbrella,
  Crown,
  SlidersHorizontal,
  Guitar,
  Piano,
  Music,
  Tent,
  Disc3,
  Music2,
  Music3,
  Music4,
  Star,
  Plus,
  Trash2,
  Check,
  Search,
  ChevronDown,
  Play,
  Pause,
  Edit3
} from 'lucide-react';
import { 
  playSoundscape, 
  stopSoundscape, 
  setSoundscapeVolume, 
  getSavedSoundscapeVolume,
  preloadSoundscapes,
  subscribeToSoundscapeSleepTimer,
  setSoundscapeSleepTimer,
  getSoundscapeSleepTimer,
  SoundscapeSleepTimerState,
  getMasterSoundscapeVolume,
  setMasterSoundscapeVolume,
  subscribeToSoundscapePlayback,
  togglePauseSoundscapes,
  isSoundscapesPausedState,
  enableSilentModePlayback
} from '../../utils/audio';
import { SoundscapeId } from '../../types';
import { t } from '../../services/translator';
import { triggerHaptic } from '../../services/haptics';
import { useApp } from '../../context/AppContext';
import { ThemedSoundPodShape, SoundPodThemeCategory } from './ThemedSoundPodShape';

export type SoundGroup = 'all' | 'favorites' | 'ambiance' | 'animal' | 'city' | 'focus';

export interface HoneycombSoundDef {
  id: SoundscapeId;
  name: string;
  category: 'ambiance' | 'city' | 'animal' | 'focus';
  type: 'wood' | 'frequency' | 'blue';
  freqHz?: string;
  icon: (active: boolean) => React.ReactNode;
}

export type ChimeSoundDef = HoneycombSoundDef;

export const SOUND_CATEGORIES = [
  { id: 'all', label: 'All', icon: LayoutGrid },
  { id: 'favorites', label: 'Favorites', icon: Star },
  { id: 'ambiance', label: 'Ambiance', icon: Trees },
  { id: 'animal', label: 'Animal', icon: PawPrint },
  { id: 'city', label: 'City', icon: Building2 },
  { id: 'focus', label: 'Focus & Sleep', icon: Headphones },
] as const;

export const SOUND_HONEYCOMB_CATALOG: HoneycombSoundDef[] = [
  // ── AMBIANCE & NATURE ──
  {
    id: 'stream',
    name: 'River',
    category: 'ambiance',
    type: 'wood',
    icon: () => <Waves className="w-7 h-7 sm:w-8 sm:h-8" strokeWidth={2} />,
  },
  {
    id: 'campfire',
    name: 'Campfire',
    category: 'ambiance',
    type: 'wood',
    icon: (active) => (
      <Flame
        className="w-7 h-7 sm:w-8 sm:h-8"
        strokeWidth={2}
        fill={active ? 'currentColor' : 'none'}
        fillOpacity={0.25}
      />
    ),
  },
  {
    id: 'rain',
    name: 'Rain',
    category: 'ambiance',
    type: 'wood',
    icon: () => <CloudRain className="w-7 h-7 sm:w-8 sm:h-8" strokeWidth={2} />,
  },
  {
    id: 'rain_roof',
    name: 'Rain On Roof',
    category: 'ambiance',
    type: 'wood',
    icon: () => (
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="w-7 h-7 sm:w-8 sm:h-8">
        <path d="M3 10.5 12 3l9 7.5" />
        <path d="M5 9.5V20a1 1 0 0 0 1 1h12a1 1 0 0 0 1-1V9.5" />
        <path d="M7 3l-1.5 2.5" />
        <path d="M12 1.5v2" />
        <path d="M17 3l1.5 2.5" />
      </svg>
    ),
  },
  {
    id: 'ocean',
    name: 'Ocean',
    category: 'ambiance',
    type: 'wood',
    icon: () => <Sunset className="w-7 h-7 sm:w-8 sm:h-8" strokeWidth={2} />,
  },
  {
    id: 'beach',
    name: 'Beach',
    category: 'ambiance',
    type: 'wood',
    icon: () => <Palmtree className="w-7 h-7 sm:w-8 sm:h-8" strokeWidth={2} />,
  },
  {
    id: 'fireplace',
    name: 'Fireplace',
    category: 'ambiance',
    type: 'wood',
    icon: (active) => (
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="w-7 h-7 sm:w-8 sm:h-8">
        <path d="M3 21h18" />
        <path d="M5 21V6a1 1 0 0 1 1-1h12a1 1 0 0 1 1 1v15" />
        <path d="M2 5h20" />
        <path d="M9 21v-4a3 3 0 0 1 6 0v4" />
        <path d="M12 13c-.8 1-1.2 1.8-1.2 2.6a1.2 1.2 0 0 0 2.4 0c0-.8-.4-1.6-1.2-2.6z" fill={active ? 'currentColor' : 'none'} fillOpacity={0.4} />
      </svg>
    ),
  },
  {
    id: 'wind_chimes',
    name: 'Winds',
    category: 'ambiance',
    type: 'wood',
    icon: () => <Wind className="w-7 h-7 sm:w-8 sm:h-8" strokeWidth={2} />,
  },
  {
    id: 'thunderstorm',
    name: 'Thunderstorm',
    category: 'ambiance',
    type: 'wood',
    icon: (active) => (
      <CloudLightning
        className="w-7 h-7 sm:w-8 sm:h-8"
        strokeWidth={2}
        fill={active ? 'currentColor' : 'none'}
        fillOpacity={0.25}
      />
    ),
  },
  {
    id: 'underwater',
    name: 'Underwater',
    category: 'ambiance',
    type: 'wood',
    icon: (active) => (
      <div className="relative flex items-center justify-center">
        <Fish
          className="w-7 h-7 sm:w-8 sm:h-8"
          strokeWidth={2}
          fill={active ? 'currentColor' : 'none'}
          fillOpacity={0.25}
        />
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" className="absolute -top-1 -right-1 w-3.5 h-3.5 opacity-80 pointer-events-none">
          <circle cx="16" cy="4" r="1.5" />
          <circle cx="19" cy="8" r="1" />
        </svg>
      </div>
    ),
  },

  // ── ANIMALS ──
  {
    id: 'kitten',
    name: 'Gentle Kitten',
    category: 'animal',
    type: 'wood',
    icon: (active) => (
      <Cat
        className="w-7 h-7 sm:w-8 sm:h-8"
        strokeWidth={2}
        fill={active ? 'currentColor' : 'none'}
        fillOpacity={0.2}
      />
    ),
  },
  {
    id: 'cat_purr',
    name: 'Purring Cat',
    category: 'animal',
    type: 'wood',
    icon: (active) => (
      <div className="relative flex items-center justify-center">
        <Cat
          className="w-7 h-7 sm:w-8 sm:h-8"
          strokeWidth={2}
          fill={active ? 'currentColor' : 'none'}
          fillOpacity={0.2}
        />
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" className="absolute -top-1 -right-1 w-3.5 h-3.5 opacity-85 pointer-events-none">
          <path d="M14 6a4 4 0 0 1 0 6" />
          <path d="M17 4a7 7 0 0 1 0 10" />
        </svg>
      </div>
    ),
  },
  {
    id: 'morning_birds',
    name: 'Birds',
    category: 'animal',
    type: 'wood',
    icon: (active) => (
      <Bird
        className="w-7 h-7 sm:w-8 sm:h-8"
        strokeWidth={2}
        fill={active ? 'currentColor' : 'none'}
        fillOpacity={0.2}
      />
    ),
  },
  {
    id: 'crickets',
    name: 'Crickets',
    category: 'animal',
    type: 'wood',
    icon: (active) => (
      <Bug
        className="w-7 h-7 sm:w-8 sm:h-8"
        strokeWidth={2}
        fill={active ? 'currentColor' : 'none'}
        fillOpacity={0.2}
      />
    ),
  },

  // ── CITY & TRAVEL ──
  {
    id: 'cafe',
    name: 'Coffee Shop',
    category: 'city',
    type: 'wood',
    icon: (active) => (
      <Coffee
        className="w-7 h-7 sm:w-8 sm:h-8"
        strokeWidth={2}
        fill={active ? 'currentColor' : 'none'}
        fillOpacity={0.2}
      />
    ),
  },
  {
    id: 'city',
    name: 'City',
    category: 'city',
    type: 'wood',
    icon: (active) => (
      <Building2
        className="w-7 h-7 sm:w-8 sm:h-8"
        strokeWidth={2}
        fill={active ? 'currentColor' : 'none'}
        fillOpacity={0.2}
      />
    ),
  },
  {
    id: 'train_tracks',
    name: 'Train Tracks',
    category: 'city',
    type: 'wood',
    icon: () => (
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="w-7 h-7 sm:w-8 sm:h-8">
        <path d="M9 3l-4 18" />
        <path d="M15 3l4 18" />
        <path d="M8 6h8" />
        <path d="M7 10h10" />
        <path d="M6 14h12" />
        <path d="M5 18h14" />
      </svg>
    ),
  },
  {
    id: 'train_chug',
    name: 'Steam Train',
    category: 'city',
    type: 'wood',
    icon: (active) => (
      <Train
        className="w-7 h-7 sm:w-8 sm:h-8"
        strokeWidth={2}
        fill={active ? 'currentColor' : 'none'}
        fillOpacity={0.2}
      />
    ),
  },
  {
    id: 'driving',
    name: 'Car Ride',
    category: 'city',
    type: 'wood',
    icon: (active) => (
      <Car
        className="w-7 h-7 sm:w-8 sm:h-8"
        strokeWidth={2}
        fill={active ? 'currentColor' : 'none'}
        fillOpacity={0.2}
      />
    ),
  },
  {
    id: 'clock_tick',
    name: 'Clock Tick',
    category: 'city',
    type: 'wood',
    icon: () => <Clock className="w-7 h-7 sm:w-8 sm:h-8" strokeWidth={2} />,
  },
  {
    id: 'library',
    name: 'Quiet Library',
    category: 'city',
    type: 'wood',
    icon: (active) => (
      <BookOpen
        className="w-7 h-7 sm:w-8 sm:h-8"
        strokeWidth={2}
        fill={active ? 'currentColor' : 'none'}
        fillOpacity={0.2}
      />
    ),
  },

  // ── FOCUS & SLEEP ──
  {
    id: 'focus_20hz',
    name: 'Focus',
    category: 'focus',
    type: 'wood',
    freqHz: '20',
    icon: () => null,
  },
  {
    id: 'anxiety_396hz',
    name: 'Anxiety Healer',
    category: 'focus',
    type: 'wood',
    freqHz: '396',
    icon: () => null,
  },
  {
    id: 'release_528hz',
    name: 'Emotional Release',
    category: 'focus',
    type: 'wood',
    freqHz: '528',
    icon: () => null,
  },
  {
    id: 'brown_noise',
    name: 'Deep Brown Noise',
    category: 'focus',
    type: 'wood',
    icon: () => <AudioLines className="w-7 h-7 sm:w-8 sm:h-8" strokeWidth={2.2} />,
  },
  {
    id: 'white_noise',
    name: 'White Noise',
    category: 'focus',
    type: 'wood',
    icon: () => <AudioWaveform className="w-7 h-7 sm:w-8 sm:h-8" strokeWidth={2.2} />,
  },
  {
    id: 'green_noise',
    name: 'Green Noise',
    category: 'focus',
    type: 'wood',
    icon: () => <Activity className="w-7 h-7 sm:w-8 sm:h-8" strokeWidth={2.2} />,
  },
  {
    id: 'space_drone',
    name: 'Eternity',
    category: 'focus',
    type: 'wood',
    icon: () => <Infinity className="w-7 h-7 sm:w-8 sm:h-8" strokeWidth={2.4} />,
  },
  {
    id: 'night_time',
    name: 'Night',
    category: 'focus',
    type: 'wood',
    icon: (active) => (
      <Moon
        className="w-7 h-7 sm:w-8 sm:h-8"
        strokeWidth={2}
        fill={active ? 'currentColor' : 'none'}
        fillOpacity={0.3}
      />
    ),
  },
  {
    id: 'sleep_affirmations',
    name: 'Sleep Affirmations',
    category: 'focus',
    type: 'wood',
    icon: (active) => (
      <MessageSquareHeart
        className="w-7 h-7 sm:w-8 sm:h-8"
        strokeWidth={2}
        fill={active ? 'currentColor' : 'none'}
        fillOpacity={0.3}
      />
    ),
  },
  {
    id: 'hypnotic_words',
    name: 'Hypnotic Words',
    category: 'focus',
    type: 'wood',
    icon: () => (
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="w-7 h-7 sm:w-8 sm:h-8">
        <path d="M12 12a1 1 0 0 1 1 1c0 1.1-.9 2-2 2a3 3 0 0 1-3-3c0-2.2 1.8-4 4-4a5 5 0 0 1 5 5c0 3.3-2.7 6-6 6a7 7 0 0 1-7-7c0-4.4 3.6-8 8-8" />
      </svg>
    ),
  },
  {
    id: 'bubble_wrap',
    name: 'Bubble Wrap',
    category: 'focus',
    type: 'wood',
    icon: (active) => (
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" className="w-7 h-7 sm:w-8 sm:h-8">
        <rect x="3" y="3" width="18" height="18" rx="4" />
        <circle cx="8" cy="8" r="2.2" fill={active ? 'currentColor' : 'none'} fillOpacity={0.3} />
        <circle cx="16" cy="8" r="2.2" fill={active ? 'currentColor' : 'none'} fillOpacity={0.3} />
        <circle cx="12" cy="12" r="2.4" fill={active ? 'currentColor' : 'none'} fillOpacity={0.4} />
        <circle cx="8" cy="16" r="2.2" fill={active ? 'currentColor' : 'none'} fillOpacity={0.3} />
        <circle cx="16" cy="16" r="2.2" fill={active ? 'currentColor' : 'none'} fillOpacity={0.3} />
      </svg>
    ),
  },
  {
    id: 'box_fan',
    name: 'Box Fan',
    category: 'focus',
    type: 'wood',
    icon: () => <Fan className="w-7 h-7 sm:w-8 sm:h-8" strokeWidth={2} />,
  },
  {
    id: 'tibetan_bowl',
    name: 'Singing Bowl',
    category: 'focus',
    type: 'wood',
    icon: (active) => (
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="w-7 h-7 sm:w-8 sm:h-8">
        <path d="M4 11c0 5 3.6 8 8 8s8-3 8-8H4z" fill={active ? 'currentColor' : 'none'} fillOpacity={0.2} />
        <ellipse cx="12" cy="11" rx="8" ry="2" />
        <path d="M9 19h6" />
        <path d="M9 6a3.5 3.5 0 0 1 6 0" />
        <path d="M7 3.5a6.5 6.5 0 0 1 10 0" />
      </svg>
    ),
  },

  // ── NEW SENSORY GROUNDING & OT CLINICAL TRACKS ──
  {
    id: 'bilateral_stimulation',
    name: 'Bilateral 8D',
    category: 'focus',
    type: 'wood',
    icon: (active) => (
      <div className="relative flex items-center justify-center">
        <Headphones
          className="w-7 h-7 sm:w-8 sm:h-8"
          strokeWidth={2}
          fill={active ? 'currentColor' : 'none'}
          fillOpacity={0.2}
        />
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" className="absolute -top-1 -right-1 w-3.5 h-3.5 opacity-80 pointer-events-none">
          <path d="M15 8a4 4 0 0 1 0 8" />
        </svg>
      </div>
    ),
  },
  {
    id: 'heartbeat_womb',
    name: 'Heartbeat & Womb',
    category: 'focus',
    type: 'wood',
    icon: (active) => (
      <Heart
        className="w-7 h-7 sm:w-8 sm:h-8"
        strokeWidth={2}
        fill={active ? 'currentColor' : 'none'}
        fillOpacity={0.3}
      />
    ),
  },
  {
    id: 'appliance_hum',
    name: 'Appliance Hum',
    category: 'city',
    type: 'wood',
    icon: (active) => (
      <WashingMachine
        className="w-7 h-7 sm:w-8 sm:h-8"
        strokeWidth={2}
        fill={active ? 'currentColor' : 'none'}
        fillOpacity={0.2}
      />
    ),
  },
  {
    id: 'attic_tin_roof',
    name: 'Attic Tin Roof',
    category: 'ambiance',
    type: 'wood',
    icon: (active) => (
      <div className="relative flex items-center justify-center">
        <Umbrella
          className="w-7 h-7 sm:w-8 sm:h-8"
          strokeWidth={2}
          fill={active ? 'currentColor' : 'none'}
          fillOpacity={0.2}
        />
        <Droplets className="absolute -top-1 -right-1 w-3.5 h-3.5 opacity-80" />
      </div>
    ),
  },
  {
    id: 'night_train_sleeper',
    name: 'Night Sleeper',
    category: 'city',
    type: 'wood',
    icon: (active) => (
      <div className="relative flex items-center justify-center">
        <Train
          className="w-7 h-7 sm:w-8 sm:h-8"
          strokeWidth={2}
          fill={active ? 'currentColor' : 'none'}
          fillOpacity={0.2}
        />
        <Moon className="absolute -top-1 -right-1 w-3.5 h-3.5 opacity-80" fill={active ? 'currentColor' : 'none'} fillOpacity={0.4} />
      </div>
    ),
  },
  {
    id: 'greenhouse_misting',
    name: 'Greenhouse Mist',
    category: 'ambiance',
    type: 'wood',
    icon: (active) => (
      <div className="relative flex items-center justify-center">
        <Sprout
          className="w-7 h-7 sm:w-8 sm:h-8"
          strokeWidth={2}
          fill={active ? 'currentColor' : 'none'}
          fillOpacity={0.2}
        />
        <Droplets className="absolute -top-1 -right-1 w-3.5 h-3.5 opacity-80" />
      </div>
    ),
  },
  {
    id: 'acoustic_guitar',
    name: 'Acoustic Guitar',
    category: 'ambiance',
    type: 'wood',
    icon: (active) => (
      <Guitar
        className="w-7 h-7 sm:w-8 sm:h-8"
        strokeWidth={2}
        fill={active ? 'currentColor' : 'none'}
        fillOpacity={0.25}
      />
    ),
  },
  {
    id: 'felt_piano',
    name: 'Felt Piano',
    category: 'ambiance',
    type: 'wood',
    icon: (active) => (
      <Piano
        className="w-7 h-7 sm:w-8 sm:h-8"
        strokeWidth={2}
        fill={active ? 'currentColor' : 'none'}
        fillOpacity={0.25}
      />
    ),
  },
  {
    id: 'calm_strings',
    name: 'Warm Strings',
    category: 'ambiance',
    type: 'wood',
    icon: (active) => (
      <div className="relative flex items-center justify-center">
        <Music
          className="w-7 h-7 sm:w-8 sm:h-8"
          strokeWidth={2}
          fill={active ? 'currentColor' : 'none'}
          fillOpacity={0.25}
        />
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" className="absolute -top-1 -right-1 w-3.5 h-3.5 opacity-80 pointer-events-none">
          <path d="M15 6a5 5 0 0 1 0 10" />
        </svg>
      </div>
    ),
  },
  {
    id: 'bamboo_fountain',
    name: 'Bamboo Fountain',
    category: 'ambiance',
    type: 'wood',
    icon: (active) => (
      <div className="relative flex items-center justify-center">
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="w-7 h-7 sm:w-8 sm:h-8">
          <path d="M4 14l8-4v4l-8 4v-4z" fill={active ? 'currentColor' : 'none'} fillOpacity={0.2} />
          <path d="M12 10l8-4v4l-8 4v-4z" />
          <path d="M4 18v3" />
          <path d="M12 14v7" />
          <circle cx="18" cy="15" r="1" fill="currentColor" />
          <circle cx="16" cy="18" r="1.2" fill="currentColor" />
          <circle cx="19" cy="21" r="1.5" fill="currentColor" />
        </svg>
      </div>
    ),
  },
  {
    id: 'aspen_breeze',
    name: 'Aspen Breeze',
    category: 'ambiance',
    type: 'wood',
    icon: (active) => (
      <div className="relative flex items-center justify-center">
        <Trees
          className="w-7 h-7 sm:w-8 sm:h-8"
          strokeWidth={2}
          fill={active ? 'currentColor' : 'none'}
          fillOpacity={0.25}
        />
        <Wind className="absolute -top-1 -right-1 w-3.5 h-3.5 opacity-80" />
      </div>
    ),
  },
  {
    id: 'celtic_harp',
    name: 'Celtic Harp',
    category: 'ambiance',
    type: 'wood',
    icon: (active) => (
      <div className="relative flex items-center justify-center">
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="w-7 h-7 sm:w-8 sm:h-8">
          <path d="M6 3v18" />
          <path d="M6 3c5 2 12 6 12 12 0 4-4 6-12 6" fill={active ? 'currentColor' : 'none'} fillOpacity={0.2} />
          <path d="M9 7v13" />
          <path d="M12 9v9" />
          <path d="M15 12v5" />
        </svg>
      </div>
    ),
  },
  {
    id: 'rain_tent',
    name: 'Rain on Tent',
    category: 'ambiance',
    type: 'wood',
    icon: (active) => (
      <div className="relative flex items-center justify-center">
        <Tent
          className="w-7 h-7 sm:w-8 sm:h-8"
          strokeWidth={2}
          fill={active ? 'currentColor' : 'none'}
          fillOpacity={0.25}
        />
        <Droplets className="absolute -top-1 -right-1 w-3.5 h-3.5 opacity-80" />
      </div>
    ),
  },
  {
    id: 'vinyl_hearth',
    name: 'Vinyl Hearth',
    category: 'ambiance',
    type: 'wood',
    icon: (active) => (
      <Disc3
        className="w-7 h-7 sm:w-8 sm:h-8"
        strokeWidth={2}
        fill={active ? 'currentColor' : 'none'}
        fillOpacity={0.25}
      />
    ),
  },
  {
    id: 'crystal_bowl',
    name: 'Crystal Bowl',
    category: 'focus',
    type: 'wood',
    icon: (active) => (
      <div className="relative flex items-center justify-center">
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="w-7 h-7 sm:w-8 sm:h-8">
          <path d="M5 10c0 5 3.1 8 7 8s7-3 7-8H5z" fill={active ? 'currentColor' : 'none'} fillOpacity={0.25} />
          <ellipse cx="12" cy="10" rx="7" ry="2" />
          <path d="M9 18h6" />
        </svg>
      </div>
    ),
  },
  {
    id: 'aeolian_harp',
    name: 'Wind Harp',
    category: 'ambiance',
    type: 'wood',
    icon: (active) => (
      <div className="relative flex items-center justify-center">
        <Wind
          className="w-7 h-7 sm:w-8 sm:h-8"
          strokeWidth={2}
          fill={active ? 'currentColor' : 'none'}
          fillOpacity={0.25}
        />
        <Music className="absolute -top-1 -right-1 w-3.5 h-3.5 opacity-80" />
      </div>
    ),
  },
  {
    id: 'whale_song',
    name: 'Whale Song',
    category: 'ambiance',
    type: 'wood',
    icon: (active) => (
      <div className="relative flex items-center justify-center">
        <Fish
          className="w-7 h-7 sm:w-8 sm:h-8"
          strokeWidth={2}
          fill={active ? 'currentColor' : 'none'}
          fillOpacity={0.25}
        />
        <Waves className="absolute -top-1 -right-1 w-3.5 h-3.5 opacity-80" />
      </div>
    ),
  },
  {
    id: 'cat_breathing',
    name: 'Cat Breathing',
    category: 'animal',
    type: 'wood',
    icon: (active) => (
      <div className="relative flex items-center justify-center">
        <Cat
          className="w-7 h-7 sm:w-8 sm:h-8"
          strokeWidth={2}
          fill={active ? 'currentColor' : 'none'}
          fillOpacity={0.25}
        />
        <Heart className="absolute -top-1 -right-1 w-3.5 h-3.5 opacity-80" fill={active ? 'currentColor' : 'none'} fillOpacity={0.4} />
      </div>
    ),
  },
  {
    id: 'kalimba_lullaby',
    name: 'Kalimba Tune',
    category: 'ambiance',
    type: 'wood',
    icon: (active) => (
      <div className="relative flex items-center justify-center">
        <Music2
          className="w-7 h-7 sm:w-8 sm:h-8"
          strokeWidth={2}
          fill={active ? 'currentColor' : 'none'}
          fillOpacity={0.25}
        />
      </div>
    ),
  },
  {
    id: 'warm_hug_melody',
    name: 'Warm Hug Tune',
    category: 'ambiance',
    type: 'wood',
    icon: (active) => (
      <div className="relative flex items-center justify-center">
        <Heart
          className="w-7 h-7 sm:w-8 sm:h-8"
          strokeWidth={2}
          fill={active ? 'currentColor' : 'none'}
          fillOpacity={0.25}
        />
        <Music3 className="absolute -top-1 -right-1 w-3.5 h-3.5 opacity-80" />
      </div>
    ),
  },
  {
    id: 'carousel_musicbox',
    name: 'Music Box',
    category: 'ambiance',
    type: 'wood',
    icon: (active) => (
      <div className="relative flex items-center justify-center">
        <Music4
          className="w-7 h-7 sm:w-8 sm:h-8"
          strokeWidth={2}
          fill={active ? 'currentColor' : 'none'}
          fillOpacity={0.25}
        />
      </div>
    ),
  },
];

export const SOUND_CHIME_CATALOG = SOUND_HONEYCOMB_CATALOG;

/**
 * Backward compatibility alias to ThemedSoundPodShape
 */
export const HoneycombPodShape = ThemedSoundPodShape;

interface SoundChimeGridProps {
  activeSoundIds: SoundscapeId[];
  soundVolumes: Record<string, number>;
  onVolumeChange: (id: SoundscapeId, volume: number) => void;
  isPremium?: boolean;
  onTriggerUpgrade?: (reason?: string) => void;
  themeCategory?: SoundPodThemeCategory;
  embedded?: boolean;
}

export const FREE_SOUNDSCAPE_IDS: SoundscapeId[] = ['rain', 'ocean', 'stream', 'white_noise', 'kitten'];

export interface SoundscapePreset {
  id: string;
  name: string;
  description: string;
  icon?: string;
  emoji?: string;
  soundIds: SoundscapeId[];
  volumes: Record<string, number>;
  isCustom?: boolean;
}

export const SOUNDSCAPE_PRESETS: SoundscapePreset[] = [
  {
    id: 'rainy-cabin',
    name: 'Cozy Rainy Cabin',
    description: 'Gentle rain, crackling fireplace, and calming 396Hz frequency',
    icon: 'rain',
    soundIds: ['rain', 'fireplace', 'anxiety_396hz'],
    volumes: { rain: 0.65, fireplace: 0.50, anxiety_396hz: 0.40 },
  },
  {
    id: 'ocean-sanctuary',
    name: 'Deep Ocean Sanctuary',
    description: 'Rolling ocean surf, Tibetan singing bowls, and 528Hz healing tone',
    icon: 'waves',
    soundIds: ['ocean', 'tibetan_bowl', 'release_528hz'],
    volumes: { ocean: 0.60, tibetan_bowl: 0.45, release_528hz: 0.35 },
  },
  {
    id: 'forest-twilight',
    name: 'Forest River Twilight',
    description: 'Babbling stream, evening crickets, and gentle wind chimes',
    icon: 'trees',
    soundIds: ['stream', 'crickets', 'wind_chimes'],
    volumes: { stream: 0.55, crickets: 0.40, wind_chimes: 0.35 },
  },
  {
    id: 'safe-sensory-sleep',
    name: 'Sensory Safe Sleep',
    description: 'Purring kitten, warm brown noise, and soothing maternal heartbeat',
    icon: 'cat',
    soundIds: ['kitten', 'brown_noise', 'heartbeat_womb'],
    volumes: { kitten: 0.60, brown_noise: 0.45, heartbeat_womb: 0.35 },
  },
];

const BLEND_ICON_OPTIONS = [
  { id: 'star', label: 'Star', icon: Star },
  { id: 'heart', label: 'Heart', icon: Heart },
  { id: 'moon', label: 'Moon', icon: Moon },
  { id: 'sun', label: 'Sun', icon: Sun },
  { id: 'rain', label: 'Rain', icon: CloudRain },
  { id: 'waves', label: 'Waves', icon: Waves },
  { id: 'trees', label: 'Trees', icon: Trees },
  { id: 'cat', label: 'Cat', icon: Cat },
  { id: 'music', label: 'Music', icon: Music },
  { id: 'headphones', label: 'Headphones', icon: Headphones },
];

const getPresetIconComponent = (icon?: string, id?: string) => {
  const iconKey = icon || id;
  switch (iconKey) {
    case 'rain':
    case 'rainy-cabin':
      return <CloudRain className="w-5 h-5 text-slate-700 dark:text-slate-200" />;
    case 'waves':
    case 'ocean-sanctuary':
      return <Waves className="w-5 h-5 text-slate-700 dark:text-slate-200" />;
    case 'trees':
    case 'forest-twilight':
      return <Trees className="w-5 h-5 text-slate-700 dark:text-slate-200" />;
    case 'cat':
    case 'safe-sensory-sleep':
      return <Cat className="w-5 h-5 text-slate-700 dark:text-slate-200" />;
    case 'heart':
      return <Heart className="w-5 h-5 text-slate-700 dark:text-slate-200" />;
    case 'moon':
      return <Moon className="w-5 h-5 text-slate-700 dark:text-slate-200" />;
    case 'sun':
      return <Sun className="w-5 h-5 text-slate-700 dark:text-slate-200" />;
    case 'music':
      return <Music className="w-5 h-5 text-slate-700 dark:text-slate-200" />;
    case 'flame':
      return <Flame className="w-5 h-5 text-slate-700 dark:text-slate-200" />;
    case 'headphones':
      return <Headphones className="w-5 h-5 text-slate-700 dark:text-slate-200" />;
    case 'star':
    default:
      return <Star className="w-5 h-5 text-slate-700 dark:text-slate-200" />;
  }
};

export const SoundChimeGrid: React.FC<SoundChimeGridProps> = ({
  activeSoundIds,
  soundVolumes,
  onVolumeChange,
  isPremium = false,
  onTriggerUpgrade,
  themeCategory,
  embedded = false,
}) => {
  // Dynamic theme category from AppContext if not explicitly passed as prop
  let activeThemeCategory = themeCategory;
  try {
    const app = useApp();
    if (!activeThemeCategory && app?.activeTheme?.category) {
      activeThemeCategory = app.activeTheme.category;
    }
  } catch {
    // If rendered outside AppProvider
  }
  activeThemeCategory = activeThemeCategory || 'classic';

  // Theme state: defaults to false (cozy warm cream as selected by user), with night toggle option
  const [isNightMode, setIsNightMode] = useState(false);
  const [selectedCategory, setSelectedCategory] = useState<SoundGroup>('all');

  // Favorites state: initialized with gentle calming sounds so user immediately sees favorites in action
  const [favoriteSoundIds, setFavoriteSoundIds] = useState<SoundscapeId[]>(() => {
    try {
      const saved = localStorage.getItem('beeyou_favorite_soundscapes');
      if (saved) {
        return JSON.parse(saved);
      }
    } catch {
      // ignore
    }
    return ['rain', 'ocean', 'stream'];
  });

  // Custom favorite blends state
  const [customBlends, setCustomBlends] = useState<SoundscapePreset[]>(() => {
    try {
      const saved = localStorage.getItem('beeyou_favorite_sound_blends');
      if (saved) {
        return JSON.parse(saved);
      }
    } catch {
      // ignore
    }
    return [];
  });

  // Modal state for adding / editing a favorite blend
  const [isAddBlendModalOpen, setIsAddBlendModalOpen] = useState(false);
  const [editingBlendId, setEditingBlendId] = useState<string | null>(null);
  const [newBlendName, setNewBlendName] = useState('');
  const [newBlendIcon, setNewBlendIcon] = useState('star');
  const [newBlendSelectedSounds, setNewBlendSelectedSounds] = useState<SoundscapeId[]>([]);
  const [newBlendVolumes, setNewBlendVolumes] = useState<Record<string, number>>({});
  const [catalogSearch, setCatalogSearch] = useState('');

  // Master Volume and Pause/Resume Mix state
  const [masterVolume, setMasterVolume] = useState<number>(() => getMasterSoundscapeVolume());
  const [isMixPaused, setIsMixPaused] = useState<boolean>(() => isSoundscapesPausedState());

  useEffect(() => {
    const unsub = subscribeToSoundscapePlayback((paused, mVol) => {
      setIsMixPaused(paused);
      setMasterVolume(mVol);
    });
    return () => unsub();
  }, []);

  // Sleep timer state synced with audio engine & gentle sensory fade-out
  const [sleepTimer, setSleepTimer] = useState<SoundscapeSleepTimerState>(() => getSoundscapeSleepTimer());
  const [showMixerTimerMenu, setShowMixerTimerMenu] = useState(false);

  useEffect(() => {
    const unsub = subscribeToSoundscapeSleepTimer((st) => {
      setSleepTimer(st);
    });
    return () => unsub();
  }, []);

  const formatCountdown = (totalSec: number) => {
    const mins = Math.floor(totalSec / 60);
    const secs = totalSec % 60;
    return `${mins}:${secs.toString().padStart(2, '0')}`;
  };

  // Toggle favorite sound
  const toggleFavoriteSound = (id: SoundscapeId) => {
    triggerHaptic('light');
    setFavoriteSoundIds((prev) => {
      const next = prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id];
      try {
        localStorage.setItem('beeyou_favorite_soundscapes', JSON.stringify(next));
      } catch {
        // ignore
      }
      return next;
    });
  };

  // Save or update custom favorite blend
  const saveCustomBlend = (blendToSave: SoundscapePreset) => {
    triggerHaptic('success');
    setCustomBlends((prev) => {
      const exists = prev.some((b) => b.id === blendToSave.id);
      const next = exists
        ? prev.map((b) => (b.id === blendToSave.id ? blendToSave : b))
        : [blendToSave, ...prev];
      try {
        localStorage.setItem('beeyou_favorite_sound_blends', JSON.stringify(next));
      } catch {
        // ignore
      }
      return next;
    });
  };

  // Delete custom favorite blend
  const deleteCustomBlend = (blendId: string) => {
    triggerHaptic('medium');
    setCustomBlends((prev) => {
      const next = prev.filter((b) => b.id !== blendId);
      try {
        localStorage.setItem('beeyou_favorite_sound_blends', JSON.stringify(next));
      } catch {
        // ignore
      }
      return next;
    });
  };

  const handleOpenAddBlendModal = () => {
    triggerHaptic('light');
    if (!isPremium) {
      if (onTriggerUpgrade) {
        onTriggerUpgrade(t('Creating custom soundscape blends and multi-sound layering are exclusive to BeeYou Plus!'));
      }
      return;
    }
    setEditingBlendId(null);
    if (activeSoundIds.length > 0) {
      setNewBlendSelectedSounds([...activeSoundIds]);
      const vols: Record<string, number> = {};
      activeSoundIds.forEach((sid) => {
        vols[sid] = soundVolumes[sid] ?? getSavedSoundscapeVolume(sid) ?? 0.5;
      });
      setNewBlendVolumes(vols);
      const firstSound = SOUND_HONEYCOMB_CATALOG.find((s) => s.id === activeSoundIds[0]);
      setNewBlendName(firstSound ? `${firstSound.name} Blend` : 'My Calming Blend');
    } else {
      setNewBlendSelectedSounds(['rain', 'ocean']);
      setNewBlendVolumes({ rain: 0.6, ocean: 0.5 });
      setNewBlendName('My Calming Blend');
    }
    setNewBlendIcon('star');
    setCatalogSearch('');
    setIsAddBlendModalOpen(true);
  };

  const handleOpenEditBlendModal = (preset: SoundscapePreset) => {
    triggerHaptic('light');
    if (!isPremium) {
      if (onTriggerUpgrade) {
        onTriggerUpgrade(t('Editing custom soundscape blends is exclusive to BeeYou Plus!'));
      }
      return;
    }
    setEditingBlendId(preset.id);
    setNewBlendName(preset.name);
    setNewBlendIcon(preset.icon || 'star');
    setNewBlendSelectedSounds([...preset.soundIds]);
    setNewBlendVolumes({ ...preset.volumes });
    setCatalogSearch('');
    setIsAddBlendModalOpen(true);
  };

  const handleSaveBlend = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmedName = newBlendName.trim() || t('My Calming Blend');
    if (newBlendSelectedSounds.length === 0) return;

    const blendToSave: SoundscapePreset = {
      id: editingBlendId || `custom-blend-${Date.now()}`,
      name: trimmedName,
      description: `Custom blend of ${newBlendSelectedSounds.length} calming sounds`,
      icon: newBlendIcon,
      soundIds: newBlendSelectedSounds,
      volumes: newBlendVolumes,
      isCustom: true,
    };

    saveCustomBlend(blendToSave);
    setIsAddBlendModalOpen(false);
    setEditingBlendId(null);
    applyPreset(blendToSave);
  };

  // Preload soundscape buffers in background for zero-latency, gapless looping
  useEffect(() => {
    preloadSoundscapes();
  }, []);

  const applyPreset = (preset: SoundscapePreset) => {
    triggerHaptic('medium');
    enableSilentModePlayback();
    if (!isPremium) {
      if (onTriggerUpgrade) {
        onTriggerUpgrade(t('1-Tap Calming Soundscape Presets & Unlimited Soundscape Mixing are exclusive to BeeYou Plus!'));
      }
      return;
    }
    stopSoundscape();
    preset.soundIds.forEach((sid) => {
      const vol = Math.max(0.65, preset.volumes[sid] || 0.65);
      onVolumeChange(sid, vol);
      playSoundscape(sid, vol, true);
    });
  };

  const toggleSound = (id: SoundscapeId) => {
    triggerHaptic('light');
    if (activeSoundIds.includes(id)) {
      stopSoundscape(id);
    } else {
      enableSilentModePlayback();
      if (!isPremium && !FREE_SOUNDSCAPE_IDS.includes(id)) {
        if (onTriggerUpgrade) {
          onTriggerUpgrade(t('Unlock all 35+ sensory room soundscapes, soothing frequencies, and ambient noise with BeeYou Plus!'));
        }
        return;
      }
      if (!isPremium && activeSoundIds.length >= 1) {
        if (onTriggerUpgrade) {
          onTriggerUpgrade(t('Layering multiple calming sounds together in the Soundscape Mixer is exclusive to BeeYou Plus! Free plan plays 1 sound at a time. Upgrade to blend unlimited calming sound layers with custom volume sliders.'));
        }
        return;
      }
      const rawVol = soundVolumes[id] ?? getSavedSoundscapeVolume(id);
      const vol = rawVol < 0.35 ? 0.65 : rawVol;
      playSoundscape(id, vol, isPremium);
    }
  };

  const getCategoryCount = (catId: SoundGroup) => {
    if (catId === 'all') return SOUND_HONEYCOMB_CATALOG.length;
    if (catId === 'favorites') return favoriteSoundIds.length;
    return SOUND_HONEYCOMB_CATALOG.filter((s) => s.category === catId).length;
  };

  const displayedSounds = selectedCategory === 'all'
    ? SOUND_HONEYCOMB_CATALOG
    : selectedCategory === 'favorites'
    ? SOUND_HONEYCOMB_CATALOG.filter((s) => favoriteSoundIds.includes(s.id))
    : SOUND_HONEYCOMB_CATALOG.filter((s) => s.category === selectedCategory);

  return (
    <div
      className={`relative w-full transition-colors duration-500 flex flex-col ${
        embedded
          ? 'p-0.5 sm:p-2 bg-transparent border-0 shadow-none'
          : isNightMode 
            ? 'rounded-3xl p-4 sm:p-6 bg-[#151226] text-white shadow-2xl border border-indigo-900/40 overflow-hidden' 
            : 'rounded-3xl p-4 sm:p-6 bg-[#FCF9F2] text-slate-800 border-2 border-[#E9E1D2] shadow-inner overflow-hidden'
      }`}
    >
      {/* ── TOP SOUND MIXER & CONTROLS ── */}
      {activeSoundIds.length === 0 ? (
        /* Idle Top Bar: Calm status + Day/Night Sky toggle */
        <div className="flex items-center justify-between mb-5 pb-3 border-b border-amber-900/10 dark:border-white/10 shrink-0">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-xl bg-amber-500/15 dark:bg-amber-400/15 flex items-center justify-center text-amber-800 dark:text-amber-300 border border-amber-500/30 shrink-0">
              <Volume2 className="w-4 h-4" />
            </div>
            <div className="flex flex-col">
              <span className="text-xs sm:text-sm font-black text-slate-800 dark:text-slate-100">
                {t('Sensory Honeycomb Soundscapes')}
              </span>
              <span className="text-[11px] font-medium text-slate-500 dark:text-slate-400">
                {t('Tap any pod below to blend & mix ambient sounds')}
              </span>
            </div>
          </div>

          <div className="flex items-center gap-2">
            {/* Sleep Timer Pre-Arm / Selector */}
            <div className="relative shrink-0">
              <button
                type="button"
                onClick={() => setShowMixerTimerMenu((p) => !p)}
                className={`px-3 py-1.5 rounded-xl text-xs font-bold flex items-center gap-1.5 transition-all cursor-pointer shadow-2xs border ${
                  sleepTimer.minutes !== null
                    ? sleepTimer.isFading
                      ? 'bg-purple-100 dark:bg-purple-950/50 text-purple-900 dark:text-purple-200 border-purple-400 animate-pulse'
                      : 'bg-amber-100 dark:bg-amber-950/50 text-amber-900 dark:text-amber-200 border-amber-400'
                    : 'bg-white/80 dark:bg-white/10 hover:bg-white dark:hover:bg-white/20 border-amber-900/15 dark:border-white/20 text-slate-700 dark:text-slate-200'
                }`}
                title={t('Set sleep timer with gentle 30s sensory fade-out')}
                aria-label={t('Sleep timer')}
              >
                <Clock className={`w-3.5 h-3.5 ${sleepTimer.minutes !== null ? 'animate-spin text-amber-600 dark:text-amber-400' : ''}`} style={sleepTimer.minutes !== null ? { animationDuration: '6s' } : undefined} />
                {sleepTimer.secondsLeft !== null ? (
                  <span className="font-mono text-[11px] font-black tabular-nums">
                    {sleepTimer.isFading ? t('Fading out...') : formatCountdown(sleepTimer.secondsLeft)}
                  </span>
                ) : (
                  <span className="hidden sm:inline">{t('Sleep Timer')}</span>
                )}
                <ChevronDown className="w-3 h-3 opacity-60" />
              </button>

              {showMixerTimerMenu && (
                <div 
                  className="absolute right-0 top-full mt-1.5 z-40 bg-white dark:bg-[#1E1933] rounded-xl border border-amber-200 dark:border-white/15 shadow-xl p-1.5 flex flex-col min-w-[135px] animate-in fade-in zoom-in-95 duration-100"
                  onClick={(e) => e.stopPropagation()}
                >
                  <div className="text-[10px] font-black uppercase text-amber-800/70 dark:text-amber-300/70 px-2 py-1">
                    {t('Auto Stop & Fade')}
                  </div>
                  {[15, 30, 45, 60].map((mins) => {
                    const isSelected = sleepTimer.minutes === mins;
                    return (
                      <button
                        key={mins}
                        type="button"
                        onClick={() => {
                          setSoundscapeSleepTimer(isSelected ? null : mins);
                          setShowMixerTimerMenu(false);
                        }}
                        className={`text-left text-xs font-bold px-2.5 py-1.5 rounded-lg transition-colors cursor-pointer flex items-center justify-between ${
                          isSelected
                            ? 'bg-amber-100 dark:bg-amber-900/40 text-amber-900 dark:text-amber-200 font-black'
                            : 'hover:bg-amber-50 dark:hover:bg-white/10 text-slate-700 dark:text-slate-200'
                        }`}
                      >
                        <span>{mins} {t('mins')}</span>
                        {isSelected && <span className="w-1.5 h-1.5 rounded-full bg-amber-500" />}
                      </button>
                    );
                  })}
                  {sleepTimer.minutes !== null && (
                    <button
                      type="button"
                      onClick={() => {
                        setSoundscapeSleepTimer(null);
                        setShowMixerTimerMenu(false);
                      }}
                      className="text-left text-xs font-bold px-2.5 py-1.5 rounded-lg text-rose-600 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/30 transition-colors cursor-pointer border-t border-slate-100 dark:border-white/10 mt-1 pt-1.5"
                    >
                      {t('Turn Off Timer')}
                    </button>
                  )}
                </div>
              )}
            </div>

            <button
              type="button"
              onClick={() => setIsNightMode(!isNightMode)}
              aria-label={isNightMode ? 'Switch to Warm Cream Day' : 'Switch to Midnight Sky'}
              className="px-3 py-1.5 rounded-xl text-xs font-bold flex items-center gap-1.5 transition-all cursor-pointer bg-white/80 dark:bg-white/10 hover:bg-white dark:hover:bg-white/20 border border-amber-900/15 dark:border-white/20 text-slate-700 dark:text-slate-200 shadow-2xs"
            >
              {isNightMode ? (
                <>
                  <Sun className="w-3.5 h-3.5 text-amber-400" />
                  <span className="hidden sm:inline">{t('Daylight')}</span>
                </>
              ) : (
                <>
                  <Moon className="w-3.5 h-3.5 text-indigo-500" />
                  <span className="hidden sm:inline">{t('Night Sky')}</span>
                </>
              )}
            </button>
          </div>
        </div>
      ) : (
        /* Active Top Sound Mixer Console */
        <div className={`mb-3 sm:mb-5 rounded-2xl ${embedded ? 'p-2 sm:p-3.5' : 'p-3 sm:p-4'} transition-all duration-300 border-2 bg-amber-500/10 dark:bg-white/5 border-amber-400/50 dark:border-amber-400/30 shadow-xs`}>
          {/* Mixer Console Header */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 mb-3 pb-2.5 border-b border-amber-900/10 dark:border-white/10">
            {/* Top Row on mobile / Left side on desktop: Title + Primary Play/Pause & Stop on mobile */}
            <div className="flex items-center justify-between gap-2 w-full sm:w-auto">
              <div className="flex items-center gap-2 min-w-0">
                <span className="relative flex h-2.5 w-2.5 shrink-0">
                  <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-amber-400 opacity-75" />
                  <span className="relative inline-flex rounded-full h-2.5 w-2.5 bg-amber-500" />
                </span>
                <div className="flex items-baseline gap-1.5 min-w-0">
                  <h3 className="text-xs sm:text-sm font-black whitespace-nowrap text-amber-950 dark:text-amber-200 uppercase">
                    {t('Soundscape Mixer')}
                  </h3>
                  <span className="hidden sm:inline text-[11px] font-bold text-amber-800/80 dark:text-amber-300/80">
                    {isPremium 
                      ? `(${activeSoundIds.length} ${t('layers')})` 
                      : `(1 ${t('active')})`}
                  </span>
                </div>
              </div>

              {/* Mobile-only primary action buttons */}
              <div className="flex sm:hidden items-center gap-1.5 shrink-0">
                <button
                  type="button"
                  onClick={() => {
                    triggerHaptic('light');
                    togglePauseSoundscapes();
                  }}
                  aria-label={isMixPaused ? t('Resume Sound Mix') : t('Pause Sound Mix')}
                  className={`px-2.5 py-1.5 rounded-xl font-black text-xs cursor-pointer shadow-xs transition-all flex items-center gap-1 shrink-0 active:scale-95 ${
                    isMixPaused
                      ? 'bg-amber-500 hover:bg-amber-600 text-amber-950 ring-2 ring-amber-400/60 animate-pulse'
                      : 'bg-white/90 dark:bg-white/10 hover:bg-white dark:hover:bg-white/20 border border-amber-900/15 dark:border-white/20 text-slate-700 dark:text-slate-200'
                  }`}
                >
                  {isMixPaused ? (
                    <>
                      <Play className="w-3.5 h-3.5 fill-current" aria-hidden="true" />
                      <span>{t('Resume')}</span>
                    </>
                  ) : (
                    <>
                      <Pause className="w-3.5 h-3.5 fill-current" aria-hidden="true" />
                      <span>{t('Pause')}</span>
                    </>
                  )}
                </button>

                <button
                  type="button"
                  onClick={() => stopSoundscape()}
                  aria-label={t('Stop All Sounds')}
                  className="px-2.5 py-1.5 rounded-xl bg-rose-500 hover:bg-rose-600 text-white font-black text-xs cursor-pointer shadow-xs transition-colors flex items-center gap-1 shrink-0 active:scale-95"
                >
                  <Square className="w-3.5 h-3.5 fill-current" aria-hidden="true" />
                  <span>{t('Stop')}</span>
                </button>
              </div>
            </div>

            {/* Controls Row: Save Blend, Timer, Theme (plus desktop Pause & Stop) */}
            <div className="flex items-center justify-between sm:justify-end gap-1.5 sm:gap-2 flex-wrap">
              <div className="flex items-center gap-1.5">
                {/* Save Blend Button */}
                {activeSoundIds.length > 0 && (
                  <button
                    type="button"
                    onClick={handleOpenAddBlendModal}
                    className="px-2.5 py-1 sm:py-1.5 rounded-xl text-xs font-bold flex items-center gap-1.5 transition-all cursor-pointer bg-amber-500/20 hover:bg-amber-500/30 border border-amber-400/50 text-amber-950 dark:text-amber-200 shadow-2xs active:scale-95"
                    title={t('Save this mix as a favorite blend')}
                  >
                    <Plus className="w-3.5 h-3.5" />
                    <span>{t('Save Blend')}</span>
                  </button>
                )}

                {/* Active Sleep Timer & Countdown */}
                <div className="relative shrink-0">
                  <button
                    type="button"
                    onClick={() => setShowMixerTimerMenu((p) => !p)}
                    className={`px-2.5 py-1 sm:py-1.5 rounded-xl text-xs font-bold flex items-center gap-1.5 transition-all cursor-pointer shadow-2xs active:scale-95 border ${
                      sleepTimer.minutes !== null
                        ? sleepTimer.isFading
                          ? 'bg-purple-100 dark:bg-purple-950/50 text-purple-900 dark:text-purple-200 border-purple-400 animate-pulse'
                          : 'bg-amber-100 dark:bg-amber-950/50 text-amber-900 dark:text-amber-200 border-amber-400 font-black'
                        : 'bg-white/80 dark:bg-white/10 hover:bg-white dark:hover:bg-white/20 border-amber-900/15 dark:border-white/20 text-slate-700 dark:text-slate-200'
                    }`}
                    title={t('Automatic shut-off timer with gentle fade-out')}
                    aria-label={t('Sleep timer')}
                  >
                    <Clock className={`w-3.5 h-3.5 ${sleepTimer.minutes !== null ? 'animate-spin text-amber-600 dark:text-amber-400' : ''}`} style={sleepTimer.minutes !== null ? { animationDuration: '6s' } : undefined} />
                    {sleepTimer.secondsLeft !== null ? (
                      <span className="font-mono text-[11px] font-black tabular-nums">
                        {sleepTimer.isFading ? t('Fading...') : formatCountdown(sleepTimer.secondsLeft)}
                      </span>
                    ) : (
                      <span>{t('Timer')}</span>
                    )}
                    <ChevronDown className="w-3 h-3 opacity-60" />
                  </button>

                  {showMixerTimerMenu && (
                    <div 
                      className="absolute left-0 sm:left-auto sm:right-0 top-full mt-1.5 z-40 bg-white dark:bg-[#1E1933] rounded-xl border border-amber-200 dark:border-white/15 shadow-xl p-1.5 flex flex-col min-w-[135px] animate-in fade-in zoom-in-95 duration-100"
                      onClick={(e) => e.stopPropagation()}
                    >
                      <div className="text-[10px] font-black uppercase text-amber-800/70 dark:text-amber-300/70 px-2 py-1">
                        {t('Auto Stop & Fade')}
                      </div>
                      {[15, 30, 45, 60].map((mins) => {
                        const isSelected = sleepTimer.minutes === mins;
                        return (
                          <button
                            key={mins}
                            type="button"
                            onClick={() => {
                              setSoundscapeSleepTimer(isSelected ? null : mins);
                              setShowMixerTimerMenu(false);
                            }}
                            className={`text-left text-xs font-bold px-2.5 py-1.5 rounded-lg transition-colors cursor-pointer flex items-center justify-between ${
                              isSelected
                                ? 'bg-amber-100 dark:bg-amber-900/40 text-amber-900 dark:text-amber-200 font-black'
                                : 'hover:bg-amber-50 dark:hover:bg-white/10 text-slate-700 dark:text-slate-200'
                            }`}
                          >
                            <span>{mins} {t('mins')}</span>
                            {isSelected && <span className="w-1.5 h-1.5 rounded-full bg-amber-500" />}
                          </button>
                        );
                      })}
                      {sleepTimer.minutes !== null && (
                        <button
                          type="button"
                          onClick={() => {
                            setSoundscapeSleepTimer(null);
                            setShowMixerTimerMenu(false);
                          }}
                          className="text-left text-xs font-bold px-2.5 py-1.5 rounded-lg text-rose-600 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/30 transition-colors cursor-pointer border-t border-slate-100 dark:border-white/10 mt-1 pt-1.5"
                        >
                          {t('Turn Off Timer')}
                        </button>
                      )}
                    </div>
                  )}
                </div>

                {/* Theme Toggle */}
                <button
                  type="button"
                  onClick={() => setIsNightMode(!isNightMode)}
                  aria-label={isNightMode ? 'Switch to Warm Cream Day' : 'Switch to Midnight Sky'}
                  className="px-2.5 py-1 sm:py-1.5 rounded-xl text-xs font-bold flex items-center gap-1.5 transition-all cursor-pointer bg-white/80 dark:bg-white/10 hover:bg-white dark:hover:bg-white/20 border border-amber-900/15 dark:border-white/20 text-slate-700 dark:text-slate-200 shadow-2xs"
                >
                  {isNightMode ? (
                    <>
                      <Sun className="w-3.5 h-3.5 text-amber-400" />
                      <span className="hidden sm:inline">{t('Daylight')}</span>
                    </>
                  ) : (
                    <>
                      <Moon className="w-3.5 h-3.5 text-indigo-500" />
                      <span className="hidden sm:inline">{t('Night Sky')}</span>
                    </>
                  )}
                </button>
              </div>

              {/* Desktop Pause & Stop All Buttons */}
              <div className="hidden sm:flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => {
                    triggerHaptic('light');
                    togglePauseSoundscapes();
                  }}
                  aria-label={isMixPaused ? t('Resume Sound Mix') : t('Pause Sound Mix')}
                  className={`px-3 py-1.5 rounded-xl font-black text-xs cursor-pointer shadow-xs transition-all flex items-center gap-1.5 shrink-0 active:scale-95 ${
                    isMixPaused
                      ? 'bg-amber-500 hover:bg-amber-600 text-amber-950 ring-2 ring-amber-400/60 animate-pulse'
                      : 'bg-white/80 dark:bg-white/10 hover:bg-white dark:hover:bg-white/20 border border-amber-900/15 dark:border-white/20 text-slate-700 dark:text-slate-200'
                  }`}
                  title={isMixPaused ? t('Resume playback of all active tracks') : t('Temporarily pause all tracks without clearing your mix')}
                >
                  {isMixPaused ? (
                    <>
                      <Play className="w-3.5 h-3.5 fill-current" aria-hidden="true" />
                      <span>{t('Resume Mix')}</span>
                    </>
                  ) : (
                    <>
                      <Pause className="w-3.5 h-3.5 fill-current" aria-hidden="true" />
                      <span>{t('Pause Mix')}</span>
                    </>
                  )}
                </button>

                <button
                  type="button"
                  onClick={() => stopSoundscape()}
                  aria-label={t('Stop All Sounds')}
                  className="px-3 py-1.5 rounded-xl bg-rose-500 hover:bg-rose-600 text-white font-black text-xs cursor-pointer shadow-xs transition-colors flex items-center gap-1.5 shrink-0 active:scale-95"
                >
                  <Square className="w-3.5 h-3.5 fill-current" aria-hidden="true" />
                  <span>{t('Stop All')}</span>
                </button>
              </div>
            </div>
          </div>

          {/* Master Mix Volume Control Bar */}
          <div className="flex items-center justify-between gap-3 px-3 py-2 rounded-xl bg-amber-500/10 dark:bg-white/5 border border-amber-300/40 dark:border-white/10">
            <div className="flex items-center gap-2 text-xs font-bold text-amber-950 dark:text-amber-200 shrink-0">
              <Volume2 className="w-4 h-4 text-amber-600 dark:text-amber-400" />
              <span>{t('Master Volume')}</span>
            </div>
            <div className="flex items-center gap-2.5 flex-1 max-w-xs sm:max-w-sm">
              <input
                type="range"
                min="0.0"
                max="1.0"
                step="0.01"
                value={masterVolume}
                onChange={(e) => {
                  const val = parseFloat(e.target.value);
                  setMasterVolume(val);
                  setMasterSoundscapeVolume(val);
                }}
                aria-label={t('Master Volume')}
                className="w-full accent-amber-600 dark:accent-amber-400 cursor-pointer h-2.5 bg-amber-200/80 dark:bg-white/20 rounded-lg touch-pan-x"
              />
              <span className="font-mono text-xs font-black text-amber-800 dark:text-amber-300 w-10 text-right shrink-0">
                {Math.round(masterVolume * 100)}%
              </span>
            </div>
          </div>

          {/* Active Sound Volume Channel Strips */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
            {activeSoundIds.map((id) => {
              const item = SOUND_HONEYCOMB_CATALOG.find((s) => s.id === id);
              const vol = soundVolumes[id] ?? getSavedSoundscapeVolume(id);

              return (
                <div
                  key={id}
                  className="flex items-center gap-2 p-2 sm:p-2.5 rounded-xl bg-white/90 dark:bg-[#1E1933] border border-amber-200/90 dark:border-white/10 shadow-2xs transition-all hover:border-amber-400"
                >
                  {/* Mini Sound Indicator */}
                  <div className="w-8 h-8 rounded-lg bg-amber-100/90 dark:bg-amber-400/15 flex items-center justify-center text-amber-900 dark:text-amber-300 shrink-0 border border-amber-300/40">
                    {item?.freqHz ? (
                      <span className="text-[10px] font-black">{item.freqHz}Hz</span>
                    ) : item?.icon ? (
                      <div className="scale-65 origin-center">{item.icon(true)}</div>
                    ) : (
                      <Volume2 className="w-3.5 h-3.5" />
                    )}
                  </div>

                  {/* Sound Name & Volume Slider */}
                  <div className="flex flex-col min-w-0 flex-1">
                    <div className="flex items-center justify-between text-xs leading-tight mb-1">
                      <span className="font-bold text-slate-800 dark:text-slate-100 truncate pr-1">
                        {t(item?.name || id)}
                      </span>
                      <span className="font-mono text-[11px] font-black text-amber-700 dark:text-amber-300 shrink-0">
                        {Math.round(vol * 100)}%
                      </span>
                    </div>
                    <input
                      type="range"
                      min="0.0"
                      max="1.0"
                      step="0.01"
                      value={vol}
                      aria-label={`${t(item?.name || id)} ${t('Volume')}`}
                      onInput={(e) => {
                        const val = parseFloat((e.target as HTMLInputElement).value);
                        onVolumeChange(id, val);
                        setSoundscapeVolume(val, id);
                      }}
                      onChange={(e) => {
                        const val = parseFloat(e.target.value);
                        onVolumeChange(id, val);
                        setSoundscapeVolume(val, id);
                      }}
                      className="w-full accent-amber-600 dark:accent-amber-400 cursor-pointer h-3 py-1 bg-amber-200/70 dark:bg-white/15 rounded-lg touch-pan-x"
                    />
                  </div>

                  {/* Individual Actions: Favorite Star & Stop Remove Button */}
                  <div className="flex items-center gap-1 shrink-0">
                    <button
                      type="button"
                      onClick={() => toggleFavoriteSound(id)}
                      aria-label={favoriteSoundIds.includes(id) ? `${t('Remove')} ${t(item?.name || id)} ${t('from favorites')}` : `${t('Add')} ${t(item?.name || id)} ${t('to favorites')}`}
                      className={`w-7 h-7 rounded-lg flex items-center justify-center cursor-pointer transition-colors ${
                        favoriteSoundIds.includes(id)
                          ? 'bg-amber-100 dark:bg-amber-400/25 text-amber-600 dark:text-amber-400'
                          : 'bg-slate-100 dark:bg-white/10 hover:bg-amber-100 text-slate-400 dark:text-slate-400'
                      }`}
                      title={favoriteSoundIds.includes(id) ? t('Remove from favorites') : t('Add to favorites')}
                    >
                      <Star className={`w-3.5 h-3.5 ${favoriteSoundIds.includes(id) ? 'fill-current' : ''}`} />
                    </button>
                    <button
                      type="button"
                      onClick={() => stopSoundscape(id)}
                      aria-label={`${t('Stop')} ${t(item?.name || id)}`}
                      className="w-7 h-7 rounded-lg bg-slate-100 dark:bg-white/10 hover:bg-rose-500 hover:text-white text-slate-500 dark:text-slate-300 flex items-center justify-center cursor-pointer transition-colors shrink-0"
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>

          {/* Free User Soundscape Mixer Upgrade Banner */}
          {!isPremium && (
            <div 
              onClick={() => onTriggerUpgrade?.(t('Upgrade to BeeYou Plus to blend unlimited calming sound layers simultaneously with individual volume sliders!'))}
              className="mt-2.5 p-2 px-3 rounded-xl bg-amber-500/15 hover:bg-amber-500/25 border border-amber-400/60 flex items-center justify-between gap-2 cursor-pointer transition-all"
            >
              <div className="flex items-center gap-1.5 text-xs text-amber-950 dark:text-amber-200 font-bold">
                <Crown className="w-3.5 h-3.5 text-amber-600 dark:text-amber-400 shrink-0" />
                <span>{t('Free tier plays 1 sound at a time. Tap to unlock unlimited sound blending with BeeYou Plus!')}</span>
              </div>
              <span className="text-[10px] font-black uppercase text-amber-800 dark:text-amber-300 bg-amber-200/80 dark:bg-amber-400/20 px-2 py-0.5 rounded-full shrink-0">
                Plus
              </span>
            </div>
          )}
        </div>
      )}

      {/* ── 1-TAP CALMING SOUNDSCAPE BLENDS ── */}
      <div className="mb-3.5 shrink-0">
        <div className="flex items-center justify-between mb-2">
          <span className="text-xs font-bold text-amber-950 dark:text-amber-200 flex items-center gap-1.5">
            <SlidersHorizontal className="w-3.5 h-3.5 text-amber-500" />
            <span>{t('1-Tap Calming Soundscape Blends')}</span>
          </span>
          <span className="text-[10px] font-bold text-slate-500 dark:text-slate-400 flex items-center gap-1">
            {isPremium ? (
              <span>{t('Sound Blends Unlocked')}</span>
            ) : (
              <span className="flex items-center gap-1">
                <span>{t('Plus Only')}</span>
                <Crown className="w-3 h-3 text-amber-500 inline" />
              </span>
            )}
          </span>
        </div>

        <div className="flex items-stretch gap-2.5 overflow-x-auto no-scrollbar pb-1.5">
          {/* ── ADD A FAVORITE BLEND CARD ── */}
          <button
            type="button"
            onClick={handleOpenAddBlendModal}
            className="p-2.5 rounded-2xl border-2 border-dashed border-amber-400/80 hover:border-amber-500 dark:border-amber-400/40 dark:hover:border-amber-400 bg-amber-500/5 hover:bg-amber-500/15 dark:bg-amber-500/10 text-left transition-all cursor-pointer flex flex-col justify-between gap-2 shadow-2xs active:scale-95 min-w-[145px] sm:min-w-[165px] shrink-0"
            title={t('Create and save a new favorite soundscape blend')}
          >
            <div className="flex items-center justify-between">
              <div className="w-7 h-7 rounded-xl bg-amber-500/20 text-amber-700 dark:text-amber-300 flex items-center justify-center">
                <Plus className="w-4 h-4" />
              </div>
              <div className="flex items-center gap-1 text-[10px] font-black text-amber-700 dark:text-amber-300 uppercase tracking-wider">
                <Star className="w-3 h-3 fill-amber-400 text-amber-500" />
                <span>{t('Blend')}</span>
              </div>
            </div>
            <div>
              <div className="text-xs font-black text-amber-950 dark:text-amber-200">
                + {t('Add Favorite Blend')}
              </div>
              <div className="text-[10px] text-amber-800/70 dark:text-amber-300/70 font-medium truncate">
                {activeSoundIds.length > 0 
                  ? `${activeSoundIds.length} ${t('layers playing')}` 
                  : t('Save custom mix')}
              </div>
            </div>
          </button>

          {/* ── USER'S CUSTOM FAVORITE BLENDS ── */}
          {customBlends.map((preset) => {
            const isPresetActive = isPremium && preset.soundIds.every(sid => activeSoundIds.includes(sid));

            return (
              <div
                key={preset.id}
                className={`relative group p-2.5 rounded-2xl border-2 text-left transition-all cursor-pointer flex flex-col justify-between gap-1 shadow-2xs active:scale-95 min-w-[145px] sm:min-w-[165px] shrink-0 ${
                  isPresetActive
                    ? 'bg-amber-400/20 border-amber-500 ring-2 ring-amber-400/50'
                    : 'bg-white/80 dark:bg-white/5 border-amber-200/80 dark:border-white/10 hover:border-amber-400'
                }`}
                onClick={() => applyPreset(preset)}
                role="button"
                tabIndex={0}
                title={preset.description}
              >
                <div className="flex items-center justify-between">
                  <div className="w-7 h-7 rounded-xl bg-amber-500/10 dark:bg-amber-400/10 flex items-center justify-center">
                    {getPresetIconComponent(preset.icon, preset.id)}
                  </div>
                    <div className="flex items-center gap-1">
                      <span className="text-[9px] font-black px-1.5 py-0.2 rounded-full bg-amber-400/20 text-amber-800 dark:text-amber-300 uppercase tracking-tight flex items-center gap-0.5">
                        <Star className="w-2.5 h-2.5 fill-amber-400 text-amber-500" />
                        {t('Favorite')}
                      </span>
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          handleOpenEditBlendModal(preset);
                        }}
                        aria-label={`${t('Edit')} ${preset.name}`}
                        className="w-5 h-5 rounded-md hover:bg-amber-500 hover:text-white text-slate-400 dark:text-slate-500 flex items-center justify-center transition-colors cursor-pointer"
                        title={t('Edit blend')}
                      >
                        <Edit3 className="w-3 h-3" />
                      </button>
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          deleteCustomBlend(preset.id);
                        }}
                        aria-label={`${t('Delete')} ${preset.name}`}
                        className="w-5 h-5 rounded-md hover:bg-rose-500 hover:text-white text-slate-400 dark:text-slate-500 flex items-center justify-center transition-colors cursor-pointer"
                        title={t('Delete custom blend')}
                      >
                        <Trash2 className="w-3 h-3" />
                      </button>
                    </div>
                </div>
                <div>
                  <div className="text-xs font-black text-slate-800 dark:text-slate-100 truncate">
                    {preset.name}
                  </div>
                  <div className="text-[10px] text-slate-500 dark:text-slate-400 font-medium truncate">
                    {preset.soundIds.length} {t('layers blended')}
                  </div>
                </div>
              </div>
            );
          })}

          {/* ── BUILT-IN CALMING PRESETS ── */}
          {SOUNDSCAPE_PRESETS.map((preset) => {
            const isPresetActive = isPremium && preset.soundIds.every(sid => activeSoundIds.includes(sid));

            return (
              <button
                key={preset.id}
                type="button"
                onClick={() => applyPreset(preset)}
                className={`p-2.5 rounded-2xl border-2 text-left transition-all cursor-pointer flex flex-col justify-between gap-1 shadow-2xs active:scale-95 min-w-[145px] sm:min-w-[165px] shrink-0 ${
                  isPresetActive
                    ? 'bg-amber-400/20 border-amber-500 ring-2 ring-amber-400/50'
                    : 'bg-white/80 dark:bg-white/5 border-amber-200/80 dark:border-white/10 hover:border-amber-400'
                }`}
                title={preset.description}
              >
                <div className="flex items-center justify-between">
                  <div className="w-7 h-7 rounded-xl bg-amber-500/10 dark:bg-amber-400/10 flex items-center justify-center">
                    {getPresetIconComponent(preset.icon, preset.id)}
                  </div>
                  {!isPremium && <Crown className="w-3 h-3 text-amber-500" />}
                </div>
                <div>
                  <div className="text-xs font-black text-slate-800 dark:text-slate-100 truncate">
                    {t(preset.name)}
                  </div>
                  <div className="text-[10px] text-slate-500 dark:text-slate-400 font-medium truncate">
                    {preset.soundIds.length} {t('layers blended')}
                  </div>
                </div>
              </button>
            );
          })}
        </div>
      </div>

      {/* ── CATEGORY GROUP TABS (All, Favorites, Ambiance, Animal, City, Focus) ── */}
      <div className="flex items-center gap-1.5 sm:gap-2 overflow-x-auto no-scrollbar pb-3 mb-3 shrink-0 border-b border-amber-900/10 dark:border-white/10">
        {SOUND_CATEGORIES.map((tab) => {
          const isSelected = selectedCategory === tab.id;
          const count = getCategoryCount(tab.id);
          const IconComp = tab.icon;

          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => setSelectedCategory(tab.id)}
              className={`px-3 py-1.5 rounded-full text-xs font-bold whitespace-nowrap cursor-pointer transition-all flex items-center gap-1.5 shrink-0 ${
                isSelected
                  ? 'bg-amber-500 text-amber-950 shadow-sm ring-2 ring-amber-400/60 font-black scale-102'
                  : isNightMode
                  ? 'bg-white/10 text-slate-300 hover:bg-white/15 hover:text-white border border-white/10'
                  : 'bg-amber-900/5 text-slate-700 hover:bg-amber-900/10 hover:text-slate-900 border border-amber-900/10'
              }`}
            >
              <IconComp className={`w-3.5 h-3.5 ${isSelected ? 'text-amber-950' : tab.id === 'favorites' ? 'text-amber-500 fill-amber-400/30' : isNightMode ? 'text-amber-400' : 'text-amber-700'}`} />
              <span>{t(tab.label)}</span>
              <span
                className={`text-[10px] px-1.5 py-0.2 rounded-full font-mono font-black ${
                  isSelected
                    ? 'bg-amber-950/20 text-amber-950'
                    : isNightMode
                    ? 'bg-white/10 text-slate-400'
                    : 'bg-amber-900/10 text-slate-600'
                }`}
              >
                {count}
              </span>
            </button>
          );
        })}
      </div>

      {/* ── THE HONEYCOMB PODS GRID (Zero cords, zero chimes) ── */}
      <div className="grid grid-cols-3 sm:grid-cols-4 md:grid-cols-6 lg:grid-cols-8 gap-x-3 sm:gap-x-4 gap-y-4 sm:gap-y-5 justify-items-center py-2 pb-6">
        {displayedSounds.length === 0 && selectedCategory === 'favorites' ? (
          <div className="col-span-full py-10 px-4 flex flex-col items-center justify-center text-center">
            <div className="w-12 h-12 rounded-2xl bg-amber-500/15 dark:bg-amber-400/15 flex items-center justify-center text-amber-600 dark:text-amber-400 mb-3 border border-amber-500/20">
              <Star className="w-6 h-6" />
            </div>
            <h4 className="text-sm font-black text-slate-800 dark:text-slate-100 mb-1">
              {t('No Favorite Sounds Yet')}
            </h4>
            <p className="text-xs text-slate-500 dark:text-slate-400 max-w-xs mb-4">
              {t('Tap the star icon on any sound pod to save your favorite sounds here for quick 1-tap access.')}
            </p>
            <button
              type="button"
              onClick={() => setSelectedCategory('all')}
              className="px-4 py-2 rounded-xl bg-amber-500 hover:bg-amber-600 text-amber-950 font-bold text-xs cursor-pointer shadow-xs transition-all active:scale-95"
            >
              {t('Explore All Sounds')}
            </button>
          </div>
        ) : (
          displayedSounds.map((item) => {
            const isPlaying = activeSoundIds.includes(item.id);
            const isFavorite = favoriteSoundIds.includes(item.id);

            return (
              <div key={item.id} className="relative flex flex-col items-center group w-full max-w-[88px]">
                {/* Favorite Star Button over pod */}
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    toggleFavoriteSound(item.id);
                  }}
                  aria-label={isFavorite ? `${t('Remove')} ${t(item.name)} ${t('from favorites')}` : `${t('Add')} ${t(item.name)} ${t('to favorites')}`}
                  className={`absolute top-0.5 left-2 sm:left-1 z-30 w-5 h-5 rounded-full flex items-center justify-center transition-all cursor-pointer ${
                    isFavorite
                      ? 'bg-amber-400 text-amber-950 shadow-xs scale-100 ring-1.5 ring-white dark:ring-[#151226]'
                      : 'bg-white/85 dark:bg-black/50 text-slate-400 hover:text-amber-500 hover:scale-110 opacity-35 group-hover:opacity-100 focus-visible:opacity-100'
                  }`}
                  title={isFavorite ? t('Favorited sound') : t('Star to favorite')}
                >
                  <Star className={`w-3 h-3 ${isFavorite ? 'fill-current' : ''}`} />
                </button>

                {/* Tactile Honeycomb Pod Button */}
                <button
                  type="button"
                  onClick={() => toggleSound(item.id)}
                  aria-label={`${item.name} sound pod. ${isPlaying ? 'Currently playing' : 'Tap to play'}`}
                  aria-pressed={isPlaying}
                  className={`relative w-[70px] h-[78px] sm:w-[76px] sm:h-[84px] flex items-center justify-center p-2 cursor-pointer transition-all duration-300 transform active:scale-92 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-amber-400 ${
                    isPlaying
                      ? 'drop-shadow-[0_0_16px_rgba(245,158,11,0.65)] text-[#451A03] scale-105'
                      : isNightMode
                      ? 'drop-shadow-[0_3px_6px_rgba(0,0,0,0.35)] text-[#D8CFE8] hover:text-white hover:scale-103'
                      : 'drop-shadow-[0_2px_4px_rgba(120,94,58,0.08)] text-[#6B512F] hover:text-[#451A03] hover:scale-103'
                  }`}
                >
                  {!isPremium && !FREE_SOUNDSCAPE_IDS.includes(item.id) && (
                    <span className="absolute top-1 right-1 z-20 px-1.5 py-0.5 rounded-full bg-amber-400 text-amber-950 text-[9px] font-bold shadow-2xs">
                      Plus
                    </span>
                  )}
                  {/* Custom Themed Pod Background Shape */}
                  <ThemedSoundPodShape
                    id={item.id}
                    isPlaying={isPlaying}
                    type={item.type}
                    isNightMode={isNightMode}
                    themeCategory={activeThemeCategory}
                  />

                  {/* Content: Frequency Number or Vector Icon */}
                  <div className="relative z-10 flex items-center justify-center pointer-events-none">
                    {item.freqHz ? (
                      <div className="flex flex-col items-center justify-center leading-none select-none">
                        <span className="text-sm sm:text-base font-black tracking-tight">{item.freqHz}</span>
                        <span className="text-[9px] font-bold opacity-85 mt-0.5">Hz</span>
                      </div>
                    ) : (
                      item.icon(isPlaying)
                    )}
                  </div>
                </button>

                {/* Just Icon & Name At Bottom */}
                <span 
                  className={`mt-1.5 text-center text-xs sm:text-[13px] leading-tight transition-colors line-clamp-2 px-1 select-none max-w-[82px] sm:max-w-[90px] ${
                    isPlaying 
                      ? isNightMode
                        ? 'font-black text-amber-300 drop-shadow-[0_1px_3px_rgba(251,191,36,0.5)]'
                        : 'font-black text-amber-950'
                      : isNightMode 
                      ? 'font-semibold text-slate-300 group-hover:text-white' 
                      : 'font-bold text-slate-700 group-hover:text-slate-950'
                  }`}
                >
                  {t(item.name)}
                </span>
              </div>
            );
          })
        )}
      </div>

      {/* Bottom clearance spacer for safe mobile scrolling */}
      <div className="h-28 sm:h-10 shrink-0 pointer-events-none" aria-hidden="true" />

      {/* ── CREATE / SAVE FAVORITE BLEND MODAL ── */}
      {isAddBlendModalOpen && (
        <div 
          className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-black/60 backdrop-blur-xs animate-in fade-in duration-200"
          role="dialog"
          aria-modal="true"
          aria-labelledby="add-blend-modal-title"
        >
          <div 
            className="w-full max-w-lg bg-[#FCF9F2] dark:bg-[#1A162B] text-slate-800 dark:text-slate-100 rounded-3xl p-5 sm:p-6 shadow-2xl border-2 border-amber-300/80 dark:border-white/10 flex flex-col max-h-[90vh] overflow-hidden"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Modal Header */}
            <div className="flex items-center justify-between pb-3 border-b border-amber-900/10 dark:border-white/10 shrink-0">
              <div className="flex items-center gap-2.5">
                <div className="w-8 h-8 rounded-xl bg-amber-500/20 text-amber-700 dark:text-amber-300 flex items-center justify-center">
                  <Star className="w-4 h-4 fill-amber-400 text-amber-500" />
                </div>
                <div>
                  <h3 id="add-blend-modal-title" className="text-sm sm:text-base font-black text-slate-900 dark:text-white">
                    {editingBlendId ? t('Edit Favorite Blend') : t('Add Favorite Blend')}
                  </h3>
                  <p className="text-[11px] text-slate-500 dark:text-slate-400">
                    {editingBlendId ? t('Update your sound mix, icons, and volume balances') : t('Save a custom sound mix for 1-tap sensory relaxation')}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setIsAddBlendModalOpen(false)}
                className="w-8 h-8 rounded-xl bg-slate-100 dark:bg-white/10 hover:bg-slate-200 dark:hover:bg-white/20 text-slate-500 dark:text-slate-300 flex items-center justify-center cursor-pointer transition-colors"
                aria-label={t('Close')}
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Modal Scrollable Body */}
            <div className="flex-1 overflow-y-auto py-4 space-y-4 pr-1">
              {/* Blend Name Input */}
              <div>
                <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1.5">
                  {t('Blend Name')}
                </label>
                <input
                  type="text"
                  value={newBlendName}
                  onChange={(e) => setNewBlendName(e.target.value)}
                  placeholder={t('e.g. Cozy Nightfall, Rain & Fire')}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-amber-300 dark:border-white/20 bg-white dark:bg-black/30 text-sm font-semibold text-slate-800 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-amber-500"
                  maxLength={40}
                />
              </div>

              {/* Blend Icon Picker */}
              <div>
                <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1.5">
                  {t('Choose an Icon')}
                </label>
                <div className="flex items-center gap-2 overflow-x-auto no-scrollbar pb-1">
                  {BLEND_ICON_OPTIONS.map((opt) => {
                    const isSelected = newBlendIcon === opt.id;
                    const IconComp = opt.icon;
                    return (
                      <button
                        key={opt.id}
                        type="button"
                        onClick={() => setNewBlendIcon(opt.id)}
                        className={`w-9 h-9 rounded-xl flex items-center justify-center cursor-pointer transition-all shrink-0 ${
                          isSelected
                            ? 'bg-amber-500 text-amber-950 ring-2 ring-amber-400 scale-105 shadow-xs'
                            : 'bg-white dark:bg-white/10 text-slate-600 dark:text-slate-300 hover:bg-amber-100'
                        }`}
                        title={opt.label}
                        aria-label={opt.label}
                      >
                        <IconComp className="w-4 h-4" />
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Selected Sound Layers with Volume Sliders */}
              <div>
                <div className="flex items-center justify-between mb-1.5">
                  <label className="text-xs font-bold text-slate-700 dark:text-slate-300">
                    {t('Sound Layers')} ({newBlendSelectedSounds.length})
                  </label>
                  <span className="text-[11px] text-slate-400">
                    {t('2-4 sounds recommended')}
                  </span>
                </div>

                {newBlendSelectedSounds.length === 0 ? (
                  <div className="p-3 text-center rounded-xl bg-amber-500/10 text-xs text-amber-800 dark:text-amber-300 font-medium">
                    {t('Select at least one sound from the list below.')}
                  </div>
                ) : (
                  <div className="space-y-2">
                    {newBlendSelectedSounds.map((sid) => {
                      const item = SOUND_HONEYCOMB_CATALOG.find((s) => s.id === sid);
                      const vol = newBlendVolumes[sid] ?? 0.5;

                      return (
                        <div
                          key={sid}
                          className="p-2.5 rounded-xl bg-white dark:bg-white/5 border border-amber-200/80 dark:border-white/10 flex items-center gap-3 shadow-2xs"
                        >
                          <div className="w-7 h-7 rounded-lg bg-amber-100 dark:bg-amber-400/15 flex items-center justify-center text-amber-800 dark:text-amber-300 shrink-0">
                            {item?.icon ? (
                              <div className="scale-60 origin-center">{item.icon(true)}</div>
                            ) : (
                              <Volume2 className="w-3.5 h-3.5" />
                            )}
                          </div>
                          <div className="flex-1 min-w-0">
                            <div className="flex items-center justify-between text-xs font-bold mb-1">
                              <span className="truncate">{item?.name || sid}</span>
                              <span className="font-mono text-[11px] text-amber-700 dark:text-amber-300">
                                {Math.round(vol * 100)}%
                              </span>
                            </div>
                            <input
                              type="range"
                              min="0.1"
                              max="1.0"
                              step="0.05"
                              value={vol}
                              onChange={(e) => {
                                const val = parseFloat(e.target.value);
                                setNewBlendVolumes((prev) => ({ ...prev, [sid]: val }));
                              }}
                              className="w-full h-2 bg-amber-200/70 dark:bg-white/15 rounded-lg accent-amber-600 dark:accent-amber-400 cursor-pointer"
                              aria-label={`${item?.name || sid} volume`}
                            />
                          </div>
                          <button
                            type="button"
                            onClick={() => {
                              setNewBlendSelectedSounds((prev) => prev.filter((id) => id !== sid));
                            }}
                            className="w-6 h-6 rounded-lg text-slate-400 hover:text-rose-500 hover:bg-rose-50 dark:hover:bg-rose-950/40 flex items-center justify-center cursor-pointer transition-colors"
                            aria-label={`${t('Remove')} ${item?.name || sid}`}
                          >
                            <X className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>

              {/* Add More Sounds Dropdown / Quick Picker */}
              <div>
                <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1.5">
                  {t('Add Sounds to Blend')}
                </label>
                <div className="relative mb-2">
                  <Search className="w-3.5 h-3.5 absolute left-3 top-3 text-slate-400" />
                  <input
                    type="text"
                    value={catalogSearch}
                    onChange={(e) => setCatalogSearch(e.target.value)}
                    placeholder={t('Search sounds...')}
                    className="w-full pl-8 pr-3 py-1.5 rounded-xl border border-amber-200/80 dark:border-white/10 bg-white dark:bg-black/20 text-xs text-slate-800 dark:text-slate-100 focus:outline-none focus:ring-1 focus:ring-amber-500"
                  />
                </div>
                <div className="max-h-36 overflow-y-auto grid grid-cols-2 sm:grid-cols-3 gap-1.5 p-1 rounded-xl bg-amber-900/5 dark:bg-black/20 border border-amber-900/10 dark:border-white/10">
                  {SOUND_HONEYCOMB_CATALOG
                    .filter((s) => !newBlendSelectedSounds.includes(s.id))
                    .filter((s) => s.name.toLowerCase().includes(catalogSearch.toLowerCase()))
                    .map((item) => (
                      <button
                        key={item.id}
                        type="button"
                        onClick={() => {
                          setNewBlendSelectedSounds((prev) => [...prev, item.id]);
                          setNewBlendVolumes((prev) => ({ ...prev, [item.id]: 0.5 }));
                        }}
                        className="p-1.5 rounded-lg bg-white/80 dark:bg-white/5 hover:bg-amber-100 dark:hover:bg-amber-400/20 text-left text-xs font-medium text-slate-700 dark:text-slate-200 flex items-center gap-1.5 truncate cursor-pointer transition-colors border border-amber-200/50 dark:border-transparent"
                      >
                        <Plus className="w-3 h-3 text-amber-600 shrink-0" />
                        <span className="truncate">{item.name}</span>
                      </button>
                    ))}
                </div>
              </div>
            </div>

            {/* Modal Actions Footer */}
            <div className="pt-3 border-t border-amber-900/10 dark:border-white/10 flex items-center justify-end gap-2 shrink-0">
              <button
                type="button"
                onClick={() => setIsAddBlendModalOpen(false)}
                className="px-4 py-2 rounded-xl text-xs font-bold text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-white/10 cursor-pointer transition-colors"
              >
                {t('Cancel')}
              </button>
              <button
                type="button"
                onClick={handleSaveBlend}
                disabled={newBlendSelectedSounds.length === 0}
                className="px-5 py-2 rounded-xl bg-amber-500 hover:bg-amber-600 disabled:opacity-50 disabled:cursor-not-allowed text-amber-950 font-black text-xs flex items-center gap-1.5 shadow-sm active:scale-95 cursor-pointer transition-all"
              >
                <Star className="w-3.5 h-3.5 fill-current" />
                <span>{editingBlendId ? t('Save Changes') : t('Save Favorite Blend')}</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
