import React, { useState } from 'react';
import { useApp } from '../context/AppContext';
import { EMOTIONS, MOOD_META, COPING_META } from '../data/defaultData';
import { EmotionType } from '../types';
import { ThemedEmotionFace } from './ThemedEmotionFace';
import { 
  Wind, 
  CheckCircle2, 
  Smile,
  BookOpen,
  BarChart3,
  HeartPulse,
  Plus,
  Volume2,
  PenLine,
  MessageCircle
} from 'lucide-react';
import { playChime } from '../utils/audio';
import { t } from '../services/translator';
import { RoutineStickerIcon, ThermometerSticker, PencilSticker } from './icons/JournalStickers';
import { DailyRecollectionChart } from './DailyRecollectionChart';

export const FeelingsView: React.FC = () => {
  const {
    currentMood,
    recordEmotion,
    speak,
    announce,
    setShowCopingToolkit,
    activeTheme,
    userAgeGroup,
    enabledFeatures,
    moodJournalEntries,
    dailyRecollections,
    setShowMoodJournalModal,
    setShowFivePointModal,
    cycleSettings,
    cycleLogs,
    setShowCycleTrackerModal,
    getCyclePhaseInfo,
  } = useApp();

  const isTeenOrAdult = userAgeGroup === 'teen' || userAgeGroup === 'adult';
  const showMoodJournalTab = enabledFeatures?.moodJournal === true || (isTeenOrAdult && enabledFeatures?.moodJournal !== false);
  const showCycleTab = enabledFeatures?.cycleTracker === true || (isTeenOrAdult && enabledFeatures?.cycleTracker !== false);
  const cyclePhaseInfo = (isTeenOrAdult || enabledFeatures?.cycleTracker === true) && getCyclePhaseInfo ? getCyclePhaseInfo() : null;

  const [activeSubTab, setActiveSubTab] = useState<'check-in' | 'journal' | 'cycle' | 'recollection'>('check-in');
  const [selectedEmotion, setSelectedEmotion] = useState<EmotionType | 'other' | null>(currentMood);
  const [customEmotionText, setCustomEmotionText] = useState<string>('');
  const [selectedReason, setSelectedReason] = useState<string | null>(null);
  const [selectedNeed, setSelectedNeed] = useState<string | null>(null);
  const [savedCheckIn, setSavedCheckIn] = useState<boolean>(false);

  const coreFeelings: Array<{ id: EmotionType | 'other'; label: string; emoji: string; color: string; desc: string }> = [
    { id: 'calm', label: 'Peaceful', emoji: 'peaceful', color: '#0284c7', desc: 'Serene & relaxed' },
    { id: 'happy', label: 'Content', emoji: 'happy', color: '#16a34a', desc: 'Warm & positive' },
    { id: 'excited', label: 'Energized', emoji: 'excited', color: '#ea580c', desc: 'Full of spark' },
    { id: 'tired', label: 'Burnt Out', emoji: 'tired', color: '#64748b', desc: 'Low stamina' },
    { id: 'worried', label: 'Anxious', emoji: 'anxious', color: '#d97706', desc: 'Nervous flutter' },
    { id: 'sad', label: 'Sad', emoji: 'sad', color: '#2563eb', desc: 'Heavy cloud' },
    { id: 'frustrated', label: 'Frustrated', emoji: 'frustrated', color: '#c026d3', desc: 'Stuck or angry' },
    { id: 'overwhelmed', label: 'Overwhelmed', emoji: 'overwhelmed', color: '#7c3aed', desc: 'Sensory flood' },
    { id: 'other', label: 'Other', emoji: 'message', color: '#9333ea', desc: 'Personal feeling' },
  ];

  const suggestedFeelings = [
    'Reflective',
    'Inspired',
    'Grateful',
    'Focused',
    'Spacey',
    'Sensitive',
    'Melancholic',
    'Lonely',
    'Restless',
    'Confused',
  ];

  const reasons = [
    { text: 'A plan changed', emoji: 'refresh' },
    { text: 'It got too loud', emoji: 'volume' },
    { text: 'My body feels tired', emoji: 'sleep' },
    { text: 'Something hurts', emoji: 'bandaid' },
    { text: 'Too many people or lights', emoji: 'sun' },
    { text: 'I feel excited and full of energy', emoji: 'lightning' },
    { text: 'Something felt unfair', emoji: 'stop' },
    { text: 'I am not sure why', emoji: 'help' },
  ];

  const needs = [
    { text: 'I need a calm break', emoji: 'couch', action: 'toolkit' },
    { text: 'I need some quiet time', emoji: 'quiet', action: 'toolkit' },
    { text: 'I want a gentle hug', emoji: 'hug' },
    { text: 'I need a glass of water', emoji: 'water' },
    { text: 'I want my comfort item', emoji: 'dino' },
    { text: 'I want to talk about it', emoji: 'message' },
    { text: 'I need help from a grown-up', emoji: '🆘' },
    { text: 'I want to go home', emoji: 'home' },
  ];

  const handleSelectEmotion = (emo: EmotionType | 'other', label: string) => {
    setSelectedEmotion(emo);
    setSavedCheckIn(false);
    playChime('tap');
    if (emo === 'other') {
      announce(`I feel something else.`);
    } else {
      announce(`I feel ${label}.`);
    }
  };

  const getCheckInSummary = () => {
    if (!selectedEmotion) return '';
    const emotionLabel = selectedEmotion === 'other'
      ? (customEmotionText.trim() || t('Other feeling'))
      : (coreFeelings.find((e) => e.id === selectedEmotion)?.label || selectedEmotion);
    return `I feel ${emotionLabel}. ${
      selectedReason ? `Because ${selectedReason.toLowerCase()}. ` : ''
    }${selectedNeed ? `Right now, ${selectedNeed.toLowerCase()}.` : ''}`;
  };

  const handleCompleteCheckIn = () => {
    if (!selectedEmotion) return;
    const baseEmotion: EmotionType = selectedEmotion === 'other' ? 'calm' : selectedEmotion;
    const customReason = selectedEmotion === 'other' && customEmotionText.trim()
      ? `Feeling: ${customEmotionText.trim()}${selectedReason ? ` • ${selectedReason}` : ''}`
      : selectedReason || undefined;

    recordEmotion(baseEmotion, customReason, selectedNeed || undefined);
    setSavedCheckIn(true);
    playChime('star');

    const summary = getCheckInSummary();
    announce(summary);
  };

  return (
    <div className="flex flex-col flex-1 pb-28 sm:pb-36 max-w-4xl mx-auto w-full px-3 sm:px-4 py-2 space-y-4">
      {/* ── TOP TACTILE NAVIGATION BAR ── */}
      <div className="flex items-center gap-1.5 p-1.5 bg-[#EFE9DF] rounded-2xl border-2 border-[#E0D8CB] shadow-[inset_0_2px_4px_rgba(0,0,0,0.06)] shrink-0 overflow-x-auto touch-pan-x no-scrollbar">
        <button
          type="button"
          onClick={() => {
            setActiveSubTab('check-in');
            playChime('tap');
          }}
          className={`flex-1 min-w-[95px] sm:min-w-[110px] py-2 px-2.5 sm:px-3 rounded-xl font-black text-xs sm:text-sm flex items-center justify-center gap-1.5 transition-all cursor-pointer whitespace-nowrap ${
            activeSubTab === 'check-in'
              ? 'bg-[#FCF9F2] text-[#2D241E] border border-[#E0D8CB] shadow-[0_2px_6px_rgba(0,0,0,0.05),inset_0_1px_0.5px_rgba(255,255,255,0.9)]'
              : 'text-[#6B5E52] hover:text-[#2D241E]'
          }`}
        >
          <Smile className="w-4 h-4 text-[#E2A44E]" />
          <span>{t('Feelings')}</span>
        </button>

        {showMoodJournalTab && (
          <button
            type="button"
            onClick={() => {
              setActiveSubTab('journal');
              playChime('tap');
            }}
            className={`flex-1 min-w-[95px] sm:min-w-[110px] py-2 px-2.5 sm:px-3 rounded-xl font-black text-xs sm:text-sm flex items-center justify-center gap-1.5 transition-all cursor-pointer whitespace-nowrap ${
              activeSubTab === 'journal'
                ? 'bg-[#FCF9F2] text-[#2D241E] border border-[#E0D8CB] shadow-[0_2px_6px_rgba(0,0,0,0.05),inset_0_1px_0.5px_rgba(255,255,255,0.9)]'
                : 'text-[#6B5E52] hover:text-[#2D241E]'
            }`}
          >
            <BookOpen className="w-4 h-4 text-[#8A79B8]" />
            <span>{t('Journal')} ({moodJournalEntries.length})</span>
          </button>
        )}

        {showCycleTab && (
          <button
            type="button"
            onClick={() => {
              setActiveSubTab('cycle');
              playChime('tap');
            }}
            className={`flex-1 min-w-[95px] sm:min-w-[110px] py-2 px-2.5 sm:px-3 rounded-xl font-black text-xs sm:text-sm flex items-center justify-center gap-1.5 transition-all cursor-pointer whitespace-nowrap ${
              activeSubTab === 'cycle'
                ? 'bg-[#FCF9F2] text-[#2D241E] border border-[#E0D8CB] shadow-[0_2px_6px_rgba(0,0,0,0.05),inset_0_1px_0.5px_rgba(255,255,255,0.9)]'
                : 'text-[#6B5E52] hover:text-[#2D241E]'
            }`}
          >
            <HeartPulse className="w-4 h-4 text-[#D57B7B]" />
            <span>
              {cycleSettings.discreetMode ? t('Rhythm') : `${t('Day')} ${cyclePhaseInfo?.currentCycleDay || 1}`}
            </span>
          </button>
        )}

        <button
          type="button"
          onClick={() => {
            setActiveSubTab('recollection');
            playChime('tap');
          }}
          className={`flex-1 min-w-[95px] sm:min-w-[110px] py-2 px-2.5 sm:px-3 rounded-xl font-black text-xs sm:text-sm flex items-center justify-center gap-1.5 transition-all cursor-pointer whitespace-nowrap ${
            activeSubTab === 'recollection'
              ? 'bg-[#FCF9F2] text-[#2D241E] border border-[#E0D8CB] shadow-[0_2px_6px_rgba(0,0,0,0.05),inset_0_1px_0.5px_rgba(255,255,255,0.9)]'
              : 'text-[#6B5E52] hover:text-[#2D241E]'
          }`}
        >
          <BarChart3 className="w-4 h-4 text-[#5B7BB2]" />
          <span>{t('Reflections')} ({dailyRecollections.length})</span>
        </button>

        <button
          type="button"
          onClick={() => {
            setShowFivePointModal(true);
            playChime('tap');
          }}
          className="min-w-[85px] sm:min-w-[100px] py-2 px-2.5 sm:px-3 rounded-xl font-black text-xs sm:text-sm flex items-center justify-center gap-1.5 transition-all cursor-pointer whitespace-nowrap bg-[#C4E7D4] hover:bg-[#B2DEC5] text-[#1C3E25] border border-[#99C2A2] shadow-[0_2px_6px_rgba(0,0,0,0.04),inset_0_1px_0.5px_rgba(255,255,255,0.9)] shrink-0"
          title="Open 5-Point Emotional Scale"
        >
          <ThermometerSticker className="w-4 h-4 object-contain inline-block shrink-0" />
          <span>{t('Scale')}</span>
        </button>
      </div>

      {activeSubTab === 'recollection' ? (
        <DailyRecollectionChart />
      ) : activeSubTab === 'journal' ? (
        <div className="space-y-4 animate-in fade-in duration-200">
          <div className="bg-white border border-slate-200 rounded-3xl p-5 shadow-2xs flex flex-col sm:flex-row items-center justify-between gap-4">
            <div>
              <h2 className="text-xl font-black text-slate-900">
                Mood Journal
              </h2>
              <p className="text-xs sm:text-sm text-slate-500 font-medium mt-0.5 max-w-xl">
                Track emotional intensity, sensory load, and helpful coping tools.
              </p>
            </div>
            <button
              onClick={() => {
                setShowMoodJournalModal(true);
                playChime('tap');
              }}
              className="px-4 py-2.5 rounded-2xl bg-purple-600 hover:bg-purple-700 text-white font-bold text-xs sm:text-sm shadow-xs transition-all active:scale-95 flex items-center gap-2 cursor-pointer shrink-0"
            >
              <Plus className="w-4 h-4" />
              <span>New Entry</span>
            </button>
          </div>

          <div className="space-y-3">
            {moodJournalEntries.length === 0 ? (
              <div className="bg-white p-8 rounded-3xl border border-dashed border-slate-300 text-center space-y-2">
                <PencilSticker className="w-10 h-10 object-contain mx-auto" />
                <h4 className="font-bold text-slate-700 text-sm">No reflections written yet</h4>
                <p className="text-xs text-slate-500 max-w-md mx-auto">
                  Take a calm moment to explore how your body and thoughts feel right now.
                </p>
              </div>
            ) : (
              moodJournalEntries.map((entry) => (
                <div
                  key={entry.id}
                  className="bg-white rounded-2xl border border-slate-200 p-4 shadow-2xs space-y-2.5"
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex items-center gap-2.5">
                      <div className="w-10 h-10 p-1.5 rounded-xl bg-slate-50 flex items-center justify-center shrink-0">
                        <RoutineStickerIcon emoji={MOOD_META[entry.primaryMood]?.emoji || 'message'} className="w-7 h-7 object-contain" />
                      </div>
                      <div>
                        <div className="flex items-center gap-2 flex-wrap">
                          <h4 className="font-bold text-slate-900 text-sm">
                            {entry.customMood || MOOD_META[entry.primaryMood]?.label || entry.primaryMood}
                          </h4>
                          <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-slate-100 text-slate-700">
                            Intensity: {entry.moodIntensity}/10
                          </span>
                        </div>
                        <span className="text-[11px] text-slate-400 block mt-0.5">
                          {new Date(entry.timestamp).toLocaleDateString(undefined, {
                            weekday: 'short',
                            month: 'short',
                            day: 'numeric',
                            hour: 'numeric',
                            minute: '2-digit',
                          })}
                        </span>
                      </div>
                    </div>
                  </div>
                  {(entry.notes || entry.journalText) && (
                    <p className="text-xs text-slate-600 bg-slate-50 p-2.5 rounded-xl">
                      {entry.notes || entry.journalText}
                    </p>
                  )}
                </div>
              ))
            )}
          </div>
        </div>
      ) : activeSubTab === 'cycle' ? (
        <div className="space-y-4 animate-in fade-in duration-200">
          <div className="bg-white border border-slate-200 rounded-3xl p-5 shadow-2xs flex flex-col sm:flex-row items-center justify-between gap-4">
            <div>
              <h2 className="text-xl font-black text-slate-900">
                {cycleSettings.discreetMode ? t('Wellness Rhythm') : t('Cycle Tracker')}
              </h2>
              <p className="text-xs sm:text-sm text-slate-500 font-medium mt-0.5 max-w-xl">
                {cyclePhaseInfo?.phaseDescription || t('Log physical and sensory symptoms anytime.')}
              </p>
            </div>

            <button
              onClick={() => {
                setShowCycleTrackerModal(true);
                playChime('tap');
              }}
              className="px-4 py-2.5 rounded-2xl bg-rose-600 hover:bg-rose-700 text-white font-bold text-xs sm:text-sm shadow-xs transition-all active:scale-95 flex items-center gap-2 cursor-pointer shrink-0"
            >
              <HeartPulse className="w-4 h-4" />
              <span>{t('Log Entry')}</span>
            </button>
          </div>

          <div className="space-y-3">
            {cycleLogs.length === 0 ? (
              <div className="bg-white p-8 rounded-3xl border border-dashed border-slate-300 text-center space-y-2">
                <HeartPulse className="w-10 h-10 text-rose-500 mx-auto" />
                <h4 className="font-bold text-slate-700 text-sm">{t('No cycle logs recorded yet')}</h4>
              </div>
            ) : (
              cycleLogs.slice(0, 14).map((log) => (
                <div
                  key={log.id}
                  className="bg-white rounded-2xl border border-slate-200 p-4 shadow-2xs space-y-2"
                >
                  <div className="flex items-center justify-between gap-3">
                    <span className="text-sm font-bold text-slate-800">{log.date}</span>
                    {log.flow && (
                      <span className="text-xs font-bold px-2 py-0.5 rounded-full bg-rose-50 text-rose-700 capitalize">
                        {log.flow}
                      </span>
                    )}
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      ) : (
        <>
          {/* ── CLEAN, CALM FEELINGS HEADER ── */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-1 border-b border-[#E0D8CB]">
            <div>
              <h2 className="text-lg sm:text-xl font-black text-[#2D241E] tracking-tight">
                {t('How are you feeling?')}
              </h2>
              <p className="text-xs text-[#7A6C60] font-medium mt-0.5">
                {t('Select your feeling to share how you feel and find calming tools.')}
              </p>
            </div>

            <div className="flex items-center gap-2 shrink-0">
              <button
                onClick={() => setShowCopingToolkit(true)}
                className="flex items-center gap-1.5 px-3.5 py-2 rounded-2xl bg-[#99C2A2] hover:bg-[#85AE8E] text-[#1C3E25] border-2 border-[#85AE8E] font-black text-xs active:scale-95 transition-all cursor-pointer shadow-[0_3px_8px_rgba(153,194,162,0.35),inset_0_1px_0.5px_rgba(255,255,255,0.8)]"
              >
                <Wind className="w-3.5 h-3.5 text-[#1C3E25]" />
                <span>{t('Calm Tools')}</span>
              </button>
            </div>
          </div>

          {/* ── 8 CORE FEELINGS + OTHER (TACTILE CLAY TILES) ── */}
          <div className="grid grid-cols-3 sm:grid-cols-3 md:grid-cols-3 gap-2.5 sm:gap-3.5">
            {coreFeelings.map((emo) => {
              const isSelected = selectedEmotion === emo.id;
              return (
                <button
                  key={emo.id}
                  onClick={() => handleSelectEmotion(emo.id, emo.label)}
                  className={`p-3 sm:p-4 rounded-3xl border-2 flex flex-col items-center justify-center transition-all active:scale-95 cursor-pointer relative ${
                    isSelected
                      ? 'border-[#E2A44E] bg-[#FFF8EE] shadow-[0_6px_16px_rgba(245,184,101,0.25),inset_0_1.5px_0.5px_rgba(255,255,255,0.9)] scale-[1.02]'
                      : 'border-[#E0D8CB] bg-[#FCF9F2] hover:bg-white shadow-[0_4px_10px_rgba(0,0,0,0.04),inset_0_1.5px_0.5px_rgba(255,255,255,0.9)]'
                  }`}
                >
                  {emo.id !== 'other' ? (
                    <ThemedEmotionFace
                      emotionId={emo.id}
                      theme={activeTheme}
                      className="w-12 h-12 sm:w-16 sm:h-16 mb-1.5 transition-transform hover:scale-105"
                    />
                  ) : (
                    <div className="w-12 h-12 sm:w-16 sm:h-16 mb-1.5 flex items-center justify-center filter drop-shadow-xs">
                      <MessageCircle className="w-10 h-10 text-purple-400" />
                    </div>
                  )}
                  <span
                    className="font-black text-xs sm:text-sm tracking-tight text-center leading-tight"
                    style={{ color: emo.color }}
                  >
                    {t(emo.label)}
                  </span>
                  <span className="text-[10px] sm:text-[11px] text-[#7A6C60] font-bold mt-0.5 hidden sm:inline text-center">
                    {t(emo.desc)}
                  </span>
                </button>
              );
            })}
          </div>

          {/* ── CUSTOM "OTHER" FEELING INPUT ── */}
          {selectedEmotion === 'other' && (
            <div className="bg-[#FAF5FF] p-4 sm:p-5 rounded-3xl border-2 border-purple-200 shadow-[0_4px_16px_rgba(147,51,234,0.08)] space-y-3 animate-in fade-in slide-in-from-top-1 duration-200">
              <div className="flex items-center justify-between">
                <label htmlFor="custom-feeling-input" className="text-xs font-black text-purple-950 flex items-center gap-1.5">
                  <PenLine className="w-4 h-4 text-purple-600" />
                  <span>{t("What emotion are you feeling today?")}</span>
                </label>
                <span className="text-[11px] text-purple-600 font-bold">{t("Type or pick a suggestion")}</span>
              </div>

              <div className="flex items-center gap-2">
                <input
                  id="custom-feeling-input"
                  type="text"
                  value={customEmotionText}
                  onChange={(e) => setCustomEmotionText(e.target.value)}
                  placeholder={t("e.g. Reflective, Inspired, Grateful, Spacey, Lonely...")}
                  maxLength={32}
                  className="flex-1 px-3.5 py-2.5 text-xs sm:text-sm font-bold bg-white border border-purple-300 rounded-2xl focus:outline-none focus:ring-2 focus:ring-purple-500 text-slate-800 placeholder:text-slate-400 placeholder:font-normal shadow-xs"
                />
                {customEmotionText && (
                  <button
                    type="button"
                    onClick={() => setCustomEmotionText('')}
                    className="px-3 py-2 text-xs font-bold text-purple-600 hover:text-purple-800 hover:bg-purple-100 rounded-xl transition-colors cursor-pointer"
                  >
                    {t("Clear")}
                  </button>
                )}
              </div>

              {/* Quick suggestions */}
              <div className="flex items-center gap-1.5 flex-wrap pt-0.5">
                <span className="text-[10px] font-bold text-purple-700 uppercase tracking-wider mr-1">
                  {t("Suggestions:")}
                </span>
                {suggestedFeelings.map((sug) => (
                  <button
                    type="button"
                    key={sug}
                    onClick={() => {
                      setCustomEmotionText(sug);
                      playChime('tap');
                      announce(sug);
                    }}
                    className={`px-3 py-1 rounded-full text-xs font-bold transition-all cursor-pointer ${
                      customEmotionText.toLowerCase() === sug.toLowerCase()
                        ? 'bg-purple-600 text-white shadow-xs scale-105'
                        : 'bg-white border border-purple-200 text-purple-800 hover:bg-purple-100 hover:border-purple-300'
                    }`}
                  >
                    {t(sug)}
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* ── 2. WHAT HAPPENED? (Tactile Silicone Follow-up) ── */}
          {selectedEmotion && (
            <div className="bg-[#FCF9F2] p-4 sm:p-5 rounded-3xl border-2 border-[#E0D8CB] shadow-[0_4px_16px_rgba(0,0,0,0.04)] space-y-3 animate-in fade-in duration-200">
              <h3 className="text-xs font-black text-[#8C7E72] uppercase tracking-wider">
                {t('What happened? (Optional)')}
              </h3>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                {reasons.map((r, idx) => (
                  <button
                    key={idx}
                    onClick={() => {
                      setSelectedReason(selectedReason === r.text ? null : r.text);
                      playChime('tap');
                    }}
                    className={`p-2.5 sm:p-3 rounded-2xl border-2 text-left font-black text-xs sm:text-sm flex items-center gap-2.5 transition-all active:scale-95 cursor-pointer ${
                      selectedReason === r.text
                        ? 'bg-[#FFF4E5] border-[#E2A44E] text-[#4A2F0F] shadow-[0_3px_8px_rgba(245,184,101,0.2)]'
                        : 'bg-[#F5EFE6] hover:bg-white border-[#E0D8CB] text-[#5D5045]'
                    }`}
                  >
                    <RoutineStickerIcon emoji={r.emoji} title={r.text} size={24} className="w-6 h-6 shrink-0 drop-shadow-xs" />
                    <span>{t(r.text)}</span>
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* ── 3. WHAT DO I NEED? ── */}
          {selectedEmotion && (
            <div className="bg-[#FCF9F2] p-4 sm:p-5 rounded-3xl border-2 border-[#E0D8CB] shadow-[0_4px_16px_rgba(0,0,0,0.04)] space-y-3 animate-in fade-in duration-200">
              <h3 className="text-xs font-black text-[#8C7E72] uppercase tracking-wider">
                {t('What would help you right now?')}
              </h3>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                {needs.map((n, idx) => (
                  <button
                    key={idx}
                    onClick={() => {
                      setSelectedNeed(selectedNeed === n.text ? null : n.text);
                      playChime('tap');
                      if (n.action === 'toolkit') {
                        setShowCopingToolkit(true);
                      }
                    }}
                    className={`p-2.5 sm:p-3 rounded-2xl border-2 text-left font-black text-xs sm:text-sm flex items-center gap-2.5 transition-all active:scale-95 cursor-pointer ${
                      selectedNeed === n.text
                        ? 'bg-[#EAF6ED] border-[#85AE8E] text-[#1C3E25] shadow-[0_3px_8px_rgba(153,194,162,0.2)]'
                        : 'bg-[#F5EFE6] hover:bg-white border-[#E0D8CB] text-[#5D5045]'
                    }`}
                  >
                    <RoutineStickerIcon emoji={n.emoji} title={n.text} size={24} className="w-6 h-6 shrink-0 drop-shadow-xs" />
                    <span className="flex-1">{t(n.text)}</span>
                    {n.action === 'toolkit' && (
                      <span className="text-[10px] font-black text-[#1C3E25] bg-[#C4E7D4] border border-[#99C2A2] px-2 py-0.5 rounded-lg">
                        {t('Toolkit')}
                      </span>
                    )}
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* ── 4. SAVE & CONFIRM CHECK-IN ── */}
          {selectedEmotion && (
            <div className="pt-2 flex flex-col items-center gap-2">
              <div className="flex items-center gap-2.5 w-full max-w-md">
                <button
                  onClick={handleCompleteCheckIn}
                  className="flex-1 py-3.5 px-6 rounded-2xl bg-[#F5B865] hover:bg-[#EDA548] text-[#4A2F0F] border-2 border-[#E2A44E] font-black text-sm sm:text-base shadow-[0_4px_14px_rgba(245,184,101,0.35),inset_0_1.5px_0.5px_rgba(255,255,255,0.8)] active:scale-95 transition-all flex items-center justify-center gap-2 cursor-pointer"
                >
                  <CheckCircle2 className="w-5 h-5 text-[#4A2F0F]" />
                  <span>{t('Save Check-In')}</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    const summary = getCheckInSummary();
                    if (summary) speak(summary);
                  }}
                  className="p-3.5 rounded-2xl bg-[#FCF9F2] hover:bg-white text-[#4A2F0F] border-2 border-[#E0D8CB] shadow-[0_3px_8px_rgba(0,0,0,0.04),inset_0_1px_0.5px_rgba(255,255,255,0.9)] active:scale-95 transition-all cursor-pointer"
                  title="Speak check-in aloud"
                >
                  <Volume2 className="w-5 h-5 text-[#4A2F0F]" />
                </button>
              </div>

              {savedCheckIn && (
                <p className="text-xs font-black text-[#1C3E25] bg-[#EAF6ED] border border-[#99C2A2] px-3 py-1.5 rounded-xl mt-2 flex items-center gap-1.5 animate-in fade-in">
                  <CheckCircle2 className="w-4 h-4 text-[#85AE8E]" />
                  <span>{t('Check-in recorded! You are taking great care of yourself.')}</span>
                </p>
              )}
            </div>
          )}
        </>
      )}
    </div>
  );
};
