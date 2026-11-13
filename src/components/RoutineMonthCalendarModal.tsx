import React, { useState, useEffect } from 'react';
import { 
  Calendar as CalendarIcon, 
  ChevronLeft, 
  ChevronRight, 
  X, 
  Check, 
  CalendarDays,
  Clock
} from 'lucide-react';
import { Routine } from '../types';
import { playChime } from '../utils/audio';
import { t, getLanguage } from '../services/translator';
import { useApp } from '../context/AppContext';
import { useModalBackHandler } from '../services/modalBackHandler';

interface RoutineMonthCalendarModalProps {
  isOpen: boolean;
  onClose: () => void;
  selectedDate: Date;
  onSelectDate: (date: Date) => void;
  routines: Routine[];
}

export const RoutineMonthCalendarModal: React.FC<RoutineMonthCalendarModalProps> = ({
  isOpen,
  onClose,
  selectedDate,
  onSelectDate,
  routines,
}) => {
  useModalBackHandler(isOpen, onClose);
  const { activeTheme } = useApp();

  // Internal viewing year and month (0-indexed: 0 = January, 11 = December)
  const [viewYear, setViewYear] = useState<number>(() => selectedDate.getFullYear());
  const [viewMonth, setViewMonth] = useState<number>(() => selectedDate.getMonth());

  // Synchronize viewing month/year whenever the modal opens or selectedDate changes
  useEffect(() => {
    if (isOpen) {
      setViewYear(selectedDate.getFullYear());
      setViewMonth(selectedDate.getMonth());
    }
  }, [isOpen, selectedDate]);

  // Handle escape key to close modal
  useEffect(() => {
    if (!isOpen) return;

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onClose();
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  // Normalized today
  const today = new Date();
  today.setHours(0, 0, 0, 0);

  // Normalized selected date
  const normalizedSelected = new Date(selectedDate);
  normalizedSelected.setHours(0, 0, 0, 0);

  // Navigation handlers
  const handlePrevMonth = () => {
    playChime('tap');
    if (viewMonth === 0) {
      setViewMonth(11);
      setViewYear((prev) => prev - 1);
    } else {
      setViewMonth((prev) => prev - 1);
    }
  };

  const handleNextMonth = () => {
    playChime('tap');
    if (viewMonth === 11) {
      setViewMonth(0);
      setViewYear((prev) => prev + 1);
    } else {
      setViewMonth((prev) => prev + 1);
    }
  };

  const handleJumpToday = () => {
    playChime('tap');
    const now = new Date();
    setViewYear(now.getFullYear());
    setViewMonth(now.getMonth());
    onSelectDate(now);
    onClose();
  };

  // Helper to check if a routine is active on a specific day of week (0..6)
  const isRoutineOnDay = (routine: Routine, dayIndex: number) => {
    if (routine.assignedDays === undefined) {
      return true;
    }
    return routine.assignedDays.includes(dayIndex);
  };

  // Month and Day names localized dynamically
  const activeLang = (getLanguage() || 'en').replace('_', '-');
  const dayNamesShort = [0, 1, 2, 3, 4, 5, 6].map((dayIdx) => {
    const sampleDate = new Date(2026, 10, 1 + dayIdx);
    try {
      return new Intl.DateTimeFormat(activeLang, { weekday: 'short' })
        .format(sampleDate)
        .replace('.', '')
        .toUpperCase();
    } catch {
      return ['SUN', 'MON', 'TUE', 'WED', 'THU', 'FRI', 'SAT'][dayIdx];
    }
  });

  const getMonthName = (monthIdx: number, year: number) => {
    try {
      return new Intl.DateTimeFormat(activeLang, { month: 'long' }).format(new Date(year, monthIdx, 1));
    } catch {
      const monthNamesFallback = [
        'January', 'February', 'March', 'April', 'May', 'June',
        'July', 'August', 'September', 'October', 'November', 'December'
      ];
      return monthNamesFallback[monthIdx];
    }
  };

  const monthList = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11].map((idx) => ({
    idx,
    name: getMonthName(idx, viewYear),
  }));

  // Build 35 or 42 grid cells for the month
  const firstDayOfMonth = new Date(viewYear, viewMonth, 1).getDay();
  const daysInCurrentMonth = new Date(viewYear, viewMonth + 1, 0).getDate();
  const daysInPrevMonth = new Date(viewYear, viewMonth, 0).getDate();

  interface CalendarCell {
    date: Date;
    isCurrentMonth: boolean;
    isToday: boolean;
    isSelected: boolean;
    dayNumber: number;
    dayOfWeek: number;
    taskCount: number;
  }

  const cells: CalendarCell[] = [];

  // Trailing days from previous month
  for (let i = firstDayOfMonth - 1; i >= 0; i--) {
    const d = new Date(viewYear, viewMonth - 1, daysInPrevMonth - i);
    d.setHours(0, 0, 0, 0);
    const dayOfWeek = d.getDay();
    const taskCount = routines.filter((r) => isRoutineOnDay(r, dayOfWeek)).length;
    cells.push({
      date: d,
      isCurrentMonth: false,
      isToday: d.getTime() === today.getTime(),
      isSelected: d.getTime() === normalizedSelected.getTime(),
      dayNumber: d.getDate(),
      dayOfWeek,
      taskCount,
    });
  }

  // Days in current month
  for (let day = 1; day <= daysInCurrentMonth; day++) {
    const d = new Date(viewYear, viewMonth, day);
    d.setHours(0, 0, 0, 0);
    const dayOfWeek = d.getDay();
    const taskCount = routines.filter((r) => isRoutineOnDay(r, dayOfWeek)).length;
    cells.push({
      date: d,
      isCurrentMonth: true,
      isToday: d.getTime() === today.getTime(),
      isSelected: d.getTime() === normalizedSelected.getTime(),
      dayNumber: day,
      dayOfWeek,
      taskCount,
    });
  }

  // Leading days of next month to complete the week
  const remainingCells = (7 - (cells.length % 7)) % 7;
  for (let day = 1; day <= remainingCells; day++) {
    const d = new Date(viewYear, viewMonth + 1, day);
    d.setHours(0, 0, 0, 0);
    const dayOfWeek = d.getDay();
    const taskCount = routines.filter((r) => isRoutineOnDay(r, dayOfWeek)).length;
    cells.push({
      date: d,
      isCurrentMonth: false,
      isToday: d.getTime() === today.getTime(),
      isSelected: d.getTime() === normalizedSelected.getTime(),
      dayNumber: day,
      dayOfWeek,
      taskCount,
    });
  }

  // Selected date formatted for preview
  const selectedFormatted = selectedDate.toLocaleDateString(undefined, {
    weekday: 'long',
    month: 'long',
    day: 'numeric',
    year: 'numeric',
  });

  const selectedDayRoutinesCount = routines.filter((r) => isRoutineOnDay(r, selectedDate.getDay())).length;

  // Years range for quick selection dropdown
  const currentYearNumber = new Date().getFullYear();
  const yearOptions: number[] = [];
  for (let y = currentYearNumber - 5; y <= currentYearNumber + 6; y++) {
    yearOptions.push(y);
  }

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={t('Monthly Calendar')}
      className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-3 sm:p-4 animate-in fade-in"
      onClick={(e) => {
        if (e.target === e.currentTarget) {
          onClose();
        }
      }}
    >
      <div 
        className="bg-[#FCF9F2] border-2 border-[#EBE3D5] rounded-[28px] p-4 sm:p-5 shadow-2xl max-w-lg w-full space-y-4 max-h-[90vh] overflow-y-auto"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header Bar */}
        <div className="flex items-center justify-between pb-3 border-b border-[#EBE3D5] gap-2 flex-wrap">
          <div className="flex items-center gap-2.5">
            <div className={`w-8 h-8 rounded-xl ${activeTheme?.palette?.primaryBg || 'bg-amber-500'} text-white flex items-center justify-center font-black shadow-xs shrink-0`}>
              <CalendarIcon className="w-4 h-4" />
            </div>
            <div>
              <h2 className="font-black text-stone-900 text-base sm:text-lg leading-tight">
                {t('Calendar')}
              </h2>
              <p className="text-[11px] font-bold text-stone-500">
                {t('Select any day to view and manage scheduled routines')}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={handleJumpToday}
              className={`px-2.5 py-1.5 rounded-xl ${activeTheme?.palette?.badgeBg || 'bg-amber-100'} ${activeTheme?.palette?.textAccent || 'text-amber-900'} hover:opacity-80 text-xs font-black transition-all cursor-pointer flex items-center gap-1 border border-amber-300`}
              title={t('Jump to today')}
            >
              <CalendarDays className="w-3.5 h-3.5" />
              <span>{t('Today')}</span>
            </button>

            <button
              type="button"
              onClick={onClose}
              className="p-1.5 rounded-xl bg-white hover:bg-stone-100 text-stone-600 border border-[#E8DFC2] transition-all cursor-pointer"
              aria-label={t('Close calendar')}
              title={t('Close calendar')}
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Month & Year Navigation Row */}
        <div className="flex items-center justify-between gap-2 bg-[#F5EFE6] p-2 rounded-2xl border border-[#E8DFC2]">
          <button
            type="button"
            onClick={handlePrevMonth}
            className="p-2 rounded-xl bg-white hover:bg-amber-50 text-stone-800 border border-[#E8DFC2] transition-all cursor-pointer shadow-2xs active:scale-95"
            aria-label={t('Previous month')}
            title={t('Previous month')}
          >
            <ChevronLeft className="w-4 h-4" />
          </button>

          <div className="flex items-center gap-2">
            {/* Month Selector */}
            <select
              value={viewMonth}
              onChange={(e) => {
                setViewMonth(parseInt(e.target.value, 10));
                playChime('tap');
              }}
              className="font-black text-stone-900 bg-white border border-[#E8DFC2] rounded-xl px-2.5 py-1.5 text-xs sm:text-sm cursor-pointer shadow-2xs focus:outline-none focus:ring-2 focus:ring-amber-500"
              aria-label={t('Select month')}
            >
              {monthList.map((m) => (
                <option key={m.idx} value={m.idx}>
                  {t(m.name)}
                </option>
              ))}
            </select>

            {/* Year Selector */}
            <select
              value={viewYear}
              onChange={(e) => {
                setViewYear(parseInt(e.target.value, 10));
                playChime('tap');
              }}
              className="font-black text-stone-900 bg-white border border-[#E8DFC2] rounded-xl px-2.5 py-1.5 text-xs sm:text-sm cursor-pointer shadow-2xs focus:outline-none focus:ring-2 focus:ring-amber-500"
              aria-label={t('Select year')}
            >
              {yearOptions.map((y) => (
                <option key={y} value={y}>
                  {y}
                </option>
              ))}
            </select>
          </div>

          <button
            type="button"
            onClick={handleNextMonth}
            className="p-2 rounded-xl bg-white hover:bg-amber-50 text-stone-800 border border-[#E8DFC2] transition-all cursor-pointer shadow-2xs active:scale-95"
            aria-label={t('Next month')}
            title={t('Next month')}
          >
            <ChevronRight className="w-4 h-4" />
          </button>
        </div>

        {/* Days of Week Header */}
        <div className="grid grid-cols-7 gap-1 sm:gap-1.5 text-center">
          {dayNamesShort.map((dayName) => (
            <div
              key={dayName}
              className="py-1 text-[11px] font-black uppercase tracking-wider text-stone-500"
            >
              {t(dayName)}
            </div>
          ))}
        </div>

        {/* Month Calendar Grid */}
        <div className="grid grid-cols-7 gap-1 sm:gap-1.5">
          {cells.map((cell) => {
            const isCurrentMonth = cell.isCurrentMonth;
            const isToday = cell.isToday;
            const isSelected = cell.isSelected;

            return (
              <button
                key={cell.date.toISOString()}
                type="button"
                onClick={() => {
                  onSelectDate(cell.date);
                  playChime('tap');
                  onClose();
                }}
                className={`min-h-[48px] sm:min-h-[54px] p-1 rounded-xl sm:rounded-2xl flex flex-col items-center justify-between text-center transition-all cursor-pointer border ${
                  isSelected
                    ? 'bg-stone-900 text-white border-stone-900 shadow-md ring-2 scale-[1.03] z-10'
                    : isToday
                    ? `${activeTheme?.palette?.primaryLight || 'bg-amber-100'} hover:opacity-90 ${activeTheme?.palette?.textAccent || 'text-amber-950'} ${activeTheme?.palette?.primaryBorder || 'border-amber-400'} shadow-2xs`
                    : isCurrentMonth
                    ? 'bg-white hover:bg-amber-50 text-stone-800 border-[#E8DFC2] shadow-2xs'
                    : 'bg-[#F9F6F0]/70 hover:bg-[#F5EFE6] text-stone-400 border-[#EFE8DA]'
                }`}
                style={{
                  borderColor: isSelected ? (activeTheme?.palette?.primary || '#f59e0b') : undefined,
                  boxShadow: isSelected ? `0 0 0 2px ${activeTheme?.palette?.primary || '#f59e0b'}` : undefined,
                }}
                aria-label={`${cell.date.toLocaleDateString(undefined, { month: 'long', day: 'numeric', year: 'numeric' })} - ${cell.taskCount} tasks`}
              >
                {/* Day Number */}
                <span className={`text-xs sm:text-sm font-black leading-tight ${isSelected ? 'text-white' : isCurrentMonth ? 'text-stone-900' : 'text-stone-400'}`}>
                  {cell.dayNumber}
                </span>

                {/* Status Indicator: Today or Task Count */}
                <div className="w-full flex items-center justify-center min-h-[14px]">
                  {isToday ? (
                    <span className={`px-1.5 py-0.5 rounded-full ${activeTheme?.palette?.primaryBg || 'bg-amber-500'} text-white font-black text-[7.5px] tracking-tight whitespace-nowrap leading-none select-none`}>
                      {t('Today')}
                    </span>
                  ) : cell.taskCount > 0 ? (
                    <span className={`text-[8px] sm:text-[9px] font-bold ${isSelected ? 'text-stone-300' : isCurrentMonth ? 'text-stone-500' : 'text-stone-400'}`}>
                      {cell.taskCount} {cell.taskCount === 1 ? t('task') : t('tasks')}
                    </span>
                  ) : (
                    <span className={`text-[8px] ${isSelected ? 'text-stone-400' : 'text-stone-300'}`}>•</span>
                  )}
                </div>
              </button>
            );
          })}
        </div>

        {/* Footer Area: Current Selected Info & Done */}
        <div className="pt-2 border-t border-[#EBE3D5] flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
          <div className="flex items-center gap-2">
            <div className="w-2 h-2 rounded-full bg-emerald-500 shrink-0" />
            <div className="text-xs font-bold text-stone-700">
              <span className="font-black text-stone-900">{selectedFormatted}</span>
              <span className="text-stone-500 ml-1.5">
                ({selectedDayRoutinesCount} {selectedDayRoutinesCount === 1 ? t('routine scheduled') : t('routines scheduled')})
              </span>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            className={`px-4 py-2 rounded-xl ${activeTheme?.palette?.primaryBg || 'bg-amber-500'} hover:opacity-90 text-white font-black text-xs transition-all cursor-pointer shadow-xs active:scale-95 flex items-center justify-center gap-1.5`}
          >
            <Check className="w-4 h-4" />
            <span>{t('Done')}</span>
          </button>
        </div>
      </div>
    </div>
  );
};
