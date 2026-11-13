import React, { useState, useEffect } from 'react';
import { useApp } from '../context/AppContext';
import { useModalBackHandler } from '../services/modalBackHandler';
import {
  Pill,
  CheckCircle2,
  Circle,
  Clock,
  AlertTriangle,
  Plus,
  Volume2,
  X,
  Star,
  Package,
  History,
  Calendar,
  RotateCcw,
  Check,
  ShieldAlert,
  Info,
  Lock,
  Printer,
  Crown
} from 'lucide-react';
import { playChime } from '../utils/audio';
import { t } from '../services/translator';
import { getLocalDateKey } from '../utils/dateHelper';
import { RoutineStickerIcon } from './icons/JournalStickers';

export const MedicationRemindersModal: React.FC = () => {
  const {
    medications,
    medicationLogs,
    showMedicationModal,
    setShowMedicationModal,
    takeMedicationDose,
    undoMedicationDose,
    restockMedication,
    addMedication,
    setIsParentMode,
    speak,
    childProfile,
    userAgeGroup,
    isPremium,
    triggerUpgrade,
    openPrintSchedule,
  } = useApp();

  const [activeTab, setActiveTab] = useState<'schedule' | 'inventory' | 'history'>('schedule');
  const [restockMedId, setRestockMedId] = useState<string | null>(null);
  const [restockAmount, setRestockAmount] = useState<number>(30);

  // New medication form state
  const [isAddingMed, setIsAddingMed] = useState(() => {
    try {
      return typeof window !== 'undefined' && sessionStorage.getItem('beeyou_medication_modal_auto_add') === 'true';
    } catch {
      return false;
    }
  });
  const [newMedName, setNewMedName] = useState('');
  const [newMedDosage, setNewMedDosage] = useState('1');
  const [newMedUnit, setNewMedUnit] = useState('tablet');
  const [newMedTime, setNewMedTime] = useState('08:00');
  const [newMedQuantity, setNewMedQuantity] = useState('30');
  const [newMedInstructions, setNewMedInstructions] = useState('');

  useEffect(() => {
    try {
      sessionStorage.removeItem('beeyou_medication_modal_auto_add');
    } catch {}

    const handleEvent = (e: Event) => {
      const customEvent = e as CustomEvent<{ isAdding?: boolean }>;
      if (customEvent.detail?.isAdding !== undefined) {
        setIsAddingMed(Boolean(customEvent.detail.isAdding));
      }
    };
    window.addEventListener('beeyou_open_medication_modal', handleEvent);
    return () => {
      window.removeEventListener('beeyou_open_medication_modal', handleEvent);
    };
  }, []);

  useModalBackHandler(showMedicationModal && isAddingMed, () => setIsAddingMed(false));
  useModalBackHandler(showMedicationModal && !isAddingMed, () => setShowMedicationModal(false));

  if (!showMedicationModal) return null;

  const todayStr = getLocalDateKey();

  // Helper to format 24h string into friendly 12h format
  const formatTime12h = (time24: string) => {
    if (!time24) return '';
    const [h, m] = time24.split(':').map(Number);
    if (isNaN(h) || isNaN(m)) return time24;
    const period = h >= 12 ? 'PM' : 'AM';
    const hour12 = h % 12 === 0 ? 12 : h % 12;
    return `${hour12}:${String(m).padStart(2, '0')} ${period}`;
  };

  // Helper to check frequency text
  const getFrequencyLabel = (freq: string) => {
    switch (freq) {
      case 'daily':
        return 'Once a day';
      case 'twice_daily':
        return 'Twice a day';
      case 'three_daily':
        return '3 times a day';
      case 'as_needed':
        return 'As needed (PRN)';
      case 'weekly':
        return 'Weekly';
      case 'custom_days':
        return 'Specific days';
      default:
        return freq;
    }
  };

  // Flatten doses for today's schedule
  interface DoseItem {
    medId: string;
    medName: string;
    emoji: string;
    color?: string;
    time: string;
    dosage: number;
    unit: string;
    instructions?: string;
    totalQuantity: number;
    refillThreshold: number;
    isTaken: boolean;
    frequency: string;
  }

  const todayDoses: DoseItem[] = [];

  medications.forEach((med) => {
    if (!med.active) return;
    if (med.frequency === 'as_needed') {
      // Show as-needed entry
      const isTaken = med.takenTimesToday.length > 0;
      todayDoses.push({
        medId: med.id,
        medName: med.name,
        emoji: med.emoji || 'pill',
        color: med.color,
        time: 'As needed',
        dosage: med.dosage,
        unit: med.unit,
        instructions: med.instructions,
        totalQuantity: med.totalQuantity,
        refillThreshold: med.refillThreshold,
        isTaken,
        frequency: med.frequency,
      });
    } else {
      // For each scheduled time
      med.times.forEach((t) => {
        const isTaken = med.takenTimesToday.includes(t);
        todayDoses.push({
          medId: med.id,
          medName: med.name,
          emoji: med.emoji || 'pill',
          color: med.color,
          time: t,
          dosage: med.dosage,
          unit: med.unit,
          instructions: med.instructions,
          totalQuantity: med.totalQuantity,
          refillThreshold: med.refillThreshold,
          isTaken,
          frequency: med.frequency,
        });
      });
    }
  });

  // Sort scheduled doses by time (as needed at bottom)
  todayDoses.sort((a, b) => {
    if (a.time === 'As needed') return 1;
    if (b.time === 'As needed') return -1;
    return a.time.localeCompare(b.time);
  });

  const totalDosesCount = todayDoses.length;
  const takenDosesCount = todayDoses.filter((d) => d.isTaken).length;
  const lowSupplyMeds = medications.filter((m) => m.totalQuantity <= m.refillThreshold);

  const handleSpeakMed = (item: DoseItem) => {
    speak(`${item.medName}. Take ${item.dosage} ${item.unit}. ${item.instructions || ''}`);
  };

  const handleRestockSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (restockMedId && restockAmount > 0) {
      restockMedication(restockMedId, restockAmount);
      setRestockMedId(null);
    }
  };

  const handleCreateMedication = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newMedName.trim()) return;
    if (!isPremium && medications.length >= 1) {
      triggerUpgrade('Free plan includes 1 medication reminder. Upgrade to BeeYou Plus for unlimited medications, pill inventory tracking, and refill alerts!');
      return;
    }
    addMedication({
      name: newMedName.trim(),
      dosage: Number(newMedDosage) || 1,
      unit: newMedUnit,
      frequency: 'daily',
      times: [newMedTime || '08:00'],
      instructions: newMedInstructions.trim(),
      totalQuantity: Number(newMedQuantity) || 30,
      refillThreshold: 5,
      active: true,
    });
    setNewMedName('');
    setNewMedDosage('1');
    setNewMedUnit('tablet');
    setNewMedTime('08:00');
    setNewMedQuantity('30');
    setNewMedInstructions('');
    setIsAddingMed(false);
    playChime('complete');
  };

  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center p-2 sm:p-4 pb-[calc(env(safe-area-inset-bottom,0px)+0.75rem)] bg-slate-900/60 backdrop-blur-sm animate-in fade-in">
      <div
        role="dialog"
        aria-modal="true"
        aria-label={t('Medication Reminders')}
        className="bg-white rounded-3xl shadow-2xl max-w-2xl w-full max-h-[calc(100dvh-1.5rem)] sm:max-h-[calc(100dvh-2.5rem)] flex flex-col border-2 border-amber-300 overflow-hidden"
      >
        {/* Header */}
        <div className="bg-gradient-to-r from-amber-500 via-amber-600 to-yellow-500 p-4 pt-2.5 sm:p-5 [@media(max-height:500px)]:py-1.5 text-white flex flex-col shrink-0">
          {/* Mobile Sheet Grab Handle */}
          <div className="w-10 h-1.5 rounded-full bg-white/40 mx-auto mb-2 sm:hidden [@media(max-height:500px)]:hidden shrink-0" aria-hidden="true" />

          <div className="flex items-center justify-between w-full">
            <div className="flex items-center gap-3 min-w-0 flex-1 pr-2">
              <div className="w-11 h-11 rounded-2xl bg-white/20 flex items-center justify-center p-1 shadow-inner backdrop-blur-xs shrink-0">
                <RoutineStickerIcon emoji="pill" title="Medications" className="w-8 h-8 object-contain drop-shadow-2xs" />
              </div>
              <div className="min-w-0 flex-1">
                <div className="flex items-center gap-2 flex-wrap">
                  <span className="text-[10px] font-black uppercase tracking-wider bg-white/25 px-2 py-0.5 rounded-full text-white whitespace-nowrap shrink-0">
                    Health & Care
                  </span>
                  <span className="text-xs text-white/90 font-medium whitespace-nowrap shrink-0 truncate">
                    {childProfile.name ? `${childProfile.name}'s Routine` : 'Daily Health Routine'}
                  </span>
                </div>
                <h2 className="text-base sm:text-xl font-black tracking-tight leading-tight truncate">
                  Medication Reminders
                </h2>
              </div>
            </div>

            <button
              type="button"
              onClick={() => {
                setShowMedicationModal(false);
                playChime('tap');
              }}
              className="w-10 h-10 min-w-[44px] min-h-[44px] rounded-full bg-white/20 hover:bg-white/30 text-white flex items-center justify-center cursor-pointer transition-all active:scale-95 shrink-0"
              title={t('Close')}
              aria-label={t('Close Medication Reminders')}
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Low Supply Alert Banner if any med is low */}
        {lowSupplyMeds.length > 0 && (
          <div className="bg-amber-50 border-b border-amber-200 px-4 py-2.5 flex items-center justify-between text-xs text-amber-900 gap-2 shrink-0">
            <div className="flex items-center gap-2 min-w-0">
              <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0" />
              <span className="font-bold truncate">
                Low Supply Alert: {lowSupplyMeds.map((m) => `${m.name} (${m.totalQuantity} ${m.unit} left)`).join(', ')}
              </span>
            </div>
            <button
              onClick={() => setActiveTab('inventory')}
              className="px-2.5 py-1 rounded-lg bg-amber-200 hover:bg-amber-300 text-amber-900 font-black shrink-0 text-[11px] cursor-pointer"
            >
              Refill Stock
            </button>
          </div>
        )}

        {/* Tab Switcher & Add Medication Action */}
        <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between border-b border-amber-200/80 bg-amber-50/50 p-2 sm:p-2.5 gap-2 shrink-0">
          {/* Segmented Control 3-Tab Pill */}
          <div className="grid grid-cols-3 gap-1 p-1 bg-amber-200/50 rounded-2xl flex-1 sm:max-w-md">
            <button
              type="button"
              onClick={() => {
                setActiveTab('schedule');
                playChime('tap');
              }}
              className={`py-1.5 sm:py-2 px-1 sm:px-2 rounded-xl font-black text-xs sm:text-sm flex items-center justify-center gap-1 sm:gap-1.5 transition-all cursor-pointer text-center leading-tight ${
                activeTab === 'schedule'
                  ? 'bg-white text-amber-950 shadow-xs border border-amber-300'
                  : 'text-amber-900/70 hover:text-amber-950 hover:bg-white/50'
              }`}
            >
              <Calendar className="w-3.5 h-3.5 shrink-0 text-amber-600" />
              <span className="truncate hidden sm:inline">{t("Today's Doses")}</span>
              <span className="truncate sm:hidden">{t("Doses")}</span>
              <span className="text-[10px] font-black px-1.5 py-0.2 rounded-full bg-amber-100 text-amber-950 border border-amber-300 shrink-0">
                {takenDosesCount}/{totalDosesCount}
              </span>
            </button>

            <button
              type="button"
              onClick={() => {
                setActiveTab('inventory');
                playChime('tap');
              }}
              className={`py-1.5 sm:py-2 px-1 sm:px-2 rounded-xl font-black text-xs sm:text-sm flex items-center justify-center gap-1 sm:gap-1.5 transition-all cursor-pointer text-center leading-tight ${
                activeTab === 'inventory'
                  ? 'bg-white text-amber-950 shadow-xs border border-amber-300'
                  : 'text-amber-900/70 hover:text-amber-950 hover:bg-white/50'
              }`}
            >
              <Package className="w-3.5 h-3.5 shrink-0 text-amber-600" />
              <span className="truncate">{t("Inventory")}</span>
              {lowSupplyMeds.length > 0 && (
                <span className="w-2 h-2 rounded-full bg-rose-500 animate-pulse shrink-0" />
              )}
            </button>

            <button
              type="button"
              onClick={() => {
                setActiveTab('history');
                playChime('tap');
              }}
              className={`py-1.5 sm:py-2 px-1 sm:px-2 rounded-xl font-black text-xs sm:text-sm flex items-center justify-center gap-1 sm:gap-1.5 transition-all cursor-pointer text-center leading-tight ${
                activeTab === 'history'
                  ? 'bg-white text-amber-950 shadow-xs border border-amber-300'
                  : 'text-amber-900/70 hover:text-amber-950 hover:bg-white/50'
              }`}
            >
              <History className="w-3.5 h-3.5 shrink-0 text-amber-600" />
              <span className="truncate">{t("Dose Log")}</span>
            </button>
          </div>

          {/* Action Buttons: Print Chart & Add/Close Medication */}
          <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
            <button
              type="button"
              onClick={() => {
                if (!isPremium) {
                  triggerUpgrade('Printing physical medication schedules & 7-day dose charts is a BeeYou Plus feature! Start your 15-day free trial.');
                  return;
                }
                setShowMedicationModal(false);
                openPrintSchedule({ mode: 'medications' });
                playChime('tap');
              }}
              className="flex-1 sm:flex-initial px-2.5 sm:px-3 py-1.5 sm:py-2 rounded-xl bg-white hover:bg-amber-50 text-amber-950 border border-amber-300 font-black text-[11px] sm:text-xs flex items-center justify-center gap-1 shadow-2xs cursor-pointer active:scale-95 transition-all shrink-0 whitespace-nowrap"
              title="Print 7-day medication dose chart"
            >
              <Printer className="w-3.5 h-3.5 text-amber-700" />
              <span>{t('Print Chart')}</span>
              {!isPremium && (
                <span className="px-1 py-0.2 rounded-full bg-amber-100 border border-amber-300 text-amber-950 text-[9px] font-black flex items-center gap-0.5 uppercase tracking-wider">
                  <Crown className="w-2.5 h-2.5 fill-amber-500 text-amber-600" />
                  <span>Plus</span>
                </span>
              )}
            </button>

            <button
              type="button"
              onClick={() => {
                if (!isPremium && !isAddingMed && medications.length >= 1) {
                  triggerUpgrade('Free plan includes 1 medication reminder. Upgrade to BeeYou Plus for unlimited medications, pill inventory tracking, and refill alerts!');
                  return;
                }
                setIsAddingMed(!isAddingMed);
                playChime('tap');
              }}
              className={`flex-1 sm:flex-initial px-2.5 sm:px-3 py-1.5 sm:py-2 rounded-xl font-black text-[11px] sm:text-xs flex items-center justify-center gap-1 shadow-2xs cursor-pointer active:scale-95 transition-all shrink-0 whitespace-nowrap ${
                isAddingMed
                  ? 'bg-amber-100 hover:bg-amber-200 text-amber-900 border border-amber-300'
                  : 'bg-amber-500 hover:bg-amber-600 text-white'
              }`}
              title={isAddingMed ? 'Close add medication form' : 'Add a new medication reminder'}
            >
              {isAddingMed ? (
                <>
                  <X className="w-3.5 h-3.5" />
                  <span>{t('Close Form')}</span>
                </>
              ) : (
                <>
                  <Plus className="w-3.5 h-3.5" />
                  <span>{t('Add Medication')}</span>
                  {!isPremium && medications.length >= 1 && (
                    <span className="px-1 py-0.2 rounded-full bg-amber-400 text-amber-950 text-[9px] font-black uppercase tracking-wider shadow-2xs ml-0.5">
                      Plus
                    </span>
                  )}
                </>
              )}
            </button>
          </div>
        </div>

        {/* Content Body */}
        <div className="flex-1 overflow-y-auto p-4 sm:p-5 space-y-4">
          {/* New Medication Form Drawer */}
          {isAddingMed && (
            <form onSubmit={handleCreateMedication} className="bg-amber-50/80 border-2 border-amber-300 rounded-2xl p-4 space-y-3 animate-in fade-in overflow-hidden">
              <div className="flex items-center justify-between border-b border-amber-200 pb-2">
                <div className="flex items-center gap-2">
                  <Pill className="w-4 h-4 text-amber-700" />
                  <h4 className="font-black text-sm text-amber-950">{t('Add New Medication')}</h4>
                </div>
                <button
                  type="button"
                  onClick={() => setIsAddingMed(false)}
                  className="text-stone-400 hover:text-stone-700 p-1 cursor-pointer"
                  aria-label={t('Close add medication form')}
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <div className="space-y-3">
                {/* 1. Medication Name */}
                <div>
                  <label className="block text-[11px] font-black text-stone-700 uppercase tracking-wider mb-1 flex items-center gap-1.5">
                    <Pill className="w-3.5 h-3.5 text-amber-600 shrink-0" />
                    <span>{t('Medication Name')}</span>
                  </label>
                  <input
                    type="text"
                    required
                    value={newMedName}
                    onChange={(e) => setNewMedName(e.target.value)}
                    placeholder={t('e.g. Morning Multivitamin, Melatonin')}
                    className="w-full max-w-full min-w-0 h-10 px-3 rounded-xl border border-amber-300 text-sm bg-white font-semibold text-stone-900 focus:ring-2 focus:ring-amber-400 focus:outline-none box-border"
                  />
                </div>

                {/* 2. Dosage & Unit */}
                <div className="grid grid-cols-2 gap-3">
                  <div className="min-w-0">
                    <label className="block text-[11px] font-black text-stone-700 uppercase tracking-wider mb-1">
                      {t('Dosage')}
                    </label>
                    <input
                      type="number"
                      min="0.5"
                      step="0.5"
                      value={newMedDosage}
                      onChange={(e) => setNewMedDosage(e.target.value)}
                      className="w-full max-w-full min-w-0 h-10 px-3 rounded-xl border border-amber-300 text-sm bg-white font-bold text-stone-900 focus:ring-2 focus:ring-amber-400 focus:outline-none box-border"
                    />
                  </div>
                  <div className="min-w-0">
                    <label className="block text-[11px] font-black text-stone-700 uppercase tracking-wider mb-1">
                      {t('Unit')}
                    </label>
                    <select
                      value={newMedUnit}
                      onChange={(e) => setNewMedUnit(e.target.value)}
                      className="w-full max-w-full min-w-0 h-10 px-3 rounded-xl border border-amber-300 text-sm bg-white font-bold text-stone-900 focus:ring-2 focus:ring-amber-400 focus:outline-none cursor-pointer box-border"
                    >
                      <option value="tablet">{t('tablet')}</option>
                      <option value="pill">{t('pill')}</option>
                      <option value="gummy">{t('gummy')}</option>
                      <option value="puff">{t('puff')}</option>
                      <option value="ml">{t('ml')}</option>
                      <option value="drop">{t('drop')}</option>
                    </select>
                  </div>
                </div>

                {/* 3. Reminder Time & Total Supply (Dedicated Responsive Grid - Aligned & Constrained) */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div className="min-w-0">
                    <label className="block text-[11px] font-black text-stone-700 uppercase tracking-wider mb-1 flex items-center gap-1.5">
                      <Clock className="w-3.5 h-3.5 text-amber-600 shrink-0" />
                      <span>{t('Reminder Time')}</span>
                    </label>
                    <div className="w-full max-w-full h-10 px-3 rounded-xl border border-amber-300 bg-white flex items-center focus-within:ring-2 focus-within:ring-amber-400 focus-within:border-amber-400">
                      <input
                        type="time"
                        value={newMedTime}
                        onChange={(e) => setNewMedTime(e.target.value)}
                        className="w-full h-full min-w-0 bg-transparent border-0 p-0 text-sm font-bold text-stone-900 focus:outline-none focus:ring-0 appearance-none text-left"
                        style={{
                          WebkitAppearance: 'none',
                          appearance: 'none',
                          width: '100%',
                          maxWidth: '100%',
                          minWidth: 0,
                          margin: 0,
                          padding: 0
                        }}
                      />
                    </div>
                  </div>
                  <div className="min-w-0">
                    <label className="block text-[11px] font-black text-stone-700 uppercase tracking-wider mb-1 flex items-center gap-1.5">
                      <Package className="w-3.5 h-3.5 text-amber-600 shrink-0" />
                      <span>{t('Total Supply (In Stock)')}</span>
                    </label>
                    <input
                      type="number"
                      min="1"
                      value={newMedQuantity}
                      onChange={(e) => setNewMedQuantity(e.target.value)}
                      placeholder={t('e.g. 30')}
                      className="w-full max-w-full min-w-0 h-10 px-3 rounded-xl border border-amber-300 text-sm bg-white font-bold text-stone-900 focus:ring-2 focus:ring-amber-400 focus:outline-none box-border"
                      style={{
                        width: '100%',
                        maxWidth: '100%',
                        minWidth: 0,
                        boxSizing: 'border-box'
                      }}
                    />
                  </div>
                </div>

                {/* 4. Instructions */}
                <div>
                  <label className="block text-[11px] font-black text-stone-700 uppercase tracking-wider mb-1">
                    {t('Instructions (Optional)')}
                  </label>
                  <input
                    type="text"
                    value={newMedInstructions}
                    onChange={(e) => setNewMedInstructions(e.target.value)}
                    placeholder={t('e.g. Take with breakfast and water')}
                    className="w-full max-w-full min-w-0 h-10 px-3 rounded-xl border border-amber-300 text-sm bg-white font-medium text-stone-900 focus:ring-2 focus:ring-amber-400 focus:outline-none box-border"
                  />
                </div>
              </div>

              <div className="flex items-center justify-end gap-2 pt-2 border-t border-amber-200">
                <button
                  type="button"
                  onClick={() => setIsAddingMed(false)}
                  className="px-3.5 py-1.5 rounded-xl bg-amber-100 hover:bg-amber-200 text-amber-900 font-bold text-xs cursor-pointer"
                >
                  {t('Cancel')}
                </button>
                <button
                  type="submit"
                  className="px-4 py-1.5 rounded-xl bg-amber-500 hover:bg-amber-600 text-white font-black text-xs cursor-pointer shadow-xs active:scale-95 transition-all"
                >
                  {t('Save Medication')}
                </button>
              </div>
            </form>
          )}

          {/* TAB 1: TODAY'S SCHEDULE */}
          {activeTab === 'schedule' && (
            <div className="space-y-3">
              {/* Progress Summary Card */}
              <div className="bg-gradient-to-r from-amber-50 via-yellow-50/70 to-amber-50 border border-amber-200 rounded-2xl p-3.5 flex items-center justify-between shadow-2xs">
                <div>
                  <h4 className="text-xs font-black text-amber-900 uppercase tracking-wider">
                    Today's Adherence
                  </h4>
                  <p className="text-sm sm:text-base font-black text-amber-950">
                    {takenDosesCount === totalDosesCount && totalDosesCount > 0
                      ? 'All doses taken today! Outstanding job!'
                      : `${takenDosesCount} of ${totalDosesCount} doses taken`}
                  </p>
                </div>
                <div className="w-12 h-12 rounded-2xl bg-amber-500 text-white flex items-center justify-center font-black text-sm shadow-xs">
                  {totalDosesCount > 0 ? `${Math.round((takenDosesCount / totalDosesCount) * 100)}%` : '100%'}
                </div>
              </div>

              {todayDoses.length === 0 ? (
                <div className="p-8 text-center rounded-2xl border-2 border-dashed border-amber-200 bg-amber-50/50 space-y-3 my-2">
                  <p className="text-sm font-black text-amber-950">{t('No active medications configured.')}</p>
                  <p className="text-xs text-amber-900/80 max-w-sm mx-auto">
                    {t('Set up daily prescription reminders, dosage schedules, and automatic pill refill tracking.')}
                  </p>
                  <button
                    type="button"
                    onClick={() => {
                      setIsAddingMed(true);
                      playChime('tap');
                    }}
                    className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-amber-500 hover:bg-amber-600 text-white font-black text-xs shadow-xs cursor-pointer active:scale-95 transition-all touch-manipulation"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    <span>{t('Add First Medication')}</span>
                  </button>
                </div>
              ) : (
                todayDoses.map((dose, index) => {
                  const medIndex = medications.findIndex((m) => m.id === dose.medId);
                  const isLocked = !isPremium && medIndex > 0;
                  const isLow = dose.totalQuantity <= dose.refillThreshold;
                  return (
                    <div
                      key={`${dose.medId}-${dose.time}-${index}`}
                      className={`border-2 rounded-2xl p-3.5 sm:p-4 transition-all flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 ${
                        dose.isTaken
                          ? 'bg-emerald-50/70 border-emerald-300'
                          : 'bg-white border-amber-200/80 hover:border-amber-400 shadow-xs'
                      }`}
                    >
                      {/* Left: Emoji + Med Info */}
                      <div className="flex items-start gap-3 min-w-0 flex-1">
                        <div className="w-12 h-12 rounded-2xl bg-amber-50/80 border border-amber-200/90 flex items-center justify-center shrink-0 shadow-2xs">
                          <RoutineStickerIcon emoji={dose.emoji} title={dose.medName} className="w-9 h-9 object-contain drop-shadow-2xs" />
                        </div>
                        <div className="min-w-0 flex-1">
                          <div className="flex flex-wrap items-center gap-2">
                            <h3 className="font-black text-sm sm:text-base text-slate-800 leading-tight">
                              {dose.medName}
                            </h3>
                            <span className="text-[11px] font-bold px-2 py-0.5 rounded-full bg-slate-100 text-slate-700 flex items-center gap-1">
                              <Clock className="w-3 h-3 text-slate-500" />
                              <span>{dose.time === 'As needed' ? 'As needed' : formatTime12h(dose.time)}</span>
                            </span>
                          </div>

                          <p className="text-xs font-bold text-amber-800 mt-0.5">
                            Take {dose.dosage} {dose.unit}
                          </p>

                          {dose.instructions && (
                            <p className="text-xs text-slate-500 font-medium mt-1 leading-snug">
                              {dose.instructions}
                            </p>
                          )}

                          <div className="flex items-center gap-2 mt-2">
                            <span
                              className={`text-[11px] font-black px-2 py-0.5 rounded-md flex items-center gap-1 ${
                                isLow
                                  ? 'bg-rose-100 text-rose-800 border border-rose-200'
                                  : 'bg-slate-100 text-slate-600'
                              }`}
                            >
                              <Package className="w-3 h-3" />
                              <span>
                                {dose.totalQuantity} {dose.unit} left
                                {isLow && ' (Low supply!)'}
                              </span>
                            </span>
                          </div>
                        </div>
                      </div>

                      {/* Right: Actions */}
                      <div className="flex items-center gap-2 w-full sm:w-auto justify-end mt-2 sm:mt-0 shrink-0">
                        <button
                          type="button"
                          onClick={() => handleSpeakMed(dose)}
                          className="w-10 h-10 min-w-[40px] min-h-[40px] rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-600 cursor-pointer transition-all active:scale-95 flex items-center justify-center shrink-0"
                          title="Read instructions aloud"
                        >
                          <Volume2 className="w-4 h-4" />
                        </button>

                        {dose.isTaken ? (
                          <div className="flex items-center gap-1.5">
                            <div className="flex items-center gap-1 px-3 py-2 rounded-xl bg-emerald-600 text-white font-black text-xs shadow-xs">
                              <CheckCircle2 className="w-4 h-4" />
                              <span>Taken</span>
                            </div>
                            <button
                              type="button"
                              onClick={() => undoMedicationDose(dose.medId, dose.time)}
                              className="w-10 h-10 min-w-[40px] min-h-[40px] rounded-xl text-slate-400 hover:text-slate-600 hover:bg-slate-100 cursor-pointer transition-all flex items-center justify-center"
                              title="Undo this dose"
                            >
                              <RotateCcw className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        ) : isLocked ? (
                          <button
                            type="button"
                            onClick={() => triggerUpgrade('Free plan includes 1 medication reminder. Upgrade to BeeYou Plus for unlimited medications and caregiver dose alerts!')}
                            className="flex items-center gap-1.5 px-3 py-2 rounded-xl bg-amber-100 hover:bg-amber-200 border border-amber-300 text-amber-900 text-xs font-black shadow-xs cursor-pointer active:scale-95 transition-all"
                          >
                            <Lock className="w-3.5 h-3.5 text-amber-700" />
                            <span>Plus</span>
                          </button>
                        ) : (
                          <button
                            type="button"
                            onClick={() => takeMedicationDose(dose.medId, dose.time)}
                            className="flex-1 sm:flex-initial px-4 py-2.5 min-h-[44px] rounded-xl bg-amber-500 hover:bg-amber-600 active:scale-95 text-white font-black text-xs sm:text-sm shadow-md shadow-amber-200 flex items-center justify-center gap-1.5 cursor-pointer transition-all"
                          >
                            <Pill className="w-4 h-4" />
                            <span>Take Dose</span>
                          </button>
                        )}
                      </div>
                    </div>
                  );
                })
              )}
            </div>
          )}

          {/* TAB 2: SUPPLY INVENTORY */}
          {activeTab === 'inventory' && (
            <div className="space-y-3">
              <div className="p-3 bg-amber-50/80 border border-amber-200 rounded-2xl flex items-center justify-between text-xs text-amber-900">
                <div className="flex items-center gap-2">
                  <Info className="w-4 h-4 text-amber-600 shrink-0" />
                  <span>
                    Supply inventory automatically counts down each time a dose is taken.
                  </span>
                </div>
              </div>

              {medications.length === 0 ? (
                <div className="p-8 text-center rounded-2xl border-2 border-dashed border-amber-200 bg-amber-50/50 space-y-3 my-2">
                  <p className="text-sm font-black text-amber-950">{t('No medications in inventory.')}</p>
                  <p className="text-xs text-amber-900/80 max-w-sm mx-auto">
                    {t('Add your first prescription to monitor remaining pill counts and refill alerts.')}
                  </p>
                  <button
                    type="button"
                    onClick={() => {
                      setIsAddingMed(true);
                      playChime('tap');
                    }}
                    className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-amber-500 hover:bg-amber-600 text-white font-black text-xs shadow-xs cursor-pointer active:scale-95 transition-all touch-manipulation"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    <span>{t('Add First Medication')}</span>
                  </button>
                </div>
              ) : (
                medications.map((med, index) => {
                const isLocked = !isPremium && index > 0;
                const isLow = med.totalQuantity <= med.refillThreshold;
                return (
                  <div
                    key={med.id}
                    className={`border-2 rounded-2xl p-4 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 ${
                      isLow ? 'bg-amber-50/70 border-amber-300' : 'bg-white border-slate-200'
                    }`}
                  >
                    <div className="flex items-start gap-3 min-w-0 flex-1">
                      <div className="w-11 h-11 rounded-2xl bg-amber-50/80 border border-amber-200/90 flex items-center justify-center shrink-0 shadow-2xs">
                        <RoutineStickerIcon emoji={med.emoji || 'pill'} title={med.name} className="w-8 h-8 object-contain drop-shadow-2xs" />
                      </div>
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center gap-2">
                          <h4 className="font-black text-sm sm:text-base text-slate-800">
                            {med.name}
                          </h4>
                          {isLocked && (
                            <span className="text-[9px] font-black uppercase px-1.5 py-0.2 rounded-full bg-amber-400 text-amber-950 shadow-2xs">
                              Plus
                            </span>
                          )}
                          {isLow && (
                            <span className="text-[10px] font-black uppercase px-2 py-0.5 rounded-full bg-rose-500 text-white">
                              Refill Soon
                            </span>
                          )}
                        </div>
                        <p className="text-xs text-slate-600 font-medium mt-0.5">
                          Frequency: {getFrequencyLabel(med.frequency)} • Dose: {med.dosage} {med.unit}
                        </p>
                        <div className="flex items-center gap-2 mt-2">
                          <div className="flex-1 max-w-[200px] h-2 bg-slate-200 rounded-full overflow-hidden">
                            <div
                              className={`h-full rounded-full transition-all ${
                                isLow ? 'bg-rose-500' : 'bg-emerald-500'
                              }`}
                              style={{
                                width: `${Math.min(100, Math.max(5, (med.totalQuantity / (med.refillThreshold * 4)) * 100))}%`,
                              }}
                            />
                          </div>
                          <span className="text-xs font-black text-slate-800">
                            {med.totalQuantity} {med.unit} in stock
                          </span>
                        </div>
                      </div>
                    </div>

                    {/* Restock Buttons */}
                    <div className="flex items-center gap-1.5 self-end sm:self-center shrink-0">
                      {isLocked ? (
                        <button
                          type="button"
                          onClick={() => triggerUpgrade('Free plan includes 1 medication reminder. Upgrade to BeeYou Plus for unlimited medications, supply inventory, and refill alerts!')}
                          className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-amber-100 hover:bg-amber-200 border border-amber-300 text-amber-900 text-xs font-black shadow-xs cursor-pointer active:scale-95 transition-all"
                        >
                          <Lock className="w-3.5 h-3.5 text-amber-700" />
                          <span>Unlock Plus</span>
                        </button>
                      ) : (
                        <>
                          <button
                            type="button"
                            onClick={() => restockMedication(med.id, 10)}
                            className="px-2.5 py-1.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold text-xs cursor-pointer transition-all active:scale-95"
                            title="Add 10"
                          >
                            +10
                          </button>
                          <button
                            type="button"
                            onClick={() => restockMedication(med.id, 30)}
                            className="px-2.5 py-1.5 rounded-xl bg-amber-50 hover:bg-amber-100 text-amber-900 font-black text-xs cursor-pointer transition-all active:scale-95 border border-amber-200"
                            title="Add 30 (1 month pack)"
                          >
                            +30 (1 Mo)
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              setRestockMedId(med.id);
                              setRestockAmount(30);
                            }}
                            className="px-3 py-1.5 rounded-xl bg-amber-500 hover:bg-amber-600 text-white font-black text-xs cursor-pointer transition-all active:scale-95 shadow-xs"
                          >
                            Custom Refill
                          </button>
                        </>
                      )}
                    </div>
                  </div>
                );
              }))}

              {/* Custom Restock Dialog */}
              {restockMedId && (
                <div className="p-4 bg-amber-50 border-2 border-amber-300 rounded-2xl animate-in fade-in">
                  <form onSubmit={handleRestockSubmit} className="flex flex-col sm:flex-row items-center gap-3">
                    <span className="text-xs font-black text-amber-950 shrink-0">
                      Add supply to {medications.find((m) => m.id === restockMedId)?.name}:
                    </span>
                    <input
                      type="number"
                      min="1"
                      max="1000"
                      value={restockAmount}
                      onChange={(e) => setRestockAmount(Number(e.target.value))}
                      className="w-24 px-3 py-1.5 rounded-xl border border-amber-300 font-black text-center text-sm bg-white text-amber-950 focus:ring-2 focus:ring-amber-400 focus:outline-none"
                    />
                    <div className="flex items-center gap-2">
                      <button
                        type="submit"
                        className="px-3.5 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-black text-xs cursor-pointer shadow-xs"
                      >
                        Add to Supply
                      </button>
                      <button
                        type="button"
                        onClick={() => setRestockMedId(null)}
                        className="px-3 py-1.5 rounded-xl bg-amber-100 hover:bg-amber-200 text-amber-900 font-bold text-xs cursor-pointer"
                      >
                        Cancel
                      </button>
                    </div>
                  </form>
                </div>
              )}
            </div>
          )}

          {/* TAB 3: DOSE LOG HISTORY */}
          {activeTab === 'history' && (
            <div className="space-y-2">
              <div className="p-3 bg-amber-50/60 border border-amber-200/80 rounded-2xl text-xs text-amber-900">
                Adherence log recorded for doctor and therapy appointments.
              </div>

              {medicationLogs.length === 0 ? (
                <div className="text-center py-8 text-slate-400 font-semibold text-xs">
                  No doses recorded yet.
                </div>
              ) : (
                medicationLogs.slice(0, 25).map((log) => {
                  const logDate = new Date(log.timestamp);
                  return (
                    <div
                      key={log.id}
                      className="border border-slate-200 rounded-xl p-3 bg-white flex items-center justify-between gap-3 text-xs"
                    >
                      <div className="flex items-center gap-2.5 min-w-0">
                        <div className="w-8 h-8 rounded-lg bg-emerald-100 text-emerald-700 flex items-center justify-center shrink-0">
                          <Check className="w-4 h-4 stroke-[3]" />
                        </div>
                        <div className="min-w-0">
                          <h5 className="font-black text-slate-800 truncate">
                            {log.medicationName}
                          </h5>
                          <p className="text-[11px] text-slate-500">
                            Took {log.doseQuantity} {log.doseUnit || 'dose'} • {log.notes || 'Taken as scheduled'}
                          </p>
                        </div>
                      </div>

                      <div className="text-right shrink-0">
                        <span className="font-bold text-slate-700 block">
                          {logDate.toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' })}
                        </span>
                        <span className="text-[10px] text-slate-400">
                          {logDate.toLocaleDateString([], { month: 'short', day: 'numeric' })}
                        </span>
                      </div>
                    </div>
                  );
                })
              )}
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="bg-amber-50/50 border-t border-amber-200/80 p-3 sm:p-4 flex items-center justify-between shrink-0 gap-3">
          <button
            type="button"
            onClick={() => {
              setShowMedicationModal(false);
              setIsParentMode(true);
            }}
            className="text-xs font-black text-amber-800 hover:text-amber-950 hover:underline flex items-center gap-1 cursor-pointer min-w-0 truncate"
          >
            <span className="hidden sm:inline">Configure Medications in Dashboard</span>
            <span className="sm:hidden">Caregiver Settings</span>
            <span>→</span>
          </button>

          <button
            type="button"
            onClick={() => {
              setShowMedicationModal(false);
              playChime('tap');
            }}
            className="px-5 py-2.5 rounded-xl bg-amber-500 hover:bg-amber-600 text-white font-black text-xs sm:text-sm cursor-pointer active:scale-95 transition-all shadow-md shadow-amber-200 shrink-0"
          >
            Done
          </button>
        </div>
      </div>
    </div>
  );
};

export default MedicationRemindersModal;
