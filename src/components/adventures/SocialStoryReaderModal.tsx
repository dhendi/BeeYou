import React, { useState, useEffect, useRef } from 'react';
import {
  ArrowLeft,
  ChevronLeft,
  ChevronRight,
  Volume2,
  Square,
  Star,
  MessageCircle,
  RotateCcw,
  CheckCircle2,
  Heart,
  Smile,
  BookOpen,
  X,
  Edit3,
  Sliders,
  Type,
  Wind,
} from 'lucide-react';
import { SocialStory } from '../../types';
import { useApp } from '../../context/AppContext';
import { RoutineStickerIcon } from '../icons/JournalStickers';
import { getThemeTrophySticker } from '../icons/JournalStickers';
import { ThemedEmotionFace } from '../ThemedEmotionFace';
import { t } from '../../services/translator';
import { playChime } from '../../utils/audio';
import { useModalBackHandler } from '../../services/modalBackHandler';

interface SocialStoryReaderModalProps {
  story: SocialStory;
  onClose: () => void;
  onEdit?: () => void;
  childName?: string;
}

type TextSize = 'normal' | 'large' | 'huge';

interface EmotionOption {
  key: string;
  label: string;
  supportiveMessage: string;
  badgeBg: string;
  border: string;
  textColor: string;
}

const EMOTION_OPTIONS: EmotionOption[] = [
  {
    key: 'calm',
    label: 'Calm & Safe',
    supportiveMessage: 'It feels wonderful to be calm. Taking time to notice calm feelings helps our body and mind rest peacefully.',
    badgeBg: 'bg-emerald-50',
    border: 'border-emerald-300',
    textColor: 'text-emerald-800',
  },
  {
    key: 'happy',
    label: 'Happy & Excited',
    supportiveMessage: 'Yay! Feeling happy and excited is great! Smile, notice where that joyful energy is in your body, and enjoy this moment.',
    badgeBg: 'bg-amber-50',
    border: 'border-amber-300',
    textColor: 'text-amber-800',
  },
  {
    key: 'surprised',
    label: 'Surprised / Wondering',
    supportiveMessage: 'Big changes or new situations can feel very surprising! Taking a slow deep breath helps our brain feel steady.',
    badgeBg: 'bg-blue-50',
    border: 'border-blue-300',
    textColor: 'text-blue-800',
  },
  {
    key: 'worried',
    label: 'Worried / Overwhelmed',
    supportiveMessage: 'It is completely normal to feel worried or overwhelmed. You are safe, and your helpers are always here with you.',
    badgeBg: 'bg-indigo-50',
    border: 'border-indigo-300',
    textColor: 'text-indigo-800',
  },
  {
    key: 'frustrated',
    label: 'Mad / Frustrated',
    supportiveMessage: 'All feelings are okay! Feeling upset or mad happens to everyone. Taking slow belly breaths and asking for a quiet break is always a great choice.',
    badgeBg: 'bg-rose-50',
    border: 'border-rose-300',
    textColor: 'text-rose-800',
  },
];

const getStoryStickerFallback = (id: string): string => {
  if (id === 'story-plans-change') return '/assets/stickers/story_plans_change.webp';
  if (id === 'story-birthday') return '/assets/stickers/story_birthday.webp';
  if (id === 'story-sharing') return '/assets/stickers/story_sharing.webp';
  return '/assets/stickers/story_plans_change.webp';
};

export const SocialStoryReaderModal: React.FC<SocialStoryReaderModalProps> = ({
  story,
  onClose,
  onEdit,
  childName,
}) => {
  useModalBackHandler(true, onClose);
  const {
    activeTheme,
    speak,
    stopSpeaking,
    awardSocialStorySticker,
    awardRoutineSticker,
  } = useApp();

  const themePalette = activeTheme?.palette;
  const trophySticker = getThemeTrophySticker(activeTheme?.category);

  // Reader state
  const [currentPageIndex, setCurrentPageIndex] = useState(0);
  const [activeSentenceIndex, setActiveSentenceIndex] = useState<number | null>(null);
  const [isPlayingFullPage, setIsPlayingFullPage] = useState(false);
  const [textSize, setTextSize] = useState<TextSize>('large');
  const [isDyslexicFont, setIsDyslexicFont] = useState(false);
  const [showCelebration, setShowCelebration] = useState(false);
  const [spokenPhraseToast, setSpokenPhraseToast] = useState<string | null>(null);
  const [pageReflections, setPageReflections] = useState<Record<number, string>>({});
  const [showEmotionPicker, setShowEmotionPicker] = useState(false);

  // Cancellation ref for speech loops
  const readingCancelledRef = useRef(false);

  const pages = story.pages && story.pages.length > 0 ? story.pages : [
    { pageNumber: 1, text: story.summary || story.title, emoji: story.emoji }
  ];

  const currentPage = pages[currentPageIndex] || pages[0];
  const isFirstPage = currentPageIndex === 0;
  const isLastPage = currentPageIndex === pages.length - 1;
  const progressPercent = Math.round(((currentPageIndex + 1) / pages.length) * 100);

  // Split text into distinct sentences for karaoke visual tracking
  const sentences = React.useMemo(() => {
    const text = t(currentPage.text) || '';
    const matched = text.match(/[^.!?]+[.!?]+|\S[^.!?]*$/g);
    if (!matched || matched.length === 0) return [text];
    return matched.map((s) => s.trim()).filter(Boolean);
  }, [currentPage.text]);

  // Clean up speech on page flip or modal unmount
  useEffect(() => {
    stopSpeaking();
    setIsPlayingFullPage(false);
    setActiveSentenceIndex(null);
    readingCancelledRef.current = true;
    setShowEmotionPicker(false);
  }, [currentPageIndex]);

  useEffect(() => {
    return () => {
      stopSpeaking();
      readingCancelledRef.current = true;
    };
  }, []);

  // Keyboard navigation
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (showCelebration) return;
      if (e.key === 'ArrowRight' && !isLastPage) {
        goToNextPage();
      } else if (e.key === 'ArrowLeft' && !isFirstPage) {
        goToPrevPage();
      } else if (e.key === 'Escape') {
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [currentPageIndex, isFirstPage, isLastPage, showCelebration]);

  const goToNextPage = () => {
    if (!isLastPage) {
      setCurrentPageIndex((p) => p + 1);
      playChime('tap');
    } else {
      handleCompleteStory();
    }
  };

  const goToPrevPage = () => {
    if (currentPageIndex > 0) {
      setCurrentPageIndex((p) => p - 1);
      playChime('tap');
    }
  };

  // Play a single sentence with highlighting
  const handleReadSentence = async (sentence: string, index: number) => {
    readingCancelledRef.current = true;
    stopSpeaking();
    setIsPlayingFullPage(false);
    setActiveSentenceIndex(index);
    playChime('tap');
    try {
      await speak(sentence);
    } catch (e) {}
  };

  // Play full page sentence-by-sentence with synchronized karaoke highlights
  const handleToggleFullPageRead = async () => {
    if (isPlayingFullPage) {
      readingCancelledRef.current = true;
      stopSpeaking();
      setIsPlayingFullPage(false);
      setActiveSentenceIndex(null);
      return;
    }

    readingCancelledRef.current = false;
    setIsPlayingFullPage(true);

    for (let i = 0; i < sentences.length; i++) {
      if (readingCancelledRef.current) break;
      setActiveSentenceIndex(i);
      try {
        await speak(sentences[i]);
      } catch (e) {
        break;
      }
      if (readingCancelledRef.current) break;
      // Brief pause between sentences
      await new Promise((resolve) => setTimeout(resolve, 350));
    }

    if (!readingCancelledRef.current) {
      setIsPlayingFullPage(false);
      setActiveSentenceIndex(null);
    }
  };

  // AAC phrase shortcut click
  const handleSpeakAacPhrase = (phrase: string) => {
    stopSpeaking();
    readingCancelledRef.current = true;
    setIsPlayingFullPage(false);
    playChime('tap');
    speak(t(phrase));
    setSpokenPhraseToast(t(phrase));
    setTimeout(() => {
      setSpokenPhraseToast((prev) => (prev === t(phrase) ? null : prev));
    }, 3000);
  };

  // Emotion check-in select
  const handleSelectEmotion = (emotionKey: string) => {
    playChime('tap');
    setPageReflections((prev) => ({
      ...prev,
      [currentPageIndex]: emotionKey,
    }));
    const opt = EMOTION_OPTIONS.find((e) => e.key === emotionKey);
    if (opt) {
      speak(t(opt.supportiveMessage));
    }
  };

  // Complete story celebration
  const handleCompleteStory = () => {
    stopSpeaking();
    readingCancelledRef.current = true;
    setIsPlayingFullPage(false);
    playChime('star');

    // Award keepsake sticker and stars
    if (awardSocialStorySticker) {
      awardSocialStorySticker(story);
    } else if (awardRoutineSticker) {
      awardRoutineSticker({
        id: story.id,
        title: story.title,
        emoji: story.stickerSrc || getStoryStickerFallback(story.id),
      } as any);
    }

    setShowCelebration(true);
  };

  const currentReflectionKey = pageReflections[currentPageIndex];
  const currentEmotion = EMOTION_OPTIONS.find((e) => e.key === currentReflectionKey);

  const textSizeClass =
    textSize === 'normal'
      ? 'text-base sm:text-lg'
      : textSize === 'large'
      ? 'text-lg sm:text-2xl'
      : 'text-2xl sm:text-3xl';

  return (
    <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs overflow-y-auto overscroll-contain p-2.5 sm:p-4">
      <div className="max-w-3xl w-full mx-auto flex flex-col space-y-2.5 sm:space-y-3 pb-32 sm:pb-16">
        {/* TOP NAVIGATION & CONTROLS BAR */}
        <div className="bg-white sm:rounded-2xl p-3 sm:p-4 mb-2 sm:mb-3 shadow-md border-b-2 sm:border-2 border-slate-200/80 flex items-center justify-between gap-2 flex-wrap">
          <div className="flex items-center gap-2">
            <button
              onClick={() => {
                stopSpeaking();
                onClose();
              }}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold text-xs transition-all cursor-pointer"
            >
              <ArrowLeft className="w-4 h-4" />
              <span>{t('Back to Stories')}</span>
            </button>

            <div className="hidden sm:flex items-center gap-1.5 pl-2 border-l border-slate-200">
              <RoutineStickerIcon
                emoji={story.stickerSrc || getStoryStickerFallback(story.id) || story.emoji}
                title={story.title}
                className="w-6 h-6 object-contain"
              />
              <span className="text-xs sm:text-sm font-black text-slate-800 truncate max-w-[200px]">
                {t(story.title)}
              </span>
            </div>
          </div>

          {/* Center Page Progress Indicator */}
          <div className="flex items-center gap-2">
            <span
              className={`text-xs font-bold ${
                themePalette?.textAccent || 'text-amber-950'
              } ${themePalette?.badgeBg || 'bg-amber-100'} border ${
                themePalette?.primaryBorder || 'border-amber-300'
              } px-3 py-1 rounded-full`}
            >
              {t('Page')} {currentPageIndex + 1} {t('of')} {pages.length}
            </span>

            {/* Quick Page Dots */}
            <div className="hidden md:flex items-center gap-1">
              {pages.map((_, idx) => (
                <button
                  key={idx}
                  onClick={() => {
                    setCurrentPageIndex(idx);
                    playChime('tap');
                  }}
                  className={`w-2.5 h-2.5 rounded-full transition-all cursor-pointer ${
                    idx === currentPageIndex
                      ? `${themePalette?.primaryBg || 'bg-amber-500'} scale-125`
                      : 'bg-slate-300 hover:bg-slate-400'
                  }`}
                  title={`${t('Page')} ${idx + 1}`}
                />
              ))}
            </div>
          </div>

          {/* Right Toolbar: Text Size & Font Adjustments */}
          <div className="flex items-center gap-1.5">
            <div className="flex items-center bg-slate-100 rounded-xl p-0.5 border border-slate-200">
              <button
                onClick={() => setTextSize('normal')}
                className={`px-2 py-1 rounded-lg text-xs font-bold transition-all ${
                  textSize === 'normal'
                    ? 'bg-white shadow-2xs text-slate-900'
                    : 'text-slate-500 hover:text-slate-800'
                }`}
                title="Normal text"
              >
                A
              </button>
              <button
                onClick={() => setTextSize('large')}
                className={`px-2 py-1 rounded-lg text-xs font-black transition-all ${
                  textSize === 'large'
                    ? 'bg-white shadow-2xs text-slate-900'
                    : 'text-slate-500 hover:text-slate-800'
                }`}
                title="Large text"
              >
                A+
              </button>
              <button
                onClick={() => setTextSize('huge')}
                className={`px-2 py-1 rounded-lg text-sm font-black transition-all ${
                  textSize === 'huge'
                    ? 'bg-white shadow-2xs text-slate-900'
                    : 'text-slate-500 hover:text-slate-800'
                }`}
                title="Extra large text"
              >
                A++
              </button>
            </div>

            <button
              onClick={() => setIsDyslexicFont((prev) => !prev)}
              className={`p-1.5 rounded-xl border text-xs font-bold flex items-center gap-1 transition-all cursor-pointer ${
                isDyslexicFont
                  ? `${themePalette?.badgeBg || 'bg-amber-100'} ${themePalette?.primaryBorder || 'border-amber-400'} ${
                      themePalette?.textAccent || 'text-amber-900'
                    }`
                  : 'bg-slate-100 border-slate-200 text-slate-600 hover:bg-slate-200'
              }`}
              title={t('High-Legibility Font Toggle')}
            >
              <Type className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">{t('Spaced')}</span>
            </button>

            {story.isCustom && onEdit && (
              <button
                onClick={onEdit}
                className="p-1.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 transition-all cursor-pointer"
                title={t('Edit Story')}
              >
                <Edit3 className="w-4 h-4" />
              </button>
            )}

            <button
              onClick={() => {
                stopSpeaking();
                onClose();
              }}
              className="p-1.5 rounded-xl bg-slate-100 hover:bg-rose-100 text-slate-600 hover:text-rose-600 transition-all cursor-pointer"
              title={t('Close')}
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* PROGRESS TRACK */}
        <div className="w-full bg-slate-200/80 h-2 rounded-full overflow-hidden mb-3 border border-slate-300/40">
          <div
            className={`h-full transition-all duration-300 rounded-full ${
              themePalette?.primaryBg || 'bg-amber-500'
            }`}
            style={{ width: `${progressPercent}%` }}
          />
        </div>

        {/* MAIN PICTURE BOOK STAGE */}
        <div
          className={`bg-white rounded-2xl sm:rounded-3xl border-2 sm:border-3 ${
            themePalette?.primaryBorder || 'border-amber-300'
          } shadow-xl p-4 sm:p-8 flex flex-col items-center text-center relative overflow-hidden`}
        >
          {/* Subtle Ambient Theme Glow */}
          <div
            className={`absolute -top-16 left-1/2 -translate-x-1/2 w-64 h-64 rounded-full ${
              themePalette?.badgeBg || 'bg-amber-200'
            } blur-3xl opacity-30 pointer-events-none`}
          />

          {/* Story Title & Page Number Badge */}
          <div className="flex items-center gap-2 mb-3">
            <RoutineStickerIcon
              emoji={story.stickerSrc || getStoryStickerFallback(story.id) || story.emoji}
              title={story.title}
              className="w-8 h-8 object-contain shrink-0"
            />
            <h2 className="text-xl sm:text-2xl font-black text-slate-800">{t(story.title)}</h2>
          </div>

          {/* Big Tactile Illustration Frame */}
          <div
            className={`w-36 h-36 sm:w-48 sm:h-48 rounded-3xl ${
              themePalette?.primaryLight || 'bg-amber-50'
            } border-3 ${
              themePalette?.primaryBorder || 'border-amber-200'
            } flex items-center justify-center p-4 mb-5 shadow-inner transition-transform hover:scale-102`}
          >
            <RoutineStickerIcon
              emoji={currentPage.photoUrl || currentPage.emoji || story.stickerSrc}
              className="w-24 h-24 sm:w-32 sm:h-32 object-contain drop-shadow-sm"
            />
          </div>

          {/* SENTENCE-BY-SENTENCE KARAOKE TEXT CONTAINER */}
          <div
            className={`w-full max-w-xl mx-auto mb-6 text-slate-800 leading-relaxed font-bold transition-all ${textSizeClass} ${
              isDyslexicFont ? 'tracking-wider leading-loose font-medium' : ''
            }`}
          >
            <div className="flex flex-col gap-2.5 items-center">
              {sentences.map((sentence, idx) => {
                const isActive = activeSentenceIndex === idx;
                return (
                  <button
                    key={idx}
                    type="button"
                    onClick={() => handleReadSentence(sentence, idx)}
                    className={`w-full text-center px-4 py-2.5 rounded-2xl transition-all cursor-pointer ${
                      isActive
                        ? `${themePalette?.badgeBg || 'bg-amber-100'} border-2 ${
                            themePalette?.primaryBorder || 'border-amber-400'
                          } ${
                            themePalette?.textAccent || 'text-amber-950'
                          } font-black scale-102 shadow-sm`
                        : 'hover:bg-slate-50 border-2 border-transparent text-slate-700'
                    }`}
                  >
                    <span className="inline-flex items-center justify-center gap-1.5 flex-wrap">
                      {isActive && (
                        <Volume2
                          className={`w-4 h-4 animate-pulse shrink-0 ${
                            themePalette?.textAccent || 'text-amber-600'
                          }`}
                        />
                      )}
                      <span>{sentence}</span>
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* AUDIO CONTROLS BAR: Play Full Page / Pause */}
          <div className="flex items-center justify-center gap-2.5 sm:gap-3 mb-5 w-full max-w-md mx-auto">
            <button
              onClick={handleToggleFullPageRead}
              className={`flex-1 flex items-center justify-center gap-2 px-4 py-2.5 rounded-2xl font-black text-xs sm:text-sm shadow-xs transition-all cursor-pointer active:scale-95 whitespace-nowrap ${
                isPlayingFullPage
                  ? 'bg-rose-500 hover:bg-rose-600 text-white'
                  : `${themePalette?.primaryBg || 'bg-amber-500'} ${
                      themePalette?.primaryHover || 'hover:bg-amber-600'
                    } text-white`
              }`}
            >
              {isPlayingFullPage ? (
                <>
                  <Square className="w-4 h-4 fill-current shrink-0" />
                  <span>{t('Stop Reading')}</span>
                </>
              ) : (
                <>
                  <Volume2 className="w-4 h-4 shrink-0" />
                  <span>{t('Read Page Aloud')}</span>
                </>
              )}
            </button>

            {/* Toggle Emotional Check-in */}
            <button
              onClick={() => {
                setShowEmotionPicker((prev) => !prev);
                playChime('tap');
              }}
              className={`flex-1 flex items-center justify-center gap-2 px-4 py-2.5 rounded-2xl font-bold text-xs sm:text-sm border transition-all cursor-pointer active:scale-95 whitespace-nowrap ${
                showEmotionPicker || currentEmotion
                  ? `${themePalette?.badgeBg || 'bg-amber-100'} ${
                      themePalette?.primaryBorder || 'border-amber-300'
                    } ${themePalette?.textAccent || 'text-amber-900'}`
                  : 'bg-slate-100 hover:bg-slate-200 border-slate-200 text-slate-700'
              }`}
            >
              {currentEmotion ? (
                <>
                  <ThemedEmotionFace
                    emotionId={currentEmotion.key}
                    theme={activeTheme}
                    className="w-5 h-5 object-contain shrink-0"
                  />
                  <span>{t(currentEmotion.label)}</span>
                </>
              ) : (
                <>
                  <Smile className="w-4 h-4 shrink-0" />
                  <span>{t('How Would I Feel?')}</span>
                </>
              )}
            </button>
          </div>

          {/* INTERACTIVE "HOW WOULD I FEEL?" EMOTIONAL CHECK-IN DRAWER */}
          {(showEmotionPicker || currentEmotion) && (
            <div className="w-full max-w-xl mx-auto bg-slate-50 rounded-2xl p-4 border-2 border-slate-200/90 mb-6 text-left animate-in fade-in slide-in-from-top-2">
              <div className="flex items-center justify-between mb-2">
                <span className="text-xs font-black uppercase tracking-wider text-slate-600 flex items-center gap-1.5">
                  <Smile className="w-3.5 h-3.5 text-amber-500" />
                  <span>{t('How would you feel on this page?')}</span>
                </span>
                {currentEmotion && (
                  <button
                    onClick={() => {
                      setPageReflections((prev) => {
                        const copy = { ...prev };
                        delete copy[currentPageIndex];
                        return copy;
                      });
                    }}
                    className="text-[11px] font-bold text-slate-400 hover:text-slate-600 cursor-pointer"
                  >
                    {t('Clear')}
                  </button>
                )}
              </div>

              {/* 5 Friendly Theme-Specific Emotion Buttons */}
              <div className="grid grid-cols-2 sm:grid-cols-5 gap-2 mb-3">
                {EMOTION_OPTIONS.map((opt) => {
                  const isSelected = currentReflectionKey === opt.key;
                  return (
                    <button
                      key={opt.key}
                      onClick={() => handleSelectEmotion(opt.key)}
                      className={`py-2 px-1.5 rounded-xl border-2 flex flex-col items-center justify-center gap-1.5 text-center transition-all cursor-pointer active:scale-95 group ${
                        isSelected
                          ? `${opt.badgeBg} ${opt.border} ${opt.textColor} font-black shadow-xs ring-2 ring-amber-400/50`
                          : 'bg-white border-slate-200 text-slate-600 hover:bg-slate-100'
                      }`}
                    >
                      <ThemedEmotionFace
                        emotionId={opt.key}
                        theme={activeTheme}
                        className="w-12 h-12 object-contain drop-shadow-2xs transition-transform group-hover:scale-105"
                      />
                      <span className="text-[11px] leading-tight font-bold">{t(opt.label)}</span>
                    </button>
                  );
                })}
              </div>

              {/* Neuro-Affirming Supportive Reassurance Card */}
              {currentEmotion && (
                <div
                  className={`p-3.5 rounded-xl border ${currentEmotion.badgeBg} ${currentEmotion.border} flex items-start gap-3`}
                >
                  <ThemedEmotionFace
                    emotionId={currentEmotion.key}
                    theme={activeTheme}
                    className="w-12 h-12 object-contain shrink-0 drop-shadow-xs"
                  />
                  <div className="flex-1">
                    <p className={`text-xs font-bold ${currentEmotion.textColor} leading-relaxed`}>
                      {t(currentEmotion.supportiveMessage)}
                    </p>
                    <div className="flex items-center gap-2 mt-2">
                      <button
                        onClick={() => speak(t(currentEmotion.supportiveMessage))}
                        className="px-2.5 py-1 rounded-lg bg-white/80 hover:bg-white text-slate-700 text-[11px] font-black border border-slate-200/80 flex items-center gap-1 cursor-pointer"
                      >
                        <Volume2 className="w-3 h-3" />
                        <span>{t('Hear Message')}</span>
                      </button>
                      <div className="flex items-center gap-1 text-[11px] text-slate-500 font-medium">
                        <Wind className="w-3 h-3 text-sky-500" />
                        <span>{t('Take 3 slow breaths')}</span>
                      </div>
                    </div>
                  </div>
                </div>
              )}
            </div>
          )}

          {/* SITUATIONAL AAC SHORTCUTS BAR */}
          {story.suggestedPhrases && story.suggestedPhrases.length > 0 && (
            <div className="w-full max-w-xl mx-auto bg-amber-50/60 rounded-2xl p-3.5 border border-amber-200/70 mb-6 text-left">
              <div className="flex items-center justify-between mb-2">
                <span className="text-[11px] font-black uppercase tracking-wider text-amber-900 flex items-center gap-1.5">
                  <MessageCircle className="w-3.5 h-3.5 text-amber-600" />
                  <span>{t('Things I can say right now:')}</span>
                </span>
                {spokenPhraseToast && (
                  <span className="text-[11px] font-black text-emerald-700 bg-emerald-100 px-2 py-0.5 rounded-full animate-in fade-in">
                    {t('Spoke phrase!')}
                  </span>
                )}
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 w-full">
                {story.suggestedPhrases.map((phrase, idx) => (
                  <button
                    key={idx}
                    type="button"
                    onClick={() => handleSpeakAacPhrase(phrase)}
                    className="w-full flex items-center gap-2 py-2.5 px-3.5 rounded-xl bg-white hover:bg-amber-100/70 border border-amber-300/80 text-amber-950 font-bold text-xs shadow-2xs active:scale-95 transition-all cursor-pointer group text-left"
                  >
                    <Volume2 className="w-3.5 h-3.5 text-amber-500 group-hover:scale-110 transition-transform shrink-0" />
                    <span className="truncate">"{t(phrase)}"</span>
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* BOTTOM NAVIGATION FOOTER: Previous & Next Page Controls */}
          <div className="flex items-center justify-between w-full max-w-md mx-auto gap-3 pt-3 pb-[max(2rem,calc(env(safe-area-inset-bottom,0px)+1.5rem))] border-t border-slate-100">
            <button
              onClick={goToPrevPage}
              disabled={isFirstPage}
              className={`flex-1 flex items-center justify-center gap-1.5 px-4 py-3 rounded-2xl font-black text-xs sm:text-sm transition-all cursor-pointer ${
                isFirstPage
                  ? 'bg-slate-100 text-slate-300 cursor-not-allowed'
                  : 'bg-slate-200 hover:bg-slate-300 text-slate-800 active:scale-95'
              }`}
            >
              <ChevronLeft className="w-4 h-4" />
              <span>{t('Previous Page')}</span>
            </button>

            <button
              onClick={goToNextPage}
              className={`flex-1 flex items-center justify-center gap-2 px-4 py-3 rounded-2xl font-black text-xs sm:text-sm ${
                themePalette?.primaryBg || 'bg-amber-500'
              } ${
                themePalette?.primaryHover || 'hover:bg-amber-600'
              } text-white shadow-md active:scale-95 transition-all cursor-pointer`}
            >
              <span>
                {isLastPage ? t('Complete Story & Collect Badge!') : t('Next Page')}
              </span>
              {isLastPage ? (
                <Star className="w-4 h-4 fill-amber-300 text-amber-300 shrink-0 inline-block" />
              ) : (
                <ChevronRight className="w-4 h-4" />
              )}
            </button>
          </div>
        </div>
      </div>

      {/* STORY COMPLETION CELEBRATION MODAL */}
      {showCelebration && (
        <div className="fixed inset-0 z-60 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4 animate-in fade-in">
          <div
            className={`bg-white rounded-3xl max-w-md w-full p-6 sm:p-8 text-center shadow-2xl border-4 ${
              themePalette?.primaryBorder || 'border-amber-300'
            } relative animate-in zoom-in-95 overflow-hidden`}
          >
            {/* Thematic Ambient Glow */}
            <div
              className={`absolute -top-12 left-1/2 -translate-x-1/2 w-48 h-48 rounded-full ${
                themePalette?.badgeBg || 'bg-amber-200'
              } blur-3xl opacity-40 pointer-events-none`}
            />

            {/* Keepsake Story Sticker Trophy Badge */}
            <div className="relative mx-auto mb-4 w-28 h-28 flex items-center justify-center">
              <div
                className={`w-28 h-28 rounded-full border-4 ${
                  themePalette?.primaryBorder || 'border-amber-400'
                } ${
                  themePalette?.primaryLight || 'bg-amber-50'
                } flex items-center justify-center shadow-lg transform rotate-3 hover:rotate-0 transition-transform duration-300`}
              >
                <RoutineStickerIcon
                  emoji={story.stickerSrc || getStoryStickerFallback(story.id) || story.emoji}
                  title={story.title}
                  className="w-20 h-20 object-contain drop-shadow-md"
                />
              </div>
            </div>

            <h3 className="text-2xl sm:text-3xl font-black text-slate-800 mb-1">
              {t('Story Complete!')}
            </h3>
            <p className="text-slate-600 font-bold text-sm sm:text-base mb-3">
              {t('Fantastic reading,')} {childName || t('friend')}!
            </p>

            {/* Reward Stars Award */}
            <div
              className={`inline-flex items-center gap-2 px-4 py-2 rounded-2xl ${
                themePalette?.badgeBg || 'bg-amber-100'
              } ${
                themePalette?.textAccent || 'text-amber-950'
              } font-black text-sm mb-5 shadow-xs`}
            >
              <Star className="w-5 h-5 fill-amber-400 text-amber-500" />
              <span>{t('+3 Stars Added to Your Rewards!')}</span>
            </div>

            {/* KEY TAKEAWAYS RECAP CARDS */}
            {story.keyTakeaways && story.keyTakeaways.length > 0 && (
              <div className="text-left bg-slate-50 rounded-2xl p-4 border border-slate-200 mb-6">
                <span className="text-[11px] font-black uppercase tracking-wider text-slate-600 block mb-2 flex items-center gap-1.5">
                  <BookOpen className="w-3.5 h-3.5 text-amber-500" />
                  <span>{t('Key Takeaways to Remember:')}</span>
                </span>
                <div className="space-y-2">
                  {story.keyTakeaways.map((takeaway, idx) => (
                    <div
                      key={idx}
                      onClick={() => speak(t(takeaway))}
                      className="flex items-start gap-2 text-xs font-bold text-slate-700 bg-white p-2 rounded-xl border border-slate-100 shadow-2xs hover:bg-amber-50/50 cursor-pointer transition-colors"
                    >
                      <CheckCircle2 className="w-4 h-4 text-emerald-500 shrink-0 mt-0.5" />
                      <span>{t(takeaway)}</span>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Action Buttons */}
            <div className="flex items-center gap-3">
              <button
                onClick={() => {
                  setShowCelebration(false);
                  setCurrentPageIndex(0);
                  playChime('tap');
                }}
                className="flex-1 py-3 px-4 rounded-2xl bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold text-xs sm:text-sm flex items-center justify-center gap-1.5 cursor-pointer"
              >
                <RotateCcw className="w-4 h-4" />
                <span>{t('Read Again')}</span>
              </button>

              <button
                onClick={() => {
                  setShowCelebration(false);
                  onClose();
                }}
                className={`flex-1 py-3 px-4 rounded-2xl ${
                  themePalette?.primaryBg || 'bg-amber-500'
                } ${
                  themePalette?.primaryHover || 'hover:bg-amber-600'
                } text-white font-black text-xs sm:text-sm flex items-center justify-center gap-1.5 shadow-md cursor-pointer`}
              >
                <CheckCircle2 className="w-4 h-4" />
                <span>{t('Back to Stories')}</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
