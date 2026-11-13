import React from 'react';
import { ShieldAlert } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { t } from '../services/translator';
import { stopSoundscape, stopSpeaking } from '../utils/audio';

interface SensoryEmergencyButtonProps {
  className?: string;
}

export const SensoryEmergencyButton: React.FC<SensoryEmergencyButtonProps> = ({
  className = '',
}) => {
  const { activateSafeMode, isSafeModeActive, showEmergencyModal, enabledFeatures } = useApp();

  if (isSafeModeActive || showEmergencyModal || enabledFeatures?.emergencyAlertSOS !== true) return null;

  return (
    <div
      className={`fixed bottom-[max(6.75rem,calc(env(safe-area-inset-bottom,0px)+6.25rem))] [@media(max-height:500px)]:bottom-[max(4.5rem,calc(env(safe-area-inset-bottom,0px)+4rem))] right-3 sm:right-6 lg:right-10 z-40 pointer-events-none transition-all duration-200 ${className}`}
    >
      <button
        type="button"
        onClick={() => {
          stopSoundscape();
          stopSpeaking();
          activateSafeMode();
        }}
        className="pointer-events-auto group flex items-center justify-center gap-1.5 h-11 w-11 sm:h-auto sm:w-auto p-0 sm:px-3.5 sm:py-2 rounded-full bg-red-600 hover:bg-red-700 text-white font-black text-xs shadow-xl shadow-red-500/40 border border-white ring-2 ring-red-400/40 hover:scale-105 active:scale-95 transition-all cursor-pointer focus:outline-none focus:ring-red-500"
        aria-label="Sensory Safe Mode: Emergency Sensory Overload Button"
        title="Emergency Overload Button: Instantly activate 4 survival communication tiles & silent caregiver notice"
      >
        <div className="w-5 h-5 rounded-full bg-white/25 flex items-center justify-center shrink-0">
          <ShieldAlert className="w-3.5 h-3.5 text-white" />
        </div>
        <span className="hidden sm:inline tracking-wide uppercase font-black text-[11px]">{t('Sensory SOS')}</span>
      </button>
    </div>
  );
};
