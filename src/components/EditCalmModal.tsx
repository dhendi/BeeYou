import React, { useState } from 'react';
import { useApp } from '../context/AppContext';
import { 
  X, 
  Plus, 
  Trash2, 
  RotateCcw, 
  Wind, 
  Heart, 
  Star, 
  Clock, 
  Volume2, 
  Sliders,
  Check,
  Smile,
  Shield,
  Activity,
  Pencil
} from 'lucide-react';
import { CalmCopingStrategy, BreathingPacerConfig } from '../types';
import { playChime } from '../utils/audio';
import { RoutineStickerIcon } from './icons/JournalStickers';
import { t } from '../services/translator';
import { useModalBackHandler } from '../services/modalBackHandler';

export interface CalmIconChoice {
  id: string;
  emoji: string;
  label: string;
  desc?: string;
  category: 'sensory' | 'grounding' | 'comfort' | 'movement';
}

export const CALM_ICON_CHOICES: CalmIconChoice[] = [
  { id: 'headphones', emoji: '🎧', label: 'Headphones', desc: 'Noise-canceling calm', category: 'sensory' },
  { id: 'dino', emoji: '🦖', label: 'Squishy Dino', desc: 'Tactile sensory squeeze', category: 'sensory' },
  { id: 'lungs', emoji: '🫁', label: 'Deep Breath', desc: 'Belly breathing pacer', category: 'grounding' },
  { id: 'ice', emoji: '🧊', label: 'Ice Cube', desc: 'Cold somatic grounding', category: 'grounding' },
  { id: 'rock', emoji: '🪨', label: 'River Stone', desc: 'Weighted heavy grounding', category: 'grounding' },
  { id: 'tea', emoji: '🫖', label: 'Warm Drink', desc: 'Warm soothing sip', category: 'comfort' },
  { id: 'blanket', emoji: '🛋️', label: 'Cozy Fort', desc: 'Soft blanket retreat', category: 'comfort' },
  { id: 'turtle', emoji: '🐢', label: 'Slow Turtle', desc: 'Mindful slow pacing', category: 'comfort' },
  { id: 'tree', emoji: '🌳', label: 'Nature Walk', desc: 'Gentle outdoor walk', category: 'movement' },
  { id: 'music', emoji: '🎵', label: 'Soft Music', desc: 'Auditory soothing sound', category: 'sensory' },
  { id: 'book', emoji: '📖', label: 'Storybook', desc: 'Visual interest & reading', category: 'comfort' },
  { id: 'stretch', emoji: '🧘', label: 'Body Stretch', desc: 'Gentle muscle release', category: 'movement' },
  { id: 'bubble', emoji: '🫧', label: 'Bubbles', desc: 'Visual sensory focus', category: 'sensory' },
  { id: 'hug', emoji: '🤗', label: 'Safe Hug', desc: 'Deep pressure comfort', category: 'comfort' },
  { id: 'water', emoji: '💧', label: 'Cool Water', desc: 'Hydration & refresh', category: 'grounding' },
  { id: 'sleep', emoji: '💤', label: 'Rest / Nap', desc: 'Quiet dark rest', category: 'comfort' },
  { id: 'sun', emoji: '☀️', label: 'Sunlight', desc: 'Warm gentle light', category: 'comfort' },
  { id: 'heart', emoji: '💖', label: 'Self-Kindness', desc: 'Heart hand grounding', category: 'comfort' },
  { id: 'star', emoji: '⭐', label: 'Magic Star', desc: 'Positive affirmations', category: 'sensory' },
  { id: 'frog', emoji: '🐸', label: 'Ribbit Pond', desc: 'Calming pond friend', category: 'comfort' },
  { id: 'bee', emoji: '🐝', label: 'Gentle Bee', desc: 'BeeYou companion', category: 'comfort' },
  { id: 'cat', emoji: '🐱', label: 'Soft Pet', desc: 'Gentle animal comfort', category: 'comfort' },
  { id: 'draw', emoji: '🎨', label: 'Doodle / Art', desc: 'Creative emotional release', category: 'sensory' },
  { id: 'walk', emoji: '👟', label: 'Pacing Steps', desc: 'Rhythmic movement', category: 'movement' },
];

export const EditCalmModal: React.FC = () => {
  const {
    showEditCalmModal,
    setShowEditCalmModal,
    calmStrategies,
    addCalmStrategy,
    updateCalmStrategy,
    deleteCalmStrategy,
    resetCalmStrategies,
    breathingConfig,
    updateBreathingConfig,
    resetBreathingConfig,
    speak,
  } = useApp();

  useModalBackHandler(showEditCalmModal, () => setShowEditCalmModal(false));

  const [activeTab, setActiveTab] = useState<'pacer' | 'strategies'>('pacer');

  // Strategy form state
  const defaultStrategyState: Omit<CalmCopingStrategy, 'id'> = {
    title: '',
    instruction: '',
    emoji: '🎧',
    category: 'sensory',
    durationMin: 3,
  };
  const [strategyForm, setStrategyForm] = useState<Omit<CalmCopingStrategy, 'id'>>(defaultStrategyState);
  const [editingStrategyId, setEditingStrategyId] = useState<string | null>(null);
  const [showAddStrategyForm, setShowAddStrategyForm] = useState(false);
  const [iconFilterCategory, setIconFilterCategory] = useState<'all' | 'sensory' | 'grounding' | 'comfort' | 'movement'>('all');

  if (!showEditCalmModal) return null;

  const handleSaveStrategy = () => {
    if (!strategyForm.title.trim()) return;
    if (editingStrategyId) {
      updateCalmStrategy(editingStrategyId, {
        ...strategyForm,
        instruction: strategyForm.instruction.trim() || strategyForm.title,
      });
      playChime('complete');
    } else {
      addCalmStrategy({
        ...strategyForm,
        instruction: strategyForm.instruction.trim() || strategyForm.title,
      });
      playChime('star');
    }
    setStrategyForm(defaultStrategyState);
    setEditingStrategyId(null);
    setShowAddStrategyForm(false);
  };

  const handleEditStrategy = (strat: CalmCopingStrategy) => {
    setEditingStrategyId(strat.id);
    setStrategyForm({
      title: strat.title,
      instruction: strat.instruction || '',
      emoji: strat.emoji || 'calm',
      category: strat.category || 'sensory',
      durationMin: strat.durationMin || 3,
    });
    setShowAddStrategyForm(true);
    playChime('tap');
  };

  const handleCancelForm = () => {
    setStrategyForm(defaultStrategyState);
    setEditingStrategyId(null);
    setShowAddStrategyForm(false);
    playChime('tap');
  };

  const pacerPresets = [
    { id: 'box_4_4_4_4' as const, name: 'Box Breathing (4-4-4-4)', inhale: 4, hold: 4, exhale: 4, pause: 4, desc: 'Balance & stress reduction' },
    { id: 'relax_4_7_8' as const, name: 'Relaxing 4-7-8', inhale: 4, hold: 7, exhale: 8, pause: 1, desc: 'Deep calm & sleep readiness' },
    { id: 'calm_4_2_6' as const, name: 'Calming Flow 4-2-6', inhale: 4, hold: 2, exhale: 6, pause: 1, desc: 'Quick sensory de-escalation' },
    { id: 'gentle_3_3_3' as const, name: 'Gentle Pacer 3-3-3', inhale: 3, hold: 3, exhale: 3, pause: 1, desc: 'Easy for younger children' },
  ];

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={t('Customize Calm Down Tools')}
      className="fixed inset-0 z-[220] bg-slate-900/60 backdrop-blur-sm flex items-center justify-center p-3 sm:p-6 animate-in fade-in duration-200"
    >
      <div className="bg-[#FFFDF7] rounded-3xl shadow-2xl border-2 border-amber-300 max-w-2xl w-full max-h-[90vh] flex flex-col overflow-hidden">
        {/* Header */}
        <div className="bg-gradient-to-r from-amber-500 via-amber-600 to-yellow-500 px-6 py-4.5 text-white flex items-center justify-between shrink-0 shadow-xs">
          <div className="flex items-center gap-3">
            <div className="w-11 h-11 rounded-2xl bg-white/20 backdrop-blur-xs border border-white/30 flex items-center justify-center p-1.5 shadow-2xs">
              <img src="/assets/stickers/breathing_cloud.webp" alt="Calm Tools" className="w-8 h-8 object-contain drop-shadow-xs" />
            </div>
            <div>
              <p className="text-[10px] font-black uppercase tracking-widest text-amber-100">Customization</p>
              <h2 className="text-lg sm:text-xl font-black text-white leading-tight">Customize Calm Down Tools</h2>
            </div>
          </div>
          <button
            onClick={() => {
              playChime('tap');
              setShowEditCalmModal(false);
            }}
            className="w-9 h-9 rounded-full bg-white/20 hover:bg-white/30 text-white flex items-center justify-center cursor-pointer transition-all active:scale-95"
            aria-label="Close"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Tab Navigation */}
        <div className="flex gap-1.5 sm:gap-2 px-3 sm:px-6 pt-3 pb-2.5 border-b-2 border-amber-200/80 bg-[#FFF9EE] overflow-x-auto no-scrollbar">
          {[
            { 
              id: 'pacer' as const, 
              label: 'Breathing Pacer', 
              subLabel: 'Timings', 
              icon: Wind 
            },
            { 
              id: 'strategies' as const, 
              label: 'Coping Strategies', 
              subLabel: 'Catalog', 
              icon: Heart, 
              count: calmStrategies.length 
            },
          ].map((tab) => {
            const Icon = tab.icon;
            const isTabActive = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                onClick={() => { setActiveTab(tab.id); playChime('tap'); }}
                className={`min-w-0 flex-1 sm:flex-none flex items-center justify-center gap-1.5 sm:gap-2 px-2.5 sm:px-4 py-2 rounded-2xl text-xs sm:text-sm font-black transition-all cursor-pointer active:scale-95 text-center leading-tight whitespace-nowrap ${
                  isTabActive
                    ? 'bg-gradient-to-r from-amber-500 to-amber-600 text-white shadow-xs ring-2 ring-amber-300'
                    : 'bg-white/80 hover:bg-amber-100/70 text-slate-700 border border-amber-200/70'
                }`}
              >
                <Icon className="w-3.5 h-3.5 shrink-0" />
                <span>{t(tab.label)}</span>
                <span className="hidden sm:inline">&nbsp;{t(tab.subLabel)}</span>
                {tab.count !== undefined && (
                  <span className={`px-2 py-0.5 rounded-full text-[10px] font-black shrink-0 ${
                    isTabActive ? 'bg-amber-700/60 text-white' : 'bg-amber-100 text-amber-950'
                  }`}>
                    {tab.count}
                  </span>
                )}
              </button>
            );
          })}
        </div>

        {/* Content Area */}
        <div className="flex-1 overflow-y-auto p-4 sm:p-6 space-y-5">
          {/* TAB 1: BREATHING PACER SETTINGS */}
          {activeTab === 'pacer' && (
            <div className="space-y-5">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                <p className="text-xs font-bold text-slate-600">
                  {t('Select a clinical breathing pattern or customize the exact second intervals')}
                </p>
                <button
                  type="button"
                  onClick={() => { resetBreathingConfig(); playChime('complete'); }}
                  className="text-xs text-amber-900 hover:text-amber-950 flex items-center gap-1 font-bold cursor-pointer shrink-0 whitespace-nowrap self-start sm:self-auto"
                >
                  <RotateCcw className="w-3 h-3 shrink-0" />
                  <span>{t('Reset Pacer')}</span>
                </button>
              </div>

              {/* Preset Cards */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                {pacerPresets.map((preset) => {
                  const isSelected = 
                    breathingConfig.inhaleSec === preset.inhale &&
                    breathingConfig.holdSec === preset.hold &&
                    breathingConfig.exhaleSec === preset.exhale &&
                    (breathingConfig.pauseSec ?? 1) === preset.pause;

                  return (
                    <button
                      key={preset.id}
                      onClick={() => {
                        updateBreathingConfig({
                          pattern: preset.id,
                          inhaleSec: preset.inhale,
                          holdSec: preset.hold,
                          exhaleSec: preset.exhale,
                          pauseSec: preset.pause,
                        });
                        playChime('tap');
                      }}
                      className={`p-3.5 rounded-2xl border-2 text-left transition-all cursor-pointer flex flex-col justify-between ${
                        isSelected
                          ? 'bg-[#FFF2D4] border-amber-400 text-amber-950 shadow-xs ring-2 ring-amber-300'
                          : 'bg-white border-amber-200/80 hover:border-amber-300 text-slate-700'
                      }`}
                    >
                      <div className="flex items-center justify-between">
                        <span className="text-xs font-black">{preset.name}</span>
                        {isSelected && <Check className="w-4 h-4 text-amber-800 font-bold" />}
                      </div>
                      <p className="text-[11px] text-slate-600 mt-1 font-medium">{preset.desc}</p>
                      <div className="flex flex-wrap gap-x-2.5 gap-y-1 mt-2 text-[10px] font-mono font-bold text-amber-800">
                        <span>Inhale: {preset.inhale}s</span>
                        {preset.hold > 0 && <span>Hold: {preset.hold}s</span>}
                        <span>Exhale: {preset.exhale}s</span>
                        {preset.pause > 1 && <span>Pause: {preset.pause}s</span>}
                      </div>
                    </button>
                  );
                })}
              </div>

              {/* Custom Interval Sliders */}
              <div className="p-4 rounded-2xl bg-amber-50/60 border-2 border-amber-200 space-y-4">
                <h3 className="text-xs font-black text-amber-950 uppercase tracking-wider">Custom Second Timers</h3>
                
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                  {/* Inhale */}
                  <div>
                    <div className="flex justify-between text-xs font-bold text-slate-700 mb-1">
                      <span>Inhale</span>
                      <span className="text-amber-800 font-mono font-black">{breathingConfig.inhaleSec}s</span>
                    </div>
                    <input
                      type="range"
                      min="2"
                      max="10"
                      value={breathingConfig.inhaleSec}
                      onChange={(e) => updateBreathingConfig({ inhaleSec: Number(e.target.value), pattern: 'custom' })}
                      className="w-full accent-amber-500"
                    />
                  </div>

                  {/* Hold */}
                  <div>
                    <div className="flex justify-between text-xs font-bold text-slate-700 mb-1">
                      <span>Hold</span>
                      <span className="text-amber-800 font-mono font-black">{breathingConfig.holdSec}s</span>
                    </div>
                    <input
                      type="range"
                      min="0"
                      max="10"
                      value={breathingConfig.holdSec}
                      onChange={(e) => updateBreathingConfig({ holdSec: Number(e.target.value), pattern: 'custom' })}
                      className="w-full accent-amber-500"
                    />
                  </div>

                  {/* Exhale */}
                  <div>
                    <div className="flex justify-between text-xs font-bold text-slate-700 mb-1">
                      <span>Exhale</span>
                      <span className="text-amber-800 font-mono font-black">{breathingConfig.exhaleSec}s</span>
                    </div>
                    <input
                      type="range"
                      min="2"
                      max="12"
                      value={breathingConfig.exhaleSec}
                      onChange={(e) => updateBreathingConfig({ exhaleSec: Number(e.target.value), pattern: 'custom' })}
                      className="w-full accent-amber-500"
                    />
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* TAB 2: COPING STRATEGIES CATALOG */}
          {activeTab === 'strategies' && (
            <div className="space-y-4">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                <p className="text-xs font-bold text-slate-600">
                  {t('Manage personal calm strategies displayed in the Coping Toolkit')}
                </p>
                <div className="flex items-center gap-2 shrink-0 self-start sm:self-auto">
                  <button
                    type="button"
                    onClick={() => { resetCalmStrategies(); playChime('complete'); }}
                    className="text-xs text-amber-900 hover:text-amber-950 flex items-center gap-1 font-bold cursor-pointer shrink-0"
                  >
                    <RotateCcw className="w-3 h-3 shrink-0" />
                    <span>{t('Reset')}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      playChime('tap');
                      if (showAddStrategyForm) {
                        handleCancelForm();
                      } else {
                        setEditingStrategyId(null);
                        setStrategyForm(defaultStrategyState);
                        setShowAddStrategyForm(true);
                      }
                    }}
                    className="px-3.5 py-1.5 bg-gradient-to-r from-amber-500 to-amber-600 hover:from-amber-600 text-white rounded-xl text-xs font-black flex items-center gap-1.5 cursor-pointer shadow-xs active:scale-95 shrink-0 whitespace-nowrap"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    <span>{t('Add Strategy')}</span>
                  </button>
                </div>
              </div>

              {/* Add / Edit Strategy Form */}
              {showAddStrategyForm && (
                <div className="p-4 sm:p-5 rounded-3xl bg-[#FFF2D4]/90 border-2 border-amber-300 space-y-4 animate-in fade-in shadow-xs">
                  <div className="flex items-center justify-between border-b border-amber-200/80 pb-2.5">
                    <h3 className="text-xs font-black text-amber-950 uppercase tracking-wider flex items-center gap-1.5">
                      <Heart className="w-3.5 h-3.5 text-amber-600" />
                      <span>{editingStrategyId ? t('Edit Calm Coping Strategy') : t('New Calm Coping Strategy')}</span>
                    </h3>
                    <span className="text-[10px] font-bold text-amber-800 bg-amber-100 px-2 py-0.5 rounded-full border border-amber-300/60">
                      {t('Pick an emoji icon below')}
                    </span>
                  </div>

                  {/* Strategy Name & Category */}
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                    <div className="sm:col-span-2">
                      <label className="text-[11px] font-black text-slate-800 block mb-1">
                        {t('Strategy Name')} *
                      </label>
                      <input
                        type="text"
                        placeholder="e.g. Squeeze Squishy Dino, Put on Headphones"
                        value={strategyForm.title}
                        onChange={(e) => setStrategyForm({ ...strategyForm, title: e.target.value })}
                        className="w-full px-3.5 py-2 rounded-xl border-2 border-amber-200/90 text-sm font-semibold focus:outline-none focus:border-amber-500 bg-white shadow-2xs"
                      />
                    </div>
                    <div>
                      <label className="text-[11px] font-black text-slate-800 block mb-1">
                        {t('Category')}
                      </label>
                      <select
                        value={strategyForm.category || 'sensory'}
                        onChange={(e) => setStrategyForm({ ...strategyForm, category: e.target.value as any })}
                        className="w-full px-3 py-2 rounded-xl border-2 border-amber-200/90 text-xs font-bold focus:outline-none focus:border-amber-500 bg-white cursor-pointer shadow-2xs"
                      >
                        <option value="sensory">{t('Sensory Calming')}</option>
                        <option value="breathing">{t('Breathing & Pacing')}</option>
                        <option value="grounding">{t('Grounding & Somatic')}</option>
                        <option value="comfort">{t('Comfort & Rest')}</option>
                        <option value="movement">{t('Gentle Movement')}</option>
                      </select>
                    </div>
                  </div>

                  {/* Emoji Icon Choices Section */}
                  <div className="space-y-2">
                    <div className="flex items-center justify-between flex-wrap gap-2">
                      <label className="text-[11px] font-black text-slate-800 flex items-center gap-1.5">
                        <span>{t('Emoji Icon')}</span>
                        <span className="text-[10px] text-amber-900 font-semibold">({t('Tap an icon to select')})</span>
                      </label>

                      {/* Selected Icon Live Preview */}
                      <div className="flex items-center gap-2 bg-white px-3 py-1.5 rounded-xl border border-amber-200 shadow-2xs">
                        <span className="text-[10px] font-black uppercase text-slate-500">{t('Selected')}:</span>
                        <div className="w-7 h-7 p-0.5 rounded-lg bg-amber-50 border border-amber-200 flex items-center justify-center shrink-0">
                          <RoutineStickerIcon emoji={strategyForm.emoji} title={strategyForm.title} className="w-5 h-5 object-contain" />
                        </div>
                        <span className="text-xs font-black text-amber-950 font-mono">
                          {strategyForm.emoji}
                        </span>
                      </div>
                    </div>

                    {/* Category Filter Pills */}
                    <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar py-1">
                      {(['all', 'sensory', 'grounding', 'comfort', 'movement'] as const).map((cat) => {
                        const isCatActive = iconFilterCategory === cat;
                        const count = cat === 'all' 
                          ? CALM_ICON_CHOICES.length 
                          : CALM_ICON_CHOICES.filter(c => c.category === cat).length;
                        return (
                          <button
                            key={cat}
                            type="button"
                            onClick={() => { setIconFilterCategory(cat); playChime('tap'); }}
                            className={`px-2.5 py-1 rounded-lg text-[10px] font-black uppercase tracking-wider transition-all cursor-pointer whitespace-nowrap ${
                              isCatActive
                                ? 'bg-amber-500 text-white shadow-2xs'
                                : 'bg-white/80 hover:bg-white text-slate-600 border border-amber-200/60'
                            }`}
                          >
                            <span>{t(cat)}</span> ({count})
                          </button>
                        );
                      })}
                    </div>

                    {/* Choices Grid */}
                    <div className="grid grid-cols-4 sm:grid-cols-6 md:grid-cols-8 gap-2 p-2.5 bg-white/95 rounded-2xl border-2 border-amber-200 shadow-inner max-h-52 overflow-y-auto">
                      {CALM_ICON_CHOICES
                        .filter(c => iconFilterCategory === 'all' || c.category === iconFilterCategory)
                        .map((choice) => {
                          const isSelected = strategyForm.emoji === choice.emoji || strategyForm.emoji === choice.id;
                          return (
                            <button
                              key={choice.id}
                              type="button"
                              onClick={() => {
                                setStrategyForm({ ...strategyForm, emoji: choice.emoji });
                                playChime('tap');
                              }}
                              className={`p-2 rounded-xl flex flex-col items-center justify-center gap-1 transition-all cursor-pointer text-center relative active:scale-95 ${
                                isSelected
                                  ? 'bg-gradient-to-b from-amber-100 to-amber-200 border-2 border-amber-500 shadow-xs ring-2 ring-amber-300 scale-105 z-10'
                                  : 'bg-stone-50 hover:bg-amber-50/80 border border-stone-200 hover:border-amber-300'
                              }`}
                              title={choice.desc ? `${choice.label} - ${choice.desc}` : choice.label}
                            >
                              <div className="w-8 h-8 flex items-center justify-center shrink-0">
                                <RoutineStickerIcon emoji={choice.emoji} title={choice.label} className="w-7 h-7 object-contain" />
                              </div>
                              <span className={`text-[9.5px] leading-tight truncate w-full font-bold ${
                                isSelected ? 'text-amber-950 font-black' : 'text-slate-600'
                              }`}>
                                {choice.label}
                              </span>
                              {isSelected && (
                                <span className="absolute -top-1 -right-1 w-4 h-4 bg-amber-500 text-white rounded-full flex items-center justify-center shadow-xs">
                                  <Check className="w-2.5 h-2.5 stroke-[3]" />
                                </span>
                              )}
                            </button>
                          );
                        })}
                    </div>

                    {/* Custom Emoji / Keyword input */}
                    <div className="flex items-center gap-2 pt-1">
                      <span className="text-[10px] font-bold text-slate-500 shrink-0">
                        {t('Or type any custom emoji:')}
                      </span>
                      <input
                        type="text"
                        placeholder="e.g. 🧸, 🪀, 🍪, 🐕, calm"
                        value={strategyForm.emoji}
                        onChange={(e) => setStrategyForm({ ...strategyForm, emoji: e.target.value })}
                        className="flex-1 px-3 py-1 rounded-lg border border-amber-200 text-xs font-mono focus:outline-none focus:border-amber-400 bg-white"
                      />
                    </div>
                  </div>

                  {/* Gentle Instructions / Prompts */}
                  <div>
                    <label className="text-[11px] font-black text-slate-800 block mb-1">
                      {t('Gentle Instructions / Prompts')}
                    </label>
                    <input
                      type="text"
                      placeholder="e.g. Hold the dinosaur across lap and take 3 deep belly breaths"
                      value={strategyForm.instruction}
                      onChange={(e) => setStrategyForm({ ...strategyForm, instruction: e.target.value })}
                      className="w-full px-3.5 py-2 rounded-xl border-2 border-amber-200/90 text-sm font-medium focus:outline-none focus:border-amber-500 bg-white shadow-2xs"
                    />
                  </div>

                  {/* Form Action Buttons */}
                  <div className="flex items-center justify-end gap-2 pt-1 border-t border-amber-200/70">
                    <button
                      type="button"
                      onClick={handleCancelForm}
                      className="px-4 py-2 rounded-xl text-xs font-bold text-slate-600 hover:bg-amber-100 cursor-pointer transition-colors"
                    >
                      {t('Cancel')}
                    </button>
                    <button
                      type="button"
                      onClick={handleSaveStrategy}
                      disabled={!strategyForm.title.trim()}
                      className="px-5 py-2 rounded-xl text-xs font-black bg-gradient-to-r from-amber-500 to-amber-600 hover:from-amber-600 disabled:opacity-50 text-white cursor-pointer shadow-xs active:scale-95 transition-all flex items-center gap-1.5"
                    >
                      <Check className="w-3.5 h-3.5 stroke-[2.5]" />
                      <span>{editingStrategyId ? t('Update Strategy') : t('Save Strategy')}</span>
                    </button>
                  </div>
                </div>
              )}

              {/* Strategy List */}
              <div className="space-y-2.5">
                {calmStrategies.map((strat) => (
                  <div
                    key={strat.id}
                    className="p-3.5 rounded-2xl bg-white border-2 border-amber-200/80 hover:border-amber-300 shadow-2xs flex items-center justify-between gap-3 transition-all"
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <div className="w-12 h-12 p-2 rounded-2xl bg-[#FFF2D4] border border-[#FED676] flex items-center justify-center shrink-0 shadow-2xs">
                        <RoutineStickerIcon emoji={strat.emoji} className="w-8 h-8 object-contain" />
                      </div>
                      <div className="min-w-0">
                        <div className="flex items-center gap-2">
                          <p className="text-sm font-black text-slate-800 truncate">{strat.title}</p>
                          {strat.isCustom && (
                            <span className="px-1.5 py-0.5 rounded-md bg-amber-100 text-amber-950 border border-amber-300 text-[10px] font-black">
                              Custom
                            </span>
                          )}
                        </div>
                        <p className="text-xs text-slate-500 truncate font-medium">{strat.instruction}</p>
                      </div>
                    </div>

                    <div className="flex items-center gap-1.5 flex-shrink-0">
                      <button
                        onClick={() => handleEditStrategy(strat)}
                        className="w-8 h-8 rounded-xl bg-amber-50 hover:bg-amber-100 border border-amber-200 text-amber-950 flex items-center justify-center cursor-pointer active:scale-95 transition-colors"
                        title={t('Edit strategy & emoji')}
                        aria-label={t('Edit strategy & emoji')}
                      >
                        <Pencil className="w-3.5 h-3.5" />
                      </button>
                      <button
                        onClick={() => {
                          speak(strat.instruction || strat.title);
                          playChime('tap');
                        }}
                        className="w-8 h-8 rounded-xl bg-amber-50 hover:bg-amber-100 border border-amber-200 text-amber-950 flex items-center justify-center cursor-pointer active:scale-95 transition-colors"
                        title={t('Read instruction')}
                        aria-label={t('Read instruction')}
                      >
                        <Volume2 className="w-3.5 h-3.5" />
                      </button>
                      <button
                        onClick={() => {
                          deleteCalmStrategy(strat.id);
                          playChime('tap');
                        }}
                        className="w-8 h-8 rounded-xl bg-rose-50 hover:bg-rose-100 border border-rose-200 text-rose-600 flex items-center justify-center cursor-pointer active:scale-95 transition-colors"
                        title={t('Delete strategy')}
                        aria-label={t('Delete strategy')}
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="px-4 sm:px-6 py-3.5 sm:py-4 bg-[#FFF9EE] border-t-2 border-amber-200/80 flex items-center justify-between gap-3">
          <p className="text-xs text-amber-900 font-medium">
            {t('Settings are saved automatically to your device.')}
          </p>
          <button
            type="button"
            onClick={() => {
              playChime('tap');
              setShowEditCalmModal(false);
            }}
            className="px-5 sm:px-6 py-2 rounded-2xl bg-gradient-to-r from-amber-500 to-amber-600 hover:from-amber-600 text-white font-black text-xs sm:text-sm cursor-pointer shadow-xs active:scale-95 shrink-0 whitespace-nowrap"
          >
            {t('Done')}
          </button>
        </div>
      </div>
    </div>
  );
};
