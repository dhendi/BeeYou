import React, { useState, useRef, useCallback, useEffect } from 'react';
import { Compass, Lightbulb, MessageSquare, HelpCircle, Ban, Zap, ChevronDown, ChevronUp, ChevronLeft, ChevronRight } from 'lucide-react';
import { AACItem } from '../../types';
import { resolveAacImageUrl, getMulberrySymbolUrl } from '../../services/symbolService';
import { t } from '../../services/translator';
import { SmartFlowIntentMode } from '../../utils/smartFlowPredictor';

export interface SmartFlowPredictorProps {
  predictions: AACItem[];
  onSelectPrediction: (item: AACItem) => void;
  getColorStyles: (colorType: AACItem['colorType']) => string;
  isVisible: boolean;
  onToggleVisible: () => void;
  isSpotlightEnabled: boolean;
  onToggleSpotlight: () => void;
  isSentenceEmpty: boolean;
  themeCategory?: string;
  activeIntent?: SmartFlowIntentMode;
  onChangeIntent?: (intent: SmartFlowIntentMode) => void;
  onPlayChime?: () => void;
}

const INTENT_OPTIONS: { id: SmartFlowIntentMode; label: string; icon: any; title: string }[] = [
  { id: 'talk', label: 'Say', icon: MessageSquare, title: 'Statements & core starters' },
  { id: 'ask', label: 'Ask', icon: HelpCircle, title: 'Questions: Can I have, Where is' },
  { id: 'refuse', label: 'Refuse', icon: Ban, title: "Negations: Don't want, Not now" },
  { id: 'action', label: 'Action', icon: Zap, title: 'Compound actions: Want to, Going to' },
];

export const SmartFlowPredictor: React.FC<SmartFlowPredictorProps> = ({
  predictions,
  onSelectPrediction,
  getColorStyles,
  isVisible,
  onToggleVisible,
  isSpotlightEnabled,
  onToggleSpotlight,
  isSentenceEmpty,
  activeIntent = 'talk',
  onChangeIntent,
  onPlayChime,
}) => {
  const [showIntentMenu, setShowIntentMenu] = useState(false);
  const trackRef = useRef<HTMLDivElement>(null);
  const [canScrollLeft, setCanScrollLeft] = useState(false);
  const [canScrollRight, setCanScrollRight] = useState(false);

  const isDraggingRef = useRef(false);
  const startXRef = useRef(0);
  const startScrollLeftRef = useRef(0);
  const hasDraggedRef = useRef(false);

  // Measure track scroll bounds and overflow
  const updateScrollState = useCallback(() => {
    const el = trackRef.current;
    if (!el) return;
    const maxScroll = el.scrollWidth - el.clientWidth;
    const hasOverflow = maxScroll > 2;
    setCanScrollLeft(hasOverflow && el.scrollLeft > 4);
    setCanScrollRight(hasOverflow && el.scrollLeft < maxScroll - 4);
  }, []);

  // Update bounds on mount, predictions change, or resize
  useEffect(() => {
    updateScrollState();
    const timer = setTimeout(updateScrollState, 80);

    let ro: ResizeObserver | null = null;
    if (trackRef.current && typeof ResizeObserver !== 'undefined') {
      ro = new ResizeObserver(() => updateScrollState());
      ro.observe(trackRef.current);
    }

    window.addEventListener('resize', updateScrollState);
    return () => {
      clearTimeout(timer);
      window.removeEventListener('resize', updateScrollState);
      if (ro) ro.disconnect();
    };
  }, [predictions, updateScrollState]);

  // Translate vertical mouse wheel scrolling into horizontal scrolling
  useEffect(() => {
    const el = trackRef.current;
    if (!el) return;

    const onWheel = (e: WheelEvent) => {
      if (el.scrollWidth <= el.clientWidth) return;

      const rawDelta = Math.abs(e.deltaX) > Math.abs(e.deltaY) ? e.deltaX : e.deltaY;
      if (rawDelta !== 0) {
        e.preventDefault();
        el.scrollLeft += rawDelta * 1.35;
        updateScrollState();
      }
    };

    el.addEventListener('wheel', onWheel, { passive: false });
    return () => {
      el.removeEventListener('wheel', onWheel);
    };
  }, [predictions, updateScrollState]);

  // Global mousemove & mouseup listeners for seamless drag scrolling across entire screen
  useEffect(() => {
    const handleGlobalMouseMove = (e: MouseEvent) => {
      if (!isDraggingRef.current || !trackRef.current) return;
      const dx = e.pageX - startXRef.current;
      if (Math.abs(dx) > 3) {
        hasDraggedRef.current = true;
      }
      trackRef.current.scrollLeft = startScrollLeftRef.current - dx;
      updateScrollState();
    };

    const handleGlobalMouseUp = () => {
      if (isDraggingRef.current) {
        isDraggingRef.current = false;
        setTimeout(() => {
          hasDraggedRef.current = false;
        }, 80);
      }
    };

    window.addEventListener('mousemove', handleGlobalMouseMove, { passive: true });
    window.addEventListener('mouseup', handleGlobalMouseUp);
    return () => {
      window.removeEventListener('mousemove', handleGlobalMouseMove);
      window.removeEventListener('mouseup', handleGlobalMouseUp);
    };
  }, [updateScrollState]);

  const handleMouseDown = (e: React.MouseEvent) => {
    const el = trackRef.current;
    if (!el || e.button !== 0) return;
    isDraggingRef.current = true;
    hasDraggedRef.current = false;
    startXRef.current = e.pageX;
    startScrollLeftRef.current = el.scrollLeft;
  };

  const touchStartXRef = useRef(0);
  const touchStartScrollRef = useRef(0);

  const handleTouchStart = (e: React.TouchEvent) => {
    const el = trackRef.current;
    if (!el || e.touches.length !== 1) return;
    touchStartXRef.current = e.touches[0].pageX;
    touchStartScrollRef.current = el.scrollLeft;
  };

  const handleTouchMove = (e: React.TouchEvent) => {
    const el = trackRef.current;
    if (!el || e.touches.length !== 1) return;
    const dx = e.touches[0].pageX - touchStartXRef.current;
    if (Math.abs(dx) > 5) {
      hasDraggedRef.current = true;
    }
    el.scrollLeft = touchStartScrollRef.current - dx;
    updateScrollState();
  };

  const handleTouchEnd = () => {
    setTimeout(() => {
      hasDraggedRef.current = false;
      updateScrollState();
    }, 80);
  };

  const scrollByStep = (direction: 'left' | 'right') => {
    const el = trackRef.current;
    if (!el) return;
    const shift = Math.max(160, Math.floor(el.clientWidth * 0.7));
    el.scrollBy({
      left: direction === 'left' ? -shift : shift,
      behavior: 'smooth',
    });
    setTimeout(updateScrollState, 200);
    setTimeout(updateScrollState, 450);
  };

  if (!predictions || predictions.length === 0) return null;

  const currentIntentConfig = INTENT_OPTIONS.find((o) => o.id === activeIntent) || INTENT_OPTIONS[0];
  const CurrentIntentIcon = currentIntentConfig.icon;

  // When minimized by clicking ^, do NOT disappear! Render a sleek, compact collapsed bar with an expand button.
  if (!isVisible) {
    return (
      <div className="relative z-10 shrink-0">
        <div className="flex items-center justify-between py-1 px-2.5 bg-gradient-to-r from-indigo-50/90 via-purple-50/80 to-amber-50/80 dark:from-slate-800 dark:via-indigo-950 dark:to-slate-800 border-2 border-dashed border-indigo-200/90 dark:border-indigo-800/80 rounded-2xl shadow-2xs">
          <div className="flex items-center gap-1.5 text-xs font-black text-indigo-950 dark:text-indigo-200 select-none">
            <div className="w-5 h-5 rounded-lg bg-indigo-600 text-white flex items-center justify-center shadow-2xs">
              <Compass className="w-3.5 h-3.5" aria-hidden="true" />
            </div>
            <span>{t('Word Predictions')}</span>
            <span className="text-[10px] px-1.5 py-0.5 rounded-full bg-indigo-100 text-indigo-800 font-bold">
              {predictions.length}
            </span>
          </div>

          <div className="flex items-center gap-1.5">
            {/* Spotlight Mode Toggle accessible directly in collapsed state */}
            <button
              type="button"
              onClick={() => {
                onToggleSpotlight();
                onPlayChime?.();
              }}
              className={`px-2 py-1 rounded-xl border text-[10px] font-black flex items-center gap-1 transition cursor-pointer shadow-2xs active:scale-95 ${
                isSpotlightEnabled
                  ? 'bg-amber-400 text-amber-950 border-amber-500 shadow-amber-200/50'
                  : 'bg-white/90 dark:bg-slate-800 text-slate-600 dark:text-slate-300 border-slate-200 dark:border-slate-700 hover:bg-white'
              }`}
              title={isSpotlightEnabled ? t('Spotlight is ON: Non-predicted tiles dimmed') : t('Spotlight is OFF: All tiles active')}
              aria-label={t('Toggle Spotlight Focus')}
            >
              <Lightbulb className={`w-3.5 h-3.5 ${isSpotlightEnabled ? 'fill-amber-950 text-amber-950' : 'text-slate-400'}`} />
              <span>{isSpotlightEnabled ? t('Spotlight ON') : t('Spotlight')}</span>
            </button>

            {/* Expand Ribbon Button */}
            <button
              type="button"
              onClick={() => {
                onToggleVisible();
                onPlayChime?.();
              }}
              className="px-2.5 py-1 rounded-xl text-xs font-black text-indigo-700 hover:text-indigo-950 hover:bg-indigo-100/80 border border-indigo-200 transition flex items-center gap-1 cursor-pointer active:scale-95 shadow-2xs bg-white/90"
              title={t('Expand word predictions')}
              aria-label={t('Expand word predictions')}
            >
              <span>{t('Show')}</span>
              <ChevronDown className="w-3.5 h-3.5 text-indigo-600" />
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className={`relative shrink-0 ${showIntentMenu ? 'z-50' : 'z-20'}`}>
      {/* Sleek, 1-Row Unified Predictive Ribbon (Mobile, Tablet & Desktop) */}
      <div className="flex items-center gap-1 sm:gap-1.5 py-0.5 sm:py-1 px-1 sm:px-1.5 bg-gradient-to-r from-indigo-50/95 via-purple-50/90 to-amber-50/90 dark:from-slate-800 dark:via-indigo-950 dark:to-slate-800 border-2 border-indigo-200/90 dark:border-indigo-800/80 rounded-xl sm:rounded-2xl shadow-2xs">
        
        {/* Left Indicator */}
        <div className="flex items-center gap-1 text-[10px] sm:text-[11px] font-black uppercase text-indigo-950 dark:text-indigo-200 shrink-0 pl-0.5 sm:pl-1 select-none">
          <div className="w-4.5 h-4.5 sm:w-5 sm:h-5 rounded-md sm:rounded-lg bg-indigo-600 text-white flex items-center justify-center shadow-2xs">
            <Compass className="w-3 h-3 sm:w-3.5 sm:h-3.5" aria-hidden="true" />
          </div>
          <span className="hidden xs:inline">{isSentenceEmpty ? t('Starters') : t('Predict')}:</span>
        </div>

        {/* Predictive Word Chips Track with smooth scroll and edge controls */}
        <div className="relative flex-1 min-w-0 flex items-center">
          {/* Left Scroll Chevron Overlay */}
          {canScrollLeft && (
            <div className="absolute left-0 inset-y-0 flex items-center pr-2 bg-gradient-to-r from-indigo-50 dark:from-slate-800 via-indigo-50/90 dark:via-slate-800/90 to-transparent z-10 pointer-events-none">
              <button
                type="button"
                onClick={() => scrollByStep('left')}
                className="p-1 rounded-xl bg-white/95 dark:bg-slate-800 text-indigo-700 dark:text-indigo-300 border border-indigo-200 dark:border-indigo-700 shadow-2xs hover:bg-indigo-100/90 active:scale-90 transition pointer-events-auto cursor-pointer"
                title={t('Scroll left')}
                aria-label={t('Scroll left')}
              >
                <ChevronLeft className="w-3.5 h-3.5" />
              </button>
            </div>
          )}

          <div
            ref={trackRef}
            onMouseDown={handleMouseDown}
            onTouchStart={handleTouchStart}
            onTouchMove={handleTouchMove}
            onTouchEnd={handleTouchEnd}
            onScroll={updateScrollState}
            className="flex items-center gap-1 sm:gap-1.5 flex-1 min-w-0 overflow-x-auto scrollbar-none py-0.5 touch-pan-x overscroll-contain select-none cursor-grab active:cursor-grabbing"
            style={{ WebkitOverflowScrolling: 'touch' }}
          >
            {predictions.slice(0, 24).map((item, idx) => (
              <button
                key={`pred-${item.id}-${idx}`}
                type="button"
                draggable={false}
                onClick={() => {
                  if (hasDraggedRef.current) return;
                  onSelectPrediction(item);
                  onPlayChime?.();
                }}
                className={`flex items-center gap-1 sm:gap-1.5 px-2.5 sm:px-3 py-1 sm:py-1.5 rounded-lg sm:rounded-xl border-2 text-[11px] sm:text-xs font-black shrink-0 shadow-2xs active:scale-95 transition-all cursor-pointer touch-manipulation hover:scale-102 ${getColorStyles(
                  item.colorType
                )}`}
                title={`${t(item.label)} (${item.colorType})`}
              >
                <img
                  src={resolveAacImageUrl(item)}
                  alt=""
                  draggable={false}
                  className="w-3.5 h-3.5 sm:w-4 sm:h-4 object-contain shrink-0 pointer-events-none select-none"
                  onError={(e) => {
                    (e.currentTarget as HTMLImageElement).src = getMulberrySymbolUrl('want_,_to');
                  }}
                />
                <span className="truncate max-w-[90px] font-black select-none">{t(item.label)}</span>
              </button>
            ))}
          </div>

          {/* Right Scroll Chevron Overlay */}
          {canScrollRight && (
            <div className="absolute right-0 inset-y-0 flex items-center pl-2 bg-gradient-to-l from-amber-50 dark:from-slate-800 via-amber-50/90 dark:via-slate-800/90 to-transparent z-10 pointer-events-none">
              <button
                type="button"
                onClick={() => scrollByStep('right')}
                className="p-1 rounded-xl bg-white/95 dark:bg-slate-800 text-indigo-700 dark:text-indigo-300 border border-indigo-200 dark:border-indigo-700 shadow-2xs hover:bg-indigo-100/90 active:scale-90 transition pointer-events-auto cursor-pointer"
                title={t('Scroll right')}
                aria-label={t('Scroll right')}
              >
                <ChevronRight className="w-3.5 h-3.5" />
              </button>
            </div>
          )}
        </div>

        {/* Right Action Tools: Intent Selector & Spotlight */}
        <div className="flex items-center gap-1 shrink-0 pr-0.5">
          
          {/* Intent Mode Toggle Chip */}
          {onChangeIntent && (
            <div className="relative">
              <button
                type="button"
                onClick={() => {
                  setShowIntentMenu((prev) => !prev);
                  onPlayChime?.();
                }}
                className="px-2 py-1.5 min-h-[24px] rounded-xl text-[10px] font-black flex items-center gap-1 border border-indigo-300 dark:border-indigo-700 bg-white/90 dark:bg-slate-800 text-indigo-950 dark:text-indigo-200 shadow-2xs cursor-pointer active:scale-95 hover:bg-white"
                title={`${t('Intent')}: ${currentIntentConfig.title}`}
              >
                <CurrentIntentIcon className="w-3 h-3 text-indigo-600 dark:text-indigo-400" />
                <span className="hidden sm:inline">{t(currentIntentConfig.label)}</span>
                <ChevronDown className="w-3 h-3 text-indigo-400" />
              </button>

              {/* Invisible Click-Outside Backdrop */}
              {showIntentMenu && (
                <div
                  className="fixed inset-0 z-40"
                  onClick={() => setShowIntentMenu(false)}
                  aria-hidden="true"
                />
              )}

              {/* Intent Dropdown Menu */}
              {showIntentMenu && (
                <div 
                  className="absolute right-0 top-full mt-2 bg-white dark:bg-slate-800 rounded-2xl shadow-2xl border-2 border-indigo-300 dark:border-indigo-700 p-1.5 min-w-[140px] z-50 flex flex-col gap-1 animate-in fade-in zoom-in-95"
                  onClick={() => setShowIntentMenu(false)}
                >
                  {INTENT_OPTIONS.map((intent) => {
                    const IntentIcon = intent.icon;
                    const isSelected = activeIntent === intent.id;
                    return (
                      <button
                        key={intent.id}
                        type="button"
                        onClick={() => {
                          onChangeIntent(intent.id);
                          setShowIntentMenu(false);
                          onPlayChime?.();
                        }}
                        className={`px-2.5 py-1.5 rounded-xl text-xs font-black flex items-center gap-2 cursor-pointer transition-colors text-left ${
                          isSelected
                            ? 'bg-indigo-600 text-white'
                            : 'text-indigo-950 dark:text-indigo-100 hover:bg-indigo-50 dark:hover:bg-slate-700'
                        }`}
                      >
                        <IntentIcon className="w-3.5 h-3.5 shrink-0" />
                        <span>{t(intent.label)}</span>
                      </button>
                    );
                  })}
                </div>
              )}
            </div>
          )}

          {/* Spotlight Mode Toggle */}
          <button
            type="button"
            onClick={() => {
              onToggleSpotlight();
              onPlayChime?.();
            }}
            className={`px-2 py-1 rounded-xl border text-[10px] font-black flex items-center gap-1 transition cursor-pointer shadow-2xs active:scale-95 ${
              isSpotlightEnabled
                ? 'bg-amber-400 text-amber-950 border-amber-500 shadow-amber-200/50'
                : 'bg-white/90 dark:bg-slate-800 text-slate-600 dark:text-slate-300 border-slate-200 dark:border-slate-700 hover:bg-white'
            }`}
            title={isSpotlightEnabled ? t('Spotlight is ON: Non-predicted tiles dimmed') : t('Spotlight is OFF: All tiles active')}
            aria-label={t('Toggle Spotlight Focus')}
          >
            <Lightbulb className={`w-3.5 h-3.5 ${isSpotlightEnabled ? 'fill-amber-950 text-amber-950' : 'text-slate-400'}`} />
            <span className="hidden sm:inline">{isSpotlightEnabled ? t('Spotlight ON') : t('Spotlight')}</span>
          </button>

          {/* Collapse Ribbon Button */}
          <button
            type="button"
            onClick={() => {
              onToggleVisible();
              onPlayChime?.();
            }}
            className="p-1 min-w-[24px] min-h-[24px] flex items-center justify-center rounded-lg text-indigo-500 hover:text-indigo-800 dark:hover:text-indigo-300 hover:bg-white/60 dark:hover:bg-slate-700 transition cursor-pointer"
            title={t('Minimize predictions (tap to collapse)')}
            aria-label={t('Minimize predictions')}
          >
            <ChevronUp className="w-3.5 h-3.5" />
          </button>
        </div>

      </div>
    </div>
  );
};
