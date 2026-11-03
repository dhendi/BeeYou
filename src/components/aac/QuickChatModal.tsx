import React, { useState, useEffect } from 'react';
import { 
  X, 
  Smile, 
  Sun, 
  Hand, 
  Clock, 
  HelpCircle, 
  Star, 
  Heart, 
  ThumbsUp, 
  Check, 
  Tablet, 
  RotateCcw, 
  VolumeX, 
  Coffee, 
  Hourglass, 
  AlertTriangle, 
  ShieldAlert, 
  Activity, 
  Zap, 
  Frown, 
  User,
  MessageSquare,
  Compass,
  Moon,
  History,
  Trash2,
  CornerDownRight,
  Volume2
} from 'lucide-react';
import { playChime } from '../../utils/audio';
import { t } from '../../services/translator';
import { useApp } from '../../context/AppContext';
import { AACItem } from '../../types';

export interface QuickChatPhrase {
  text: string;
  icon: React.ComponentType<{ className?: string }>;
}

export interface QuickChatGroup {
  title: string;
  phrases: QuickChatPhrase[];
}

export const QUICK_CHAT_GROUPS: QuickChatGroup[] = [
  {
    title: 'Greetings & Social',
    phrases: [
      { text: 'Hello!', icon: Smile },
      { text: 'Good morning!', icon: Sun },
      { text: 'Goodbye!', icon: Hand },
      { text: 'See you later!', icon: Clock },
      { text: 'How are you?', icon: HelpCircle },
      { text: 'Have a great day!', icon: Star },
    ],
  },
  {
    title: 'Polite & Courteous',
    phrases: [
      { text: 'Please.', icon: Heart },
      { text: 'Thank you very much!', icon: Smile },
      { text: "You're welcome!", icon: ThumbsUp },
      { text: 'Excuse me please.', icon: Hand },
      { text: 'I love you!', icon: Heart },
      { text: 'Yes, please.', icon: Check },
      { text: 'No, thank you.', icon: X },
    ],
  },
  {
    title: 'Self-Advocacy & AAC',
    phrases: [
      { text: 'I communicate using this AAC tablet. Please give me time to reply.', icon: Tablet },
      { text: 'I do not understand. Can you explain differently?', icon: HelpCircle },
      { text: 'Can you please repeat that?', icon: RotateCcw },
      { text: 'It is too loud and overwhelming here.', icon: VolumeX },
      { text: 'I need a sensory quiet break.', icon: Coffee },
      { text: 'Please do not rush me.', icon: Hourglass },
    ],
  },
  {
    title: 'Urgent Needs',
    phrases: [
      { text: 'Please help me right now!', icon: AlertTriangle },
      { text: 'Stop that please, I do not like it.', icon: ShieldAlert },
      { text: 'I need to use the restroom.', icon: Activity },
      { text: 'Something hurts.', icon: Zap },
      { text: 'I feel sick to my tummy.', icon: Frown },
      { text: 'I want my caregiver or mom.', icon: User },
    ],
  },
];

export interface QuickChatModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSpeakPhrase: (text: string) => void;
  recentPhrases?: Array<{ id: string; text: string; items?: AACItem[] }>;
  favoritePhrases?: string[];
  onToggleFavorite?: (phrase: string, e?: React.MouseEvent) => void;
  onClearRecentPhrases?: () => void;
  onLoadRecentPhraseIntoSentence?: (item: { id: string; text: string; items?: AACItem[] }) => void;
  timeContext?: 'morning' | 'day' | 'night';
  onSetTimeContext?: (ctx: 'morning' | 'day' | 'night') => void;
  timeSuggestions?: Record<'morning' | 'day' | 'night', { label: string; icon: any; phrases: string[] }>;
}

type QuickChatFilter = 'all' | 'context' | 'favorites' | 'recents' | 'social' | 'urgent';

export const QuickChatModal: React.FC<QuickChatModalProps> = ({
  isOpen,
  onClose,
  onSpeakPhrase,
  recentPhrases = [],
  favoritePhrases = [],
  onToggleFavorite,
  onClearRecentPhrases,
  onLoadRecentPhraseIntoSentence,
  timeContext = 'day',
  onSetTimeContext,
  timeSuggestions,
}) => {
  const { isPremium, triggerUpgrade } = useApp();
  const [activeFilter, setActiveFilter] = useState<QuickChatFilter>('all');

  useEffect(() => {
    if (isOpen && !isPremium) {
      onClose();
      triggerUpgrade('Quick Chat expressions with instant social and urgent phrases are exclusive to BeeYou Plus! Start your 15-day free trial.');
    }
  }, [isOpen, isPremium, onClose, triggerUpgrade]);

  if (!isOpen || !isPremium) return null;

  const currentSuggestions = timeSuggestions?.[timeContext]?.phrases || [
    'I need a break', 'I want lunch', 'Can I play?', 'Bathroom please', 'I feel tired', 'Help me please'
  ];

  const handleSpeak = (text: string) => {
    onSpeakPhrase(text);
    playChime('tap');
  };

  return (
    <div 
      role="dialog"
      aria-modal="true"
      aria-label={t('Quick Chat Expressions')}
      className="fixed inset-0 z-50 flex items-center justify-center p-2.5 sm:p-6 bg-slate-950/70 backdrop-blur-xs animate-in fade-in"
      onClick={onClose}
    >
      <div 
        className="bg-[#FFFDF7] dark:bg-slate-900 rounded-3xl max-w-2xl w-full max-h-[90vh] flex flex-col shadow-2xl border-2 sm:border-4 border-indigo-200 dark:border-indigo-900/60 overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="bg-gradient-to-r from-indigo-700 via-purple-700 to-indigo-800 p-3.5 sm:p-4 text-white flex items-center justify-between shrink-0">
          <div className="flex items-center gap-2.5">
            <span className="p-2 bg-white/20 rounded-xl flex items-center justify-center shadow-2xs">
              <MessageSquare className="w-5 h-5 sm:w-6 sm:h-6" />
            </span>
            <div>
              <h3 className="font-black text-sm sm:text-base leading-tight">{t('Quick Chat & Expressions')}</h3>
              <p className="text-[11px] sm:text-xs text-indigo-100 font-medium">
                {t('Tap any phrase to speak instantly — active sentence is preserved!')}
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 rounded-xl bg-white/20 hover:bg-white/30 text-white transition cursor-pointer active:scale-95"
            aria-label={t('Close')}
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Filter Navigation Bar */}
        <div className="flex items-center gap-1 px-3 py-2 bg-stone-100/80 dark:bg-slate-800/80 border-b border-stone-200 dark:border-slate-700 overflow-x-auto scrollbar-none shrink-0">
          <button
            type="button"
            onClick={() => setActiveFilter('all')}
            className={`px-3 py-1.5 rounded-xl text-xs font-black transition-all cursor-pointer whitespace-nowrap active:scale-95 ${
              activeFilter === 'all'
                ? 'bg-indigo-600 text-white shadow-2xs'
                : 'text-stone-700 dark:text-stone-300 hover:bg-stone-200 dark:hover:bg-slate-700'
            }`}
          >
            {t('All')}
          </button>

          <button
            type="button"
            onClick={() => setActiveFilter('context')}
            className={`px-3 py-1.5 rounded-xl text-xs font-black transition-all cursor-pointer flex items-center gap-1.5 whitespace-nowrap active:scale-95 ${
              activeFilter === 'context'
                ? 'bg-amber-500 text-amber-950 shadow-2xs'
                : 'text-stone-700 dark:text-stone-300 hover:bg-stone-200 dark:hover:bg-slate-700'
            }`}
          >
            <Sun className="w-3.5 h-3.5 text-amber-600 dark:text-amber-400" />
            <span>{t('Daily Context')}</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveFilter('favorites')}
            className={`px-3 py-1.5 rounded-xl text-xs font-black transition-all cursor-pointer flex items-center gap-1.5 whitespace-nowrap active:scale-95 ${
              activeFilter === 'favorites'
                ? 'bg-amber-400 text-amber-950 shadow-2xs'
                : 'text-stone-700 dark:text-stone-300 hover:bg-stone-200 dark:hover:bg-slate-700'
            }`}
          >
            <Star className="w-3.5 h-3.5 fill-amber-400 text-amber-500" />
            <span>{t('Favorites')}</span>
            {favoritePhrases.length > 0 && (
              <span className="px-1.5 py-0.2 rounded-full text-[10px] bg-amber-200 dark:bg-amber-900 text-amber-950 dark:text-amber-100 font-black">
                {favoritePhrases.length}
              </span>
            )}
          </button>

          <button
            type="button"
            onClick={() => setActiveFilter('recents')}
            className={`px-3 py-1.5 rounded-xl text-xs font-black transition-all cursor-pointer flex items-center gap-1.5 whitespace-nowrap active:scale-95 ${
              activeFilter === 'recents'
                ? 'bg-indigo-500 text-white shadow-2xs'
                : 'text-stone-700 dark:text-stone-300 hover:bg-stone-200 dark:hover:bg-slate-700'
            }`}
          >
            <History className="w-3.5 h-3.5 text-indigo-500 dark:text-indigo-300" />
            <span>{t('Recents')}</span>
            {recentPhrases.length > 0 && (
              <span className="px-1.5 py-0.2 rounded-full text-[10px] bg-indigo-200 dark:bg-indigo-900 text-indigo-950 dark:text-indigo-100 font-black">
                {recentPhrases.length}
              </span>
            )}
          </button>

          <button
            type="button"
            onClick={() => setActiveFilter('social')}
            className={`px-3 py-1.5 rounded-xl text-xs font-black transition-all cursor-pointer flex items-center gap-1.5 whitespace-nowrap active:scale-95 ${
              activeFilter === 'social'
                ? 'bg-purple-600 text-white shadow-2xs'
                : 'text-stone-700 dark:text-stone-300 hover:bg-stone-200 dark:hover:bg-slate-700'
            }`}
          >
            <Smile className="w-3.5 h-3.5 text-purple-600 dark:text-purple-300" />
            <span>{t('Social')}</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveFilter('urgent')}
            className={`px-3 py-1.5 rounded-xl text-xs font-black transition-all cursor-pointer flex items-center gap-1.5 whitespace-nowrap active:scale-95 ${
              activeFilter === 'urgent'
                ? 'bg-rose-600 text-white shadow-2xs'
                : 'text-stone-700 dark:text-stone-300 hover:bg-stone-200 dark:hover:bg-slate-700'
            }`}
          >
            <AlertTriangle className="w-3.5 h-3.5 text-rose-500" />
            <span>{t('Urgent')}</span>
          </button>
        </div>

        {/* Scrollable Modal Content */}
        <div className="flex-1 overflow-y-auto p-3.5 sm:p-5 space-y-4">
          
          {/* SECTION 1: TIME CONTEXT & ROUTINE PHRASES */}
          {(activeFilter === 'all' || activeFilter === 'context') && (
            <div className="bg-amber-50/70 dark:bg-amber-950/20 border-2 border-amber-200 dark:border-amber-900/50 rounded-2xl p-3 sm:p-3.5 space-y-2.5 shadow-2xs">
              <div className="flex items-center justify-between flex-wrap gap-2">
                <div className="flex items-center gap-1.5">
                  <Sun className="w-4 h-4 text-amber-600 dark:text-amber-400" />
                  <h4 className="text-xs font-black text-amber-950 dark:text-amber-100 uppercase tracking-wider">
                    {t('Daily Context & Routine Phrases')}
                  </h4>
                </div>

                {/* Morning / Day / Bedtime switcher */}
                {onSetTimeContext && (
                  <div className="flex items-center gap-1 bg-white/80 dark:bg-slate-800 p-0.5 rounded-xl border border-amber-200 dark:border-amber-800">
                    <button
                      type="button"
                      onClick={() => onSetTimeContext('morning')}
                      className={`px-2 py-0.5 rounded-lg text-[11px] font-bold flex items-center gap-1 transition-all cursor-pointer ${
                        timeContext === 'morning'
                          ? 'bg-amber-400 text-amber-950 font-black shadow-2xs'
                          : 'text-stone-600 dark:text-stone-400 hover:bg-stone-100 dark:hover:bg-slate-700'
                      }`}
                    >
                      <Sun className="w-3 h-3 text-amber-600" />
                      <span>{t('Morning')}</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => onSetTimeContext('day')}
                      className={`px-2 py-0.5 rounded-lg text-[11px] font-bold flex items-center gap-1 transition-all cursor-pointer ${
                        timeContext === 'day'
                          ? 'bg-amber-400 text-amber-950 font-black shadow-2xs'
                          : 'text-stone-600 dark:text-stone-400 hover:bg-stone-100 dark:hover:bg-slate-700'
                      }`}
                    >
                      <Compass className="w-3 h-3 text-sky-600" />
                      <span>{t('Day')}</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => onSetTimeContext('night')}
                      className={`px-2 py-0.5 rounded-lg text-[11px] font-bold flex items-center gap-1 transition-all cursor-pointer ${
                        timeContext === 'night'
                          ? 'bg-amber-400 text-amber-950 font-black shadow-2xs'
                          : 'text-stone-600 dark:text-stone-400 hover:bg-stone-100 dark:hover:bg-slate-700'
                      }`}
                    >
                      <Moon className="w-3 h-3 text-indigo-600" />
                      <span>{t('Bedtime')}</span>
                    </button>
                  </div>
                )}
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                {currentSuggestions.map((phrase) => {
                  const isFav = favoritePhrases.includes(phrase);
                  return (
                    <div
                      key={`time-${phrase}`}
                      className="p-2.5 rounded-xl border border-amber-200 dark:border-amber-800/80 bg-white dark:bg-slate-800 text-slate-900 dark:text-white font-bold text-xs sm:text-sm flex items-center justify-between gap-2 shadow-2xs hover:border-amber-400 transition-all group"
                    >
                      <button
                        type="button"
                        onClick={() => handleSpeak(phrase)}
                        className="flex items-center gap-2 flex-1 text-left cursor-pointer active:scale-95 transition-transform"
                      >
                        <Volume2 className="w-4 h-4 text-amber-600 dark:text-amber-400 shrink-0" />
                        <span className="leading-snug">{t(phrase)}</span>
                      </button>

                      {onToggleFavorite && (
                        <button
                          type="button"
                          onClick={(e) => onToggleFavorite(phrase, e)}
                          className="p-1 rounded-lg text-stone-400 hover:text-amber-500 cursor-pointer transition-colors"
                          title={isFav ? t('Remove from favorites') : t('Star to favorites')}
                        >
                          <Star className={`w-4 h-4 ${isFav ? 'fill-amber-400 text-amber-500' : 'text-stone-300 dark:text-slate-600 group-hover:text-amber-400'}`} />
                        </button>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* SECTION 2: FAVORITE PHRASES */}
          {(activeFilter === 'all' || activeFilter === 'favorites') && favoritePhrases.length > 0 && (
            <div className="bg-amber-100/40 dark:bg-amber-950/15 border-2 border-amber-300/80 dark:border-amber-900/40 rounded-2xl p-3 sm:p-3.5 space-y-2.5 shadow-2xs">
              <div className="flex items-center gap-1.5">
                <Star className="w-4 h-4 fill-amber-400 text-amber-500" />
                <h4 className="text-xs font-black text-amber-950 dark:text-amber-100 uppercase tracking-wider">
                  {t('Favorite Starred Phrases')} ({favoritePhrases.length})
                </h4>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                {favoritePhrases.map((phrase) => (
                  <div
                    key={`fav-${phrase}`}
                    className="p-2.5 rounded-xl border border-amber-300 bg-white dark:bg-slate-800 text-slate-900 dark:text-white font-bold text-xs sm:text-sm flex items-center justify-between gap-2 shadow-2xs hover:border-amber-500 transition-all"
                  >
                    <button
                      type="button"
                      onClick={() => handleSpeak(phrase)}
                      className="flex items-center gap-2 flex-1 text-left cursor-pointer active:scale-95 transition-transform"
                    >
                      <Volume2 className="w-4 h-4 text-amber-600 dark:text-amber-400 shrink-0" />
                      <span className="leading-snug">{phrase}</span>
                    </button>

                    {onToggleFavorite && (
                      <button
                        type="button"
                        onClick={(e) => onToggleFavorite(phrase, e)}
                        className="p-1 rounded-lg text-amber-500 hover:text-stone-400 cursor-pointer transition-colors"
                        title={t('Remove from favorites')}
                      >
                        <Star className="w-4 h-4 fill-amber-400 text-amber-500" />
                      </button>
                    )}
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* SECTION 3: RECENT SPOKEN PHRASES */}
          {(activeFilter === 'all' || activeFilter === 'recents') && recentPhrases.length > 0 && (
            <div className="bg-indigo-50/70 dark:bg-indigo-950/20 border-2 border-indigo-200 dark:border-indigo-900/50 rounded-2xl p-3 sm:p-3.5 space-y-2.5 shadow-2xs">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-1.5">
                  <History className="w-4 h-4 text-indigo-600 dark:text-indigo-400" />
                  <h4 className="text-xs font-black text-indigo-950 dark:text-indigo-100 uppercase tracking-wider">
                    {t('Recently Spoken Phrases')} ({recentPhrases.length})
                  </h4>
                </div>

                {onClearRecentPhrases && (
                  <button
                    type="button"
                    onClick={onClearRecentPhrases}
                    className="text-[11px] font-bold text-stone-500 hover:text-rose-600 flex items-center gap-1 transition-colors cursor-pointer"
                  >
                    <Trash2 className="w-3 h-3" />
                    <span>{t('Clear')}</span>
                  </button>
                )}
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                {recentPhrases.map((rec) => {
                  const isFav = favoritePhrases.includes(rec.text);
                  return (
                    <div
                      key={`recent-${rec.id}`}
                      className="p-2.5 rounded-xl border border-indigo-200 dark:border-indigo-800 bg-white dark:bg-slate-800 text-slate-900 dark:text-white font-bold text-xs sm:text-sm flex items-center justify-between gap-2 shadow-2xs hover:border-indigo-400 transition-all group"
                    >
                      <button
                        type="button"
                        onClick={() => handleSpeak(rec.text)}
                        className="flex items-center gap-2 flex-1 text-left cursor-pointer active:scale-95 transition-transform"
                      >
                        <Volume2 className="w-4 h-4 text-indigo-600 dark:text-indigo-400 shrink-0" />
                        <span className="leading-snug truncate max-w-[200px]">{rec.text}</span>
                      </button>

                      <div className="flex items-center gap-1 shrink-0">
                        {onLoadRecentPhraseIntoSentence && (
                          <button
                            type="button"
                            onClick={() => {
                              onLoadRecentPhraseIntoSentence(rec);
                              onClose();
                            }}
                            className="p-1 rounded text-stone-400 hover:text-indigo-600 hover:bg-indigo-50 dark:hover:bg-indigo-950 cursor-pointer transition-colors"
                            title={t('Load into sentence builder to edit')}
                          >
                            <CornerDownRight className="w-3.5 h-3.5" />
                          </button>
                        )}

                        {onToggleFavorite && (
                          <button
                            type="button"
                            onClick={(e) => onToggleFavorite(rec.text, e)}
                            className="p-1 rounded text-stone-400 hover:text-amber-500 cursor-pointer transition-colors"
                            title={isFav ? t('Remove from favorites') : t('Star to favorites')}
                          >
                            <Star className={`w-3.5 h-3.5 ${isFav ? 'fill-amber-400 text-amber-500' : 'text-stone-300 dark:text-slate-600 group-hover:text-amber-400'}`} />
                          </button>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* SECTION 4: STANDARD QUICK CHAT CATEGORIES */}
          {QUICK_CHAT_GROUPS.filter((grp) => {
            if (activeFilter === 'all') return true;
            if (activeFilter === 'social' && (grp.title.includes('Social') || grp.title.includes('Polite'))) return true;
            if (activeFilter === 'urgent' && (grp.title.includes('Urgent') || grp.title.includes('Self-Advocacy'))) return true;
            return false;
          }).map((grp, gIdx) => (
            <div key={gIdx} className="space-y-2">
              <h4 className="text-xs font-black text-slate-500 dark:text-slate-400 uppercase tracking-wider">
                {t(grp.title)}
              </h4>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                {grp.phrases.map((phrase, pIdx) => {
                  const IconComp = phrase.icon;
                  return (
                    <button
                      key={pIdx}
                      onClick={() => handleSpeak(phrase.text)}
                      className="p-3 rounded-2xl border-2 border-slate-200 dark:border-slate-700 hover:border-purple-300 dark:hover:border-purple-600 bg-slate-50 dark:bg-slate-800 hover:bg-purple-50 dark:hover:bg-slate-700/80 text-slate-900 dark:text-white font-bold text-xs sm:text-sm text-left flex items-center gap-2.5 shadow-2xs transition-all active:scale-95 cursor-pointer touch-manipulation"
                    >
                      <span className="p-1 rounded-lg bg-purple-100 dark:bg-purple-900/60 text-purple-700 dark:text-purple-300 shrink-0">
                        <IconComp className="w-4 h-4" />
                      </span>
                      <span className="leading-tight">{t(phrase.text)}</span>
                    </button>
                  );
                })}
              </div>
            </div>
          ))}

        </div>
      </div>
    </div>
  );
};
