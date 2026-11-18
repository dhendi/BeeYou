import React, { useState, useMemo, useRef, useEffect } from 'react';
import { Search, X, Compass, MapPin, Folder, Volume2, ArrowRight, CornerDownRight } from 'lucide-react';
import { AACItem, AACFolder, AACCategory } from '../../types';
import { AAC_SCENES } from '../../data/aacScenesData';
import { PRO_84_CORE_ITEMS } from '../../data/aacProGridsData';
import { resolveAacImageUrl, getMulberrySymbolUrl } from '../../services/symbolService';
import { FOLDER_TILES } from './AACTileGrid';
import { getGrammaticalCategoryLabel } from '../../utils/aacHelpers';
import { t } from '../../services/translator';
import { useModalFocus } from '../../hooks/useModalFocus';

export interface WordFinderPathStep {
  label: string;
  category?: string;
  isFolder?: boolean;
  isTarget?: boolean;
  iconSrc?: string;
}

export interface WordFinderResult {
  item: AACItem;
  folder?: AACFolder;
  categoryLabel: string;
  locationType: 'core' | 'folder' | 'scene';
  sceneId?: string;
  sceneName?: string;
  pathText: string;
  steps: WordFinderPathStep[];
}

export interface AACWordFinderModalProps {
  isOpen: boolean;
  onClose: () => void;
  allItems: AACItem[];
  folders?: AACFolder[];
  onStartGuide: (result: WordFinderResult) => void;
  onSpeakWord: (text: string) => void;
}

export const AACWordFinderModal: React.FC<AACWordFinderModalProps> = ({
  isOpen,
  onClose,
  allItems,
  folders,
  onStartGuide,
  onSpeakWord,
}) => {
  const [query, setQuery] = useState('');
  const inputRef = useRef<HTMLInputElement>(null);
  const modalRef = useRef<HTMLDivElement>(null);

  useModalFocus({
    isOpen,
    onClose,
    containerRef: modalRef,
    initialFocusRef: inputRef,
    modalId: 'aac-word-finder',
    priority: 15,
  });

  useEffect(() => {
    if (!isOpen) {
      setQuery('');
    }
  }, [isOpen]);

  const activeFolders = useMemo(() => {
    return folders && folders.length > 0 ? folders : FOLDER_TILES;
  }, [folders]);

  // Index and map all available words across core, folders, custom tiles, and scenes
  const searchResults = useMemo(() => {
    const cleanQuery = query.trim().toLowerCase();
    if (!cleanQuery) return [];

    // Deduplicate items by label and category
    const seen = new Set<string>();
    const results: WordFinderResult[] = [];

    // 1. Check all standard, custom, and pro items
    const combinedItems = [...allItems, ...PRO_84_CORE_ITEMS];

    for (const item of combinedItems) {
      const label = (item.label || '').trim();
      const speech = (item.speechText || '').trim();
      if (!label) continue;

      const matches =
        label.toLowerCase().includes(cleanQuery) ||
        speech.toLowerCase().includes(cleanQuery);

      if (!matches) continue;

      const key = `${label.toLowerCase()}::${item.category}`;
      if (seen.has(key)) continue;
      seen.add(key);

      // Check if on Core Board
      if (item.category === 'core') {
        results.push({
          item,
          categoryLabel: 'Core Board',
          locationType: 'core',
          pathText: `Core Board → ${label}`,
          steps: [
            { label: 'Core Board', isFolder: false, iconSrc: '/assets/stickers/aac_core.webp' },
            { label, isTarget: true, iconSrc: resolveAacImageUrl(item) },
          ],
        });
        continue;
      }

      // Check if inside a category folder
      const matchedFolder = activeFolders.find(
        (f) => f.category === item.category || f.id.replace('folder-', '') === item.category
      );

      if (matchedFolder) {
        results.push({
          item,
          folder: matchedFolder,
          categoryLabel: matchedFolder.label,
          locationType: 'folder',
          pathText: `Core Board → ${matchedFolder.label} → ${label}`,
          steps: [
            { label: 'Core Board', isFolder: false, iconSrc: '/assets/stickers/aac_core.webp' },
            {
              label: matchedFolder.label,
              category: matchedFolder.category,
              isFolder: true,
              iconSrc: matchedFolder.stickerSrc || resolveAacImageUrl(matchedFolder),
            },
            { label, isTarget: true, iconSrc: resolveAacImageUrl(item) },
          ],
        });
        continue;
      }

      // Fallback for custom categories
      results.push({
        item,
        categoryLabel: item.category,
        locationType: 'folder',
        pathText: `Categories → ${item.category} → ${label}`,
        steps: [
          { label: 'Categories', isFolder: false },
          { label: item.category, isFolder: true },
          { label, isTarget: true, iconSrc: resolveAacImageUrl(item) },
        ],
      });
    }

    // 2. Check interactive AAC Scenes (e.g., Playground, Kitchen, Doctor)
    for (const scene of AAC_SCENES) {
      for (const item of scene.items) {
        const label = (item.label || '').trim();
        const speech = (item.speechText || '').trim();
        if (!label) continue;

        if (label.toLowerCase().includes(cleanQuery) || speech.toLowerCase().includes(cleanQuery)) {
          const key = `${label.toLowerCase()}::scene::${scene.id}`;
          if (seen.has(key)) continue;
          seen.add(key);

          results.push({
            item,
            categoryLabel: `Scene: ${scene.label}`,
            locationType: 'scene',
            sceneId: scene.id,
            sceneName: scene.label,
            pathText: `Scenes → ${scene.label} → ${label}`,
            steps: [
              { label: 'Scenes' },
              { label: scene.label, isFolder: true },
              { label, isTarget: true, iconSrc: resolveAacImageUrl(item) },
            ],
          });
        }
      }
    }

    // Sort: exact matches first, then shorter labels, then alphabetically
    return results.sort((a, b) => {
      const aExact = a.item.label.toLowerCase() === cleanQuery;
      const bExact = b.item.label.toLowerCase() === cleanQuery;
      if (aExact && !bExact) return -1;
      if (!aExact && bExact) return 1;
      return a.item.label.length - b.item.label.length;
    }).slice(0, 30);
  }, [query, allItems, activeFolders]);

  if (!isOpen) return null;

  return (
    <div
      ref={modalRef}
      role="dialog"
      aria-modal="true"
      aria-label={t("Word Finder & Motor Path Guide")}
      className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-5 bg-black/60 backdrop-blur-sm animate-in fade-in"
      onClick={onClose}
    >
      <div
        className="w-full max-w-2xl bg-[#FCF9F2] rounded-3xl border-3 border-[#E0D8CB] shadow-2xl flex flex-col max-h-[88vh] overflow-hidden animate-in zoom-in-95"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="p-4 sm:p-5 border-b-2 border-[#E8DEC8] flex items-center justify-between bg-white/70">
          <div className="flex items-center gap-2.5">
            <div className="w-10 h-10 rounded-2xl bg-amber-100 border-2 border-amber-300 flex items-center justify-center text-amber-800 shadow-xs">
              <Compass className="w-5 h-5 stroke-[2.5]" />
            </div>
            <div>
              <h3 className="font-black text-lg text-[#2D241E] leading-tight flex items-center gap-2">
                <span>{t("Word Finder")}</span>
                <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-900 uppercase tracking-wider">
                  {t("Motor Path Guide")}
                </span>
              </h3>
              <p className="text-xs text-[#7A6C60] font-semibold">
                {t("Find any word and see the exact step-by-step button path to train muscle memory.")}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="w-9 h-9 rounded-xl bg-[#EFE8DC] hover:bg-[#E2D8C6] active:scale-95 text-[#5A4D41] flex items-center justify-center transition-all cursor-pointer"
            aria-label="Close Word Finder"
          >
            <X className="w-5 h-5 stroke-[2.5]" />
          </button>
        </div>

        {/* Search Input Bar */}
        <div className="p-3.5 sm:p-4 bg-[#F5EFE4] border-b border-[#E0D8CB]">
          <div className="relative flex items-center">
            <Search className="w-5 h-5 text-amber-700 absolute left-3.5 pointer-events-none" />
            <input
              ref={inputRef}
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder={t("Type any word (e.g. pizza, blanket, park, eat, happy)...")}
              className="w-full pl-11 pr-10 py-3 rounded-2xl bg-white border-2 border-[#D8CEBA] focus:border-amber-500 focus:outline-none text-[#2D241E] font-bold text-sm sm:text-base placeholder:text-[#A89A8B] shadow-xs"
            />
            {query && (
              <button
                type="button"
                onClick={() => {
                  setQuery('');
                  inputRef.current?.focus();
                }}
                className="w-7 h-7 rounded-lg bg-[#EFE8DC] hover:bg-[#E2D8C6] active:scale-90 text-[#5A4D41] absolute right-3 flex items-center justify-center cursor-pointer transition-all"
                title="Clear query"
              >
                <X className="w-4 h-4 stroke-[2.5]" />
              </button>
            )}
          </div>
        </div>

        {/* Search Results Area */}
        <div className="flex-1 overflow-y-auto p-3.5 sm:p-5 space-y-2.5">
          {!query.trim() ? (
            <div className="text-center py-10 px-4 space-y-3">
              <div className="w-14 h-14 mx-auto rounded-3xl bg-amber-50 border-2 border-amber-200/80 flex items-center justify-center text-amber-700 shadow-xs">
                <MapPin className="w-7 h-7 stroke-[2]" />
              </div>
              <h4 className="font-black text-[#2D241E] text-base">{t("Where is that word?")}</h4>
              <p className="text-xs text-[#7A6C60] font-semibold max-w-sm mx-auto leading-relaxed">
                {t("Type a word above. Word Finder will show you which folder to open and guide your finger with an animated path spotlight.")}
              </p>
              <div className="flex items-center justify-center gap-1.5 flex-wrap pt-2">
                <span className="text-[11px] font-bold text-[#7A6C60]">{t("Try:")}</span>
                {['Pizza', 'More', 'Water', 'Park', 'Stop', 'Feelings'].map((hint) => (
                  <button
                    key={hint}
                    type="button"
                    onClick={() => setQuery(hint)}
                    className="px-2.5 py-1 rounded-xl bg-white hover:bg-amber-50 border border-[#D8CEBA] text-xs font-bold text-[#5A4D41] active:scale-95 transition-all cursor-pointer shadow-2xs"
                  >
                    {hint}
                  </button>
                ))}
              </div>
            </div>
          ) : searchResults.length === 0 ? (
            <div className="text-center py-12 px-4 space-y-2">
              <p className="text-base font-black text-[#2D241E]">
                {t("No matches found for")} &quot;{query}&quot;
              </p>
              <p className="text-xs text-[#7A6C60] font-semibold max-w-sm mx-auto">
                {t("You can add this word anytime using the Add Word button in the toolbar.")}
              </p>
            </div>
          ) : (
            <div className="space-y-2">
              <div className="text-xs font-bold text-[#7A6C60] px-1 flex items-center justify-between">
                <span>{searchResults.length} {t("vocabulary paths found")}</span>
                <span>{t("Tap 'Guide Me' to spotlight button")}</span>
              </div>

              {searchResults.map((res) => {
                const imgUrl = resolveAacImageUrl(res.item);
                return (
                  <div
                    key={`${res.item.id}-${res.categoryLabel}`}
                    className="p-3 sm:p-3.5 rounded-2xl bg-white border-2 border-[#E0D8CB] hover:border-amber-400 hover:shadow-md transition-all flex flex-col sm:flex-row sm:items-center justify-between gap-3 group"
                  >
                    {/* Item Info & Symbol */}
                    <div className="flex items-center gap-3 min-w-0">
                      <div className="w-12 h-12 rounded-xl bg-[#FAF7F2] border border-[#E0D8CB] flex items-center justify-center p-1 shrink-0 relative overflow-hidden group-hover:scale-105 transition-transform">
                        <img
                          src={imgUrl}
                          alt={res.item.label}
                          className="w-full h-full object-contain"
                          onError={(e) => {
                            (e.currentTarget as HTMLImageElement).src = getMulberrySymbolUrl('school');
                          }}
                        />
                      </div>

                      <div className="min-w-0 space-y-1">
                        <div className="flex items-center gap-2 flex-wrap">
                          <span className="font-black text-sm sm:text-base text-[#2D241E] truncate">
                            {res.item.label}
                          </span>
                          <span className="text-[9px] font-black uppercase px-1.5 py-0.2 rounded-md bg-stone-100 text-stone-700">
                            {getGrammaticalCategoryLabel(res.item.colorType)}
                          </span>
                        </div>

                        {/* Interactive Visual Breadcrumb Steps */}
                        <div className="flex items-center gap-1.5 text-xs text-[#7A6C60] flex-wrap">
                          {res.steps.map((step, idx) => (
                            <React.Fragment key={idx}>
                              {idx > 0 && (
                                <ArrowRight className="w-3 h-3 text-[#A89A8B] shrink-0" />
                              )}
                              <span
                                className={`inline-flex items-center gap-1 px-1.5 py-0.5 rounded-md font-bold text-[11px] ${
                                  step.isTarget
                                    ? 'bg-emerald-100 text-emerald-950 border border-emerald-300'
                                    : step.isFolder
                                    ? 'bg-amber-100 text-amber-950 border border-amber-300'
                                    : 'bg-[#EFE8DC] text-[#4A3E34]'
                                }`}
                              >
                                {step.isFolder && <Folder className="w-2.5 h-2.5 shrink-0" />}
                                <span>{step.label}</span>
                              </span>
                            </React.Fragment>
                          ))}
                        </div>
                      </div>
                    </div>

                    {/* Actions: Speak & Guide Me */}
                    <div className="flex items-center gap-2 shrink-0 self-end sm:self-center">
                      <button
                        type="button"
                        onClick={() => onSpeakWord(res.item.speechText || res.item.label)}
                        className="w-9 h-9 rounded-xl bg-[#FAF7F2] hover:bg-[#EFE8DC] text-[#4A3E34] border border-[#D8CEBA] flex items-center justify-center active:scale-95 transition-all cursor-pointer shadow-2xs touch-manipulation"
                        title={t("Listen to pronunciation")}
                      >
                        <Volume2 className="w-4 h-4" />
                      </button>

                      <button
                        type="button"
                        onClick={() => onStartGuide(res)}
                        className="px-3.5 py-2 rounded-xl bg-amber-500 hover:bg-amber-600 active:scale-95 text-white font-black text-xs flex items-center gap-1.5 transition-all cursor-pointer shadow-sm hover:shadow-md touch-manipulation"
                        title={t("Guide me step-by-step to this button")}
                      >
                        <Compass className="w-3.5 h-3.5 stroke-[2.5]" />
                        <span>{t("Guide Me")}</span>
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
