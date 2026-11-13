import React, { useState, useEffect } from 'react';
import { X, ShieldAlert, Volume2, VolumeX, Heart, MicOff, Hand, Moon, PhoneCall, Waves } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { playSoundscape, stopSoundscape, setSoundscapeVolume, playChime, preloadSoundscapes } from '../utils/audio';
import { enableSilentModePlayback } from '../utils/audio/context';
import { SoundscapeId } from '../types';
import { AccessibleTile } from './common/AccessibleTile';
import { t, subscribeToLanguage } from '../services/translator';
import { useModalBackHandler } from '../services/modalBackHandler';

const EMERGENCY_AAC_CARDS = [
  {
    id: 'cannot_speak',
    text: 'I cannot speak right now.',
    icon: MicOff,
    color: '#1e40af',
    bgColor: 'bg-blue-950/40',
    borderColor: 'border-blue-500/40 hover:border-blue-400',
    iconBg: 'bg-blue-600/30',
  },
  {
    id: 'give_space',
    text: 'Please give me space.',
    icon: Hand,
    color: '#7c3aed',
    bgColor: 'bg-purple-950/40',
    borderColor: 'border-purple-500/40 hover:border-purple-400',
    iconBg: 'bg-purple-600/30',
  },
  {
    id: 'dim_lights',
    text: 'Dim the lights.',
    icon: Moon,
    color: '#92400e',
    bgColor: 'bg-amber-950/40',
    borderColor: 'border-amber-500/40 hover:border-amber-400',
    iconBg: 'bg-amber-600/30',
  },
  {
    id: 'call_caregiver',
    text: 'Call my caregiver.',
    icon: PhoneCall,
    color: '#991b1b',
    bgColor: 'bg-rose-950/40',
    borderColor: 'border-rose-500/40 hover:border-rose-400',
    iconBg: 'bg-rose-600/30',
  },
];

const SOUNDSCAPE_OPTIONS: { id: SoundscapeId; label: string }[] = [
  { id: 'brown_noise', label: 'Brown Noise' },
  { id: 'heartbeat_womb', label: 'Heartbeat & Womb' },
  { id: 'rain', label: 'Rain' },
  { id: 'ocean', label: 'Ocean' },
  { id: 'stream', label: 'River' },
  { id: 'fireplace', label: 'Cozy Fireplace' },
  { id: 'bilateral_stimulation', label: 'Bilateral 8D Stimulation' },
  { id: 'white_noise', label: 'White Noise' },
];

export const SensorySafeModeOverlay: React.FC = () => {
  const {
    isSafeModeActive,
    showEmergencyModal,
    deactivateSafeMode,
    deactivateEmergencyMode,
    emergencyMode,
    setEmergencyMode,
    speak,
    setShowCaregiverAlertModal,
    setShowFluidSandboxModal,
  } = useApp();

  const [soundOn, setSoundOn] = useState(false);
  const [spokenCard, setSpokenCard] = useState<string | null>(null);
  const [, setLangRev] = useState(0);

  useEffect(() => {
    return subscribeToLanguage(() => {
      setLangRev((r) => r + 1);
    });
  }, []);

  const isActive = isSafeModeActive || showEmergencyModal;

  useEffect(() => {
    if (!isActive) {
      stopSoundscape();
      setSoundOn(false);
      return;
    }
    stopSoundscape();
    setSoundOn(false);
    preloadSoundscapes(['stream', 'ocean', 'rain', 'brown_noise', 'heartbeat_womb', 'fireplace', 'bilateral_stimulation', 'white_noise']);
  }, [isActive]);

  const handleClose = () => {
    stopSoundscape();
    setSoundOn(false);
    deactivateSafeMode();
    deactivateEmergencyMode();
  };

  useModalBackHandler(isActive, handleClose);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && isActive) {
        handleClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isActive]);

  const handleCard = (text: string, cardId?: string) => {
    playChime('tap');
    speak(t(text), { force: true });
    setSpokenCard(text);
    if (cardId === 'call_caregiver') {
      setTimeout(() => {
        setShowCaregiverAlertModal(true);
      }, 400);
    }
    setTimeout(() => setSpokenCard(null), 2000);
  };

  const toggleSound = () => {
    if (soundOn) {
      stopSoundscape();
      setSoundOn(false);
    } else {
      enableSilentModePlayback();
      const sc = emergencyMode?.preferredSoundscape || 'stream';
      const effectiveVol = Math.max(0.65, emergencyMode?.preferredSoundscapeVolume ?? 0.65);
      playSoundscape(sc, effectiveVol);
      setSoundscapeVolume(effectiveVol, sc);
      setSoundOn(true);
    }
  };

  if (!isActive) return null;

  return (
    <div
      role="alertdialog"
      aria-modal="true"
      aria-label={t('Emergency Sensory Mode')}
      className="fixed inset-0 z-[100000] w-full h-[100dvh] max-h-[100dvh] bg-gray-950 text-white flex flex-col justify-between overflow-y-auto select-none p-4 sm:p-6 md:p-8 animate-in fade-in duration-200"
    >
      {/* Header */}
      <div className="flex items-center justify-between w-full max-w-3xl mx-auto pt-1 pb-3 sm:pb-4 border-b border-gray-800 shrink-0">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 sm:w-12 sm:h-12 rounded-2xl bg-red-600 flex items-center justify-center shadow-lg shadow-red-900/40 shrink-0">
            <ShieldAlert className="w-5 h-5 sm:w-6 sm:h-6 text-white" aria-hidden="true" />
          </div>
          <div>
            <p className="text-[11px] sm:text-xs font-black uppercase tracking-widest text-red-400">
              {t('Emergency Sensory Mode')}
            </p>
            <h1 className="text-lg sm:text-2xl font-black text-white leading-tight">
              {t('I need help right now')}
            </h1>
          </div>
        </div>

        <button
          type="button"
          onClick={handleClose}
          aria-label={t('Close emergency sensory mode')}
          title={t('Close emergency sensory mode')}
          className="w-10 h-10 sm:w-12 sm:h-12 rounded-full bg-gray-900 hover:bg-gray-800 border border-gray-700 hover:border-gray-500 flex items-center justify-center text-gray-300 hover:text-white transition-all cursor-pointer active:scale-95 focus-visible:ring-4 focus-visible:ring-red-500/70"
        >
          <X className="w-5 h-5 sm:w-6 sm:h-6" aria-hidden="true" />
        </button>
      </div>

      {/* Main Content Area */}
      <div className="flex-1 flex flex-col items-center justify-center w-full max-w-3xl mx-auto py-3 sm:py-6 min-h-0">
        <p className="text-gray-400 text-xs sm:text-sm md:text-base font-medium text-center mb-3 sm:mb-5 max-w-md mx-auto leading-relaxed">
          {t('Tap a card to communicate clearly without speaking. You can also turn on calming ambient soundscapes below.')}
        </p>

        {/* 4 Large Emergency AAC Cards in 2x2 Grid */}
        <div className="grid grid-cols-2 gap-3 sm:gap-4 md:gap-5 w-full my-auto">
          {EMERGENCY_AAC_CARDS.map((card) => {
            const IconComp = card.icon;
            const isSpoken = spokenCard === card.text;
            return (
              <AccessibleTile
                key={card.id}
                variant="emergency"
                label={t(card.text)}
                onClick={() => handleCard(card.text, card.id)}
                className={`relative rounded-2xl sm:rounded-3xl p-4 sm:p-6 md:p-8 flex flex-col items-center justify-center gap-2.5 sm:gap-4 cursor-pointer transition-all active:scale-95 border-2 ${card.bgColor} ${card.borderColor} shadow-xl min-h-[130px] sm:min-h-[160px] md:min-h-[190px]`}
                style={{
                  borderColor: isSpoken ? '#ffffff' : undefined,
                  boxShadow: isSpoken ? '0 0 25px rgba(255, 255, 255, 0.4)' : undefined,
                }}
              >
                {isSpoken && (
                  <div className="absolute inset-0 rounded-2xl sm:rounded-3xl bg-white/15 animate-pulse pointer-events-none" />
                )}
                <div className={`w-12 h-12 sm:w-16 sm:h-16 rounded-2xl ${card.iconBg} flex items-center justify-center shrink-0`}>
                  <IconComp className="w-6 h-6 sm:w-9 sm:h-9 text-white" aria-hidden="true" />
                </div>
                <p className="text-white font-black text-xs sm:text-base md:text-lg text-center leading-snug px-1">
                  {t(card.text)}
                </p>
                {isSpoken && (
                  <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-white/20 text-white text-[10px] sm:text-xs font-bold border border-white/40">
                    <Volume2 className="w-3 h-3" aria-hidden="true" />
                    <span>{t('Spoken')}</span>
                  </span>
                )}
              </AccessibleTile>
            );
          })}
        </div>

        {/* Bottom Audio and Caregiver Controls */}
        <div className="flex flex-wrap items-center justify-center gap-2.5 sm:gap-3 w-full mt-3 sm:mt-5">
          {/* Sound toggle */}
          <button
            type="button"
            onClick={toggleSound}
            className={`flex items-center gap-2 px-3.5 sm:px-4 py-2 sm:py-2.5 rounded-2xl font-bold text-xs sm:text-sm cursor-pointer transition-all border active:scale-95 shadow-md ${
              soundOn
                ? 'bg-indigo-600 border-indigo-400 text-white shadow-indigo-900/50'
                : 'bg-gray-800 border-gray-700 text-gray-300 hover:text-white hover:bg-gray-750'
            }`}
          >
            {soundOn ? <Volume2 className="w-4 h-4" /> : <VolumeX className="w-4 h-4" />}
            <span>{soundOn ? t('Sound On') : t('Sound Off')}</span>
          </button>

          {/* Soundscape picker */}
          <select
            value={emergencyMode?.preferredSoundscape || 'stream'}
            onChange={(e) => {
              const sc = e.target.value as SoundscapeId;
              setEmergencyMode({ preferredSoundscape: sc });
              if (soundOn) {
                enableSilentModePlayback();
                stopSoundscape();
                const effectiveVol = Math.max(0.65, emergencyMode?.preferredSoundscapeVolume ?? 0.65);
                playSoundscape(sc, effectiveVol);
                setSoundscapeVolume(effectiveVol, sc);
              }
            }}
            className="bg-gray-850 border border-gray-700 hover:border-gray-500 text-gray-100 text-xs sm:text-sm rounded-2xl px-3 py-2 sm:py-2.5 font-bold cursor-pointer transition-colors shadow-md focus:outline-none focus:ring-2 focus:ring-indigo-500"
          >
            {SOUNDSCAPE_OPTIONS.map((s) => (
              <option key={s.id} value={s.id} className="bg-gray-900 text-white">
                {t(s.label)}
              </option>
            ))}
          </select>

          {/* Quick Stim Sandbox Soothing Shortcut */}
          <button
            type="button"
            onClick={() => {
              handleClose();
              setShowFluidSandboxModal(true);
            }}
            className="flex items-center gap-2 px-3.5 sm:px-4 py-2 sm:py-2.5 rounded-2xl bg-amber-500/20 hover:bg-amber-500/30 border border-amber-400/50 text-amber-200 font-bold text-xs sm:text-sm cursor-pointer transition-all active:scale-95 shadow-md shadow-amber-950/40"
            title={t('Open Kinetic Sand & Fluid Stim Sandbox')}
          >
            <Waves className="w-4 h-4 text-amber-300" />
            <span>{t('Stim Sandbox')}</span>
          </button>

          {/* Caregiver ping */}
          <button
            type="button"
            onClick={() => {
              playChime('tap');
              setShowCaregiverAlertModal(true);
            }}
            className="flex items-center gap-2 px-4 py-2 sm:py-2.5 rounded-2xl bg-rose-700 hover:bg-rose-600 border border-rose-500 text-white font-bold text-xs sm:text-sm cursor-pointer transition-all active:scale-95 shadow-md shadow-rose-950/60"
          >
            <Heart className="w-4 h-4 fill-white text-white" />
            <span>{t('Ping Caregiver')}</span>
          </button>
        </div>
      </div>

      {/* Footer reassurance & safety notice */}
      <div className="shrink-0 flex flex-col items-center text-center pt-2 pb-1 w-full max-w-2xl mx-auto">
        <p className="text-gray-400 text-[11px] sm:text-xs font-medium mb-2">
          {t('Press the Close button or take some deep breaths when you feel ready.')}
        </p>

        <div className="px-3.5 py-2 rounded-2xl bg-gray-900/90 border border-gray-800 text-gray-400 text-[10px] sm:text-[11px] text-center leading-relaxed w-full">
          {t('Safety Notice: BeeYou is an assistive aid and does not guarantee delivery or connect to 911. In an emergency, speak directly to an adult or call emergency services.')}
        </div>
      </div>
    </div>
  );
};
