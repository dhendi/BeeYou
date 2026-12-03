import React, { useState, useRef } from 'react';
import { useApp } from '../context/AppContext';
import { X, Plus, Trash2, Printer, Share2, ChevronDown, ChevronUp, Crown, ShieldAlert } from 'lucide-react';
import { playChime } from '../utils/audio';
import { RoutineStickerIcon } from './icons/JournalStickers';

type Section = 'communicationStyle' | 'sensoryTriggers' | 'whatHelps' | 'specialInterests' | 'comfortItems';

export const CommunicationPassportModal: React.FC = () => {
  const {
    showPassportModal,
    setShowPassportModal,
    communicationPassport,
    updateCommunicationPassport,
    childProfile,
    isPremium,
    triggerUpgrade,
  } = useApp();

  const [editingSection, setEditingSection] = useState<Section | null>(null);
  const [newItem, setNewItem] = useState('');
  const [expanded, setExpanded] = useState<Record<string, boolean>>({});
  const printRef = useRef<HTMLDivElement>(null);

  if (!showPassportModal) return null;

  const addItem = (section: keyof typeof communicationPassport) => {
    if (!newItem.trim()) return;
    const current = communicationPassport[section];
    if (Array.isArray(current)) {
      updateCommunicationPassport({ [section]: [...current, newItem.trim()] });
    }
    setNewItem('');
    playChime('tap');
  };

  const removeItem = (section: keyof typeof communicationPassport, idx: number) => {
    const current = communicationPassport[section];
    if (Array.isArray(current)) {
      updateCommunicationPassport({ [section]: current.filter((_, i) => i !== idx) });
    }
    playChime('clear');
  };

  const handlePrint = () => {
    if (!isPremium) {
      triggerUpgrade('Printing & saving PDF Communication Passports is a BeeYou Plus feature! Start your 15-day free trial.');
      return;
    }
    playChime('star');
    setTimeout(() => {
      window.print();
    }, 60);
  };

  const SectionCard: React.FC<{
    title: string;
    emoji: string;
    sectionKey: Section;
    items: string[];
    bg: string;
    border: string;
  }> = ({ title, emoji, sectionKey, items, bg, border }) => {
    const isOpen = expanded[sectionKey] !== false;
    return (
      <div className={`rounded-2xl border-2 ${border} ${bg} overflow-hidden print-avoid-break print:border print:border-slate-300 print:bg-white`}>
        <button
          type="button"
          onClick={() => setExpanded((p) => ({ ...p, [sectionKey]: !isOpen }))}
          className="w-full flex items-center justify-between p-3.5 cursor-pointer text-left"
        >
          <div className="flex items-center gap-2.5">
            <RoutineStickerIcon emoji={emoji} title={title} className="w-6 h-6 object-contain shrink-0" />
            <span className="font-black text-sm text-slate-800">{title}</span>
            <span className="text-xs text-slate-500 font-medium">({items.length})</span>
          </div>
          <span className="no-print">
            {isOpen ? <ChevronUp className="w-4 h-4 text-slate-400" /> : <ChevronDown className="w-4 h-4 text-slate-400" />}
          </span>
        </button>

        <div className={`px-3.5 pb-3.5 space-y-2 ${isOpen ? 'block' : 'hidden print:block'}`}>
          {items.length === 0 ? (
            <p className="text-xs text-slate-400 italic px-2">No items listed yet.</p>
          ) : (
            items.map((item, idx) => (
              <div key={idx} className="flex items-center gap-2 bg-white/80 rounded-xl px-3 py-2 print:bg-white print:border print:border-slate-200">
                <span className="flex-1 text-sm font-medium text-slate-700">{item}</span>
                <button
                  type="button"
                  onClick={() => removeItem(sectionKey, idx)}
                  className="text-slate-300 hover:text-red-400 transition-colors cursor-pointer no-print"
                  title="Remove item"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
            ))
          )}
          <div className="flex gap-2 mt-2 no-print">
            <input
              type="text"
              value={editingSection === sectionKey ? newItem : ''}
              onFocus={() => { setEditingSection(sectionKey); setNewItem(''); }}
              onChange={(e) => setNewItem(e.target.value)}
              placeholder={`Add ${title.toLowerCase()}...`}
              className="flex-1 border border-slate-300 rounded-xl px-3 py-2 text-xs font-medium"
              onKeyDown={(e) => e.key === 'Enter' && editingSection === sectionKey && addItem(sectionKey)}
            />
            <button
              type="button"
              onClick={() => editingSection === sectionKey && addItem(sectionKey)}
              className="px-3 py-2 rounded-xl bg-slate-700 text-white text-xs font-bold cursor-pointer hover:bg-slate-800 transition-all"
            >
              <Plus className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      </div>
    );
  };

  return (
    <div 
      id="beeyou-print-modal-backdrop" 
      role="dialog"
      aria-modal="true"
      aria-label="Communication Passport"
      className="fixed inset-0 z-[200] flex flex-col bg-white/95 backdrop-blur-sm overflow-y-auto print-schedule-root"
    >
      {/* Header */}
      <div className="flex flex-wrap sm:flex-nowrap items-center justify-between gap-x-3 gap-y-2.5 px-4 pt-[max(1.25rem,calc(env(safe-area-inset-top,0px)+0.75rem))] pb-3 sticky top-0 bg-white/95 backdrop-blur-md border-b border-slate-100 z-10 no-print">
        <div className="order-1 min-w-0 flex-1 basis-[calc(100%-3.75rem)] sm:basis-auto">
          <p className="text-[10px] font-black uppercase tracking-widest text-slate-400 truncate">Communication Passport</p>
          <h2 className="text-base sm:text-xl font-black text-slate-800 leading-tight sm:truncate">How to Support {childProfile.name}</h2>
        </div>
        <button
          type="button"
          onClick={handlePrint}
          data-testid="passport-print-btn"
          className="order-3 sm:order-2 w-full sm:w-auto flex items-center justify-center gap-1.5 px-3 py-2 rounded-xl bg-slate-800 text-white text-xs font-bold cursor-pointer hover:bg-slate-900 transition-all shadow-xs active:scale-95 whitespace-nowrap shrink-0"
          title="Print or Save as PDF"
        >
          <Printer className="w-3.5 h-3.5 shrink-0" />
          <span>Print / Save PDF</span>
          {!isPremium && (
            <span className="px-1.5 py-0.5 rounded-full bg-amber-400 text-amber-950 text-[9px] font-black flex items-center gap-0.5 uppercase shrink-0">
              <Crown className="w-2.5 h-2.5 fill-amber-950 text-amber-950" />
              <span>Plus</span>
            </span>
          )}
        </button>
        <button
          type="button"
          onClick={() => {
            setShowPassportModal(false);
            playChime('tap');
          }}
          className="order-2 sm:order-3 w-11 h-11 min-w-[44px] min-h-[44px] rounded-full bg-slate-100 hover:bg-slate-200 flex items-center justify-center cursor-pointer transition-all shrink-0"
          title="Close"
          aria-label="Close"
        >
          <X className="w-4 h-4 text-slate-600" />
        </button>
      </div>

      <div 
        ref={printRef} 
        id="beeyou-printable-document" 
        className="flex-1 px-4 py-5 max-w-xl mx-auto w-full space-y-4 print:p-0 print:m-0 print:max-w-none print:w-full"
      >
          {/* Identity Card */}
          <div className="rounded-3xl bg-gradient-to-br from-indigo-600 to-purple-700 p-5 text-white">
            <div className="flex items-center gap-4">
              <div className="w-16 h-16 rounded-2xl bg-white/20 flex items-center justify-center p-2 shrink-0">
                <RoutineStickerIcon emoji="id" title="ID Card" className="w-12 h-12 object-contain drop-shadow-sm" />
              </div>
              <div>
                <h3 className="text-2xl font-black">{childProfile.name}</h3>
                <p className="text-indigo-200 text-sm font-medium">Communication Passport</p>
                <p className="text-xs text-white/60 mt-0.5">Please read before interacting</p>
              </div>
            </div>
          </div>

          {/* Communication Style */}
          <div className="rounded-2xl border-2 border-blue-200 bg-blue-50 p-4 print-avoid-break print:border print:border-slate-300 print:bg-white">
            <div className="flex items-center gap-2 mb-2">
              <RoutineStickerIcon emoji="message" title="How I Communicate" className="w-6 h-6 object-contain shrink-0" />
              <span className="font-black text-sm text-slate-800">How I Communicate</span>
            </div>
            <textarea
              value={communicationPassport.communicationStyle}
              onChange={(e) => updateCommunicationPassport({ communicationStyle: e.target.value })}
              className="w-full bg-white/80 border border-blue-200 rounded-xl px-3 py-2 text-sm font-medium text-slate-700 resize-none no-print"
              rows={3}
              placeholder="Describe your communication style..."
            />
            <div className="hidden print:block bg-white border border-blue-200 rounded-xl px-3 py-2 text-sm font-medium text-slate-800 whitespace-pre-wrap">
              {communicationPassport.communicationStyle || 'No notes specified.'}
            </div>
          </div>

          <SectionCard
            title="What Overwhelms Me (Sensory Triggers)"
            emoji="lightning"
            sectionKey="sensoryTriggers"
            items={communicationPassport.sensoryTriggers}
            bg="bg-red-50"
            border="border-red-200"
          />

          <SectionCard
            title="What Helps Me"
            emoji="heart"
            sectionKey="whatHelps"
            items={communicationPassport.whatHelps}
            bg="bg-green-50"
            border="border-green-200"
          />

          <SectionCard
            title="My Special Interests"
            emoji="star"
            sectionKey="specialInterests"
            items={communicationPassport.specialInterests}
            bg="bg-amber-50"
            border="border-amber-200"
          />

          <SectionCard
            title="My Comfort Items"
            emoji="bear"
            sectionKey="comfortItems"
            items={communicationPassport.comfortItems}
            bg="bg-purple-50"
            border="border-purple-200"
          />

          {/* Emergency Note */}
          <div className="rounded-2xl border-2 border-rose-200 bg-rose-50 p-4 print-avoid-break print:border print:border-slate-300 print:bg-white">
            <div className="flex items-center gap-2 mb-2">
              <ShieldAlert className="w-5 h-5 text-rose-600 shrink-0" />
              <span className="font-black text-sm text-slate-800">Emergency Note</span>
            </div>
            <textarea
              value={communicationPassport.emergencyNote || ''}
              onChange={(e) => updateCommunicationPassport({ emergencyNote: e.target.value })}
              className="w-full bg-white/80 border border-rose-200 rounded-xl px-3 py-2 text-sm font-medium text-slate-700 resize-none no-print"
              rows={2}
              placeholder="e.g. If overwhelmed, please call Mom: 555-1234"
            />
            <div className="hidden print:block bg-white border border-rose-200 rounded-xl px-3 py-2 text-sm font-medium text-slate-800 whitespace-pre-wrap">
              {communicationPassport.emergencyNote || 'None specified.'}
            </div>
          </div>

          {/* Footer */}
          <div className="text-center text-xs text-slate-400 py-3 pb-[max(1.5rem,calc(env(safe-area-inset-bottom,0px)+1rem))]">
            Created with BeeYou — Neurodivergent Support App
          </div>
        </div>
      </div>
  );
};
