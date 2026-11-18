import React, { useState, useEffect } from 'react';
import { createPortal } from 'react-dom';
import {
  Folder,
  X,
  Check,
  Plus,
  Trash2,
  Search,
  Palette,
  Layers,
} from 'lucide-react';
import { AACFolder } from '../types';
import { playChime } from '../utils/audio';
import { searchMulberrySymbols, getMulberrySymbolUrl } from '../services/symbolService';
import { t } from '../services/translator';
import { useModalFocus } from '../hooks/useModalFocus';

interface AACFolderEditorModalProps {
  isOpen: boolean;
  onClose: () => void;
  editingFolder: AACFolder | null;
  currentBoard?: string;
  onSave: (folderData: Omit<AACFolder, 'id'> & { id?: string }, options?: { addWordsImmediately?: boolean }) => void;
  onDelete?: (id: string) => void;
}

const PRESET_FOLDER_ICONS = [
  { id: 'school', label: 'School', symbolId: 'school' },
  { id: 'toys', label: 'Toys', symbolId: 'toys' },
  { id: 'music', label: 'Music', symbolId: 'music' },
  { id: 'art', label: 'Art & Draw', symbolId: 'art' },
  { id: 'animals', label: 'Animals', symbolId: 'cat' },
  { id: 'vehicles', label: 'Vehicles', symbolId: 'car' },
  { id: 'sports', label: 'Sports', symbolId: 'football' },
  { id: 'home', label: 'Home', symbolId: 'house' },
  { id: 'outside', label: 'Outside', symbolId: 'park' },
  { id: 'hygiene', label: 'Hygiene', symbolId: 'toothbrush' },
  { id: 'tech', label: 'Tablet / TV', symbolId: 'computer_1' },
  { id: 'medical', label: 'Health', symbolId: 'medicine' },
];

const COLOR_TYPE_OPTIONS: { id: AACFolder['colorType']; label: string; desc: string; bg: string }[] = [
  { id: 'noun', label: 'Orange (Nouns / Objects / Places)', desc: 'Things, categories, objects, rooms', bg: 'bg-[#FED7AA] border-2 border-[#F97316] text-orange-950' },
  { id: 'subject', label: 'Yellow (People / Pronouns)', desc: 'People, family, helpers, groups', bg: 'bg-[#FEF08A] border-2 border-[#EAB308] text-yellow-950' },
  { id: 'social', label: 'Pink (Social / Phrases / Manners)', desc: 'Conversations, greetings, feelings', bg: 'bg-[#FBCFE8] border-2 border-[#DB2777] text-pink-950' },
];

export const AACFolderEditorModal: React.FC<AACFolderEditorModalProps> = ({
  isOpen,
  onClose,
  editingFolder,
  currentBoard = 'core',
  onSave,
  onDelete,
}) => {
  const [label, setLabel] = useState('');
  const [colorType, setColorType] = useState<AACFolder['colorType']>('noun');
  const [symbolUrl, setSymbolUrl] = useState<string>('');
  const [previewImgError, setPreviewImgError] = useState(false);
  const [symbolQuery, setSymbolQuery] = useState('');
  const modalRef = React.useRef<HTMLDivElement>(null);

  useModalFocus({
    isOpen,
    onClose,
    containerRef: modalRef,
    modalId: 'aac-folder-editor',
  });
  const [symbolResults, setSymbolResults] = useState<Array<{ id: string; label: string; imageUrl: string }>>([]);
  const [isSearching, setIsSearching] = useState(false);
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);

  useEffect(() => {
    setPreviewImgError(false);
    if (editingFolder) {
      setLabel(editingFolder.label || '');
      setColorType(editingFolder.colorType || 'noun');
      setSymbolUrl(editingFolder.photoUrl || editingFolder.stickerSrc || (editingFolder.symbolId ? getMulberrySymbolUrl(editingFolder.symbolId) : ''));
    } else {
      setLabel('');
      setColorType('noun');
      setSymbolUrl(getMulberrySymbolUrl('school'));
    }
    setShowDeleteConfirm(false);
    setSymbolQuery('');
    setSymbolResults([]);
  }, [editingFolder, isOpen]);

  useEffect(() => {
    setPreviewImgError(false);
  }, [symbolUrl]);

  // Live symbol search
  useEffect(() => {
    if (!symbolQuery.trim()) {
      setSymbolResults([]);
      return;
    }
    const timer = setTimeout(async () => {
      setIsSearching(true);
      try {
        const results = await searchMulberrySymbols(symbolQuery.trim());
        setSymbolResults(results.slice(0, 12).map((r) => ({
          id: String(r.id),
          label: r.label,
          imageUrl: r.imageUrl,
        })));
      } catch {
        setSymbolResults([]);
      } finally {
        setIsSearching(false);
      }
    }, 250);
    return () => clearTimeout(timer);
  }, [symbolQuery]);

  if (!isOpen) return null;

  const handleSave = (e?: React.FormEvent, addWordsImmediately = false) => {
    if (e) e.preventDefault();
    const cleanLabel = label.trim();
    if (!cleanLabel) return;

    onSave({
      ...(editingFolder ? { id: editingFolder.id } : {}),
      label: cleanLabel,
      category: editingFolder?.category || `folder-${cleanLabel.toLowerCase().replace(/[^a-z0-9]/g, '-')}-${Date.now().toString(36)}`,
      parentBoard: editingFolder?.parentBoard || currentBoard,
      photoUrl: symbolUrl || undefined,
      colorType: colorType || 'noun',
      isCustom: true,
      description: `Folder: ${cleanLabel}`,
    }, { addWordsImmediately });

    playChime('complete');
    onClose();
  };

  return createPortal(
    <div
      ref={modalRef}
      role="dialog"
      aria-modal="true"
      aria-label={editingFolder ? 'Edit Folder' : 'Create New Folder'}
      className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-slate-900/60 backdrop-blur-sm animate-in fade-in"
    >
      <div className="relative w-full max-w-lg bg-white rounded-3xl shadow-2xl border-2 border-purple-200 overflow-hidden flex flex-col max-h-[92vh]">
        {/* Header */}
        <div className="bg-gradient-to-r from-purple-700 via-indigo-700 to-purple-800 p-4 sm:p-5 text-white flex items-center justify-between shrink-0">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-2xl bg-white/20 flex items-center justify-center shrink-0">
              <Folder className="w-5 h-5 text-white fill-white/50" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <span className="text-[10px] font-black uppercase tracking-wider bg-white/20 text-white px-2 py-0.5 rounded-full">
                  AAC Folder Studio
                </span>
                <span className="text-xs text-purple-200 font-bold">
                  {currentBoard === 'core' ? 'Core Board' : currentBoard}
                </span>
              </div>
              <h2 className="text-base sm:text-lg font-black tracking-tight text-white mt-0.5">
                {editingFolder ? t('Edit Folder') : t('Create New Folder')}
              </h2>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-2 rounded-2xl bg-white/10 hover:bg-white/20 text-white transition cursor-pointer"
            title="Close"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Content Form */}
        <form onSubmit={handleSave} className="flex-1 overflow-y-auto p-4 sm:p-5 space-y-4">
          {/* 1. Folder Label */}
          <div>
            <label className="block text-xs font-black text-slate-700 uppercase tracking-wider mb-1.5">
              {t('Folder Name')} <span className="text-rose-500">*</span>
            </label>
            <input
              type="text"
              required
              value={label}
              onChange={(e) => setLabel(e.target.value)}
              placeholder="e.g. School, Toys, Outside, Art, Music..."
              className="w-full px-4 py-3 rounded-2xl border-2 border-slate-200 focus:border-purple-600 focus:ring-2 focus:ring-purple-200 font-black text-slate-900 text-sm outline-none transition"
              autoFocus
            />
          </div>

          {/* 2. Folder Color Theme (Fitzgerald Key) */}
          <div>
            <label className="block text-xs font-black text-slate-700 uppercase tracking-wider mb-1.5 flex items-center gap-1.5">
              <Palette className="w-3.5 h-3.5 text-purple-600" />
              <span>{t('Folder Color Code')}</span>
            </label>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
              {COLOR_TYPE_OPTIONS.map((opt) => {
                const isSelected = colorType === opt.id;
                return (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => setColorType(opt.id)}
                    className={`p-2.5 rounded-2xl border-2 text-left transition cursor-pointer flex flex-col justify-between ${
                      isSelected ? `${opt.bg} shadow-sm ring-2 ring-purple-500 scale-[1.02]` : 'bg-slate-50 border-slate-200 hover:bg-slate-100 text-slate-700'
                    }`}
                  >
                    <div className="font-black text-xs">{opt.label.split(' ')[0]}</div>
                    <div className="text-[10px] text-slate-600 mt-1 leading-tight">{opt.desc}</div>
                  </button>
                );
              })}
            </div>
          </div>

          {/* 3. Folder Symbol / Icon */}
          <div>
            <label className="block text-xs font-black text-slate-700 uppercase tracking-wider mb-1.5 flex items-center justify-between">
              <span className="flex items-center gap-1.5">
                <Layers className="w-3.5 h-3.5 text-purple-600" />
                <span>{t('Folder Icon / Symbol')}</span>
              </span>
              {symbolUrl && (
                <span className="text-[11px] text-emerald-600 font-bold flex items-center gap-1">
                  <Check className="w-3 h-3" /> Selected
                </span>
              )}
            </label>

            {/* Currently Selected Symbol Preview */}
            <div className="flex items-center gap-3 p-3 rounded-2xl bg-purple-50/70 border border-purple-200 mb-3">
              <div className="w-14 h-14 rounded-2xl bg-white border-2 border-purple-200 p-1 flex items-center justify-center shrink-0 shadow-xs overflow-hidden">
                {symbolUrl && !previewImgError ? (
                  <img
                    src={symbolUrl}
                    alt={label || 'Folder'}
                    className="w-12 h-12 object-contain"
                    onError={() => setPreviewImgError(true)}
                  />
                ) : (
                  <Folder className="w-8 h-8 text-purple-600 fill-purple-200" />
                )}
              </div>
              <div className="flex-1 min-w-0">
                <div className="text-xs font-black text-slate-800 truncate">
                  {label ? `${label} Folder` : 'Preview'}
                </div>
                <div className="text-[11px] text-slate-500 mt-0.5">
                  Pick a preset below or search the Mulberry Clinical Symbols library.
                </div>
              </div>
            </div>

            {/* Search Mulberry Symbols */}
            <div className="relative mb-2.5">
              <Search className="w-4 h-4 absolute left-3.5 top-3.5 text-slate-400 pointer-events-none" />
              <input
                type="text"
                value={symbolQuery}
                onChange={(e) => setSymbolQuery(e.target.value)}
                placeholder="Search Mulberry symbols (e.g. school, bus, music, dog)..."
                className="w-full pl-9 pr-3 py-2.5 rounded-xl border border-slate-200 text-xs font-bold text-slate-800 outline-none focus:border-purple-600 focus:ring-1 focus:ring-purple-200"
              />
              {isSearching && (
                <div className="absolute right-3 top-3 text-[10px] text-purple-600 font-bold animate-pulse">
                  Searching...
                </div>
              )}
            </div>

            {/* Search Results Grid */}
            {symbolResults.length > 0 && (
              <div className="mb-3 p-2 bg-slate-50 border border-slate-200 rounded-2xl">
                <div className="text-[10px] font-black uppercase text-slate-500 mb-1.5 px-1">
                  Search Results ({symbolResults.length})
                </div>
                <div className="grid grid-cols-4 sm:grid-cols-6 gap-2 max-h-32 overflow-y-auto p-1">
                  {symbolResults.map((sym) => (
                    <button
                      key={sym.id}
                      type="button"
                      onClick={() => {
                        setSymbolUrl(sym.imageUrl);
                        playChime('tap');
                      }}
                      className={`p-1.5 rounded-xl border-2 flex flex-col items-center justify-center transition cursor-pointer ${
                        symbolUrl === sym.imageUrl ? 'bg-purple-100 border-purple-600 shadow-xs' : 'bg-white border-slate-200 hover:border-purple-300'
                      }`}
                    >
                      <img
                        src={sym.imageUrl}
                        alt={sym.label}
                        className="w-8 h-8 object-contain"
                        onError={(e) => {
                          (e.currentTarget as HTMLImageElement).src = getMulberrySymbolUrl('school');
                        }}
                      />
                      <span className="text-[9px] font-black text-slate-700 truncate w-full text-center mt-0.5">
                        {sym.label}
                      </span>
                    </button>
                  ))}
                </div>
              </div>
            )}

            {/* Preset Symbols */}
            <div className="p-2.5 bg-slate-50 border border-slate-200 rounded-2xl">
              <div className="text-[10px] font-black uppercase text-slate-500 mb-1.5 px-1 flex items-center gap-1">
                <span>{t('Popular Folder Symbols')}</span>
              </div>
              <div className="grid grid-cols-4 sm:grid-cols-6 gap-2">
                {PRESET_FOLDER_ICONS.map((preset) => {
                  const url = getMulberrySymbolUrl(preset.symbolId);
                  const isSelected = symbolUrl === url;
                  return (
                    <button
                      key={preset.id}
                      type="button"
                      onClick={() => {
                        setSymbolUrl(url);
                        if (!label) setLabel(preset.label);
                        playChime('tap');
                      }}
                      className={`p-1.5 rounded-xl border-2 flex flex-col items-center justify-center transition cursor-pointer ${
                        isSelected ? 'bg-purple-100 border-purple-600 shadow-xs' : 'bg-white border-slate-200 hover:border-purple-300'
                      }`}
                    >
                      <img
                        src={url}
                        alt={preset.label}
                        className="w-8 h-8 object-contain"
                        onError={(e) => {
                          (e.currentTarget as HTMLImageElement).src = getMulberrySymbolUrl('school');
                        }}
                      />
                      <span className="text-[9px] font-black text-slate-700 truncate w-full text-center mt-0.5">
                        {preset.label}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>
          </div>

          {/* Delete Confirmation Banner */}
          {showDeleteConfirm && (
            <div className="p-3 rounded-2xl bg-rose-50 border-2 border-rose-300 text-rose-950 flex flex-col sm:flex-row items-center justify-between gap-2 animate-in fade-in">
              <span className="text-xs font-bold">
                Remove folder "{editingFolder?.label}" from the board?
              </span>
              <div className="flex items-center gap-2 shrink-0">
                <button
                  type="button"
                  onClick={() => setShowDeleteConfirm(false)}
                  className="px-3 py-1 rounded-xl bg-white border border-rose-300 text-xs font-bold text-slate-700 hover:bg-slate-50"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={() => {
                    if (editingFolder && onDelete) {
                      onDelete(editingFolder.id);
                      playChime('tap');
                      onClose();
                    }
                  }}
                  className="px-3 py-1 rounded-xl bg-rose-600 text-white text-xs font-black hover:bg-rose-700"
                >
                  Confirm Delete
                </button>
              </div>
            </div>
          )}

          {/* Footer Actions */}
          <div className="pt-3 border-t border-slate-200 flex items-center justify-between gap-2">
            <div>
              {editingFolder && onDelete && !showDeleteConfirm && (
                <button
                  type="button"
                  onClick={() => setShowDeleteConfirm(true)}
                  className="px-3.5 py-2.5 rounded-xl text-rose-600 hover:bg-rose-50 border border-rose-200 font-black text-xs flex items-center gap-1.5 transition cursor-pointer"
                >
                  <Trash2 className="w-4 h-4" />
                  <span>{t('Delete Folder')}</span>
                </button>
              )}
            </div>

            <div className="flex items-center gap-2 ml-auto">
              <button
                type="button"
                onClick={onClose}
                className="px-4 py-2.5 rounded-xl border border-slate-200 hover:bg-slate-100 text-slate-700 font-black text-xs transition cursor-pointer"
              >
                {t('Cancel')}
              </button>
              {!editingFolder && (
                <button
                  type="button"
                  disabled={!label.trim()}
                  onClick={() => handleSave(undefined, true)}
                  className="px-4 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-black text-xs flex items-center gap-1.5 shadow-md transition cursor-pointer disabled:opacity-50 disabled:pointer-events-none active:scale-95"
                  title="Create folder and immediately open 1-tap symbol studio to add words"
                >
                  <Plus className="w-4 h-4" />
                  <span>{t('Create & Add Words')}</span>
                </button>
              )}
              <button
                type="submit"
                disabled={!label.trim()}
                className="px-5 py-2.5 rounded-xl bg-purple-600 hover:bg-purple-700 text-white font-black text-xs flex items-center gap-1.5 shadow-md transition cursor-pointer disabled:opacity-50 disabled:pointer-events-none active:scale-95"
              >
                <Check className="w-4 h-4" />
                <span>{editingFolder ? t('Save Changes') : t('Create Folder')}</span>
              </button>
            </div>
          </div>
        </form>
      </div>
    </div>,
    document.body
  );
};
