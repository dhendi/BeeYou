import React, { useState, useEffect, useCallback } from 'react';
import { useApp } from '../context/AppContext';
import {
  X,
  Volume2,
  Send,
  RotateCcw,
  Wind,
  CheckCircle2,
  Droplets,
  Heart,
  HelpCircle,
  Activity,
  Smile,
  AlertCircle,
} from 'lucide-react';
import { playChime } from '../utils/audio';
import { t } from '../services/translator';
import { useModalBackHandler } from '../services/modalBackHandler';
import {
  ChildPersonaSticker,
  BeeMascotSticker,
  DinoRexSticker,
  FrogMascotSticker,
  TurtlePottedFernSticker,
} from './icons/JournalStickers';

export type BodyZoneId = 'head' | 'chest' | 'tummy' | 'arms' | 'legs';

interface BodySensation {
  id: string;
  label: string;
  emoji: string;
  reliefTip: string;
  recommendedAction?: 'breathing' | 'water' | 'restroom' | 'fidget' | 'stretch';
}

interface BodyZoneConfig {
  id: BodyZoneId;
  label: string;
  badge: string;
  color: string;
  activeColor: string;
  borderColor: string;
  sensations: BodySensation[];
}

const BODY_ZONES: Record<BodyZoneId, BodyZoneConfig> = {
  head: {
    id: 'head',
    label: 'Head & Senses',
    badge: 'Head, Eyes, Ears',
    color: '#8b5cf6', // purple-500
    activeColor: 'bg-purple-100 dark:bg-purple-950/70 text-purple-900 dark:text-purple-200 border-purple-400',
    borderColor: 'border-purple-300',
    sensations: [
      {
        id: 'headache',
        label: 'Headache / Throbbing',
        emoji: '🤕',
        reliefTip: 'Dim bright overhead lights or put on sunglasses. Rest your head on a soft surface.',
      },
      {
        id: 'dizzy',
        label: 'Dizzy / Spinning Room',
        emoji: '💫',
        reliefTip: 'Sit or lie down flat right away. Sip cold water slowly.',
        recommendedAction: 'water',
      },
      {
        id: 'brain_fog',
        label: 'Brain Fog / Tired Mind',
        emoji: '🌫️',
        reliefTip: 'Take a 5-minute break from screens and schoolwork. Close eyes and rest.',
      },
      {
        id: 'too_loud',
        label: 'Too Loud / Ringing Ears',
        emoji: '🙉',
        reliefTip: 'Put on noise-cancelling headphones or step into a quiet hallway corner.',
      },
      {
        id: 'too_bright',
        label: 'Eyes Hurt / Too Bright',
        emoji: '🕶️',
        reliefTip: 'Look away from screens. Close your eyes and breathe gently.',
      },
    ],
  },
  chest: {
    id: 'chest',
    label: 'Chest & Breathing',
    badge: 'Heart, Lungs, Throat',
    color: '#f43f5e', // rose-500
    activeColor: 'bg-rose-100 dark:bg-rose-950/70 text-rose-900 dark:text-rose-200 border-rose-400',
    borderColor: 'border-rose-300',
    sensations: [
      {
        id: 'racing_heart',
        label: 'Heart Beating Fast',
        emoji: '💓',
        reliefTip: 'Try slow box breathing: in for 4 seconds, hold for 4, out for 4.',
        recommendedAction: 'breathing',
      },
      {
        id: 'tight_chest',
        label: 'Tight Chest / Hard to Breathe',
        emoji: '🫁',
        reliefTip: 'Loosen tight collar or jacket. Place a hand on your stomach and breathe slowly.',
        recommendedAction: 'breathing',
      },
      {
        id: 'lump_throat',
        label: 'Lump in Throat / Hard to Speak',
        emoji: '🤐',
        reliefTip: 'You do not have to speak out loud. Tap words on your app or take slow sips of water.',
        recommendedAction: 'water',
      },
      {
        id: 'heavy_chest',
        label: 'Heavy Chest / Anxious Sensation',
        emoji: '⚓',
        reliefTip: 'Wrap in a weighted blanket, hug a firm cushion, or ask a trusted caregiver for a squeeze hug.',
      },
    ],
  },
  tummy: {
    id: 'tummy',
    label: 'Tummy & Digestion',
    badge: 'Stomach & Belly',
    color: '#f59e0b', // amber-500
    activeColor: 'bg-amber-100 dark:bg-amber-950/70 text-amber-900 dark:text-amber-200 border-amber-400',
    borderColor: 'border-amber-300',
    sensations: [
      {
        id: 'need_bathroom',
        label: 'Need Bathroom / Full Bladder',
        emoji: '🚽',
        reliefTip: 'Do not wait or hold it! Head to the restroom right now.',
        recommendedAction: 'restroom',
      },
      {
        id: 'hungry',
        label: 'Hungry / Empty Belly',
        emoji: '🍎',
        reliefTip: 'Grab a safe, crunchy or familiar comfort snack to restore brain energy.',
      },
      {
        id: 'thirsty',
        label: 'Thirsty / Dry Mouth',
        emoji: '💧',
        reliefTip: 'Drink a full glass of cold water through a straw.',
        recommendedAction: 'water',
      },
      {
        id: 'butterflies',
        label: 'Butterflies / Nervous Flutter',
        emoji: '🦋',
        reliefTip: 'Very normal when nervous. Gently press both hands on your stomach and breathe into your palms.',
        recommendedAction: 'breathing',
      },
      {
        id: 'nausea',
        label: 'Nausea / Upset Stomach',
        emoji: '🤢',
        reliefTip: 'Sit upright, take small sips of water, and ask a caregiver or nurse for rest.',
      },
    ],
  },
  arms: {
    id: 'arms',
    label: 'Arms & Hands',
    badge: 'Hands, Fingers, Shoulders',
    color: '#10b981', // emerald-500
    activeColor: 'bg-emerald-100 dark:bg-emerald-950/70 text-emerald-900 dark:text-emerald-200 border-emerald-400',
    borderColor: 'border-emerald-300',
    sensations: [
      {
        id: 'shaky_hands',
        label: 'Shaky / Trembling Hands',
        emoji: '🖐️',
        reliefTip: 'Press your palms firmly together for 10 seconds, then release.',
      },
      {
        id: 'fidgety_fingers',
        label: 'Fidgety Fingers (Need to Squeeze)',
        emoji: '🫧',
        reliefTip: 'Grab a tactile fidget toy, pop-it silicone pad, or squeeze putty.',
        recommendedAction: 'fidget',
      },
      {
        id: 'tense_shoulders',
        label: 'Tense / High Shoulders',
        emoji: '🧗',
        reliefTip: 'Drop shoulders down away from ears. Do 5 gentle backward shoulder rolls.',
        recommendedAction: 'stretch',
      },
      {
        id: 'cold_hands',
        label: 'Cold / Clammy Hands',
        emoji: '❄️',
        reliefTip: 'Rub hands together briskly, tuck them into warm pockets, or run warm water over wrists.',
      },
    ],
  },
  legs: {
    id: 'legs',
    label: 'Legs & Energy',
    badge: 'Legs, Feet, Whole Body',
    color: '#06b6d4', // cyan-500
    activeColor: 'bg-cyan-100 dark:bg-cyan-950/70 text-cyan-900 dark:text-cyan-200 border-cyan-400',
    borderColor: 'border-cyan-300',
    sensations: [
      {
        id: 'restless_legs',
        label: 'Bouncy / Restless (Need to Move)',
        emoji: '🏃',
        reliefTip: 'Stand up, pace the hallway, or do 10 gentle wall pushups to release extra energy.',
        recommendedAction: 'stretch',
      },
      {
        id: 'exhausted_legs',
        label: 'Heavy / Jelly Legs (Exhaustion)',
        emoji: '🪨',
        reliefTip: 'Your physical energy spoons are low. Sit comfortably and rest your feet flat on the floor.',
      },
      {
        id: 'frozen_freeze',
        label: 'Frozen / Locked Up (Sensory Freeze)',
        emoji: '🧊',
        reliefTip: 'Sensory freeze happens. Gently wiggle just your toes first, then your fingers.',
      },
      {
        id: 'growing_pains',
        label: 'Aching / Sore Muscles',
        emoji: '🩹',
        reliefTip: 'Gently massage tight muscles or use a warm heating pad.',
      },
    ],
  },
};

export const BodyFeelingsScannerModal: React.FC = () => {
  const {
    showBodyMapModal,
    setShowBodyMapModal,
    activeTheme,
    speak,
    announce,
    openCopingToolkit,
    setShowFidgetModal,
    childName,
  } = useApp();

  const isTurtleTheme = activeTheme?.category === 'turtle' || activeTheme?.id === 'theme-turtle';
  const isDinoTheme = activeTheme?.category === 'dinosaur' || activeTheme?.id === 'theme-dino';
  const isFrogTheme = activeTheme?.category === 'frog' || activeTheme?.id === 'theme-frog';

  const [activeZone, setActiveZone] = useState<BodyZoneId>('head');
  const [selectedSensations, setSelectedSensations] = useState<Record<string, BodySensation>>({});
  const [sentCaregiverAlert, setSentCaregiverAlert] = useState<boolean>(false);

  const handleClose = useCallback(() => {
    setShowBodyMapModal(false);
  }, [setShowBodyMapModal]);

  useModalBackHandler(showBodyMapModal, handleClose);

  // Keyboard navigation & Escape
  useEffect(() => {
    if (!showBodyMapModal) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (['INPUT', 'TEXTAREA'].includes((e.target as HTMLElement)?.tagName)) return;
      if (e.key === 'Escape') {
        e.preventDefault();
        handleClose();
      } else if (e.key === '1') setActiveZone('head');
      else if (e.key === '2') setActiveZone('chest');
      else if (e.key === '3') setActiveZone('tummy');
      else if (e.key === '4') setActiveZone('arms');
      else if (e.key === '5') setActiveZone('legs');
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [showBodyMapModal, handleClose]);

  if (!showBodyMapModal) return null;

  const currentZoneConfig = BODY_ZONES[activeZone];
  const selectedList = Object.values(selectedSensations);

  const handleToggleSensation = (sensation: BodySensation) => {
    playChime('tap');
    setSelectedSensations((prev) => {
      const next = { ...prev };
      if (next[sensation.id]) {
        delete next[sensation.id];
      } else {
        next[sensation.id] = sensation;
      }
      return next;
    });
  };

  const handleClearAll = () => {
    playChime('clear');
    setSelectedSensations({});
    setSentCaregiverAlert(false);
  };

  // Generate clear descriptive sentence from selected sensations
  const generateSpokenSummary = () => {
    if (selectedList.length === 0) return '';
    const labels = selectedList.map((s) => s.label.toLowerCase());
    if (labels.length === 1) {
      return `My body feels ${labels[0]}.`;
    }
    if (labels.length === 2) {
      return `My body feels ${labels[0]} and ${labels[1]}.`;
    }
    const allExceptLast = labels.slice(0, -1).join(', ');
    const last = labels[labels.length - 1];
    return `My body feels ${allExceptLast}, and ${last}.`;
  };

  const spokenSentence = generateSpokenSummary();

  const handleSpeakAloud = () => {
    if (!spokenSentence) return;
    playChime('tap');
    if (speak) {
      speak(spokenSentence);
    }
  };

  const handleSendCaregiverAlert = () => {
    if (!spokenSentence) return;
    playChime('star');
    setSentCaregiverAlert(true);
    if (announce) {
      announce(t('Caregiver notified of body feelings.'));
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="body-scanner-title"
      className="fixed inset-0 z-[200] bg-slate-950/85 backdrop-blur-md flex items-center justify-center p-3 sm:p-4 animate-in fade-in duration-200"
    >
      <div className="bg-white dark:bg-slate-900 border-2 border-slate-200 dark:border-slate-800 rounded-3xl w-full max-w-2xl max-h-[94vh] shadow-2xl flex flex-col overflow-hidden text-slate-800 dark:text-slate-100">
        {/* 1. MODAL HEADER */}
        <div className="px-5 py-4 border-b border-slate-100 dark:border-slate-800/80 flex items-center justify-between bg-gradient-to-r from-purple-500/10 via-rose-500/5 to-transparent">
          <div className="flex items-center gap-3">
            <div className="w-12 h-12 rounded-2xl bg-purple-100 dark:bg-purple-950/60 border border-purple-300 dark:border-purple-700/60 flex items-center justify-center shadow-sm p-1">
              <ChildPersonaSticker className="w-10 h-10 object-contain drop-shadow" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h2 id="body-scanner-title" className="text-lg sm:text-xl font-black text-slate-900 dark:text-white">
                  {t('Body Feelings & Interoception Map')}
                </h2>
                <span className="text-[10px] font-black px-2 py-0.5 rounded-full bg-purple-100 dark:bg-purple-950 text-purple-800 dark:text-purple-300 border border-purple-300 dark:border-purple-700">
                  {t('Somatic Check-In')}
                </span>
              </div>
              <p className="text-xs font-semibold text-slate-500 dark:text-slate-400">
                {isTurtleTheme
                  ? t('Wise Turtle Sanctuary Somatic Body Explorer')
                  : isDinoTheme
                  ? t('Jurassic Dino Body Sensory Scanner')
                  : t('Where does your body feel tired, hungry, tight, or strange?')}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={handleClose}
            aria-label={t('Close Body Scanner')}
            className="w-10 h-10 rounded-full bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-600 dark:text-slate-300 flex items-center justify-center cursor-pointer transition-all active:scale-95"
          >
            <X className="w-5 h-5" aria-hidden="true" />
          </button>
        </div>

        {/* 2. MODAL BODY */}
        <div className="p-4 sm:p-6 overflow-y-auto flex-1 min-h-0 space-y-5">
          {/* ZONE SELECTOR PILLS */}
          <div className="flex items-center justify-between gap-2 overflow-x-auto pb-1">
            <div className="flex items-center gap-1.5 shrink-0" role="tablist">
              {(Object.keys(BODY_ZONES) as BodyZoneId[]).map((zoneKey) => {
                const z = BODY_ZONES[zoneKey];
                const isSelected = activeZone === zoneKey;
                const hasSelectedSensations = z.sensations.some((s) => selectedSensations[s.id]);
                return (
                  <button
                    key={zoneKey}
                    type="button"
                    role="tab"
                    aria-selected={isSelected}
                    onClick={() => {
                      setActiveZone(zoneKey);
                      playChime('tap');
                    }}
                    className={`px-3 py-1.5 rounded-2xl font-bold text-xs transition-all cursor-pointer border flex items-center gap-1.5 ${
                      isSelected
                        ? z.activeColor
                        : 'bg-slate-100 dark:bg-slate-800 border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:bg-slate-200'
                    }`}
                  >
                    <span
                      className="w-2.5 h-2.5 rounded-full"
                      style={{ backgroundColor: z.color }}
                    />
                    <span>{t(z.label.split(' ')[0])}</span>
                    {hasSelectedSensations && (
                      <span className="w-2 h-2 rounded-full bg-amber-500" />
                    )}
                  </button>
                );
              })}
            </div>

            {selectedList.length > 0 && (
              <button
                type="button"
                onClick={handleClearAll}
                className="text-xs text-slate-500 hover:text-slate-800 dark:hover:text-slate-200 font-bold flex items-center gap-1 cursor-pointer shrink-0"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span>{t('Reset')}</span>
              </button>
            )}
          </div>

          {/* MAIN 2-COLUMN VIEW: 2D INTERACTIVE SILHOUETTE & SENSATION CHECKLIST */}
          <div className="grid grid-cols-1 md:grid-cols-12 gap-5 items-start">
            {/* COLUMN 1: INTERACTIVE 2D BODY SILHOUETTE (5 Cols) */}
            <div className="md:col-span-5 bg-slate-50 dark:bg-slate-800/40 rounded-3xl border-2 border-slate-200 dark:border-slate-800 p-4 flex flex-col items-center justify-center relative">
              <span className="text-[11px] font-bold text-slate-500 dark:text-slate-400 mb-2">
                {t('Tap a zone to check feelings')}
              </span>

              {/* 2D Body Silhouette SVG */}
              <svg
                width="180"
                height="270"
                viewBox="0 0 180 270"
                className="drop-shadow-sm select-none"
                role="img"
                aria-label={t('Body Map Illustration')}
              >
                {/* 1. HEAD ZONE */}
                <g
                  onClick={() => {
                    setActiveZone('head');
                    playChime('tap');
                  }}
                  className="cursor-pointer group"
                >
                  <circle
                    cx="90"
                    cy="38"
                    r="28"
                    fill={activeZone === 'head' ? '#8b5cf6' : '#cbd5e1'}
                    className="transition-colors duration-200 group-hover:opacity-90 dark:fill-slate-700"
                    stroke={activeZone === 'head' ? '#7c3aed' : '#94a3b8'}
                    strokeWidth="3"
                  />
                  {/* Face features (Friendly eyes & smile) */}
                  <circle cx="81" cy="34" r="2.5" fill="#ffffff" />
                  <circle cx="99" cy="34" r="2.5" fill="#ffffff" />
                  <path
                    d="M 83 45 Q 90 51 97 45"
                    fill="none"
                    stroke="#ffffff"
                    strokeWidth="2.5"
                    strokeLinecap="round"
                  />
                  {/* Head Tag Indicator */}
                  {BODY_ZONES.head.sensations.some((s) => selectedSensations[s.id]) && (
                    <circle cx="112" cy="18" r="6" fill="#f59e0b" stroke="#ffffff" strokeWidth="2" />
                  )}
                </g>

                {/* 2. CHEST ZONE */}
                <g
                  onClick={() => {
                    setActiveZone('chest');
                    playChime('tap');
                  }}
                  className="cursor-pointer group"
                >
                  <path
                    d="M 68 70 L 112 70 L 116 112 L 64 112 Z"
                    fill={activeZone === 'chest' ? '#f43f5e' : '#cbd5e1'}
                    className="transition-colors duration-200 group-hover:opacity-90 dark:fill-slate-700"
                    stroke={activeZone === 'chest' ? '#e11d48' : '#94a3b8'}
                    strokeWidth="3"
                  />
                  {/* Heart Icon in Chest */}
                  <path
                    d="M 90 85 Q 86 80 82 85 Q 78 92 90 102 Q 102 92 98 85 Q 94 80 90 85 Z"
                    fill="#ffffff"
                    opacity="0.85"
                  />
                  {BODY_ZONES.chest.sensations.some((s) => selectedSensations[s.id]) && (
                    <circle cx="120" cy="74" r="6" fill="#f59e0b" stroke="#ffffff" strokeWidth="2" />
                  )}
                </g>

                {/* 3. TUMMY ZONE */}
                <g
                  onClick={() => {
                    setActiveZone('tummy');
                    playChime('tap');
                  }}
                  className="cursor-pointer group"
                >
                  <path
                    d="M 64 118 L 116 118 L 112 154 L 68 154 Z"
                    fill={activeZone === 'tummy' ? '#f59e0b' : '#cbd5e1'}
                    className="transition-colors duration-200 group-hover:opacity-90 dark:fill-slate-700"
                    stroke={activeZone === 'tummy' ? '#d97706' : '#94a3b8'}
                    strokeWidth="3"
                  />
                  {/* Tummy swirl */}
                  <circle cx="90" cy="136" r="4" fill="#ffffff" opacity="0.85" />
                  {BODY_ZONES.tummy.sensations.some((s) => selectedSensations[s.id]) && (
                    <circle cx="120" cy="120" r="6" fill="#f59e0b" stroke="#ffffff" strokeWidth="2" />
                  )}
                </g>

                {/* 4. ARMS & HANDS ZONE */}
                <g
                  onClick={() => {
                    setActiveZone('arms');
                    playChime('tap');
                  }}
                  className="cursor-pointer group"
                >
                  {/* Left Arm */}
                  <path
                    d="M 64 74 L 38 128 L 47 132 L 68 86 Z"
                    fill={activeZone === 'arms' ? '#10b981' : '#cbd5e1'}
                    className="transition-colors duration-200 group-hover:opacity-90 dark:fill-slate-700"
                    stroke={activeZone === 'arms' ? '#059669' : '#94a3b8'}
                    strokeWidth="2.5"
                  />
                  {/* Right Arm */}
                  <path
                    d="M 116 74 L 142 128 L 133 132 L 112 86 Z"
                    fill={activeZone === 'arms' ? '#10b981' : '#cbd5e1'}
                    className="transition-colors duration-200 group-hover:opacity-90 dark:fill-slate-700"
                    stroke={activeZone === 'arms' ? '#059669' : '#94a3b8'}
                    strokeWidth="2.5"
                  />
                  {/* Hands */}
                  <circle
                    cx="38"
                    cy="134"
                    r="7"
                    fill={activeZone === 'arms' ? '#10b981' : '#cbd5e1'}
                    stroke={activeZone === 'arms' ? '#059669' : '#94a3b8'}
                    strokeWidth="2"
                  />
                  <circle
                    cx="142"
                    cy="134"
                    r="7"
                    fill={activeZone === 'arms' ? '#10b981' : '#cbd5e1'}
                    stroke={activeZone === 'arms' ? '#059669' : '#94a3b8'}
                    strokeWidth="2"
                  />
                  {BODY_ZONES.arms.sensations.some((s) => selectedSensations[s.id]) && (
                    <circle cx="28" cy="124" r="6" fill="#f59e0b" stroke="#ffffff" strokeWidth="2" />
                  )}
                </g>

                {/* 5. LEGS & FEET ZONE */}
                <g
                  onClick={() => {
                    setActiveZone('legs');
                    playChime('tap');
                  }}
                  className="cursor-pointer group"
                >
                  {/* Left Leg */}
                  <path
                    d="M 68 158 L 62 238 L 78 238 L 84 158 Z"
                    fill={activeZone === 'legs' ? '#06b6d4' : '#cbd5e1'}
                    className="transition-colors duration-200 group-hover:opacity-90 dark:fill-slate-700"
                    stroke={activeZone === 'legs' ? '#0891b2' : '#94a3b8'}
                    strokeWidth="2.5"
                  />
                  {/* Right Leg */}
                  <path
                    d="M 96 158 L 102 238 L 118 238 L 112 158 Z"
                    fill={activeZone === 'legs' ? '#06b6d4' : '#cbd5e1'}
                    className="transition-colors duration-200 group-hover:opacity-90 dark:fill-slate-700"
                    stroke={activeZone === 'legs' ? '#0891b2' : '#94a3b8'}
                    strokeWidth="2.5"
                  />
                  {/* Feet */}
                  <ellipse
                    cx="64"
                    cy="244"
                    rx="12"
                    ry="6"
                    fill={activeZone === 'legs' ? '#06b6d4' : '#cbd5e1'}
                    stroke={activeZone === 'legs' ? '#0891b2' : '#94a3b8'}
                    strokeWidth="2"
                  />
                  <ellipse
                    cx="116"
                    cy="244"
                    rx="12"
                    ry="6"
                    fill={activeZone === 'legs' ? '#06b6d4' : '#cbd5e1'}
                    stroke={activeZone === 'legs' ? '#0891b2' : '#94a3b8'}
                    strokeWidth="2"
                  />
                  {BODY_ZONES.legs.sensations.some((s) => selectedSensations[s.id]) && (
                    <circle cx="128" cy="232" r="6" fill="#f59e0b" stroke="#ffffff" strokeWidth="2" />
                  )}
                </g>
              </svg>

              <div className="mt-3 text-center">
                <span
                  className="inline-block px-3 py-1 rounded-full text-xs font-black border"
                  style={{
                    backgroundColor: `${currentZoneConfig.color}15`,
                    borderColor: currentZoneConfig.color,
                    color: currentZoneConfig.color,
                  }}
                >
                  {t(currentZoneConfig.label)}
                </span>
              </div>
            </div>

            {/* COLUMN 2: SENSATION CHECKLIST & TARGETED MICRO-RELIEF (7 Cols) */}
            <div className="md:col-span-7 space-y-4">
              <div className="space-y-2">
                <h3 className="text-sm font-black text-slate-900 dark:text-white flex items-center justify-between">
                  <span>{t(currentZoneConfig.label)}:</span>
                  <span className="text-xs font-semibold text-slate-500 dark:text-slate-400">
                    {t(currentZoneConfig.badge)}
                  </span>
                </h3>

                {/* Sensation items list */}
                <div className="space-y-2">
                  {currentZoneConfig.sensations.map((item) => {
                    const isChecked = !!selectedSensations[item.id];
                    return (
                      <div
                        key={item.id}
                        role="button"
                        tabIndex={0}
                        onClick={() => handleToggleSensation(item)}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter' || e.key === ' ') {
                            e.preventDefault();
                            handleToggleSensation(item);
                          }
                        }}
                        className={`p-3 rounded-2xl border-2 transition-all cursor-pointer flex flex-col gap-1.5 ${
                          isChecked
                            ? 'bg-amber-50/80 dark:bg-amber-950/40 border-amber-400 dark:border-amber-600 shadow-xs'
                            : 'bg-slate-50/70 dark:bg-slate-800/40 border-slate-200 dark:border-slate-800 hover:border-slate-300'
                        }`}
                      >
                        <div className="flex items-center justify-between">
                          <div className="flex items-center gap-2">
                            <span className="text-base">{item.emoji}</span>
                            <span className="text-xs font-black text-slate-800 dark:text-slate-100">
                              {t(item.label)}
                            </span>
                          </div>
                          <div
                            className={`w-5 h-5 rounded-full border-2 flex items-center justify-center transition-all ${
                              isChecked
                                ? 'bg-amber-500 border-amber-600 text-white'
                                : 'border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-800'
                            }`}
                          >
                            {isChecked && <CheckCircle2 className="w-3.5 h-3.5" />}
                          </div>
                        </div>

                        {/* Prescribed Micro-Relief Tip */}
                        {isChecked && (
                          <div className="pt-1.5 mt-1 border-t border-amber-200/80 dark:border-amber-800/80 flex items-start gap-2 text-[11px] text-amber-900 dark:text-amber-300">
                            <Heart className="w-3.5 h-3.5 text-amber-600 shrink-0 mt-0.5" />
                            <div className="space-y-1.5 flex-1">
                              <p className="font-medium leading-snug">{t(item.reliefTip)}</p>

                              {/* Direct Coping Shortcut Buttons */}
                              {item.recommendedAction === 'breathing' && (
                                <button
                                  type="button"
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    handleClose();
                                    openCopingToolkit('breathing');
                                  }}
                                  className="px-2.5 py-1 rounded-xl bg-teal-100 dark:bg-teal-900/60 text-teal-900 dark:text-teal-200 font-black text-[10px] flex items-center gap-1 cursor-pointer hover:bg-teal-200"
                                >
                                  <Wind className="w-3 h-3" />
                                  <span>{t('Open Breathing Pacer')}</span>
                                </button>
                              )}
                              {item.recommendedAction === 'fidget' && (
                                <button
                                  type="button"
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    handleClose();
                                    setShowFidgetModal(true);
                                  }}
                                  className="px-2.5 py-1 rounded-xl bg-purple-100 dark:bg-purple-900/60 text-purple-900 dark:text-purple-200 font-black text-[10px] flex items-center gap-1 cursor-pointer hover:bg-purple-200"
                                >
                                  <Activity className="w-3 h-3" />
                                  <span>{t('Open Digital Fidgets')}</span>
                                </button>
                              )}
                            </div>
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>
          </div>

          {/* 3. DYNAMIC AAC SENTENCE GENERATOR & CAREGIVER COMMUNICATION DOCK */}
          {selectedList.length > 0 && (
            <div className="p-4 rounded-3xl bg-gradient-to-r from-amber-50 via-purple-50 to-emerald-50 dark:from-slate-800 dark:via-slate-800/90 dark:to-slate-800 border-2 border-amber-300 dark:border-amber-700/60 space-y-3 animate-in fade-in">
              <div className="flex items-center justify-between">
                <span className="text-xs font-black text-amber-950 dark:text-amber-200 uppercase tracking-wider">
                  {t('Body Feelings Summary')}
                </span>
                <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-amber-200/80 dark:bg-amber-900/80 text-amber-900 dark:text-amber-200">
                  {selectedList.length} {t('sensations')}
                </span>
              </div>

              {/* Dynamic Spoken Sentence */}
              <p className="text-sm sm:text-base font-black text-slate-900 dark:text-white leading-relaxed">
                "{spokenSentence}"
              </p>

              {/* Quick Communication Buttons */}
              <div className="flex flex-wrap items-center gap-2 pt-1">
                <button
                  type="button"
                  onClick={handleSpeakAloud}
                  className="px-4 py-2 rounded-2xl bg-amber-400 hover:bg-amber-300 text-amber-950 font-black text-xs transition-all active:scale-95 cursor-pointer flex items-center gap-1.5 shadow-sm"
                >
                  <Volume2 className="w-4 h-4" />
                  <span>{t('Speak Aloud')}</span>
                </button>

                <button
                  type="button"
                  onClick={handleSendCaregiverAlert}
                  className={`px-4 py-2 rounded-2xl font-black text-xs transition-all active:scale-95 cursor-pointer flex items-center gap-1.5 shadow-sm ${
                    sentCaregiverAlert
                      ? 'bg-emerald-600 text-white'
                      : 'bg-slate-900 dark:bg-slate-100 text-white dark:text-slate-900 hover:opacity-90'
                  }`}
                >
                  {sentCaregiverAlert ? (
                    <>
                      <CheckCircle2 className="w-4 h-4 text-emerald-200" />
                      <span>{t('Caregiver Notified!')}</span>
                    </>
                  ) : (
                    <>
                      <Send className="w-4 h-4" />
                      <span>{t('Tell My Caregiver')}</span>
                    </>
                  )}
                </button>
              </div>
            </div>
          )}

          {/* 4. THEMATIC MASCOT INTEROCEPTION ADVICE */}
          <div className="p-4 rounded-3xl bg-purple-500/10 border-2 border-purple-300/80 dark:border-purple-700/60 flex items-start gap-3.5">
            <div className="w-12 h-12 rounded-2xl bg-white dark:bg-slate-900 border border-purple-300 dark:border-purple-700 flex items-center justify-center shrink-0 p-1">
              {isTurtleTheme ? (
                <TurtlePottedFernSticker className="w-10 h-10 object-contain drop-shadow" />
              ) : isDinoTheme ? (
                <DinoRexSticker className="w-10 h-10 object-contain drop-shadow" />
              ) : isFrogTheme ? (
                <FrogMascotSticker className="w-10 h-10 object-contain drop-shadow" />
              ) : (
                <BeeMascotSticker className="w-10 h-10 object-contain drop-shadow" />
              )}
            </div>

            <div className="space-y-1">
              <h4 className="text-xs font-black text-purple-950 dark:text-purple-200">
                {isTurtleTheme
                  ? t('Wise Turtle Interoception Guidance')
                  : isDinoTheme
                  ? t('Dino Companion Body Scan')
                  : t('Bee Mascot Body Check')}
              </h4>
              <p className="text-xs text-slate-700 dark:text-slate-300 leading-relaxed font-medium">
                {t(
                  'It is completely okay if you cannot name exactly why your body feels strange. Checking in zone by zone helps your brain and body communicate. Pick what feels closest!'
                )}
              </p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
