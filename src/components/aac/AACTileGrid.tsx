import React, { useState, useRef, useEffect } from 'react';
import { Folder, Lightbulb, Heart, Edit3, Mic, Trash2, Move } from 'lucide-react';
import { AACCategory, AACItem, AACFolder } from '../../types';
import { GridStage, AACButtonSize, DwellMode } from '../../types/aac';
import { AccessibleTile } from '../common/AccessibleTile';
import { resolveAacImageUrl, getMulberrySymbolUrl } from '../../services/symbolService';
import { getWordInflections, WordInflection } from '../../utils/aacInflections';
import { getMorphedVerbItem, SmartFlowGrammarState } from '../../utils/smartFlowGrammar';
import { getGrammaticalCategoryLabel } from '../../utils/aacHelpers';
import { playChime } from '../../utils/audio';
import { t, subscribeToLanguage, getLanguage } from '../../services/translator';
import {
  TRAIN_FOLDER_STICKERS,
  SPACE_FOLDER_STICKERS,
  TURTLE_FOLDER_STICKERS,
  DINO_FOLDER_STICKERS,
  FROG_FOLDER_STICKERS,
  OCEAN_FOLDER_STICKERS,
  FAIRYTALE_FOLDER_STICKERS,
  RACING_FOLDER_STICKERS,
} from '../../data/aacThemeStickers';

export const FOLDER_TILES: Array<AACFolder> = [
  { id: 'folder-food', category: 'food', label: 'Food', stickerSrc: '/assets/stickers/aac_food.webp', symbolId: 'food', colorType: 'noun', description: 'Meals, snacks & treats' },
  { id: 'folder-drinks', category: 'drinks', label: 'Drinks', stickerSrc: '/assets/stickers/aac_drinks.webp', symbolId: 'drink', colorType: 'noun', description: 'Water, juice & milk' },
  { id: 'folder-activities', category: 'activities', label: 'Play & Fun', stickerSrc: '/assets/stickers/aac_activities.webp', symbolId: 'play_,_to', colorType: 'noun', description: 'Games, toys & hobbies' },
  { id: 'folder-places', category: 'places', label: 'Places', stickerSrc: '/assets/stickers/aac_places.webp', symbolId: 'house', colorType: 'noun', description: 'Home, school & park' },
  { id: 'folder-people', category: 'people', label: 'People', stickerSrc: '/assets/stickers/aac_people.webp', symbolId: 'good_person', colorType: 'subject', description: 'Family, friends & helpers' },
  { id: 'folder-feelings', category: 'feelings', label: 'Feelings', stickerSrc: '/assets/stickers/aac_feelings.webp', symbolId: 'happy_man', colorType: 'noun', description: 'Emotions & how I feel' },
  { id: 'folder-sensory', category: 'sensory', label: 'Sensory', stickerSrc: '/assets/stickers/aac_sensory.webp', symbolId: 'sensory_room', colorType: 'noun', description: 'Sensory needs & regulation' },
  { id: 'folder-clothes', category: 'clothes', label: 'Clothes', stickerSrc: '/assets/stickers/aac_clothes.webp', symbolId: 'clothes', colorType: 'noun', description: 'Shirts, pants & shoes' },
  { id: 'folder-school', category: 'school', label: 'School', stickerSrc: '/assets/stickers/aac_school.webp', symbolId: 'school', colorType: 'noun', description: 'Classroom & learning' },
];

export interface AACTileGridProps {
  activeCategory: AACCategory | 'all' | 'favorite_sentences';
  gridStage: GridStage;
  searchQuery: string;
  activeSceneData?: any;
  displayedItems: AACItem[];
  maskedItemIds: string[];
  isMaskingMode: boolean;
  isEditMode: boolean;
  buttonSize: AACButtonSize;
  gridColsClass: string;
  buttonSizeStyles: any;
  themeCategory?: string;
  themeId?: string;
  aacStyling?: any;
  aacButtonColorMode?: string;
  onSelectCategory: (category: AACCategory) => void;
  onTileClick: (item: AACItem) => void;
  onLongPressStart: (item: AACItem) => void;
  onLongPressEnd: () => void;
  onOpenInflections: (item: AACItem, inflections: WordInflection[]) => void;
  onToggleFavorite: (id: string) => void;
  folders?: AACFolder[];
  onEditFolder?: (folder: AACFolder) => void;
  onDeleteFolder?: (folderId: string) => void;
  onDeleteTile?: (itemId: string) => void;
  onEditItem: (item: AACItem) => void;
  getColorStyles: (colorType: AACItem['colorType']) => string;
  smartFlowPredictedLabels?: Set<string>;
  isSmartFlowHighlightEnabled?: boolean;
  isSmartFlowSpotlightEnabled?: boolean;
  grammarTargetForm?: SmartFlowGrammarState;
  isSmartFlowConjugationEnabled?: boolean;
  guidedTargetId?: string;
  guidedStepLabel?: string;
  scannedTargetId?: string | null;
  bilingualModeEnabled?: boolean;
  bilingualSecondaryLanguage?: string;
  dwellMode?: DwellMode;
  dwellDurationMs?: number;
  dwellRestPauseMs?: number;
  onQuickRecordVoice?: (item: AACItem) => void;
  onReorderItems?: (newOrder: AACItem[]) => void;
  onReorderFolders?: (newOrder: AACFolder[]) => void;
}

export const AACTileGrid: React.FC<AACTileGridProps> = ({
  activeCategory,
  gridStage,
  searchQuery,
  activeSceneData,
  displayedItems,
  maskedItemIds,
  isMaskingMode,
  isEditMode,
  buttonSize,
  gridColsClass,
  buttonSizeStyles,
  themeCategory,
  themeId,
  aacStyling,
  aacButtonColorMode,
  onSelectCategory,
  onTileClick,
  onLongPressStart,
  onLongPressEnd,
  onOpenInflections,
  onToggleFavorite,
  folders,
  onEditFolder,
  onDeleteFolder,
  onDeleteTile,
  onEditItem,
  getColorStyles,
  smartFlowPredictedLabels,
  isSmartFlowHighlightEnabled = true,
  isSmartFlowSpotlightEnabled = true,
  grammarTargetForm = 'base',
  isSmartFlowConjugationEnabled = true,
  guidedTargetId,
  guidedStepLabel,
  scannedTargetId,
  bilingualModeEnabled,
  bilingualSecondaryLanguage,
  dwellMode = 'direct',
  dwellDurationMs = 1000,
  dwellRestPauseMs = 400,
  onQuickRecordVoice,
  onReorderItems,
  onReorderFolders,
}) => {
  const [activeDwellId, setActiveDwellId] = useState<string | null>(null);
  const [dwellProgress, setDwellProgress] = useState<number>(0);
  const [dwellCooldownId, setDwellCooldownId] = useState<string | null>(null);
  const dwellTimerRef = useRef<any>(null);
  const [, setActiveLang] = useState<string>(() => getLanguage());

  // Drag-and-drop tile and folder state for Edit Mode
  const [draggedTileId, setDraggedTileId] = useState<string | null>(null);
  const [dragOverTileId, setDragOverTileId] = useState<string | null>(null);
  const [draggedFolderId, setDraggedFolderId] = useState<string | null>(null);
  const [dragOverFolderId, setDragOverFolderId] = useState<string | null>(null);

  const touchDragRef = useRef<{
    id: string;
    type: 'item' | 'folder';
    startX: number;
    startY: number;
    currentTargetId: string | null;
  } | null>(null);

  const executeTileReorder = (fromId: string, toId: string) => {
    if (fromId === toId || !onReorderItems) return;
    const fromIdx = displayedItems.findIndex((i) => i.id === fromId);
    const toIdx = displayedItems.findIndex((i) => i.id === toId);
    if (fromIdx === -1 || toIdx === -1) return;

    const reordered = [...displayedItems];
    const [moved] = reordered.splice(fromIdx, 1);
    reordered.splice(toIdx, 0, moved);
    onReorderItems(reordered);
    playChime('complete');
  };

  const executeFolderReorder = (fromId: string, toId: string) => {
    if (fromId === toId || !onReorderFolders) return;
    const currentFolders = folders || FOLDER_TILES;
    const fromIdx = currentFolders.findIndex((f) => f.id === fromId);
    const toIdx = currentFolders.findIndex((f) => f.id === toId);
    if (fromIdx === -1 || toIdx === -1) return;

    const reordered = [...currentFolders];
    const [moved] = reordered.splice(fromIdx, 1);
    reordered.splice(toIdx, 0, moved);
    onReorderFolders(reordered);
    playChime('complete');
  };

  const handleTileDragStart = (e: React.DragEvent, id: string) => {
    if (!isEditMode) return;
    e.dataTransfer.setData('text/plain', id);
    e.dataTransfer.effectAllowed = 'move';
    setDraggedTileId(id);
  };

  const handleTileDragOver = (e: React.DragEvent, id: string) => {
    if (!isEditMode) return;
    e.preventDefault();
    e.dataTransfer.dropEffect = 'move';
    if (draggedTileId && draggedTileId !== id) {
      setDragOverTileId(id);
    }
  };

  const handleTileDragLeave = () => {
    setDragOverTileId(null);
  };

  const handleTileDrop = (e: React.DragEvent, targetId: string) => {
    if (!isEditMode) return;
    e.preventDefault();
    const sourceId = e.dataTransfer.getData('text/plain') || draggedTileId;
    if (sourceId && sourceId !== targetId) {
      executeTileReorder(sourceId, targetId);
    }
    setDraggedTileId(null);
    setDragOverTileId(null);
  };

  const handleFolderDragStart = (e: React.DragEvent, id: string) => {
    if (!isEditMode) return;
    e.dataTransfer.setData('text/plain', id);
    e.dataTransfer.effectAllowed = 'move';
    setDraggedFolderId(id);
  };

  const handleFolderDragOver = (e: React.DragEvent, id: string) => {
    if (!isEditMode) return;
    e.preventDefault();
    e.dataTransfer.dropEffect = 'move';
    if (draggedFolderId && draggedFolderId !== id) {
      setDragOverFolderId(id);
    }
  };

  const handleFolderDragLeave = () => {
    setDragOverFolderId(null);
  };

  const handleFolderDrop = (e: React.DragEvent, targetId: string) => {
    if (!isEditMode) return;
    e.preventDefault();
    const sourceId = e.dataTransfer.getData('text/plain') || draggedFolderId;
    if (sourceId && sourceId !== targetId) {
      executeFolderReorder(sourceId, targetId);
    }
    setDraggedFolderId(null);
    setDragOverFolderId(null);
  };

  const handleDragEnd = () => {
    setDraggedTileId(null);
    setDragOverTileId(null);
    setDraggedFolderId(null);
    setDragOverFolderId(null);
  };

  const handleTouchStart = (e: React.TouchEvent, id: string, type: 'item' | 'folder') => {
    if (!isEditMode) return;
    const touch = e.touches[0];
    touchDragRef.current = {
      id,
      type,
      startX: touch.clientX,
      startY: touch.clientY,
      currentTargetId: null,
    };
    if (type === 'item') {
      setDraggedTileId(id);
    } else {
      setDraggedFolderId(id);
    }
  };

  const handleTouchMove = (e: React.TouchEvent) => {
    if (!isEditMode || !touchDragRef.current) return;
    const touch = e.touches[0];
    const el = document.elementFromPoint(touch.clientX, touch.clientY);
    const targetTile = el?.closest('[data-tile-id]') as HTMLElement | null;
    const targetFolder = el?.closest('[data-folder-id]') as HTMLElement | null;

    if (touchDragRef.current.type === 'item') {
      const targetId = targetTile?.dataset.tileId || null;
      if (targetId && targetId !== touchDragRef.current.id) {
        setDraggedTileId(touchDragRef.current.id);
        setDragOverTileId(targetId);
        touchDragRef.current.currentTargetId = targetId;
      }
    } else {
      const targetId = targetFolder?.dataset.folderId || null;
      if (targetId && targetId !== touchDragRef.current.id) {
        setDraggedFolderId(touchDragRef.current.id);
        setDragOverFolderId(targetId);
        touchDragRef.current.currentTargetId = targetId;
      }
    }
  };

  const handleTouchEnd = () => {
    if (!isEditMode || !touchDragRef.current) return;
    const { id, type, currentTargetId } = touchDragRef.current;
    if (currentTargetId && currentTargetId !== id) {
      if (type === 'item') {
        executeTileReorder(id, currentTargetId);
      } else {
        executeFolderReorder(id, currentTargetId);
      }
    }
    setDraggedTileId(null);
    setDragOverTileId(null);
    setDraggedFolderId(null);
    setDragOverFolderId(null);
    touchDragRef.current = null;
  };

  useEffect(() => {
    return subscribeToLanguage((newLang) => {
      setActiveLang(newLang);
    });
  }, []);

  useEffect(() => {
    return () => {
      if (dwellTimerRef.current) clearInterval(dwellTimerRef.current);
    };
  }, []);

  const handleStartDwell = (targetId: string, onComplete: () => void) => {
    if (dwellMode !== 'dwell') return;
    if (dwellCooldownId === targetId) return;
    if (isMaskingMode || isEditMode) return;

    if (dwellTimerRef.current) {
      clearInterval(dwellTimerRef.current);
      dwellTimerRef.current = null;
    }

    setActiveDwellId(targetId);
    setDwellProgress(0);
    const duration = dwellDurationMs || 1000;
    const start = performance.now();

    dwellTimerRef.current = setInterval(() => {
      const elapsed = performance.now() - start;
      const progress = Math.min(100, Math.round((elapsed / duration) * 100));
      setDwellProgress(progress);

      if (progress >= 100) {
        clearInterval(dwellTimerRef.current);
        dwellTimerRef.current = null;
        setActiveDwellId(null);
        setDwellProgress(0);

        setDwellCooldownId(targetId);
        setTimeout(() => {
          setDwellCooldownId(null);
        }, dwellRestPauseMs || 400);

        onComplete();
        playChime('tap');
      }
    }, 25);
  };

  const handleCancelDwell = (targetId?: string) => {
    if (dwellMode !== 'dwell') return;
    if (targetId && activeDwellId !== targetId) return;
    if (dwellTimerRef.current) {
      clearInterval(dwellTimerRef.current);
      dwellTimerRef.current = null;
    }
    setActiveDwellId(null);
    setDwellProgress(0);
  };
  const isCviTheme = themeId === 'theme-high-contrast-yellow' || aacButtonColorMode === 'high_contrast_yellow';
  const isNightTheme = themeId === 'theme-sensory-night' || aacButtonColorMode === 'sensory_night';
  const isTurtleTheme = themeCategory === 'turtle' || themeId === 'theme-turtle';
  const isDinoTheme = themeCategory === 'dinosaur' || themeId === 'theme-dino';
  const isFrogTheme = themeCategory === 'frog' || themeId === 'theme-frog';
  const isFairytaleTheme = themeCategory === 'fantasy' || themeId === 'theme-fantasy';
  const isRacingTheme = themeCategory === 'racing' || themeId === 'theme-racing';
  const isOceanTheme = themeCategory === 'ocean' || themeId === 'theme-ocean';
  const isTrainTheme = themeCategory === 'train' || themeId === 'theme-trains';
  const isSpaceTheme = themeCategory === 'space' || themeId === 'theme-space';
  const hasPredictionsActive = Boolean(smartFlowPredictedLabels && smartFlowPredictedLabels.size > 0);

  return (
    <main
      className={`grid ${gridColsClass} ${
        buttonSize === 'small' ? 'gap-1.5 sm:gap-2.5' : buttonSize === 'large' ? 'gap-3.5 sm:gap-5' : 'gap-2.5 sm:gap-3.5'
      } pb-10 ${
        isFrogTheme
          ? 'bg-lime-100/50 border-lime-300/70'
          : isDinoTheme
          ? 'bg-green-100/50 border-green-300/70'
          : isTurtleTheme
          ? 'bg-emerald-100/50 border-emerald-300/70'
          : isFairytaleTheme
          ? 'bg-pink-100/50 border-pink-300/70'
          : isRacingTheme
          ? 'bg-zinc-200/50 border-zinc-400/70'
          : isOceanTheme
          ? 'bg-cyan-100/50 border-cyan-300/70'
          : isTrainTheme
          ? 'bg-sky-100/50 border-sky-300/70'
          : isSpaceTheme
          ? 'bg-purple-100/50 border-purple-300/70'
          : 'bg-[#EFE9DF] border-[#E0D8CB]'
      } ${
        buttonSize === 'small' ? 'p-2 sm:p-3' : buttonSize === 'large' ? 'p-3.5 sm:p-6' : 'p-2.5 sm:p-4'
      } rounded-3xl border-2 shadow-[inset_0_2px_8px_rgba(0,0,0,0.06)] transition-all`}
      aria-label="Vocabulary grid"
    >
      {/* FOLDER TILES (Rendered for Core View or current sub-board) */}
      {((activeCategory === 'core' && gridStage >= 3) || isEditMode || (activeCategory !== 'all' && activeCategory !== 'favorites' && activeCategory !== 'favorite_sentences' && !['core', 'food', 'drinks', 'activities', 'places', 'people', 'feelings', 'sensory'].includes(activeCategory))) && !searchQuery && !activeSceneData && (folders || FOLDER_TILES)
        .filter((f) => {
          if (activeCategory === 'core') {
            // In Pro 84, show all 9 folders. In Standard (Stage 3) and Pro 60 (Stage 4), show standard 7 folders.
            if (gridStage === 3 || gridStage === 4) {
              if (f.id === 'folder-clothes' || f.id === 'folder-school') return false;
            }
            return !f.parentBoard || f.parentBoard === 'core';
          }
          return f.parentBoard === activeCategory;
        })
        .map((folder) => {
        const stickerSrc = isFairytaleTheme && FAIRYTALE_FOLDER_STICKERS[folder.id]
          ? FAIRYTALE_FOLDER_STICKERS[folder.id]
          : isRacingTheme && RACING_FOLDER_STICKERS[folder.id]
          ? RACING_FOLDER_STICKERS[folder.id]
          : isOceanTheme && OCEAN_FOLDER_STICKERS[folder.id]
          ? OCEAN_FOLDER_STICKERS[folder.id]
          : isSpaceTheme && SPACE_FOLDER_STICKERS[folder.id]
          ? SPACE_FOLDER_STICKERS[folder.id]
          : isTrainTheme && TRAIN_FOLDER_STICKERS[folder.id]
          ? TRAIN_FOLDER_STICKERS[folder.id]
          : isFrogTheme && FROG_FOLDER_STICKERS[folder.id]
          ? FROG_FOLDER_STICKERS[folder.id]
          : isDinoTheme && DINO_FOLDER_STICKERS[folder.id]
          ? DINO_FOLDER_STICKERS[folder.id]
          : isTurtleTheme && TURTLE_FOLDER_STICKERS[folder.id]
          ? TURTLE_FOLDER_STICKERS[folder.id]
          : (folder.stickerSrc || resolveAacImageUrl(folder));

        const isGuidedFolder = Boolean(guidedTargetId && (folder.id === guidedTargetId || folder.category === guidedTargetId));
        const isDimmedByGuideFolder = Boolean(guidedTargetId && !isGuidedFolder);
        const isScannedFolder = Boolean(scannedTargetId && folder.id === scannedTargetId);
        const isDimmedBySpotlightFolder = !isEditMode && !isMaskingMode && isSmartFlowHighlightEnabled && isSmartFlowSpotlightEnabled && hasPredictionsActive;

        return (
          <div
            key={folder.id}
            data-folder-id={folder.id}
            draggable={isEditMode}
            onDragStart={(e) => handleFolderDragStart(e, folder.id)}
            onDragOver={(e) => handleFolderDragOver(e, folder.id)}
            onDragLeave={handleFolderDragLeave}
            onDrop={(e) => handleFolderDrop(e, folder.id)}
            onDragEnd={handleDragEnd}
            onTouchStart={(e) => handleTouchStart(e, folder.id, 'folder')}
            onTouchMove={handleTouchMove}
            onTouchEnd={handleTouchEnd}
            className={`relative group aspect-square select-none ${
              isDimmedByGuideFolder
                ? 'opacity-25 filter grayscale-[30%] pointer-events-none'
                : isGuidedFolder || isScannedFolder
                ? 'z-30'
                : isDimmedBySpotlightFolder
                ? 'opacity-35 hover:opacity-85 saturate-[0.75] transition-all duration-300'
                : 'transition-all duration-300'
            } ${
              isEditMode ? 'cursor-grab active:cursor-grabbing touch-none ring-2 ring-indigo-400/50 rounded-2xl' : ''
            } ${
              draggedFolderId === folder.id ? 'opacity-40 scale-95 ring-2 ring-indigo-500 rounded-2xl' : ''
            } ${
              dragOverFolderId === folder.id ? 'scale-105 ring-4 ring-indigo-500 shadow-xl rounded-2xl bg-indigo-50/50 animate-pulse' : ''
            }`}
          >
            <button
              type="button"
              onPointerEnter={() => handleStartDwell(folder.id, () => {
                onSelectCategory(folder.category);
                playChime('tap');
              })}
              onPointerLeave={() => handleCancelDwell(folder.id)}
              onTouchStart={() => handleStartDwell(folder.id, () => {
                onSelectCategory(folder.category);
                playChime('tap');
              })}
              onTouchEnd={() => handleCancelDwell(folder.id)}
              onTouchCancel={() => handleCancelDwell(folder.id)}
              onPointerUp={() => {
                if (dwellMode === 'release') {
                  onSelectCategory(folder.category);
                  playChime('tap');
                }
              }}
              onClick={() => {
                if (dwellMode !== 'release') {
                  onSelectCategory(folder.category);
                  playChime('tap');
                }
              }}
              className={`w-full h-full flex flex-col items-center ${buttonSizeStyles.folderPadding} ${
                gridStage >= 4 ? 'rounded-xl border-2' : 'rounded-2xl border-2'
              } ${isEditMode ? 'pointer-events-none' : ''} shadow-[0_4px_10px_rgba(0,0,0,0.05),inset_0_1.5px_0.5px_rgba(255,255,255,0.9)] transition-all active:scale-92 cursor-pointer relative overflow-hidden touch-manipulation ${
                isScannedFolder
                  ? 'ring-4 ring-amber-500 ring-offset-2 ring-offset-white shadow-2xl scale-[1.08] z-30 animate-pulse'
                  : isGuidedFolder
                  ? 'ring-4 ring-amber-500 ring-offset-2 ring-offset-white shadow-2xl scale-[1.05] animate-pulse'
                  : ''
              } ${
                isFrogTheme
                  ? 'bg-lime-50/80 hover:bg-lime-50 border-lime-300 text-lime-950 shadow-[0_4px_10px_rgba(101,163,13,0.08)]'
                  : isDinoTheme
                  ? 'bg-green-50/80 hover:bg-green-50 border-green-300 text-green-950 shadow-[0_4px_10px_rgba(22,163,74,0.08)]'
                  : isTurtleTheme
                  ? 'bg-emerald-50/80 hover:bg-emerald-50 border-emerald-300 text-emerald-950 shadow-[0_4px_10px_rgba(5,150,105,0.08)]'
                  : isFairytaleTheme
                  ? 'bg-pink-50/80 hover:bg-pink-50 border-pink-300 text-pink-950 shadow-[0_4px_10px_rgba(219,39,119,0.08)]'
                  : isRacingTheme
                  ? 'bg-zinc-100 hover:bg-white border-zinc-300 text-zinc-950 shadow-[0_4px_10px_rgba(0,0,0,0.08)]'
                  : isOceanTheme
                  ? 'bg-cyan-50/80 hover:bg-cyan-50 border-cyan-300 text-cyan-950 shadow-[0_4px_10px_rgba(8,145,178,0.08)]'
                  : isTrainTheme
                  ? 'bg-sky-50/80 hover:bg-sky-50 border-sky-300 text-sky-950 shadow-[0_4px_10px_rgba(14,165,233,0.08)]'
                  : isSpaceTheme
                  ? 'bg-purple-50/80 hover:bg-purple-50 border-purple-300 text-purple-950 shadow-[0_4px_10px_rgba(147,51,234,0.08)]'
                  : 'bg-[#FCF9F2] hover:bg-white border-[#D8CEBA] text-[#2D241E]'
              }`}
            >
            {/* Word Finder Guided Beacon for Folder */}
            {isGuidedFolder && (
              <span className={`absolute ${gridStage >= 4 ? 'top-0.5 left-0.5 px-1 py-0.2 text-[7px]' : 'top-1 left-1 px-1.5 py-0.5 text-[8px]'} rounded-md bg-amber-600 text-white font-black uppercase tracking-wider shadow-sm z-30 pointer-events-none animate-bounce`}>
                {guidedStepLabel || 'STEP 1'}
              </span>
            )}
            {/* Edit Folder Button (Pencil - top left in edit mode) */}
            {isEditMode && onEditFolder && (
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  onEditFolder(folder);
                }}
                className="absolute top-1 left-1 z-30 p-1.5 rounded-full bg-indigo-600 text-white hover:scale-110 transition-transform cursor-pointer shadow-xs"
                title="Edit folder"
              >
                <Edit3 className="w-3 h-3" />
              </button>
            )}

            {/* Delete Folder Button (Trash - top right in edit mode) */}
            {isEditMode && onDeleteFolder && (
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  onDeleteFolder(folder.id);
                }}
                className="absolute top-1 right-1 z-30 p-1.5 rounded-full bg-rose-600 text-white hover:scale-110 active:scale-95 transition-transform cursor-pointer shadow-xs"
                title="Remove folder"
              >
                <Trash2 className="w-3 h-3" />
              </button>
            )}

            {/* Move Folder Indicator Badge (Bottom right in edit mode) */}
            {isEditMode && (
              <div
                className="absolute bottom-1 right-1 z-30 p-1 rounded-md bg-stone-100/90 hover:bg-stone-200 border border-stone-300 text-stone-600 shadow-2xs pointer-events-none flex items-center justify-center"
                title="Drag to move folder"
              >
                <Move className="w-2.5 h-2.5" />
              </div>
            )}

            {/* Folder Top-Right Corner Tab / Badge */}
            <div className={`absolute ${buttonSizeStyles.folderBadge} z-20 ${isEditMode ? 'hidden' : ''} ${
                isFrogTheme
                  ? 'bg-lime-800 text-white'
                  : isDinoTheme
                  ? 'bg-green-800 text-white'
                  : isTurtleTheme
                  ? 'bg-emerald-800 text-white'
                  : isFairytaleTheme
                  ? 'bg-pink-800 text-white'
                  : isRacingTheme
                  ? 'bg-zinc-900 text-white'
                  : isOceanTheme
                  ? 'bg-cyan-800 text-white'
                  : isTrainTheme
                  ? 'bg-sky-800 text-white'
                  : isSpaceTheme
                  ? 'bg-purple-800 text-white'
                  : 'bg-[#4A3E34] text-white'
              } font-black flex items-center shadow-2xs pointer-events-none`}>
                <Folder className={`${buttonSizeStyles.folderBadgeIcon} fill-white shrink-0`} />
                <span>{t('Folder')}</span>
              </div>

              {/* Symbol Area */}
              <div className={`relative z-10 flex-1 min-h-0 w-full flex items-center justify-center transition-transform group-hover:scale-105 ${buttonSizeStyles.folderSymbolArea}`}>
                <img
                  src={stickerSrc}
                  alt={folder.label}
                  className="w-full h-full object-contain rounded-lg pointer-events-none"
                  loading="lazy"
                  onError={(e) => {
                    (e.currentTarget as HTMLImageElement).src = getMulberrySymbolUrl('school');
                  }}
                />
              </div>

              {/* Label */}
              <span className={`relative z-10 font-black tracking-tight text-center leading-none select-none ${
                isCviTheme
                  ? 'text-[#FFD600]'
                  : isNightTheme
                  ? 'text-slate-100'
                  : isFrogTheme
                  ? 'text-lime-950'
                  : isDinoTheme
                  ? 'text-green-950'
                  : isTurtleTheme
                  ? 'text-emerald-950'
                  : isFairytaleTheme
                  ? 'text-pink-950'
                  : isRacingTheme
                  ? 'text-zinc-950'
                  : isOceanTheme
                  ? 'text-cyan-950'
                  : isTrainTheme
                  ? 'text-sky-950'
                  : isSpaceTheme
                  ? 'text-purple-950'
                  : 'text-[#2D241E]'
              } drop-shadow-xs w-full mt-1 break-words line-clamp-2 overflow-hidden px-0.5 ${buttonSizeStyles.folderFont}`}>
                {t(folder.label)}
              </span>

              {/* Bilingual Dual-Label Subtitle for Folder */}
              {bilingualModeEnabled && bilingualSecondaryLanguage && (() => {
                const secLabel = t(folder.label, bilingualSecondaryLanguage);
                if (!secLabel || secLabel.toLowerCase() === t(folder.label).toLowerCase()) return null;
                return (
                  <span className={`relative z-10 font-bold tracking-tight text-center truncate w-full ${isCviTheme ? 'text-[#FFD600]/80' : isNightTheme ? 'text-sky-300' : 'text-slate-500'} ${gridStage >= 4 ? 'text-[7px]' : 'text-[8.5px]'} mt-0.5`}>
                    {secLabel}
                  </span>
                );
              })()}

              {/* Dwell Progress Ring for Folder */}
              {activeDwellId === folder.id && (
                <div className="absolute inset-0 bg-amber-500/20 pointer-events-none z-30 flex items-center justify-center backdrop-blur-[0.5px]">
                  <svg className="w-12 h-12 -rotate-90 transform" viewBox="0 0 36 36">
                    <path
                      className="text-white/40"
                      strokeWidth="3.5"
                      stroke="currentColor"
                      fill="none"
                      d="M18 2.0845 a 15.9155 15.9155 0 0 1 0 31.831 a 15.9155 15.9155 0 0 1 0 -31.831"
                    />
                    <path
                      className="text-amber-500 transition-all duration-75"
                      strokeDasharray={`${dwellProgress}, 100`}
                      strokeWidth="3.5"
                      strokeLinecap="round"
                      stroke="currentColor"
                      fill="none"
                      d="M18 2.0845 a 15.9155 15.9155 0 0 1 0 31.831 a 15.9155 15.9155 0 0 1 0 -31.831"
                    />
                  </svg>
                </div>
              )}
            </button>
          </div>
        );
      })}

      {/* MAIN VOCABULARY TILES */}
      {displayedItems.map((rawItem) => {
        const { morphedItem, isMorphed, morphBadge } = (isSmartFlowConjugationEnabled && grammarTargetForm && grammarTargetForm !== 'base')
          ? getMorphedVerbItem(rawItem, grammarTargetForm)
          : { morphedItem: rawItem, isMorphed: false, morphBadge: null };

        const item = morphedItem;
        const isMasked = maskedItemIds.includes(item.id);
        const inflections = getWordInflections(rawItem.label, rawItem.colorType);
        const hasInflections = inflections.length > 1;
        const hasThemedArt = themeCategory && themeCategory !== 'classic' && (aacButtonColorMode || 'fitzgerald') !== 'high_contrast_white';
        const hasPredictionsActive = Boolean(smartFlowPredictedLabels && smartFlowPredictedLabels.size > 0);
        const isPredictedNextWord = !isEditMode && !isMaskingMode && isSmartFlowHighlightEnabled && Boolean(
          smartFlowPredictedLabels?.has((item.label || '').trim().toLowerCase()) ||
          smartFlowPredictedLabels?.has((rawItem.label || '').trim().toLowerCase())
        );
        const isDimmedBySpotlight = !isEditMode && !isMaskingMode && isSmartFlowHighlightEnabled && isSmartFlowSpotlightEnabled && hasPredictionsActive && !isPredictedNextWord;
        const isGuidedItem = Boolean(guidedTargetId && (item.id === guidedTargetId || item.label.toLowerCase() === guidedTargetId.toLowerCase()));
        const isDimmedByGuideItem = Boolean(guidedTargetId && !isGuidedItem);
        const isScannedItem = Boolean(scannedTargetId && item.id === scannedTargetId);

        // When masked and not in masking mode, render as a fixed blank placeholder (Debossed well)
        if (isMasked && !isMaskingMode) {
          return (
            <div
              key={item.id}
              className="relative aspect-square rounded-2xl border-2 border-dashed border-[#D8CEBA] bg-[#E5DFD4]/50 shadow-[inset_0_2px_4px_rgba(0,0,0,0.06)] select-none"
              aria-hidden="true"
            />
          );
        }

        return (
          <div
            key={item.id}
            data-tile-id={item.id}
            draggable={isEditMode}
            onDragStart={(e) => handleTileDragStart(e, item.id)}
            onDragOver={(e) => handleTileDragOver(e, item.id)}
            onDragLeave={handleTileDragLeave}
            onDrop={(e) => handleTileDrop(e, item.id)}
            onDragEnd={handleDragEnd}
            className={`relative group aspect-square select-none ${
              isMasked
                ? 'opacity-40 grayscale ring-2 ring-[#99C2A2] rounded-2xl'
                : isDimmedByGuideItem
                ? 'opacity-20 filter grayscale-[40%] pointer-events-none transition-all duration-300'
                : isDimmedBySpotlight
                ? 'opacity-35 hover:opacity-85 saturate-[0.75] transition-all duration-300'
                : isScannedItem || isGuidedItem
                ? 'z-30'
                : isPredictedNextWord
                ? 'z-20'
                : 'transition-all duration-300'
            } ${
              isEditMode ? 'cursor-grab active:cursor-grabbing touch-none ring-2 ring-indigo-400/50 rounded-2xl' : ''
            } ${
              draggedTileId === item.id ? 'opacity-40 scale-95 ring-2 ring-indigo-500 rounded-2xl' : ''
            } ${
              dragOverTileId === item.id ? 'scale-105 ring-4 ring-indigo-500 shadow-xl rounded-2xl bg-indigo-50/50 animate-pulse' : ''
            }`}
            onMouseDown={() => {
              if (!isEditMode) onLongPressStart(rawItem);
            }}
            onMouseUp={() => {
              if (!isEditMode) onLongPressEnd();
            }}
            onMouseLeave={() => {
              if (!isEditMode) onLongPressEnd();
            }}
            onTouchStart={(e) => {
              if (isEditMode) {
                handleTouchStart(e, item.id, 'item');
              } else {
                onLongPressStart(rawItem);
              }
            }}
            onTouchMove={(e) => {
              if (isEditMode) {
                handleTouchMove(e);
              } else {
                onLongPressEnd();
              }
            }}
            onTouchEnd={() => {
              if (isEditMode) {
                handleTouchEnd();
              } else {
                onLongPressEnd();
              }
            }}
            onTouchCancel={() => {
              if (isEditMode) {
                handleTouchEnd();
              } else {
                onLongPressEnd();
              }
            }}
          >
            <AccessibleTile
              variant="aac"
              minTouchTarget={gridStage >= 4 ? 'compact' : 'standard'}
              label={t(item.label)}
              speechText={item.speechText ? t(item.speechText) : undefined}
              category={getGrammaticalCategoryLabel(item.colorType)}
              onPointerEnter={() => handleStartDwell(item.id, () => onTileClick(item))}
              onPointerLeave={() => handleCancelDwell(item.id)}
              onTouchStart={() => handleStartDwell(item.id, () => onTileClick(item))}
              onTouchEnd={() => handleCancelDwell(item.id)}
              onTouchCancel={() => handleCancelDwell(item.id)}
              onPointerUp={() => {
                if (dwellMode === 'release') {
                  onTileClick(item);
                }
              }}
              onClick={() => {
                if (dwellMode !== 'release') {
                  onTileClick(item);
                }
              }}
              className={`w-full h-full flex flex-col items-center ${buttonSizeStyles.tilePadding} ${
                gridStage >= 4
                  ? 'rounded-xl border-2'
                  : `${aacStyling?.tileBorderRadius || 'rounded-2xl'} ${aacStyling?.tileBorderWidth || 'border-2'}`
              } ${
                isScannedItem
                  ? 'ring-4 ring-amber-500 ring-offset-2 ring-offset-white shadow-2xl scale-[1.08] font-black z-30 animate-pulse'
                  : isGuidedItem
                  ? 'ring-4 ring-emerald-500 ring-offset-2 ring-offset-white shadow-2xl scale-[1.06] font-black animate-pulse'
                  : isPredictedNextWord
                  ? isSmartFlowSpotlightEnabled
                    ? 'ring-4 ring-amber-400 ring-offset-2 ring-offset-white shadow-[0_0_18px_rgba(251,191,36,0.6)] scale-[1.05] font-black z-20'
                    : 'ring-3 ring-indigo-600 ring-offset-2 ring-offset-white shadow-xl scale-[1.04] font-black z-20'
                  : 'shadow-[0_4px_10px_rgba(0,0,0,0.04),inset_0_1.5px_0.5px_rgba(255,255,255,0.9)]'
              } transition-all active:scale-92 cursor-pointer relative overflow-hidden ${
                isEditMode ? 'pointer-events-none' : ''
              } ${
                hasThemedArt ? 'border-opacity-60' : ''
              } ${getColorStyles(item.colorType)}`}
            >
              {/* Switch Scanning Focus Beacon Badge */}
              {isScannedItem && (
                <span
                  className={`absolute ${gridStage >= 4 ? 'top-0.5 right-0.5 px-1 py-0.2 text-[7px]' : 'top-1 right-1 px-1.5 py-0.5 text-[8px]'} rounded-md bg-amber-500 text-white font-black uppercase tracking-wider shadow-sm z-30 pointer-events-none animate-bounce`}
                  title="Switch Scan Focus"
                >
                  SCAN
                </span>
              )}
              {/* Word Finder Guided Target Beacon */}
              {isGuidedItem && (
                <span
                  className={`absolute ${gridStage >= 4 ? 'top-0.5 left-0.5 px-1 py-0.2 text-[7px]' : 'top-1 left-1 px-1.5 py-0.5 text-[8px]'} rounded-md bg-emerald-600 text-white font-black uppercase tracking-wider shadow-sm z-30 pointer-events-none animate-bounce`}
                  title="Word Finder Target"
                >
                  {guidedStepLabel || 'HERE!'}
                </span>
              )}
              {/* Dynamic Conjugation Morph Badge (Subject-Verb Agreement) */}
              {isMorphed && morphBadge && (
                <span
                  className={`absolute ${gridStage >= 4 ? 'top-0.5' : 'top-1'} ${item.isFavorite ? (gridStage >= 4 ? 'right-5 sm:right-6' : 'right-7') : (gridStage >= 4 ? 'right-0.5' : 'right-1')} ${gridStage >= 4 ? 'px-1 py-0.2 text-[7px]' : 'px-1.5 py-0.5 text-[8px]'} rounded-md bg-purple-600 text-white font-black uppercase tracking-wider shadow-sm z-30 pointer-events-none animate-in fade-in`}
                  title={`Grammatically agreed to "${item.label}"`}
                >
                  {morphBadge}
                </span>
              )}
              {/* SmartFlow Prediction Next-Word Beacon Badge */}
              {isPredictedNextWord && !isGuidedItem && (
                <span
                  className={`absolute ${gridStage >= 4 ? 'top-0.5 left-0.5 px-1 py-0.2 text-[7px]' : 'top-1 left-1 px-1.5 py-0.5 text-[8px]'} rounded-md ${
                    isSmartFlowSpotlightEnabled
                      ? 'bg-amber-500 text-amber-950 font-black shadow-amber-300/60 ring-1 ring-amber-300 animate-bounce'
                      : 'bg-indigo-600 text-white shadow-sm animate-pulse'
                  } uppercase tracking-wider shadow-sm z-30 pointer-events-none`}
                  title="SmartFlow Next Word"
                >
                  {t('NEXT')}
                </span>
              )}
              {/* Mulberry Symbol Area */}
              <div className={`relative z-10 flex-1 min-h-0 w-full flex items-center justify-center transition-transform group-hover:scale-105 ${buttonSizeStyles.symbolArea}`}>
                <img
                  src={resolveAacImageUrl(item)}
                  alt=""
                  aria-hidden="true"
                  className="w-full h-full object-contain rounded-lg pointer-events-none"
                  loading="lazy"
                  onError={(e) => {
                    const target = e.currentTarget as HTMLElement;
                    target.style.display = 'none';
                    if (target.nextElementSibling) {
                      (target.nextElementSibling as HTMLElement).style.display = 'flex';
                    }
                  }}
                />
              </div>

              {/* Label */}
              <span
                className={`relative z-10 font-black tracking-tight text-center leading-none select-none ${
                  isCviTheme
                    ? 'text-[#FFD600]'
                    : isNightTheme
                    ? 'text-slate-100'
                    : 'text-[#2D241E]'
                } drop-shadow-xs w-full mt-1 break-words line-clamp-2 overflow-hidden px-0.5 ${buttonSizeStyles.labelFont}`}
              >
                {t(item.label)}
              </span>

              {/* Bilingual Dual-Label Subtitle for Item */}
              {bilingualModeEnabled && bilingualSecondaryLanguage && (() => {
                const secLabel = t(item.label, bilingualSecondaryLanguage);
                if (!secLabel || secLabel.toLowerCase() === t(item.label).toLowerCase()) return null;
                return (
                  <span className={`relative z-10 font-bold tracking-tight text-center truncate w-full ${isCviTheme ? 'text-[#FFD600]/80' : isNightTheme ? 'text-sky-300' : 'text-slate-500'} ${gridStage >= 4 ? 'text-[7px]' : 'text-[8.5px]'} mt-0.5`}>
                    {secLabel}
                  </span>
                );
              })()}

              {/* Fitzgerald Key Category Tag (Differentiate Without Color Alone) */}
              <span
                aria-hidden="true"
                className={`relative z-10 ${buttonSizeStyles.categoryTag} font-black uppercase tracking-wider rounded-md bg-black/10 text-slate-800 pointer-events-none mt-0.5 flex items-center gap-1`}
              >
                <span>{getGrammaticalCategoryLabel(item.colorType)}</span>
                {isMorphed && morphBadge && (
                  <span className="px-1 py-0.2 rounded bg-purple-600 text-white text-[7.5px] font-black">
                    {morphBadge}
                  </span>
                )}
              </span>

              {/* Dwell Progress Ring for Word Tile */}
              {activeDwellId === item.id && (
                <div className="absolute inset-0 bg-amber-500/20 pointer-events-none z-30 flex items-center justify-center backdrop-blur-[0.5px]">
                  <svg className="w-12 h-12 -rotate-90 transform" viewBox="0 0 36 36">
                    <path
                      className="text-white/40"
                      strokeWidth="3.5"
                      stroke="currentColor"
                      fill="none"
                      d="M18 2.0845 a 15.9155 15.9155 0 0 1 0 31.831 a 15.9155 15.9155 0 0 1 0 -31.831"
                    />
                    <path
                      className="text-amber-500 transition-all duration-75"
                      strokeDasharray={`${dwellProgress}, 100`}
                      strokeWidth="3.5"
                      strokeLinecap="round"
                      stroke="currentColor"
                      fill="none"
                      d="M18 2.0845 a 15.9155 15.9155 0 0 1 0 31.831 a 15.9155 15.9155 0 0 1 0 -31.831"
                    />
                  </svg>
                </div>
              )}
            </AccessibleTile>

            {/* Grammar Inflections Trigger Button (Proloquo2Go grammar popup indicator) */}
            {hasInflections && !isMaskingMode && !isEditMode && (
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  onOpenInflections(rawItem, inflections);
                  playChime('tap');
                }}
                className={`absolute ${isPredictedNextWord && !isGuidedItem ? (gridStage >= 4 ? 'top-4 sm:top-5' : 'top-6') : (gridStage >= 4 ? 'top-0.5' : 'top-1')} ${gridStage >= 4 ? 'left-0.5 p-0.5 text-[7px]' : 'left-1 p-1 text-[9px]'} z-20 rounded-md bg-white/90 hover:bg-amber-100 text-amber-900 border border-amber-300 shadow-2xs font-black flex items-center gap-0.5 cursor-pointer opacity-70 group-hover:opacity-100 transition-opacity`}
                title="Grammar forms (+ed, -ing, plurals)"
              >
                <Lightbulb className={`${gridStage >= 4 ? 'w-2 h-2' : 'w-2.5 h-2.5'} text-amber-600`} />
              </button>
            )}

            {/* Heart (Favorite) Toggle Button (when NOT in edit mode) */}
            {!isMaskingMode && !isEditMode && (
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  onToggleFavorite(item.id);
                }}
                className={`absolute ${gridStage >= 4 ? 'top-0.5 right-0.5 p-1' : 'top-1 right-1 p-1.5'} z-20 rounded-full backdrop-blur-md transition-all cursor-pointer shadow-xs ${
                  item.isFavorite
                    ? 'bg-rose-500 text-white scale-100 hover:scale-110'
                    : 'opacity-0 group-hover:opacity-100 bg-white/80 text-slate-400 hover:text-rose-500'
                }`}
                title={item.isFavorite ? 'Remove from Favorites' : 'Add to Favorites'}
              >
                <Heart className={`${gridStage >= 4 ? 'w-2.5 h-2.5' : 'w-3 h-3'} ${item.isFavorite ? 'fill-white text-white' : ''}`} />
              </button>
            )}

            {/* Edit Word Button (Pencil - top left) */}
            {isEditMode && (
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  onEditItem(item);
                }}
                className="absolute top-1 left-1 z-30 p-1.5 rounded-full bg-indigo-600 text-white hover:scale-110 active:scale-95 transition-transform cursor-pointer shadow-xs"
                title="Edit word details"
              >
                <Edit3 className="w-3 h-3" />
              </button>
            )}

            {/* Quick Record Voice Button (Mic - bottom left, eliminating collision with top-left Edit button!) */}
            {isEditMode && onQuickRecordVoice && (
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  onQuickRecordVoice(item);
                }}
                className="absolute bottom-1 left-1 z-30 p-1.5 rounded-full bg-purple-600 text-white hover:scale-110 active:scale-95 transition-transform cursor-pointer shadow-xs"
                title="Record authentic voice for this word"
              >
                <Mic className="w-3 h-3" />
              </button>
            )}

            {/* Delete Word Button (Trash - top right) */}
            {isEditMode && onDeleteTile && (
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  onDeleteTile(item.id);
                }}
                className="absolute top-1 right-1 z-30 p-1.5 rounded-full bg-rose-600 text-white hover:scale-110 active:scale-95 transition-transform cursor-pointer shadow-xs"
                title="Remove word from board"
              >
                <Trash2 className="w-3 h-3" />
              </button>
            )}

            {/* Move Tile Indicator Badge (Bottom right in edit mode) */}
            {isEditMode && (
              <div
                className="absolute bottom-1 right-1 z-30 p-1 rounded-md bg-stone-100/90 hover:bg-stone-200 border border-stone-300 text-stone-600 shadow-2xs pointer-events-none flex items-center justify-center"
                title="Drag to move tile"
              >
                <Move className="w-2.5 h-2.5" />
              </div>
            )}

            {/* Recorded Voice Badge (When not in edit mode) */}
            {item.audioDataUrl && !isEditMode && (
              <div
                className={`absolute ${gridStage >= 4 ? 'bottom-0.5 right-0.5 px-1 py-0.2 text-[7px]' : 'bottom-1 right-1 px-1.5 py-0.5 text-[8px]'} z-20 rounded-full bg-purple-600/90 text-white font-black flex items-center gap-0.5 shadow-2xs pointer-events-none`}
                title={`Recorded voice: ${item.audioRecordedBy || 'Voice'}`}
              >
                <Mic className="w-2 h-2" />
                <span className="hidden sm:inline">{item.audioRecordedBy || 'Voice'}</span>
              </div>
            )}
          </div>
        );
      })}
    </main>
  );
};
