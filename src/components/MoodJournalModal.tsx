import React, { useState } from 'react';
import { useApp } from '../context/AppContext';
import {
  BookOpen,
  Star,
  Heart,
  X,
  Plus,
  Trash2,
  Calendar,
  Clock,
  Volume2,
  ChevronDown,
  ChevronUp,
  Sliders,
  ShieldCheck,
  CheckCircle2,
  Lock,
  Eye,
  EyeOff,
  Filter,
  BarChart2,
  Zap,
  Battery,
  AlertCircle,
  PenLine,
  Headphones
} from 'lucide-react';
import { playChime } from '../utils/audio';
import { t } from '../services/translator';
import { getLocalDateKey } from '../utils/dateHelper';
import { 
  RoutineStickerIcon, 
  TurtleRiverStoneSticker,
  FrogMascotSticker,
  DinoRexSticker,
  WritingJournalSticker,
  SecurityLockSticker
} from './icons/JournalStickers';
import { ThemedEmotionFace } from './ThemedEmotionFace';
import { MoodJournalEmotion, MoodTriggerCategory, CopingStrategyUsed, MoodJournalEntry } from '../types';
import { MOOD_META } from '../data/defaultData';
import { useModalBackHandler } from '../services/modalBackHandler';

export const MoodJournalModal: React.FC = () => {
  const {
    moodJournalEntries,
    addMoodJournalEntry,
    deleteMoodJournalEntry,
    showMoodJournalModal,
    setShowMoodJournalModal,
    speak,
    childProfile,
    userAgeGroup,
    activeTheme,
  } = useApp();

  useModalBackHandler(showMoodJournalModal, () => setShowMoodJournalModal(false));

  const isTurtleTheme = activeTheme?.category === 'turtle' || activeTheme?.id === 'theme-turtle';
  const isDinoTheme = activeTheme?.category === 'dinosaur' || activeTheme?.id === 'theme-dino';
  const isFrogTheme = activeTheme?.category === 'frog' || activeTheme?.id === 'theme-frog';

  const MOOD_TO_EMOTION_MAP: Record<string, string> = {
    peaceful: 'calm',
    content: 'happy',
    inspired: 'excited',
    energized: 'excited',
    confident: 'happy',
    grateful: 'happy',
    focused: 'calm',
    reflective: 'calm',
    melancholic: 'sad',
    sensitive: 'worried',
    spacey: 'confused',
    anxious: 'worried',
    overwhelmed: 'overwhelmed',
    irritable: 'angry',
    exhausted: 'tired',
    sad: 'sad',
    lonely: 'sad',
    frustrated: 'frustrated',
    other: 'calm',
  };

  const [activeTab, setActiveTab] = useState<'new' | 'history' | 'insights'>('new');
  const [selectedMood, setSelectedMood] = useState<MoodJournalEmotion>('peaceful');
  const [customMood, setCustomMood] = useState<string>('');
  const [intensity, setIntensity] = useState<number>(6);
  const [energyLevel, setEnergyLevel] = useState<number>(3);
  const [sensoryDistress, setSensoryDistress] = useState<number>(30);
  const [selectedTriggers, setSelectedTriggers] = useState<MoodTriggerCategory[]>([]);
  const [selectedCoping, setSelectedCoping] = useState<CopingStrategyUsed[]>(['quiet_sensory_break']);
  const [journalText, setJournalText] = useState<string>('');
  const [gratitudeOrWin, setGratitudeOrWin] = useState<string>('');
  const [isPrivate, setIsPrivate] = useState<boolean>(false);
  const [filterMood, setFilterMood] = useState<string>('all');

  if (!showMoodJournalModal) return null;

  // Emotion Definitions
  interface MoodOption {
    id: MoodJournalEmotion;
    label: string;
    emoji: string;
    category: 'positive' | 'reflective' | 'heavy' | 'restless';
    bg: string;
    text: string;
  }

  const moodOptions: MoodOption[] = [
    { id: 'peaceful', label: 'Peaceful', emoji: 'peaceful', category: 'positive', bg: 'bg-emerald-50 border-emerald-200', text: 'text-emerald-800' },
    { id: 'content', label: 'Content', emoji: 'happy', category: 'positive', bg: 'bg-teal-50 border-teal-200', text: 'text-teal-800' },
    { id: 'anxious', label: 'Anxious', emoji: 'anxious', category: 'heavy', bg: 'bg-rose-50 border-rose-200', text: 'text-rose-800' },
    { id: 'overwhelmed', label: 'Overwhelmed', emoji: 'overwhelmed', category: 'heavy', bg: 'bg-violet-50 border-violet-200', text: 'text-violet-800' },
    { id: 'exhausted', label: 'Burnt Out', emoji: 'tired', category: 'heavy', bg: 'bg-slate-100 border-slate-300', text: 'text-slate-700' },
    { id: 'sad', label: 'Sad', emoji: 'sad', category: 'heavy', bg: 'bg-blue-50 border-blue-200', text: 'text-blue-800' },
    { id: 'frustrated', label: 'Frustrated', emoji: 'frustrated', category: 'heavy', bg: 'bg-rose-50 border-rose-200', text: 'text-rose-800' },
    { id: 'other', label: 'Other', emoji: 'message', category: 'reflective', bg: 'bg-purple-50 border-purple-200', text: 'text-purple-800' },
  ];

  const triggerOptions: { id: MoodTriggerCategory; label: string; emoji: string }[] = [
    { id: 'sensory_overload', label: 'Sensory Overload', emoji: 'brain' },
    { id: 'bright_lights', label: 'Bright Lights', emoji: 'light' },
    { id: 'loud_noise', label: 'Loud Noises', emoji: 'volume' },
    { id: 'social_masking', label: 'Social Masking Fatigue', emoji: 'mask' },
    { id: 'social_battery_empty', label: 'Social Battery Drained', emoji: 'battery' },
    { id: 'conflict', label: 'Conflict / Misunderstanding', emoji: 'lightning' },
    { id: 'school_work_stress', label: 'School / Work Demands', emoji: 'briefcase' },
    { id: 'routine_change', label: 'Unexpected Plan Change', emoji: 'refresh' },
    { id: 'lack_of_sleep', label: 'Poor Sleep / Insomnia', emoji: 'sleep' },
    { id: 'hormonal_cycle', label: 'Hormonal / Cycle Shift', emoji: 'cycle' },
    { id: 'executive_dysfunction', label: 'Task Paralysis / Brain Fog', emoji: 'fog' },
    { id: 'physical_pain', label: 'Physical Discomfort / Pain', emoji: 'bandaid' },
    { id: 'hunger_dehydration', label: 'Hunger / Low Hydration', emoji: 'water' },
  ];

  const copingOptions: { id: CopingStrategyUsed; label: string; emoji: string }[] = [
    { id: 'quiet_sensory_break', label: 'Quiet Sensory Break', emoji: 'couch' },
    { id: 'noise_cancelling_headphones', label: 'Noise-Cancelling Headphones', emoji: 'headphones' },
    { id: 'deep_breathing', label: 'Deep Breathing / Pacer', emoji: 'lungs' },
    { id: 'stimming_fidgeting', label: 'Stimming & Fidgeting', emoji: 'spin' },
    { id: 'weighted_blanket', label: 'Weighted Blanket / Pressure', emoji: 'dino' },
    { id: 'journaling', label: 'Writing & Journaling', emoji: 'pen' },
    { id: 'listening_to_music', label: 'Comfort Music / Lofi', emoji: 'music' },
    { id: 'walk_in_nature', label: 'Walk / Fresh Air', emoji: 'tree' },
    { id: 'talking_to_someone', label: 'Vent to Safe Person', emoji: 'message' },
    { id: 'gaming_special_interest', label: 'Special Interest / Hobby', emoji: 'game' },
    { id: 'nap_rest', label: 'Rest / Power Nap', emoji: 'sleep' },
    { id: 'hydration_snack', label: 'Water & Comfort Snack', emoji: 'apple' },
  ];

  const toggleTrigger = (trig: MoodTriggerCategory) => {
    setSelectedTriggers((prev) =>
      prev.includes(trig) ? prev.filter((t) => t !== trig) : [...prev, trig]
    );
  };

  const toggleCoping = (cop: CopingStrategyUsed) => {
    setSelectedCoping((prev) =>
      prev.includes(cop) ? prev.filter((c) => c !== cop) : [...prev, cop]
    );
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const now = new Date();
    const dateStr = getLocalDateKey(now);
    const timeStr = now.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', hour12: false });

    addMoodJournalEntry({
      date: dateStr,
      time: timeStr,
      primaryMood: selectedMood,
      customMood: selectedMood === 'other' && customMood.trim() ? customMood.trim() : undefined,
      moodIntensity: intensity,
      energyLevel,
      sensoryDistress,
      triggers: selectedTriggers,
      copingStrategies: selectedCoping,
      journalText: journalText.trim(),
      gratitudeOrWin: gratitudeOrWin.trim() || undefined,
      isPrivate,
    });

    setJournalText('');
    setGratitudeOrWin('');
    setCustomMood('');
    setActiveTab('history');
  };

  const handleSpeakPrompt = (text: string) => {
    speak(text);
  };

  // Filtered entries
  const filteredEntries = moodJournalEntries.filter((e) => {
    if (filterMood === 'all') return true;
    return e.primaryMood === filterMood;
  });

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={t('Mood & Emotional Journal')}
      className="fixed inset-0 z-[100] flex items-center justify-center p-2 sm:p-4 pb-[calc(env(safe-area-inset-bottom,0px)+0.75rem)] bg-slate-900/60 backdrop-blur-sm animate-in fade-in"
    >
      <div className={`bg-white rounded-3xl shadow-2xl max-w-3xl w-full max-h-[calc(100dvh-1.5rem)] sm:max-h-[calc(100dvh-2.5rem)] flex flex-col border-2 overflow-hidden ${
        isFrogTheme
          ? 'border-lime-400'
          : isTurtleTheme
          ? 'border-emerald-300'
          : isDinoTheme
          ? 'border-green-400'
          : 'border-indigo-100'
      }`}>
        {/* Header */}
        <div className={`p-3.5 pt-2 sm:p-5 [@media(max-height:500px)]:py-1.5 text-white flex flex-col shrink-0 ${
          isFrogTheme
            ? 'bg-gradient-to-r from-lime-700 via-emerald-800 to-teal-900 border-b border-lime-600'
            : isTurtleTheme
            ? 'bg-gradient-to-r from-emerald-700 via-teal-700 to-emerald-900 border-b border-emerald-600'
            : isDinoTheme
              ? 'bg-gradient-to-r from-green-800 via-emerald-800 to-amber-900 border-b border-green-600'
              : 'bg-gradient-to-r from-purple-700 via-indigo-700 to-slate-900'
        }`}>
          {/* Mobile Sheet Grab Handle */}
          <div className="w-10 h-1.5 rounded-full bg-white/40 mx-auto mb-1.5 sm:hidden [@media(max-height:500px)]:hidden shrink-0" aria-hidden="true" />

          <div className="flex items-center justify-between w-full">
            <div className="flex items-center gap-2.5 sm:gap-3 min-w-0 flex-1 pr-2">
              <div className="w-9 h-9 sm:w-11 sm:h-11 [@media(max-height:500px)]:w-7 [@media(max-height:500px)]:h-7 rounded-2xl bg-white/20 flex items-center justify-center text-2xl shadow-inner backdrop-blur-xs p-1 shrink-0">
              {isFrogTheme ? (
                <FrogMascotSticker className="w-8 h-8 object-contain" />
              ) : isTurtleTheme ? (
                <TurtleRiverStoneSticker className="w-8 h-8 object-contain" />
              ) : isDinoTheme ? (
                <DinoRexSticker className="w-8 h-8 object-contain" />
              ) : (
                <WritingJournalSticker className="w-8 h-8 object-contain" />
              )}
            </div>
            <div>
              <div className="flex items-center gap-2">
                <span className="text-[10px] font-black uppercase tracking-wider bg-white/25 px-2 py-0.5 rounded-full text-white">
                  {isFrogTheme
                    ? t('Ribbit Pond Reflection')
                    : isTurtleTheme
                    ? t('Turtle Sanctuary Reflection')
                    : isDinoTheme
                      ? t('Dino Kingdom Reflection')
                      : userAgeGroup === 'adult'
                        ? t('Personal Journal')
                        : t('Teen Reflection')}
                </span>
              </div>
              <h2 className="text-base sm:text-xl font-black tracking-tight leading-tight truncate mt-0.5">
                {isFrogTheme
                  ? t('Ribbit Pond Reflection Journal')
                  : isTurtleTheme
                  ? t('Wise Turtle Sanctuary Journal')
                  : isDinoTheme
                    ? t('Dino Kingdom Reflection Journal')
                    : t('Mood & Emotional Journal')}
              </h2>
            </div>
          </div>

          <button
            type="button"
            onClick={() => {
              setShowMoodJournalModal(false);
              playChime('tap');
            }}
            className="w-9 h-9 rounded-full bg-white/20 hover:bg-white/30 text-white flex items-center justify-center cursor-pointer transition-all active:scale-95 shrink-0"
            title="Close"
          >
            <X className="w-5 h-5" />
          </button>
          </div>
        </div>

        {/* Tab Selector */}
        <div className="flex border-b border-slate-200 bg-slate-50/70 p-2 gap-1.5 sm:gap-2 shrink-0 overflow-x-auto no-scrollbar">
          <button
            type="button"
            onClick={() => {
              setActiveTab('new');
              playChime('tap');
            }}
            className={`shrink-0 sm:flex-1 py-2 px-3 sm:px-4 rounded-xl font-black text-xs sm:text-sm flex items-center justify-center gap-1.5 whitespace-nowrap transition-all cursor-pointer text-center leading-tight ${
              activeTab === 'new'
                ? isFrogTheme
                  ? 'bg-white text-lime-800 shadow-xs border border-lime-400'
                  : isDinoTheme
                  ? 'bg-white text-green-800 shadow-xs border border-green-400'
                  : isTurtleTheme
                    ? 'bg-white text-emerald-800 shadow-xs border border-emerald-300'
                    : 'bg-white text-indigo-700 shadow-xs border border-indigo-200'
                : 'text-slate-600 hover:bg-white/60'
            }`}
          >
            <Plus className="w-4 h-4 shrink-0" />
            <span>{t("New Reflection")}</span>
          </button>

          <button
            type="button"
            onClick={() => {
              setActiveTab('history');
              playChime('tap');
            }}
            className={`shrink-0 sm:flex-1 py-2 px-3 sm:px-4 rounded-xl font-black text-xs sm:text-sm flex items-center justify-center gap-1.5 whitespace-nowrap transition-all cursor-pointer text-center leading-tight ${
              activeTab === 'history'
                ? isFrogTheme
                  ? 'bg-white text-lime-800 shadow-xs border border-lime-400'
                  : isDinoTheme
                  ? 'bg-white text-green-800 shadow-xs border border-green-400'
                  : isTurtleTheme
                    ? 'bg-white text-emerald-800 shadow-xs border border-emerald-300'
                    : 'bg-white text-indigo-700 shadow-xs border border-indigo-200'
                : 'text-slate-600 hover:bg-white/60'
            }`}
          >
            <Calendar className="w-4 h-4 shrink-0" />
            <span>{t("Past Entries")} ({moodJournalEntries.length})</span>
          </button>

          <button
            type="button"
            onClick={() => {
              setActiveTab('insights');
              playChime('tap');
            }}
            className={`shrink-0 sm:flex-1 py-2 px-3 sm:px-4 rounded-xl font-black text-xs sm:text-sm flex items-center justify-center gap-1.5 whitespace-nowrap transition-all cursor-pointer text-center leading-tight ${
              activeTab === 'insights'
                ? isFrogTheme
                  ? 'bg-white text-lime-800 shadow-xs border border-lime-400'
                  : isDinoTheme
                  ? 'bg-white text-green-800 shadow-xs border border-green-400'
                  : isTurtleTheme
                    ? 'bg-white text-emerald-800 shadow-xs border border-emerald-300'
                    : 'bg-white text-indigo-700 shadow-xs border border-indigo-200'
                : 'text-slate-600 hover:bg-white/60'
            }`}
          >
            <BarChart2 className="w-4 h-4 shrink-0" />
            <span>{t("Mood Patterns")}</span>
          </button>
        </div>

        {/* Content Body */}
        <div className="flex-1 overflow-y-auto p-4 sm:p-6 space-y-5">
          {/* TAB 1: NEW ENTRY */}
          {activeTab === 'new' && (
            <form onSubmit={handleSubmit} className="space-y-5">
              {/* 1. Mood Picker */}
              <div>
                <div className="flex items-center justify-between mb-2">
                  <label className="text-xs font-black text-slate-800 uppercase tracking-wider flex items-center gap-1.5">
                    <span>{t("1. Primary Emotional State")}</span>
                    <span className={isFrogTheme ? 'text-lime-600' : isTurtleTheme ? 'text-emerald-600' : 'text-purple-600'}>*</span>
                  </label>
                  <span className="text-xs font-bold text-slate-500 inline-flex items-center gap-1.5">
                    {t('Selected')}:{' '}
                    <span className="font-black text-slate-800">
                      {selectedMood === 'other'
                        ? customMood.trim() || t('Other')
                        : t(moodOptions.find((m) => m.id === selectedMood)?.label || 'Peaceful')}
                    </span>
                    {selectedMood !== 'other' && MOOD_TO_EMOTION_MAP[selectedMood] ? (
                      <ThemedEmotionFace emotionId={MOOD_TO_EMOTION_MAP[selectedMood] as any} theme={activeTheme} className="w-5 h-5 inline-block" />
                    ) : (
                      <RoutineStickerIcon emoji={moodOptions.find((m) => m.id === selectedMood)?.emoji || 'message'} title={selectedMood} className="w-4 h-4 object-contain inline-block" />
                    )}
                  </span>
                </div>

                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                  {moodOptions.map((opt) => {
                    const isSelected = selectedMood === opt.id;
                    return (
                      <button
                        type="button"
                        key={opt.id}
                        onClick={() => {
                          setSelectedMood(opt.id);
                          playChime('tap');
                        }}
                        className={`p-3 rounded-2xl border-2 transition-all flex flex-col items-center justify-center gap-1.5 cursor-pointer text-center active:scale-95 ${
                          isSelected
                            ? isFrogTheme
                              ? 'bg-lime-50 border-lime-500 ring-2 ring-lime-500 text-lime-950 scale-102 shadow-xs font-black'
                              : isDinoTheme
                              ? 'bg-green-50 border-green-500 ring-2 ring-green-500 text-green-950 scale-102 shadow-xs font-black'
                              : isTurtleTheme
                                ? 'bg-emerald-50 border-emerald-500 ring-2 ring-emerald-500 text-emerald-950 scale-102 shadow-xs font-black'
                                : `${opt.bg} ring-2 ring-indigo-500 scale-102 shadow-xs font-black`
                            : 'bg-white border-slate-200 hover:bg-slate-50 text-slate-700 font-semibold shadow-2xs'
                        }`}
                      >
                        <div className="w-9 h-9 flex items-center justify-center">
                          {opt.id !== 'other' && MOOD_TO_EMOTION_MAP[opt.id] ? (
                            <ThemedEmotionFace emotionId={MOOD_TO_EMOTION_MAP[opt.id] as any} theme={activeTheme} className="w-9 h-9" />
                          ) : (
                            <RoutineStickerIcon emoji={opt.emoji} title={opt.label} className="w-9 h-9 object-contain" />
                          )}
                        </div>
                        <span className="text-xs truncate w-full">{t(opt.label)}</span>
                      </button>
                    );
                  })}
                </div>

                {/* Custom emotion input when "Other" is selected */}
                {selectedMood === 'other' && (
                  <div className="mt-3 p-3.5 sm:p-4 bg-purple-50/70 border border-purple-200 rounded-2xl space-y-2.5 animate-in fade-in slide-in-from-top-1 duration-200">
                    <div className="flex items-center justify-between">
                      <label htmlFor="custom-mood-input" className="text-xs font-black text-purple-900 flex items-center gap-1.5">
                        <PenLine className="w-3.5 h-3.5 text-purple-600" />
                        <span>{t("What emotion are you feeling today?")}</span>
                      </label>
                      <span className="text-[11px] text-purple-600 font-bold">{t("Type or pick a suggestion")}</span>
                    </div>

                    <div className="flex items-center gap-2">
                      <input
                        id="custom-mood-input"
                        type="text"
                        value={customMood}
                        onChange={(e) => setCustomMood(e.target.value)}
                        placeholder={t("e.g., Excited, Spacey, Grateful, Sensitive, Numb...")}
                        maxLength={30}
                        autoFocus
                        className="flex-1 px-3.5 py-2 text-xs sm:text-sm font-bold bg-white border border-purple-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-purple-500 text-slate-800 placeholder:text-slate-400 placeholder:font-normal shadow-2xs"
                      />
                      {customMood && (
                        <button
                          type="button"
                          onClick={() => setCustomMood('')}
                          className="px-2.5 py-2 text-xs font-bold text-purple-600 hover:text-purple-800 hover:bg-purple-100 rounded-xl transition-colors cursor-pointer"
                        >
                          {t("Clear")}
                        </button>
                      )}
                    </div>

                    {/* Quick suggestions */}
                    <div className="flex items-center gap-1.5 flex-wrap pt-0.5">
                      <span className="text-[10px] font-bold text-purple-700 uppercase tracking-wider mr-1">{t("Suggestions:")}</span>
                      {['Reflective', 'Inspired', 'Grateful', 'Focused', 'Spacey', 'Sensitive', 'Melancholic', 'Lonely', 'Restless', 'Excited'].map((sug) => (
                        <button
                          type="button"
                          key={sug}
                          onClick={() => {
                            setCustomMood(sug);
                            playChime('tap');
                          }}
                          className={`px-2.5 py-1 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                            customMood.toLowerCase() === sug.toLowerCase()
                              ? 'bg-purple-600 text-white shadow-2xs scale-102'
                              : 'bg-white border border-purple-200 text-purple-800 hover:bg-purple-100 hover:border-purple-300'
                          }`}
                        >
                          {sug}
                        </button>
                      ))}
                    </div>
                  </div>
                )}
              </div>

              {/* 2. Intensity & Sensory Distress Sliders */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 p-4 bg-slate-50 rounded-2xl border border-slate-200">
                {/* Intensity */}
                <div>
                  <div className="flex items-center justify-between text-xs mb-1">
                    <span className="font-bold text-slate-700">{t("Mood Intensity")}</span>
                    <span className="font-black text-indigo-700">{intensity}/10</span>
                  </div>
                  <input
                    type="range"
                    min="1"
                    max="10"
                    value={intensity}
                    onChange={(e) => setIntensity(Number(e.target.value))}
                    className="w-full accent-indigo-600 cursor-pointer"
                  />
                  <div className="flex justify-between text-[10px] text-slate-400 mt-0.5">
                    <span>{t("Mild")}</span>
                    <span>{t("Moderate")}</span>
                    <span>{t("Intense")}</span>
                  </div>
                </div>

                {/* Energy Level */}
                <div>
                  <div className="flex items-center justify-between text-xs mb-1">
                    <span className="font-bold text-slate-700">{t("Internal Energy")}</span>
                    <span className="font-black text-amber-700">
                      {t(['Drained', 'Low', 'Steady', 'High', 'Overcharged'][energyLevel - 1])}
                    </span>
                  </div>
                  <input
                    type="range"
                    min="1"
                    max="5"
                    value={energyLevel}
                    onChange={(e) => setEnergyLevel(Number(e.target.value))}
                    className="w-full accent-amber-500 cursor-pointer"
                  />
                  <div className="flex justify-between text-[10px] text-slate-400 mt-0.5">
                    <span>{t("Drained")}</span>
                    <span>{t("Balanced")}</span>
                    <span>{t("High")}</span>
                  </div>
                </div>

                {/* Sensory Distress */}
                <div>
                  <div className="flex items-center justify-between text-xs mb-1">
                    <span className="font-bold text-slate-700">{t("Sensory Load")}</span>
                    <span className="font-black text-rose-700">{sensoryDistress}%</span>
                  </div>
                  <input
                    type="range"
                    min="0"
                    max="100"
                    step="5"
                    value={sensoryDistress}
                    onChange={(e) => setSensoryDistress(Number(e.target.value))}
                    className="w-full accent-rose-600 cursor-pointer"
                  />
                  <div className="flex justify-between text-[10px] text-slate-400 mt-0.5">
                    <span>{t("Calm")}</span>
                    <span>{t("Sensitive")}</span>
                    <span>{t("Overload")}</span>
                  </div>
                </div>
              </div>

              {/* 3. Triggers & Influences */}
              <div>
                <label className="text-xs font-black text-slate-800 uppercase tracking-wider block mb-2">
                  {t("2. Triggers & Influences (Tap all that apply)")}
                </label>
                <div className="flex flex-wrap gap-1.5">
                  {triggerOptions.map((trig) => {
                    const isSelected = selectedTriggers.includes(trig.id);
                    return (
                      <button
                        type="button"
                        key={trig.id}
                        onClick={() => toggleTrigger(trig.id)}
                        className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all flex items-center gap-1.5 cursor-pointer ${
                          isSelected
                            ? 'bg-rose-100 text-rose-900 border border-rose-300 shadow-2xs font-black'
                            : 'bg-white hover:bg-slate-100 text-slate-700 border border-slate-200'
                        }`}
                      >
                        <div className="w-4 h-4 shrink-0 flex items-center justify-center">
                          <RoutineStickerIcon emoji={trig.emoji} title={trig.label} className="w-4 h-4 object-contain" />
                        </div>
                        <span>{t(trig.label)}</span>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* 4. Coping Strategies Used */}
              <div>
                <label className="text-xs font-black text-slate-800 uppercase tracking-wider block mb-2">
                  {t("3. Self-Care & Coping Tools (What helped regulate your system?)")}
                </label>
                <div className="flex flex-wrap gap-1.5">
                  {copingOptions.map((cop) => {
                    const isSelected = selectedCoping.includes(cop.id);
                    return (
                      <button
                        type="button"
                        key={cop.id}
                        onClick={() => toggleCoping(cop.id)}
                        className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all flex items-center gap-1.5 cursor-pointer ${
                          isSelected
                            ? 'bg-teal-100 text-teal-900 border border-teal-300 shadow-2xs font-black'
                            : 'bg-white hover:bg-slate-100 text-slate-700 border border-slate-200'
                        }`}
                      >
                        <div className="w-4 h-4 shrink-0 flex items-center justify-center">
                          <RoutineStickerIcon emoji={cop.emoji} title={cop.label} className="w-4 h-4 object-contain" />
                        </div>
                        <span>{t(cop.label)}</span>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* 5. Freeform Journal Writing */}
              <div>
                <div className="flex items-center justify-between mb-1.5">
                  <label className="text-xs font-black text-slate-800 uppercase tracking-wider">
                    {t("4. Freeform Thoughts & Reflection")}
                  </label>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() =>
                        setJournalText((prev) =>
                          prev ? `${prev}\n\nRight now, my body needs:` : 'Right now, my body needs: '
                        )
                      }
                      className="text-[11px] font-bold text-indigo-600 hover:underline cursor-pointer"
                    >
                      + {t("Prompt Starter")}
                    </button>
                  </div>
                </div>

                <textarea
                  rows={4}
                  value={journalText}
                  onChange={(e) => setJournalText(e.target.value)}
                  placeholder={t("Write freely... How did your day feel? Did anything trigger sensory overwhelm or masking fatigue? What does your nervous system need right now?")}
                  className="w-full p-3.5 rounded-2xl bg-white border border-slate-300 font-medium text-sm text-slate-800 focus:outline-none focus:ring-2 focus:ring-indigo-500 leading-relaxed"
                />
              </div>

              {/* 6. Positive Anchor / Gratitude */}
              <div>
                <label className="text-xs font-black text-slate-800 uppercase tracking-wider block mb-1">
                  {t("5. Positive Anchor / Win of the Day (Optional)")}
                </label>
                <input
                  type="text"
                  value={gratitudeOrWin}
                  onChange={(e) => setGratitudeOrWin(e.target.value)}
                  placeholder={t("e.g. Took a sensory break before melting down, enjoyed my favorite song")}
                  className="w-full px-3.5 py-2 rounded-xl bg-white border border-slate-300 font-medium text-xs sm:text-sm text-slate-800 focus:outline-none focus:ring-2 focus:ring-indigo-500"
                />
              </div>

              {/* Footer Buttons */}
              <div className="flex items-center justify-between pt-3 border-t border-slate-200">
                <label className="flex items-center gap-2 cursor-pointer select-none">
                  <input
                    type="checkbox"
                    checked={isPrivate}
                    onChange={(e) => setIsPrivate(e.target.checked)}
                    className="w-4 h-4 rounded text-purple-600 accent-purple-600"
                  />
                  <span className="text-xs font-bold text-slate-600 flex items-center gap-1">
                    <Lock className="w-3.5 h-3.5 text-slate-400" />
                    <span>{t("Private Entry")}</span>
                  </span>
                </label>

                <button
                  type="submit"
                  className={`px-6 py-2.5 rounded-2xl active:scale-95 text-white font-black text-sm shadow-md cursor-pointer transition-all flex items-center gap-2 ${
                    isFrogTheme
                      ? 'bg-lime-600 hover:bg-lime-700 shadow-lime-200'
                      : isDinoTheme
                      ? 'bg-green-600 hover:bg-green-700 shadow-green-200'
                      : isTurtleTheme
                        ? 'bg-emerald-600 hover:bg-emerald-700 shadow-emerald-200'
                        : 'bg-indigo-600 hover:bg-indigo-700 shadow-indigo-200'
                  }`}
                >
                  <Star className={`w-4 h-4 ${isFrogTheme ? 'fill-lime-200' : isDinoTheme ? 'fill-green-200' : isTurtleTheme ? 'fill-emerald-200' : 'fill-indigo-200'}`} />
                  <span>{t("Save Journal Entry")}</span>
                </button>
              </div>
            </form>
          )}

          {/* TAB 2: PAST REFLECTIONS */}
          {activeTab === 'history' && (
            <div className="space-y-4">
              {/* Filter Row */}
              <div className="flex items-center justify-between gap-2 overflow-x-auto pb-1">
                <div className="flex items-center gap-1.5 text-xs">
                  <Filter className="w-3.5 h-3.5 text-slate-400" />
                  <span className="font-bold text-slate-500">{t("Filter:")}</span>
                  <select
                    value={filterMood}
                    onChange={(e) => setFilterMood(e.target.value)}
                    className="px-2.5 py-1 rounded-xl bg-slate-100 border border-slate-300 font-bold text-xs"
                  >
                    <option value="all">{t("All Moods")}</option>
                    {moodOptions.map((m) => (
                      <option key={m.id} value={m.id}>
                        {m.id === 'other' ? t('Other / Custom') : t(m.label)}
                      </option>
                    ))}
                  </select>
                </div>

                <span className="text-xs text-slate-500 font-semibold">
                  {t("Showing")} {filteredEntries.length} {t("of")} {moodJournalEntries.length} {t("entries")}
                </span>
              </div>

              {filteredEntries.length === 0 ? (
                <div className="p-10 text-center text-slate-400 bg-slate-50 rounded-3xl border border-dashed border-slate-300">
                  <p className="font-semibold text-sm">{t("No journal entries found.")}</p>
                  <p className="text-xs mt-1">{t('Tap "New Reflection" to log your first mood entry.')}</p>
                </div>
              ) : (
                filteredEntries.map((entry) => {
                  const moodObj = moodOptions.find((m) => m.id === entry.primaryMood) || MOOD_META[entry.primaryMood];
                  const displayMoodName = entry.customMood || (moodObj ? t(moodObj.label) : entry.primaryMood);
                  return (
                    <div
                      key={entry.id}
                      className="p-4 sm:p-5 rounded-3xl bg-white border-2 border-slate-200 shadow-xs space-y-3"
                    >
                      {/* Top Header */}
                      <div className="flex items-start justify-between gap-3">
                        <div className="flex items-center gap-3">
                          <div className="w-12 h-12 p-1.5 rounded-2xl bg-slate-50 border border-slate-100 flex items-center justify-center shrink-0">
                            <RoutineStickerIcon emoji={moodObj?.emoji || 'message'} className="w-8 h-8 object-contain" />
                          </div>
                          <div>
                            <div className="flex items-center gap-2">
                              <h4 className="font-black text-base text-slate-900">
                                {displayMoodName}
                              </h4>
                              <span className="px-2 py-0.5 rounded-full text-[10px] font-black bg-indigo-100 text-indigo-800">
                                {t("Intensity")} {entry.moodIntensity}/10
                              </span>
                              {entry.isPrivate && (
                                <span className="flex items-center gap-1 text-[10px] font-bold text-slate-400">
                                  <Lock className="w-3 h-3" />
                                  <span>{t("Private")}</span>
                                </span>
                              )}
                            </div>
                            <span className="text-xs text-slate-500 font-medium">
                              {entry.date} at {entry.time}
                            </span>
                          </div>
                        </div>

                        <div className="flex items-center gap-1">
                          {entry.journalText && (
                            <button
                              type="button"
                              onClick={() => handleSpeakPrompt(entry.journalText)}
                              className="p-2 rounded-xl text-slate-400 hover:text-slate-600 hover:bg-slate-100 cursor-pointer"
                              title="Listen to reflection"
                            >
                              <Volume2 className="w-4 h-4" />
                            </button>
                          )}
                          <button
                            type="button"
                            onClick={() => {
                              if (window.confirm('Delete this journal entry?')) {
                                deleteMoodJournalEntry(entry.id);
                              }
                            }}
                            className="p-2 rounded-xl text-slate-300 hover:text-rose-600 hover:bg-rose-50 cursor-pointer"
                            title="Delete entry"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      </div>

                      {/* Journal text */}
                      {entry.journalText && (
                        <p className="text-xs sm:text-sm text-slate-700 leading-relaxed font-medium bg-slate-50/70 p-3.5 rounded-2xl border border-slate-100 whitespace-pre-line">
                          {entry.journalText}
                        </p>
                      )}

                      {/* Gratitude / Win */}
                      {entry.gratitudeOrWin && (
                        <div className="flex items-center gap-2 text-xs font-bold text-emerald-800 bg-emerald-50 px-3 py-1.5 rounded-xl border border-emerald-200">
                          <Star className="w-3.5 h-3.5 text-emerald-600 fill-emerald-300 shrink-0" />
                          <span>{t("Win / Anchor:")} {entry.gratitudeOrWin}</span>
                        </div>
                      )}

                      {/* Tags row */}
                      <div className="flex flex-wrap items-center gap-1 pt-1">
                        {entry.triggers.map((trigId) => {
                          const trigObj = triggerOptions.find((o) => o.id === trigId);
                          return (
                            <span
                              key={trigId}
                              className="text-[10px] font-bold px-2 py-0.5 rounded-md bg-rose-50 text-rose-800 border border-rose-200 inline-flex items-center gap-1"
                            >
                              <RoutineStickerIcon emoji={trigObj?.emoji || 'lightning'} className="w-3 h-3 object-contain inline-block" />
                              {trigObj ? t(trigObj.label) : trigId}
                            </span>
                          );
                        })}

                        {entry.copingStrategies.map((c) => {
                          const copObj = copingOptions.find((o) => o.id === c);
                          return (
                            <span
                              key={c}
                              className="text-[10px] font-bold px-2 py-0.5 rounded-md bg-teal-50 text-teal-800 border border-teal-200 inline-flex items-center gap-1"
                            >
                              <RoutineStickerIcon emoji={copObj?.emoji || 'plant'} className="w-3 h-3 object-contain inline-block" />
                              {copObj ? t(copObj.label) : c}
                            </span>
                          );
                        })}
                      </div>
                    </div>
                  );
                })
              )}
            </div>
          )}

          {/* TAB 3: MOOD PATTERNS & INSIGHTS */}
          {activeTab === 'insights' && (
            <div className="space-y-4">
              <div className="p-4 bg-gradient-to-r from-indigo-50 to-purple-50 rounded-2xl border border-indigo-200">
                <h4 className="font-black text-sm text-indigo-950 flex items-center gap-2">
                  <Star className="w-4 h-4 text-indigo-600" />
                  <span>{t("Neurodivergent Pattern Insights")}</span>
                </h4>
                <p className="text-xs text-indigo-800 mt-1">
                  {t("Understanding what drains your nervous system and what restores your sensory battery is key to sustainable independence.")}
                </p>
              </div>

              {/* Stats Grid */}
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                <div className="p-3.5 rounded-2xl bg-white border border-slate-200 text-center">
                  <span className="text-xs text-slate-500 font-bold block">{t("Total Entries")}</span>
                  <span className="text-2xl font-black text-slate-800">{moodJournalEntries.length}</span>
                </div>
                <div className="p-3.5 rounded-2xl bg-white border border-slate-200 text-center">
                  <span className="text-xs text-slate-500 font-bold block">{t("Avg Intensity")}</span>
                  <span className="text-2xl font-black text-indigo-700">
                    {moodJournalEntries.length > 0
                      ? (
                          moodJournalEntries.reduce((acc, e) => acc + e.moodIntensity, 0) /
                          moodJournalEntries.length
                        ).toFixed(1)
                      : '0'}
                    /10
                  </span>
                </div>
                <div className="p-3.5 rounded-2xl bg-white border border-slate-200 text-center">
                  <span className="text-xs text-slate-500 font-bold block">{t("Avg Sensory Load")}</span>
                  <span className="text-2xl font-black text-rose-700">
                    {moodJournalEntries.length > 0
                      ? Math.round(
                          moodJournalEntries.reduce((acc, e) => acc + (e.sensoryDistress || 30), 0) /
                            moodJournalEntries.length
                        )
                      : 0}
                    %
                  </span>
                </div>
                <div className="p-3.5 rounded-2xl bg-white border border-slate-200 text-center">
                  <span className="text-xs text-slate-500 font-bold block">{t("Top Restorer")}</span>
                  <span className="text-xs font-black text-teal-800 mt-1 flex items-center justify-center gap-1.5 truncate">
                    <Headphones className="w-3.5 h-3.5" />
                    <span>{t("Headphones")}</span>
                  </span>
                </div>
              </div>

              {/* Frequent Triggers Analysis */}
              <div className="p-4 bg-white rounded-2xl border border-slate-200 space-y-2">
                <h5 className="text-xs font-black text-slate-800 uppercase tracking-wider">
                  {t("Top Sensory & Environmental Triggers")}
                </h5>
                <div className="space-y-1.5">
                  {triggerOptions.slice(0, 5).map((trig) => {
                    const count = moodJournalEntries.filter((e) => e.triggers.includes(trig.id)).length;
                    const percent = moodJournalEntries.length > 0 ? (count / moodJournalEntries.length) * 100 : 0;
                    return (
                      <div key={trig.id} className="space-y-0.5">
                        <div className="flex justify-between text-xs font-bold text-slate-700">
                          <span className="inline-flex items-center gap-1.5">
                            <RoutineStickerIcon emoji={trig.emoji} className="w-3.5 h-3.5 object-contain inline-block" />
                            {t(trig.label)}
                          </span>
                          <span>{count} {t("times")} ({Math.round(percent)}%)</span>
                        </div>
                        <div className="w-full h-1.5 bg-slate-100 rounded-full overflow-hidden">
                          <div className="h-full bg-rose-500 rounded-full" style={{ width: `${percent}%` }} />
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="bg-slate-50 border-t border-slate-200 p-3 sm:p-4 flex items-center justify-between shrink-0">
          <span className="text-xs text-slate-500 font-medium flex items-center gap-1.5">
            <SecurityLockSticker className="w-3.5 h-3.5 object-contain inline-block shrink-0" />
            <span>{t("Private & stored locally on this device")}</span>
          </span>

          <button
            type="button"
            onClick={() => {
              setShowMoodJournalModal(false);
              playChime('tap');
            }}
            className="px-5 py-2 rounded-xl bg-slate-800 hover:bg-slate-900 text-white font-black text-xs cursor-pointer active:scale-95 transition-all shadow-xs"
          >
            {t("Done")}
          </button>
        </div>
      </div>
    </div>
  );
};
