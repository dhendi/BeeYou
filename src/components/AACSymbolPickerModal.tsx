import React, { useState, useEffect } from 'react';
import { createPortal } from 'react-dom';
import { 
  Search, 
  Star, 
  X, 
  Check, 
  Upload, 
  BookOpen, 
  Layers, 
  Volume2, 
  Info,
  CheckCircle2,
  RefreshCw,
  Palette,
  ExternalLink,
  Package,
  FolderPlus,
  Folder
} from 'lucide-react';
import { 
  AacSymbolItem, 
  searchMulberrySymbols, 
  CURATED_AAC_SYMBOLS, 
  INDUSTRY_AAC_PACKS, 
  IndustryAacPack,
  MULBERRY_ATTRIBUTION,
  getMulberrySymbolUrl
} from '../services/symbolService';
import { AACCategory, AACItem, AACFolder } from '../types';
import { playChime, speakText } from '../utils/audio';
import { prewarmPhrases } from '../utils/audio/speech';
import { useApp } from '../context/AppContext';
import { t } from '../services/translator';
import { ParentalGateModal } from './common/ParentalGateModal';
import { useModalFocus } from '../hooks/useModalFocus';

interface AACSymbolPickerModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSelectSymbol: (symbol: {
    photoUrl: string;
    label: string;
    speechText?: string;
    emoji?: string;
    symbolId?: string | number;
    symbolSource?: 'mulberry' | 'custom' | 'pack';
    arasaacId?: number;
    category?: AACCategory;
    colorType?: 'subject' | 'verb' | 'noun' | 'adjective' | 'social' | 'emergency';
  }) => void;
  initialQuery?: string;
  initialSearch?: string;
  initialColorType?: 'subject' | 'verb' | 'noun' | 'adjective' | 'social' | 'emergency';
  activeCategory?: AACCategory;
  existingItems?: AACItem[];
  availableFolders?: AACFolder[];
  onImportPack?: (pack: IndustryAacPack) => void;
  onUpgradeAll?: () => void;
}

export const AACSymbolPickerModal: React.FC<AACSymbolPickerModalProps> = ({
  isOpen,
  onClose,
  onSelectSymbol,
  initialQuery = '',
  initialColorType = 'noun',
  activeCategory = 'core',
  existingItems = [],
  availableFolders,
  onImportPack,
  onUpgradeAll,
}) => {
  const { settings, isPremium, aacFolders, addAacFolder } = useApp();

  const effectiveFolders = React.useMemo(() => {
    const fromProps = availableFolders || [];
    const fromContext = aacFolders || [];
    const combined = [...fromProps];
    for (const f of fromContext) {
      if (!combined.some((c) => (c.id && c.id === f.id) || c.category === f.category)) {
        combined.push(f);
      }
    }
    return combined;
  }, [availableFolders, aacFolders]);

  const customFolders = React.useMemo(() => {
    const standardSet = new Set(['core', 'food', 'drinks', 'activities', 'places', 'people', 'feelings', 'sensory', 'actions']);
    return effectiveFolders.filter((f) => f.isCustom || !standardSet.has(f.category));
  }, [effectiveFolders]);
  const [activeTab, setActiveTab] = useState<'search' | 'packs' | 'upload' | 'guide'>('search');
  const [searchQuery, setSearchQuery] = useState(initialQuery);
  const [searchResults, setSearchResults] = useState<AacSymbolItem[]>(CURATED_AAC_SYMBOLS);
  const [isSearching, setIsSearching] = useState(false);
  const [selectedSymbol, setSelectedSymbol] = useState<AacSymbolItem | null>(null);
  const [upgradedAll, setUpgradedAll] = useState(false);
  const [parentalGateTarget, setParentalGateTarget] = useState<{ url: string; title: string } | null>(null);
  
  // Quick 1-Tap Add Mode
  const [quickAddMode] = useState<boolean>(true);
  const [addedIds, setAddedIds] = useState<Set<string>>(new Set());
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  // Custom button builder state within modal
  const [customLabel, setCustomLabel] = useState(initialQuery || '');
  const [customSpeech, setCustomSpeech] = useState(initialQuery || '');
  const [customColor, setCustomColor] = useState<'subject' | 'verb' | 'noun' | 'adjective' | 'social' | 'emergency'>(initialColorType);
  const [customCategory, setCustomCategory] = useState<AACCategory>(activeCategory || 'core');
  const [importedPackId, setImportedPackId] = useState<string | null>(null);

  const [showInlineNewFolder, setShowInlineNewFolder] = useState(false);
  const [inlineFolderName, setInlineFolderName] = useState('');

  // Keep target folder synced when opening or changing activeCategory
  useEffect(() => {
    if (activeCategory) {
      setCustomCategory(activeCategory);
    }
  }, [activeCategory, isOpen]);

  // Check if symbol or label already exists in the selected target folder
  const isSymbolAlreadyAdded = (sym: AacSymbolItem): boolean => {
    const clean = (sym.label || '').toLowerCase().trim();
    const targetCat = customCategory || activeCategory || 'core';
    if (addedIds.has(`${targetCat}:${sym.id}`) || addedIds.has(String(sym.id))) return true;
    if (existingItems) {
      for (const it of existingItems) {
        if ((it.category || 'core') === targetCat) {
          if (it.label && it.label.toLowerCase().trim() === clean) return true;
          if (it.symbolId && String(it.symbolId) === String(sym.id)) return true;
          if (it.arasaacId && String(it.arasaacId) === String(sym.id)) return true;
        }
      }
    }
    return false;
  };

  const handleCreateQuickFolder = (name: string) => {
    const clean = name.trim();
    if (!clean) return;
    const catId = `folder-${clean.toLowerCase().replace(/[^a-z0-9]/g, '-')}-${Date.now().toString(36)}`;
    const created = addAacFolder({
      label: clean,
      category: catId,
      colorType: 'noun',
      isCustom: true,
      description: `Folder: ${clean}`,
    });
    setCustomCategory(created.category);
    setShowInlineNewFolder(false);
    setInlineFolderName('');
    playChime('star');
    setToastMessage(`Created "${clean}"! Tap any picture below to add words to it.`);
    setTimeout(() => setToastMessage(null), 3500);
  };

  const [selectedCategoryFilter, setSelectedCategoryFilter] = useState<string>('all');

  // Quick search keywords
  const QUICK_KEYWORDS = [
    'want', 'help', 'stop', 'more', 'water', 'eat', 'drink', 'toilet', 'happy', 'tired', 'break', 'touch_screen', 'hug', 'play'
  ];

  const CATEGORY_FILTERS = [
    { id: 'all', label: 'All' },
    { id: 'core', label: 'Core / Daily' },
    { id: 'food', label: 'Food & Drinks' },
    { id: 'actions', label: 'Actions' },
    { id: 'feelings', label: 'Feelings & Sensory' },
    { id: 'social', label: 'Social & Fun' },
    { id: 'places', label: 'Places' },
  ];

  // Live search
  useEffect(() => {
    const timer = setTimeout(() => {
      handleSearch(searchQuery);
    }, 200);
    return () => clearTimeout(timer);
  }, [searchQuery]);

  useEffect(() => {
    if (initialQuery) {
      setSearchQuery(initialQuery);
      setCustomLabel(initialQuery);
      setCustomSpeech(initialQuery);
    }
  }, [initialQuery, isOpen]);

  const handleSearch = async (queryToSearch: string) => {
    const q = queryToSearch.trim();
    if (!q) {
      setSearchResults(CURATED_AAC_SYMBOLS);
      return;
    }
    setIsSearching(true);
    try {
      const results = await searchMulberrySymbols(q);
      setSearchResults(results.length > 0 ? results : CURATED_AAC_SYMBOLS);
    } catch (e) {
      console.warn('Search error', e);
      setSearchResults(CURATED_AAC_SYMBOLS);
    } finally {
      setIsSearching(false);
    }
  };

  const displayedResults = searchResults.filter((sym) => {
    if (selectedCategoryFilter === 'all') return true;
    if (selectedCategoryFilter === 'core') return sym.category === 'core' || sym.category === 'personal';
    if (selectedCategoryFilter === 'food') return sym.category === 'food' || sym.category === 'drinks';
    if (selectedCategoryFilter === 'actions') return sym.category === 'actions';
    if (selectedCategoryFilter === 'feelings') return sym.category === 'feelings' || sym.category === 'sensory';
    if (selectedCategoryFilter === 'social') return sym.category === 'social' || sym.category === 'activities';
    if (selectedCategoryFilter === 'places') return sym.category === 'places';
    return true;
  });

  const handleSelect = (symbol: AacSymbolItem) => {
    setSelectedSymbol(symbol);
    setCustomLabel(symbol.label);
    setCustomSpeech(symbol.label);
    if (symbol.colorType) setCustomColor(symbol.colorType);
    if (symbol.category) setCustomCategory(symbol.category);
    playChime('tap');
  };

  const handleQuickAdd = (symbol: AacSymbolItem, e?: React.MouseEvent) => {
    e?.stopPropagation();

    const targetCat = customCategory || activeCategory || symbol.category || 'core';
    const targetColor = symbol.colorType || customColor || 'noun';
    const folderObj = effectiveFolders?.find((f) => f.category === targetCat);
    const folderName = folderObj?.label || (targetCat === 'core' ? 'Core Board' : targetCat);

    if (isSymbolAlreadyAdded(symbol)) {
      setToastMessage(`"${t(symbol.label)}" is already in ${folderName}!`);
      playChime('tap');
      setTimeout(() => setToastMessage(null), 3000);
      return;
    }

    onSelectSymbol({
      photoUrl: symbol.imageUrl,
      label: symbol.label,
      speechText: symbol.label,
      emoji: '',
      symbolId: symbol.id,
      symbolSource: 'mulberry',
      category: targetCat,
      colorType: targetColor,
    });

    setAddedIds((prev) => {
      const next = new Set(prev);
      next.add(String(symbol.id));
      next.add(`${targetCat}:${symbol.id}`);
      return next;
    });

    setToastMessage(`Added "${t(symbol.label)}" to ${folderName}!`);
    if (symbol.label) {
      prewarmPhrases([symbol.label], settings?.voicePersona || 'system', settings?.language || 'en');
    }
    playChime('star');

    // Auto clear toast after 3 seconds
    setTimeout(() => {
      setToastMessage(null);
    }, 3000);
  };

  const handleConfirmSelection = () => {
    if (!selectedSymbol) return;

    const targetCat = customCategory || activeCategory || 'core';
    const folderObj = effectiveFolders?.find((f) => f.category === targetCat);
    const folderName = folderObj?.label || (targetCat === 'core' ? 'Core Board' : targetCat);

    const labelToUse = customLabel.trim() || selectedSymbol.label;
    const clean = labelToUse.toLowerCase().trim();

    const isAlreadyInTarget = existingItems?.some(
      (it) => (it.category || 'core') === targetCat && it.label?.toLowerCase().trim() === clean
    ) || addedIds.has(`${targetCat}:${selectedSymbol.id}`);

    if (isAlreadyInTarget) {
      setToastMessage(`"${labelToUse}" is already in ${folderName}!`);
      playChime('tap');
      setTimeout(() => setToastMessage(null), 3000);
      return;
    }

    playChime('star');

    onSelectSymbol({
      photoUrl: selectedSymbol.imageUrl,
      label: labelToUse,
      speechText: customSpeech.trim() || labelToUse,
      emoji: '',
      symbolId: selectedSymbol.id,
      symbolSource: selectedSymbol.source,
      category: targetCat,
      colorType: customColor,
    });
    setAddedIds((prev) => {
      const next = new Set(prev);
      next.add(String(selectedSymbol.id));
      next.add(`${targetCat}:${selectedSymbol.id}`);
      return next;
    });
    setToastMessage(`Added "${labelToUse}" to ${folderName}!`);
    const phrase = (customSpeech.trim() || labelToUse).trim();
    if (phrase) {
      prewarmPhrases([phrase], settings?.voicePersona || 'system', settings?.language || 'en');
    }
  };

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    // Convert to base64 Data URL for 100% offline persistence
    const reader = new FileReader();
    reader.onload = (event) => {
      const dataUrl = event.target?.result as string;
      const customSymbol: AacSymbolItem = {
        id: `upload-${Date.now()}`,
        label: file.name.split('.')[0] || 'My Photo',
        imageUrl: dataUrl,
        category: customCategory,
        colorType: customColor,
        source: 'custom',
      };
      setSelectedSymbol(customSymbol);
      setCustomLabel(file.name.split('.')[0] || 'My Photo');
      setCustomSpeech(file.name.split('.')[0] || 'My Photo');
      playChime('star');
    };
    reader.readAsDataURL(file);
  };

  const getColorStyles = (color: typeof customColor) => {
    switch (color) {
      case 'subject': return 'bg-[#FEF08A] border-2 border-[#EAB308] text-yellow-950 ring-yellow-400';
      case 'verb': return 'bg-[#BBF7D0] border-2 border-[#22C55E] text-emerald-950 ring-emerald-400';
      case 'noun': return 'bg-[#FED7AA] border-2 border-[#F97316] text-orange-950 ring-orange-400';
      case 'adjective': return 'bg-[#BAE6FD] border-2 border-[#0284C7] text-sky-950 ring-sky-400';
      case 'social': return 'bg-[#FBCFE8] border-2 border-[#DB2777] text-pink-950 ring-pink-400';
      case 'emergency': return 'bg-rose-100 border-2 border-rose-500 text-rose-950 ring-rose-400';
      default: return 'bg-slate-100 border-2 border-slate-300 text-slate-800';
    }
  };

  const modalRef = React.useRef<HTMLDivElement>(null);
  useModalFocus({
    isOpen,
    onClose,
    containerRef: modalRef,
    priority: 30,
    modalId: 'aac-symbol-picker',
  });

  if (!isOpen) return null;

  return createPortal(
    <div
      ref={modalRef}
      role="dialog"
      aria-modal="true"
      aria-label="Online AAC Symbol & Button Tools"
      className="fixed inset-0 z-[9999] bg-slate-900/75 backdrop-blur-xs flex items-center justify-center p-2 sm:p-4 overflow-y-auto animate-in fade-in"
    >
      <div className="bg-white border-2 border-indigo-200 w-full max-w-4xl rounded-2xl sm:rounded-3xl shadow-2xl overflow-hidden flex flex-col max-h-[92vh] sm:max-h-[88vh] my-auto">
        {/* Header */}
        <div className="bg-gradient-to-r from-indigo-700 via-indigo-600 to-purple-700 p-3 sm:p-5 [@media(max-height:500px)]:p-2 text-white flex items-center justify-between shrink-0">
          <div className="flex items-center gap-2.5 sm:gap-3">
            <div className="w-8 h-8 sm:w-10 sm:h-10 rounded-xl sm:rounded-2xl bg-white/20 flex items-center justify-center shrink-0">
              <BookOpen className="w-4 h-4 sm:w-5 sm:h-5 text-white" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <span className="text-[9px] sm:text-[10px] font-black uppercase tracking-wider bg-white/20 text-white px-2 py-0.5 rounded-full">
                  AAC Symbol Studio
                </span>
                <span className="text-[11px] sm:text-xs text-indigo-200 font-medium hidden sm:inline">
                  Mulberry Symbols (CC BY-SA)
                </span>
              </div>
              <h2 className="text-base sm:text-xl font-black mt-0.5">
                AAC Button & Symbol Studio
              </h2>
            </div>
          </div>

          <div className="flex items-center gap-2">
            {onUpgradeAll && (
              <button
                type="button"
                onClick={() => {
                  onUpgradeAll();
                  setUpgradedAll(true);
                  playChime('complete');
                }}
                className="px-3 py-1.5 rounded-xl bg-amber-400 hover:bg-amber-300 text-amber-950 font-black text-xs flex items-center gap-1.5 transition-all cursor-pointer shadow-xs active:scale-95"
                title="Apply official Mulberry Symbols to all AAC buttons in BeeYou"
              >
                <Star className="w-3.5 h-3.5" />
                <span>{upgradedAll ? 'Symbols Upgraded' : 'Upgrade All to Mulberry'}</span>
              </button>
            )}

            <button
              onClick={() => {
                onClose();
                playChime('tap');
              }}
              className="p-2 rounded-xl bg-white/10 hover:bg-white/20 text-white transition-all cursor-pointer"
              aria-label="Close modal"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Tab Navigation */}
        <div className="flex border-b border-slate-200 bg-slate-50 px-4 pt-2 gap-2 overflow-x-auto shrink-0">
          <button
            onClick={() => {
              setActiveTab('search');
              playChime('tap');
            }}
            className={`px-4 py-2.5 font-bold text-xs sm:text-sm rounded-t-2xl border-t-2 border-x-2 transition-all cursor-pointer flex items-center gap-2 whitespace-nowrap ${
              activeTab === 'search'
                ? 'bg-white border-slate-200 border-b-white text-indigo-700 font-black shadow-2xs -mb-px'
                : 'border-transparent text-slate-600 hover:text-slate-900'
            }`}
          >
            <Search className="w-4 h-4 text-indigo-500" />
            <span>{t('Search 3,400+ Mulberry Symbols')}</span>
          </button>

          <button
            onClick={() => {
              setActiveTab('packs');
              playChime('tap');
            }}
            className={`px-4 py-2.5 font-bold text-xs sm:text-sm rounded-t-2xl border-t-2 border-x-2 transition-all cursor-pointer flex items-center gap-2 whitespace-nowrap ${
              activeTab === 'packs'
                ? 'bg-white border-slate-200 border-b-white text-indigo-700 font-black shadow-2xs -mb-px'
                : 'border-transparent text-slate-600 hover:text-slate-900'
            }`}
          >
            <Layers className="w-4 h-4 text-purple-500" />
            <span>{t('Curated Button Packs')}</span>
          </button>

          <button
            onClick={() => {
              setActiveTab('upload');
              playChime('tap');
            }}
            className={`px-4 py-2.5 font-bold text-xs sm:text-sm rounded-t-2xl border-t-2 border-x-2 transition-all cursor-pointer flex items-center gap-2 whitespace-nowrap ${
              activeTab === 'upload'
                ? 'bg-white border-slate-200 border-b-white text-indigo-700 font-black shadow-2xs -mb-px'
                : 'border-transparent text-slate-600 hover:text-slate-900'
            }`}
          >
            <Upload className="w-4 h-4 text-emerald-500" />
            <span>{t('Upload Real Photos (Camera / File)')}</span>
          </button>

          <button
            onClick={() => {
              setActiveTab('guide');
              playChime('tap');
            }}
            className={`px-4 py-2.5 font-bold text-xs sm:text-sm rounded-t-2xl border-t-2 border-x-2 transition-all cursor-pointer flex items-center gap-2 whitespace-nowrap ${
              activeTab === 'guide'
                ? 'bg-white border-slate-200 border-b-white text-indigo-700 font-black shadow-2xs -mb-px'
                : 'border-transparent text-slate-600 hover:text-slate-900'
            }`}
          >
            <BookOpen className="w-4 h-4 text-amber-500" />
            <span>{t('Symbol Guide & Attribution')}</span>
          </button>
        </div>

        {/* Modal Body */}
        <div className="flex-1 overflow-y-auto p-4 sm:p-6 space-y-5">
          {/* TAB 1: MULBERRY SEARCH */}
          {activeTab === 'search' && (
            <div className="space-y-4">
              {/* Search Bar with Live Clear */}
              <div className="flex gap-2">
                <div className="relative flex-1">
                  <Search className="w-4 h-4 absolute left-3.5 top-3.5 text-slate-400" />
                  <input
                    type="text"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    onKeyDown={(e) => e.key === 'Enter' && handleSearch(searchQuery)}
                    placeholder="Search 3,400+ Mulberry symbols (e.g. water, pizza, help, sleep, happy)..."
                    className="w-full pl-10 pr-10 py-2.5 rounded-2xl bg-slate-50 border-2 border-slate-200 focus:border-indigo-500 focus:bg-white text-xs sm:text-sm font-medium outline-none transition-all"
                  />
                  {searchQuery && (
                    <button
                      type="button"
                      onClick={() => {
                        setSearchQuery('');
                        handleSearch('');
                      }}
                      className="absolute right-3 top-3 text-slate-400 hover:text-slate-600 p-0.5 rounded-full hover:bg-slate-200 transition-all cursor-pointer"
                      title="Clear search"
                    >
                      <X className="w-4 h-4" />
                    </button>
                  )}
                </div>
                <button
                  type="button"
                  onClick={() => handleSearch(searchQuery)}
                  disabled={isSearching}
                  className="px-5 py-2.5 rounded-2xl bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-xs sm:text-sm transition-all cursor-pointer flex items-center gap-1.5 shadow-xs disabled:opacity-50"
                >
                  {isSearching ? <RefreshCw className="w-4 h-4 animate-spin" /> : <Search className="w-4 h-4" />}
                  <span>Search</span>
                </button>
              </div>

              {/* Category Filter Pills */}
              <div className="flex items-center gap-1.5 overflow-x-auto pb-1 pt-0.5">
                <span className="text-[11px] font-bold text-slate-400 mr-1 shrink-0">Category:</span>
                {CATEGORY_FILTERS.map((cat) => (
                  <button
                    key={cat.id}
                    type="button"
                    onClick={() => setSelectedCategoryFilter(cat.id)}
                    className={`px-3 py-1 rounded-full text-xs font-bold transition-all cursor-pointer shrink-0 ${
                      selectedCategoryFilter === cat.id
                        ? 'bg-indigo-600 text-white shadow-2xs'
                        : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                    }`}
                  >
                    {cat.label}
                  </button>
                ))}
              </div>

              {/* Quick Keywords Chips */}
              <div className="flex items-center gap-1.5 flex-wrap">
                <span className="text-[11px] font-bold text-slate-400 mr-1">Quick:</span>
                {QUICK_KEYWORDS.map((kw) => (
                  <button
                    key={kw}
                    type="button"
                    onClick={() => {
                      setSearchQuery(kw);
                      handleSearch(kw);
                      playChime('tap');
                    }}
                    className="px-2.5 py-1 rounded-xl bg-slate-100 hover:bg-indigo-50 hover:text-indigo-600 text-slate-600 text-xs font-semibold transition-all cursor-pointer"
                  >
                    {kw}
                  </button>
                ))}
              </div>

              {/* 1-Tap Quick Add Mode Banner */}
              <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-2 p-3 bg-gradient-to-r from-emerald-50 via-teal-50 to-indigo-50 border-2 border-emerald-300 rounded-2xl">
                <div className="flex items-center gap-2">
                  <span className="p-1 rounded-lg bg-emerald-600 text-white text-[10px] font-black uppercase tracking-wider flex items-center gap-1 shadow-2xs">
                    <Star className="w-3 h-3" />
                    <span>Instant 1-Tap Add</span>
                  </span>
                  <span className="text-xs font-bold text-emerald-950">
                    Tap any picture to add it to your AAC board immediately!
                  </span>
                </div>
                <div className="flex items-center gap-2 self-end sm:self-auto shrink-0 flex-wrap">
                  <span className="text-[11px] font-bold text-slate-500 hidden sm:inline">Target Folder:</span>

                  {showInlineNewFolder ? (
                    <div className="flex items-center gap-1.5 bg-white p-1 rounded-xl border-2 border-emerald-400 shadow-sm animate-in fade-in">
                      <input
                        type="text"
                        autoFocus
                        value={inlineFolderName}
                        onChange={(e) => setInlineFolderName(e.target.value)}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter') {
                            e.preventDefault();
                            handleCreateQuickFolder(inlineFolderName);
                          } else if (e.key === 'Escape') {
                            setShowInlineNewFolder(false);
                          }
                        }}
                        placeholder="Folder name (e.g. Toys)..."
                        className="px-2 py-0.5 text-xs font-bold text-slate-800 outline-none w-32 sm:w-44"
                      />
                      <button
                        type="button"
                        onClick={() => handleCreateQuickFolder(inlineFolderName)}
                        disabled={!inlineFolderName.trim()}
                        className="p-1 rounded-lg bg-emerald-600 text-white hover:bg-emerald-700 disabled:opacity-40 cursor-pointer"
                        title="Create & Select Folder"
                      >
                        <Check className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setShowInlineNewFolder(false);
                          setInlineFolderName('');
                        }}
                        className="p-1 rounded-lg text-slate-400 hover:text-slate-600 hover:bg-slate-100 cursor-pointer"
                        title="Cancel"
                      >
                        <X className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  ) : (
                    <div className="flex items-center gap-1">
                      <select
                        value={customCategory}
                        onChange={(e) => {
                          if (e.target.value === '__create_new_folder__') {
                            setShowInlineNewFolder(true);
                          } else {
                            setCustomCategory(e.target.value as AACCategory);
                            playChime('tap');
                          }
                        }}
                        className="px-2.5 py-1 rounded-xl bg-white border border-emerald-300 font-bold text-xs text-slate-800 outline-none shadow-2xs cursor-pointer max-w-[170px] sm:max-w-[220px] truncate"
                      >
                        <optgroup label="Standard Categories">
                          <option value="core">Core Board</option>
                          <option value="food">Food</option>
                          <option value="drinks">Drinks</option>
                          <option value="activities">Play & Fun</option>
                          <option value="places">Places</option>
                          <option value="people">People</option>
                          <option value="feelings">Feelings</option>
                          <option value="sensory">Sensory</option>
                          <option value="actions">Actions</option>
                        </optgroup>
                        {customFolders && customFolders.length > 0 && (
                          <optgroup label="Custom Folders">
                            {customFolders.map((f) => (
                              <option key={f.id || f.category} value={f.category}>
                                {f.label}
                              </option>
                            ))}
                          </optgroup>
                        )}
                        <optgroup label="Actions">
                          <option value="__create_new_folder__">+ New Folder...</option>
                        </optgroup>
                      </select>

                      <button
                        type="button"
                        onClick={() => setShowInlineNewFolder(true)}
                        className="p-1.5 rounded-xl bg-white hover:bg-emerald-100 text-emerald-800 border border-emerald-300 text-xs font-bold transition cursor-pointer shrink-0 shadow-2xs"
                        title="Create a new folder right now"
                      >
                        <FolderPlus className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  )}
                </div>
              </div>

              {/* Toast Notification Banner */}
              {toastMessage && (
                <div className="p-2.5 bg-emerald-600 text-white rounded-2xl flex items-center justify-between text-xs font-black shadow-md animate-in slide-in-from-top-2">
                  <div className="flex items-center gap-2">
                    <CheckCircle2 className="w-4 h-4 text-emerald-200 shrink-0" />
                    <span>{toastMessage}</span>
                  </div>
                  <span className="text-[10px] bg-white/20 px-2 py-0.5 rounded-full">
                    {addedIds.size} Added
                  </span>
                </div>
              )}

              {/* Search Results Grid */}
              <div className="border border-slate-200 rounded-2xl p-3 bg-slate-50/50">
                <div className="flex items-center justify-between mb-3 px-1">
                  <span className="text-xs font-black text-slate-700 uppercase tracking-wide">
                    {isSearching ? 'Searching Mulberry Symbols library...' : `Results (${displayedResults.length})`}
                  </span>
                  <span className="text-[11px] text-slate-500 font-medium">
                    {quickAddMode ? 'Tap any tile to add right away' : 'Tap to customize & add'}
                  </span>
                </div>

                <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-2.5 max-h-72 sm:max-h-80 overflow-y-auto p-1">
                  {displayedResults.map((sym) => {
                    const isAdded = isSymbolAlreadyAdded(sym);
                    const isSelected = selectedSymbol?.id === sym.id;
                    return (
                      <div
                        key={sym.id}
                        className={`p-2.5 rounded-2xl border-2 flex flex-col items-center justify-between gap-1.5 bg-white transition-all text-center relative group select-none ${
                          isAdded
                            ? 'opacity-85 border-emerald-400 bg-emerald-50/40 ring-2 ring-emerald-300'
                            : isSelected
                            ? 'border-indigo-600 ring-2 ring-indigo-400 shadow-md scale-[1.02]'
                            : 'border-slate-200 hover:border-indigo-400 hover:shadow-xs'
                        }`}
                      >
                        {/* Status Badges */}
                        {isAdded ? (
                          <div className="absolute top-1.5 right-1.5 bg-emerald-600 text-white rounded-full p-0.5 shadow-xs" aria-label="Already added">
                            <Check className="w-3 h-3 stroke-[3]" aria-hidden="true" />
                          </div>
                        ) : (
                          <button
                            type="button"
                            aria-label={`Quick add ${sym.label} directly to AAC board`}
                            onClick={(e) => handleQuickAdd(sym, e)}
                            className="absolute top-1 right-1 opacity-0 group-hover:opacity-100 transition-opacity p-1.5 rounded-lg bg-emerald-600 text-white hover:bg-emerald-700 shadow-xs cursor-pointer z-10 focus-visible:opacity-100 focus-visible:ring-2 focus-visible:ring-emerald-400"
                            title="Add directly to AAC board"
                          >
                            <Star className="w-3.5 h-3.5" aria-hidden="true" />
                          </button>
                        )}

                        {/* Main Select Button */}
                        <button
                          type="button"
                          aria-label={`Select symbol ${sym.label} (${sym.colorType})`}
                          onClick={() => {
                            if (isAdded) {
                              setToastMessage(`"${sym.label}" is already on your AAC board!`);
                              playChime('tap');
                              setTimeout(() => setToastMessage(null), 3000);
                              return;
                            }
                            if (quickAddMode) {
                              handleQuickAdd(sym);
                            } else {
                              handleSelect(sym);
                            }
                          }}
                          className="w-full flex flex-col items-center gap-1.5 cursor-pointer focus-visible:ring-2 focus-visible:ring-indigo-400 focus-visible:outline-none rounded-xl"
                        >
                          <div className="w-14 h-14 sm:w-16 sm:h-16 flex items-center justify-center p-1 bg-slate-50 rounded-xl">
                            <img
                              src={sym.imageUrl}
                              alt=""
                              aria-hidden="true"
                              className="max-w-full max-h-full object-contain pointer-events-none drop-shadow-2xs"
                              loading="lazy"
                              onError={(e) => {
                                (e.currentTarget as HTMLImageElement).src = getMulberrySymbolUrl('want_,_to');
                              }}
                            />
                          </div>

                          <span className="font-bold text-xs text-slate-800 line-clamp-1 w-full" title={t(sym.label)}>
                            {t(sym.label)}
                          </span>
                        </button>

                        <div className="w-full flex items-center justify-between pt-1 border-t border-slate-100">
                          <span
                            className={`text-[9px] font-black uppercase px-1.5 py-0.5 rounded-md ${
                              sym.colorType === 'verb'
                                ? 'bg-emerald-100 text-emerald-800'
                                : sym.colorType === 'subject'
                                ? 'bg-amber-100 text-amber-800'
                                : sym.colorType === 'emergency'
                                ? 'bg-rose-100 text-rose-800'
                                : sym.colorType === 'adjective'
                                ? 'bg-sky-100 text-sky-800'
                                : 'bg-orange-100 text-orange-800'
                            }`}
                          >
                            {sym.colorType}
                          </span>

                          <button
                            type="button"
                            aria-label={`Edit ${sym.label} title or color`}
                            onClick={() => handleSelect(sym)}
                            className="text-[10px] font-bold text-indigo-600 hover:text-indigo-800 hover:underline cursor-pointer p-1"
                            title="Customize title or color"
                          >
                            Edit
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>
          )}

          {/* TAB 2: INDUSTRY AAC PACKS */}
          {activeTab === 'packs' && (
            <div className="space-y-4">
              <div className="p-3.5 rounded-2xl bg-purple-50 border border-purple-200 text-purple-950 flex items-center justify-between">
                <div>
                  <h3 className="font-black text-sm">Pre-built Standard Button Packs</h3>
                  <p className="text-xs text-purple-800 mt-0.5">
                    1-Tap install high-frequency vocabulary directly onto the Core AAC Board.
                  </p>
                </div>
                <div className="w-10 h-10 rounded-2xl bg-purple-100 flex items-center justify-center shrink-0">
                  <Package className="w-5 h-5 text-purple-700" />
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3.5">
                {INDUSTRY_AAC_PACKS.map((pack) => {
                  const isImported = importedPackId === pack.id;
                  return (
                    <div
                      key={pack.id}
                      className="p-4 rounded-3xl border-2 border-slate-200 bg-white hover:border-purple-300 hover:shadow-md transition-all flex flex-col justify-between space-y-3"
                    >
                      <div className="space-y-2">
                        <div className="flex items-center justify-between">
                          <span className="text-xs font-black px-2.5 py-1 rounded-xl bg-purple-100 text-purple-900 uppercase tracking-wider">
                            {pack.icon}
                          </span>
                          <span className="text-[10px] font-black uppercase tracking-wider bg-purple-100 text-purple-800 px-2 py-0.5 rounded-full">
                            {pack.badge}
                          </span>
                        </div>
                        <h4 className="font-black text-sm text-slate-900 leading-snug">{pack.title}</h4>
                        <p className="text-[11px] text-slate-500 font-medium line-clamp-2">{pack.description}</p>
                        <div className="text-[10px] font-bold text-slate-400">
                          {pack.items.length} Essential Words
                        </div>
                      </div>

                      {/* Items preview preview strip */}
                      <div className="flex items-center gap-1 overflow-x-auto py-1">
                        {pack.items.slice(0, 5).map((it, idx) => (
                          <div key={idx} className="w-8 h-8 rounded-lg bg-slate-100 p-0.5 shrink-0 flex items-center justify-center" title={it.label}>
                            <img
                              src={it.photoUrl}
                              alt={it.label}
                              className="w-6 h-6 object-contain"
                              onError={(e) => {
                                (e.currentTarget as HTMLImageElement).src = getMulberrySymbolUrl('want_,_to');
                              }}
                            />
                          </div>
                        ))}
                        {pack.items.length > 5 && (
                          <span className="text-[10px] font-bold text-slate-400 shrink-0">+{pack.items.length - 5}</span>
                        )}
                      </div>

                      <button
                        type="button"
                        onClick={() => {
                          if (onImportPack) {
                            onImportPack(pack);
                          }
                          setImportedPackId(pack.id);
                          playChime('complete');
                          onClose();
                        }}
                        className={`w-full py-2.5 rounded-xl text-xs font-black transition cursor-pointer flex items-center justify-center gap-1.5 shadow-2xs ${
                          isImported
                            ? 'bg-emerald-600 text-white'
                            : 'bg-purple-600 hover:bg-purple-700 text-white'
                        }`}
                      >
                        <CheckCircle2 className="w-3.5 h-3.5" />
                        <span>{t('Install Pack to Core Board')}</span>
                      </button>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* TAB 3: CUSTOM PHOTO UPLOAD */}
          {activeTab === 'upload' && (
            <div className="space-y-4">
              <div className="p-4 rounded-2xl bg-emerald-50 border border-emerald-200 text-emerald-950">
                <h3 className="font-black text-sm mb-1">{t('Upload Real Photos of People, Toys, or Meals')}</h3>
                <p className="text-xs text-emerald-800">
                  {t('Many autistic communicators recognize real-life photos of their actual family, bedroom, or favourite snacks faster than abstract symbols.')}
                </p>
              </div>

              <div className="p-8 border-2 border-dashed border-slate-300 hover:border-emerald-500 rounded-3xl bg-slate-50 flex flex-col items-center justify-center text-center space-y-3 transition-all">
                <div className="w-14 h-14 rounded-full bg-emerald-100 text-emerald-600 flex items-center justify-center">
                  <Upload className="w-7 h-7" />
                </div>
                <div>
                  <h4 className="font-black text-slate-800 text-sm">{t('Choose an Image File')}</h4>
                  <p className="text-xs text-slate-500 mt-0.5">{t('Supports PNG, JPG, WEBP (Saved 100% offline)')}</p>
                </div>
                <label className="px-5 py-2.5 rounded-2xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs cursor-pointer shadow-xs active:scale-95 transition-all">
                  <span>{t('Browse Photos...')}</span>
                  <input
                    type="file"
                    accept="image/*"
                    onChange={handleFileUpload}
                    className="hidden"
                  />
                </label>
              </div>
            </div>
          )}

          {/* TAB 4: EDUCATIONAL GUIDE & ATTRIBUTION */}
          {activeTab === 'guide' && (
            <div className="space-y-4 text-xs text-slate-700 leading-relaxed">
              <div className="p-4 rounded-2xl bg-indigo-50 border border-indigo-200 text-indigo-950">
                <h3 className="font-black text-sm mb-1 flex items-center gap-1.5">
                  <Info className="w-4 h-4 text-indigo-700" />
                  <span>{t('Mulberry Symbols & AAC Standards')}</span>
                </h3>
                <p>
                  {t('BeeYou uses the open-access Mulberry Symbols set, created specifically for augmentative and alternative communication (AAC).')}
                </p>
              </div>

              {/* Attribution Callout */}
              <div className="p-4 rounded-2xl bg-emerald-50 border-2 border-emerald-300 text-emerald-950 space-y-2">
                <div className="flex items-center justify-between">
                  <h4 className="font-black text-sm text-emerald-900 flex items-center gap-1.5">
                    <span>{t('Mulberry Symbols Attribution')}</span>
                  </h4>
                  <span className="text-[10px] font-black bg-emerald-200 text-emerald-900 px-2 py-0.5 rounded-full">
                    CC BY-SA License
                  </span>
                </div>
                <p className="text-xs text-emerald-800">
                  {MULBERRY_ATTRIBUTION.notice}
                </p>
                <div className="flex flex-wrap items-center gap-3 pt-1 text-xs">
                  <button
                    type="button"
                    onClick={() => {
                      playChime('tap');
                      setParentalGateTarget({
                        url: MULBERRY_ATTRIBUTION.url,
                        title: 'MulberrySymbols.org',
                      });
                    }}
                    className="font-bold text-emerald-700 hover:text-emerald-900 underline flex items-center gap-1 cursor-pointer"
                  >
                    <span>{t('Visit MulberrySymbols.org')}</span>
                    <ExternalLink className="w-3 h-3" />
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      playChime('tap');
                      setParentalGateTarget({
                        url: MULBERRY_ATTRIBUTION.licenseUrl,
                        title: 'Creative Commons CC BY-SA License',
                      });
                    }}
                    className="font-bold text-emerald-700 hover:text-emerald-900 underline flex items-center gap-1 cursor-pointer"
                  >
                    <span>{t('CC BY-SA 2.0 / 4.0 License')}</span>
                    <ExternalLink className="w-3 h-3" />
                  </button>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="p-4 rounded-2xl bg-white border border-slate-200 shadow-2xs space-y-1.5">
                  <div className="flex items-center justify-between">
                    <h4 className="font-black text-slate-900 text-sm">1. Mulberry Symbols (In BeeYou)</h4>
                    <span className="text-[10px] font-black bg-emerald-100 text-emerald-800 px-2 py-0.5 rounded-full">Open Standard</span>
                  </div>
                  <p className="text-[11px] text-slate-600">
                    Created by Straight Street / Paxtoncrafts Charitable Trust. Standardized vector symbols crafted specifically for speech generation, literacy, and motor-planning AAC devices.
                  </p>
                </div>

                <div className="p-4 rounded-2xl bg-white border border-slate-200 shadow-2xs space-y-1.5">
                  <div className="flex items-center justify-between">
                    <h4 className="font-black text-slate-900 text-sm">2. Modified Fitzgerald Key Color System</h4>
                    <span className="text-[10px] font-black bg-indigo-100 text-indigo-800 px-2 py-0.5 rounded-full">Color Standard</span>
                  </div>
                  <p className="text-[11px] text-slate-600">
                    The color standard supported in BeeYou: Yellow (Pronouns/People), Green (Verbs), Orange (Nouns), Blue (Adjectives), Purple (Social), Red (Emergency/Stop).
                  </p>
                </div>
              </div>
            </div>
          )}

          {/* LIVE BUTTON PREVIEW & FITZGERALD KEY COLOR PICKER */}
          {selectedSymbol && (
            <div className="p-4 sm:p-5 rounded-3xl bg-slate-900 text-white shadow-xl space-y-4 animate-in fade-in">
              <div className="flex items-center justify-between">
                <span className="text-xs font-black uppercase tracking-wider text-amber-400 flex items-center gap-1.5">
                  <Star className="w-3.5 h-3.5" />
                  <span>{t('Selected Button Live Preview')}</span>
                </span>
                <span className="text-[10px] font-bold text-slate-400">
                  Fitzgerald Color Coded
                </span>
              </div>

              <div className="flex flex-col sm:flex-row items-center gap-5">
                {/* Visual AAC Tile Preview */}
                <div
                  className={`w-28 h-28 sm:w-32 sm:h-32 rounded-3xl border-3 flex flex-col items-center justify-between p-2 shadow-md shrink-0 transition-all ${getColorStyles(
                    customColor
                  )}`}
                >
                  <div className="flex-1 flex items-center justify-center p-1">
                    <img
                      src={selectedSymbol.imageUrl}
                      alt={customLabel || selectedSymbol.label}
                      className="max-h-16 max-w-16 object-contain"
                      onError={(e) => {
                        (e.currentTarget as HTMLImageElement).src = getMulberrySymbolUrl('want_,_to');
                      }}
                    />
                  </div>
                  <span className="font-black text-xs text-center line-clamp-1 w-full">
                    {customLabel || selectedSymbol.label}
                  </span>
                </div>

                {/* Edit details form */}
                <div className="flex-1 grid grid-cols-1 sm:grid-cols-2 gap-3 w-full">
                  <div>
                    <label className="text-[11px] font-bold text-slate-300 block mb-1">
                      Button Label (Printed on Tile):
                    </label>
                    <input
                      type="text"
                      value={customLabel}
                      onChange={(e) => setCustomLabel(e.target.value)}
                      placeholder={selectedSymbol.label}
                      className="w-full px-3 py-1.5 rounded-xl bg-slate-800 border border-slate-700 text-white font-bold text-xs outline-none focus:border-indigo-400"
                    />
                  </div>

                  <div>
                    <label className="text-[11px] font-bold text-slate-300 block mb-1">
                      Spoken Phrase (Text-To-Speech):
                    </label>
                    <div className="flex gap-1.5">
                      <input
                        type="text"
                        value={customSpeech}
                        onChange={(e) => setCustomSpeech(e.target.value)}
                        placeholder={selectedSymbol.label}
                        className="flex-1 px-3 py-1.5 rounded-xl bg-slate-800 border border-slate-700 text-white font-bold text-xs outline-none focus:border-indigo-400"
                      />
                      <button
                        type="button"
                        onClick={() => speakText(customSpeech || customLabel || selectedSymbol.label, {
                          voicePersona: settings?.voicePersona || 'system',
                          lang: settings?.language || 'en',
                        })}
                        className="p-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 cursor-pointer"
                        title="Listen to speech"
                      >
                        <Volume2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>

                  {/* Fitzgerald Color Category */}
                  <div>
                    <label className="text-[11px] font-bold text-slate-300 block mb-1 flex items-center gap-1">
                      <Palette className="w-3.5 h-3.5 text-amber-400" />
                      <span>{t('Fitzgerald Color Coding:')}</span>
                    </label>
                    <div className="grid grid-cols-3 gap-1.5">
                      {[
                        { id: 'subject', label: 'Yellow (People)', bg: 'bg-amber-400' },
                        { id: 'verb', label: 'Green (Action)', bg: 'bg-emerald-400' },
                        { id: 'noun', label: 'Orange (Thing)', bg: 'bg-orange-400' },
                        { id: 'adjective', label: 'Blue (Mod)', bg: 'bg-sky-400' },
                        { id: 'social', label: 'Purple (Social)', bg: 'bg-purple-400' },
                        { id: 'emergency', label: 'Red (Stop/Help)', bg: 'bg-rose-400' },
                      ].map((col) => (
                        <button
                          key={col.id}
                          type="button"
                          onClick={() => setCustomColor(col.id as any)}
                          className={`px-2 py-1 rounded-lg text-[10px] font-bold flex items-center gap-1 transition cursor-pointer ${
                            customColor === col.id
                              ? 'bg-slate-700 text-white ring-2 ring-indigo-400'
                              : 'bg-slate-800/80 text-slate-400 hover:text-white'
                          }`}
                        >
                          <span className={`w-2 h-2 rounded-full ${col.bg}`} />
                          <span className="truncate">{col.id}</span>
                        </button>
                      ))}
                    </div>
                  </div>

                  {/* Target AAC Tab */}
                  <div>
                    <label className="text-[11px] font-bold text-slate-300 block mb-1">
                      Category Tab:
                    </label>
                    <select
                      value={customCategory}
                      onChange={(e) => setCustomCategory(e.target.value as any)}
                      className="w-full px-3 py-1.5 rounded-xl bg-slate-800 border border-slate-700 text-white font-bold text-xs outline-none"
                    >
                      <optgroup label="Standard Categories" className="text-slate-400">
                        <option value="core" className="text-white">Core Words</option>
                        <option value="food" className="text-white">Food</option>
                        <option value="drinks" className="text-white">Drinks</option>
                        <option value="activities" className="text-white">Play & Fun</option>
                        <option value="feelings" className="text-white">Feelings</option>
                        <option value="sensory" className="text-white">Sensory</option>
                        <option value="places" className="text-white">Places</option>
                        <option value="people" className="text-white">People</option>
                        <option value="actions" className="text-white">Actions</option>
                      </optgroup>
                      {customFolders && customFolders.length > 0 && (
                        <optgroup label="Custom Folders" className="text-slate-400">
                          {customFolders.map((f) => (
                            <option key={f.id || f.category} value={f.category} className="text-white">
                              {f.label}
                            </option>
                          ))}
                        </optgroup>
                      )}
                    </select>
                  </div>
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Modal Footer with Attribution notice */}
        <div className="p-4 sm:p-5 border-t border-slate-200 bg-slate-50 flex flex-col sm:flex-row items-center justify-between gap-3 shrink-0">
          <div className="text-xs text-slate-600 font-medium">
            {addedIds.size > 0 ? (
              <span className="text-emerald-700 font-black flex items-center gap-1.5 bg-emerald-100/80 px-3 py-1.5 rounded-xl border border-emerald-200">
                <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                <span>{addedIds.size} word{addedIds.size > 1 ? 's' : ''} added to your AAC board!</span>
              </span>
            ) : selectedSymbol ? (
              <span className="text-indigo-700 font-bold flex items-center gap-1">
                <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                <span>Selected: "{customLabel || selectedSymbol.label}"</span>
              </span>
            ) : (
              <span className="text-[11px] text-slate-500">
                Mulberry Symbols © Straight Street / Paxtoncrafts Charitable Trust (CC BY-SA)
              </span>
            )}
          </div>

          <div className="flex items-center gap-2 self-end sm:self-auto">
            <button
              type="button"
              onClick={onClose}
              className={`px-4 py-2 rounded-xl text-xs font-black transition cursor-pointer ${
                addedIds.size > 0
                  ? 'bg-emerald-600 hover:bg-emerald-700 text-white shadow-xs'
                  : 'bg-slate-200 hover:bg-slate-300 text-slate-700'
              }`}
            >
              {addedIds.size > 0 ? t('Done / View on AAC Board') : t('Close')}
            </button>
            
            {selectedSymbol && (
              <button
                type="button"
                onClick={() => {
                  handleConfirmSelection();
                  onClose();
                }}
                className="px-5 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-black transition cursor-pointer shadow-xs flex items-center gap-1.5"
              >
                <Check className="w-4 h-4" />
                <span>{t('Add Word & Close')}</span>
              </button>
            )}
          </div>
        </div>
      </div>
      {parentalGateTarget && (
        <ParentalGateModal
          isOpen={!!parentalGateTarget}
          onClose={() => setParentalGateTarget(null)}
          onSuccess={() => {
            window.open(parentalGateTarget.url, '_blank', 'noopener,noreferrer');
          }}
          targetUrlTitle={parentalGateTarget.title}
          targetUrl={parentalGateTarget.url}
        />
      )}
    </div>,
    document.body
  );
};
