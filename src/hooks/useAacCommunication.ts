import { useState, useEffect, useRef } from 'react';
import { AACItem, QuickPhrase, FavoriteSentence, AACCategory, AACFolder } from '../types';
import {
  DEFAULT_AAC_ITEMS,
  DEFAULT_AAC_FOLDERS,
  DEFAULT_QUICK_PHRASES,
  DEFAULT_FAVORITE_SENTENCES,
  getFavoriteSentenceSticker,
} from '../data/defaultData';
import { playChime, playAudioUrl } from '../utils/audio';
import {
  autocorrectAacGrammar,
  normalizeAacSentenceToEnglish,
  sanitizeAndMigrateFavoriteSentences,
} from '../utils/aacGrammar';
import { resolveAacImageUrl } from '../services/symbolService';
import { syncChildStatusToCaregiver, canCaregiverEditAac } from '../services/caregiverSync';
import { recordSpokenSentenceFrequency } from '../utils/smartFlowFrequency';
import { recordDeletedAacId, clearDeletedAacId } from '../utils/aacHelpers';

export const QUICK_PHRASES_MIGRATED_KEY = 'beeyou_quick_phrases_legacy_migrated';

export const getQuickPhrasesProfileStorageKey = (profileId?: string): string => {
  const clean = (profileId || '').trim();
  return clean ? `beeyou_quick_phrases_profile_${clean}` : 'beeyou_quick_phrases';
};

export const getLegacyQuickPhrasesNameStorageKey = (childName?: string): string => {
  const clean = (childName || '').trim().toLowerCase();
  return clean ? `beeyou_quick_phrases_${clean}` : 'beeyou_quick_phrases';
};

export const saveQuickPhrasesForProfile = (profileId: string, phrases: QuickPhrase[]): void => {
  try {
    if (typeof localStorage === 'undefined' || !profileId) return;
    if (Array.isArray(phrases)) {
      const profileKey = getQuickPhrasesProfileStorageKey(profileId);
      localStorage.setItem(profileKey, JSON.stringify(phrases));
      localStorage.setItem(QUICK_PHRASES_MIGRATED_KEY, 'true');
    }
  } catch (e) {}
};

export const loadSavedQuickPhrases = (profileId?: string, childName?: string): QuickPhrase[] => {
  try {
    if (typeof localStorage === 'undefined') {
      return JSON.parse(JSON.stringify(DEFAULT_QUICK_PHRASES));
    }

    const cleanProfileId = (profileId || '').trim();
    const profileKey = getQuickPhrasesProfileStorageKey(cleanProfileId);

    // 1. Primary: Load exclusively from profile ID storage if key exists.
    // NOTE: Treat an intentionally saved empty array [] as completely valid!
    if (cleanProfileId) {
      const saved = localStorage.getItem(profileKey);
      if (saved !== null) {
        try {
          const parsed = JSON.parse(saved);
          if (Array.isArray(parsed)) {
            return parsed;
          }
        } catch {}
      }
    }

    // Check if migration has already been completed globally
    const alreadyMigrated = localStorage.getItem(QUICK_PHRASES_MIGRATED_KEY) === 'true';

    // 2. Safe one-time legacy migration for existing users:
    // Only migrate if migration has NOT yet been performed on this device.
    // Once migrated, no subsequent or newly created profile will ever inherit legacy phrases.
    if (!alreadyMigrated && cleanProfileId) {
      const legacyNameKey = getLegacyQuickPhrasesNameStorageKey(childName);
      let legacyData: string | null = null;
      let sourceKey: string | null = null;

      if (legacyNameKey !== 'beeyou_quick_phrases') {
        const found = localStorage.getItem(legacyNameKey);
        if (found !== null) {
          legacyData = found;
          sourceKey = legacyNameKey;
        }
      }

      if (!legacyData) {
        const globalFound = localStorage.getItem('beeyou_quick_phrases');
        if (globalFound !== null) {
          legacyData = globalFound;
          sourceKey = 'beeyou_quick_phrases';
        }
      }

      if (legacyData !== null) {
        try {
          const parsed = JSON.parse(legacyData);
          if (Array.isArray(parsed)) {
            // Save migrated phrases strictly to this profile's unique storage key
            localStorage.setItem(profileKey, JSON.stringify(parsed));
            // Mark migration completed so no other profile will ever inherit them
            localStorage.setItem(QUICK_PHRASES_MIGRATED_KEY, 'true');
            // Clean up legacy keys
            if (sourceKey) {
              try {
                localStorage.removeItem(sourceKey);
              } catch {}
            }
            try {
              localStorage.removeItem('beeyou_quick_phrases');
            } catch {}
            return parsed;
          }
        } catch {}
      }

      // If no legacy data was present at all, mark migrated so future new profiles never search legacy
      localStorage.setItem(QUICK_PHRASES_MIGRATED_KEY, 'true');
    }

    // 3. Fallback when profileId is missing/standalone
    if (!cleanProfileId) {
      const globalSaved = localStorage.getItem('beeyou_quick_phrases');
      if (globalSaved !== null) {
        try {
          const parsed = JSON.parse(globalSaved);
          if (Array.isArray(parsed)) {
            return parsed;
          }
        } catch {}
      }
    }

    // 4. Default quick phrases for new profile
    return JSON.parse(JSON.stringify(DEFAULT_QUICK_PHRASES));
  } catch (e) {}
  return JSON.parse(JSON.stringify(DEFAULT_QUICK_PHRASES));
};

interface UseAacCommunicationProps {
  language: string;
  soundEffects: boolean;
  autoSpeakSentence: boolean;
  childName: string;
  profileId?: string;
  currentMood: string | null;
  speak: (text: string, options?: { force?: boolean; voicePersona?: string; previewAudio?: boolean; voiceURI?: string; sentenceWords?: string[]; gestureTime?: number; lang?: string }) => Promise<void>;
}

export function useAacCommunication({
  language,
  soundEffects,
  autoSpeakSentence,
  childName,
  profileId,
  currentMood,
  speak,
}: UseAacCommunicationProps) {
  const [showAacGuideModal, setShowAacGuideModal] = useState<boolean>(false);
  const [showAacKeyboardModal, setShowAacKeyboardModal] = useState<boolean>(false);
  const [aacActiveScene, setAacActiveScene] = useState<string | null>(null);

  const [aacItems, setAacItems] = useState<AACItem[]>(() => {
    try {
      const saved = localStorage.getItem('beeyou_aac_items');
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed) && parsed.length > 0) {
          return parsed;
        }
      }
    } catch (e) {}
    return DEFAULT_AAC_ITEMS;
  });

  const [sentence, setSentence] = useState<AACItem[]>([]);
  const [currentProfileId, setCurrentProfileId] = useState<string | undefined>(profileId);
  const [quickPhrases, setQuickPhrases] = useState<QuickPhrase[]>(() =>
    loadSavedQuickPhrases(profileId, childName)
  );

  // Synchronize state immediately during render if profileId prop changes
  if (profileId !== currentProfileId) {
    setCurrentProfileId(profileId);
    setQuickPhrases(loadSavedQuickPhrases(profileId, childName));
  }

  // Ref to track which profileId the current quickPhrases in-memory state belongs to
  const activeProfileIdRef = useRef<string | undefined>(profileId);
  useEffect(() => {
    activeProfileIdRef.current = profileId;
  }, [profileId]);

  // Persist quick phrases exclusively to the owning profile ID
  useEffect(() => {
    // Prevent saving if profileId is missing, or if a profile switch is in flight
    if (!profileId || profileId !== currentProfileId || activeProfileIdRef.current !== profileId) {
      return;
    }

    try {
      if (typeof localStorage !== 'undefined' && Array.isArray(quickPhrases)) {
        saveQuickPhrasesForProfile(profileId, quickPhrases);
      }
    } catch (e) {}
  }, [quickPhrases, profileId, currentProfileId]);
  const [favoriteSentences, setFavoriteSentences] = useState<FavoriteSentence[]>(() => {
    try {
      const saved = localStorage.getItem('beeyou_favorite_sentences');
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed) && parsed.length > 0) {
          const DEMO_FAV_IDS = new Set([
            'fav-1', 'fav-2', 'fav-3', 'fav-4', 'fav-5', 'fav-6',
            'fav-7', 'fav-8', 'fav-9', 'fav-10', 'fav-11', 'fav-12'
          ]);
          const filtered = parsed.filter((fav: any) => !DEMO_FAV_IDS.has(fav.id));
          if (filtered.length > 0) {
            const sanitized = sanitizeAndMigrateFavoriteSentences(
              filtered.map((fav: FavoriteSentence) => ({
                ...fav,
                stickerSrc: fav.stickerSrc || getFavoriteSentenceSticker(fav),
              }))
            );
            try {
              localStorage.setItem('beeyou_favorite_sentences', JSON.stringify(sanitized));
            } catch {}
            return sanitized;
          }
        }
      }
    } catch (e) {}
    return [];
  });

  useEffect(() => {
    try {
      localStorage.setItem('beeyou_aac_items', JSON.stringify(aacItems));
    } catch (e) {}
  }, [aacItems]);

  const [aacFolders, setAacFolders] = useState<AACFolder[]>(() => {
    try {
      const saved = localStorage.getItem('beeyou_aac_folders');
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed) && parsed.length > 0) {
          return parsed;
        }
      }
    } catch (e) {}
    return DEFAULT_AAC_FOLDERS;
  });

  useEffect(() => {
    try {
      localStorage.setItem('beeyou_aac_folders', JSON.stringify(aacFolders));
    } catch (e) {}
  }, [aacFolders]);

  useEffect(() => {
    try {
      localStorage.setItem('beeyou_favorite_sentences', JSON.stringify(favoriteSentences));
    } catch (e) {}
  }, [favoriteSentences]);

  const addToSentence = (
    item: AACItem,
    options?: { gestureTime?: number; skipAutoSpeak?: boolean }
  ) => {
    if (soundEffects) playChime('tap');
    const safeItem: AACItem = {
      ...item,
      originalLabel: item.originalLabel || item.label,
    };
    setSentence((prev) => {
      const updated = [...prev, safeItem];
      if (updated.length >= 2) {
        const firstLabel = updated[0].label.trim().toUpperCase();
        const nextWord = (updated[1].speechText || updated[1].label).trim().toLowerCase();
        const actionVerbs = [
          'go', 'look', 'see', 'watch', 'want', 'need', 'like', 'love', 'eat', 'drink',
          'play', 'feel', 'help', 'sleep', 'read', 'draw', 'tired', 'happy', 'ready', 'sick', 'hurt',
        ];
        const frenchActionVerbs = [
          'aller', 'vais', 'va', 'veux', 'voudrais', 'besoin', 'aimer', 'aime', 'manger', 'mange',
          'boire', 'bois', 'jouer', 'joue', 'sentir', 'sens', 'aider', 'aide', 'dormir', 'dors',
          'lire', 'lis', 'dessiner', 'dessine', 'fatigué', 'fatigue', 'content', 'heureux',
          'triste', 'prêt', 'pret', 'malade', 'mal', 'faim', 'soif', 'peur', 'chaud', 'froid',
          'regarder', 'regarde', 'voir', 'vois', 'attendre', 'attends', 'écouter', 'écoute',
        ];
        const germanActionVerbs = [
          'wollen', 'will', 'brauchen', 'brauche', 'essen', 'esse', 'trinken', 'trinke',
          'spielen', 'spiele', 'gehen', 'gehe', 'haben', 'habe', 'sehen', 'sehe', 'helfen',
          'schlafen', 'müde', 'traurig', 'glücklich', 'bereit', 'fertig', 'krank', 'hunger',
          'durst', 'angst', 'weh', 'schmerzen', 'durstig', 'hungrig'
        ];
        const greekActionVerbs = [
          'θέλω', 'χρειάζομαι', 'τρώω', 'πίνω', 'παίζω', 'πηγαίνω', 'πάω', 'βλέπω',
          'βοήθεια', 'βοηθάω', 'κοιμάμαι', 'πεινάω', 'διψάω', 'πονάω', 'κουρασμένος',
          'έτοιμος', 'χαρούμενος', 'λυπημένος', 'άρρωστος'
        ];
        const spanishActionVerbs = [
          'ir', 'voy', 'va', 'mirar', 'ver', 'veo', 'querer', 'quiero', 'necesitar', 'necesito',
          'gustar', 'gusta', 'comer', 'como', 'beber', 'bebo', 'tomar', 'jugar', 'juego',
          'ayudar', 'ayuda', 'dormir', 'duermo', 'cansado', 'triste', 'feliz', 'contento',
          'listo', 'enfermo', 'enojado', 'hambre', 'sed', 'miedo', 'dolor', 'frio', 'calor'
        ];
        const russianActionVerbs = [
          'хотеть', 'хочу', 'буду', 'могу', 'нужно', 'надо', 'есть', 'ем', 'пить', 'пью',
          'играть', 'играю', 'идти', 'иду', 'пойти', 'смотреть', 'смотрю', 'видеть', 'вижу',
          'помочь', 'помогите', 'помоги', 'спать', 'сплю', 'устал', 'готов', 'рад', 'болит',
          'холодно', 'жарко', 'страшно', 'больно', 'плохо'
        ];
        const vietnameseActionVerbs = [
          'muốn', 'cần', 'ăn', 'uống', 'chơi', 'đi', 'nhìn', 'thấy', 'xem', 'nghe',
          'giúp', 'giúp đỡ', 'ngủ', 'đọc', 'viết', 'vẽ', 'chạy', 'mệt', 'đói', 'khát',
          'buồn', 'vui', 'đau', 'sợ', 'ốm', 'bệnh'
        ];
        const chineseActionVerbs = [
          '想', '想要', '要', '需要', '吃', '喝', '玩', '去', '看', '瞧', '听',
          '帮', '帮助', '睡', '睡觉', '读', '写', '画', '跑', '累', '困', '饿',
          '渴', '难过', '伤心', '开心', '高兴', '害怕', '生病', '疼', '痛'
        ];
        const japaneseActionVerbs = [
          '食べたい', '食べる', '飲みたい', '飲む', '遊びたい', '遊ぶ', '行きたい', '行く',
          '見たい', '見る', '欲しい', '必要', '助けて', '手伝って', '疲れた', '痛い',
          'お腹が空いた', '悲しい', '嬉しい', '楽しい'
        ];
        const koreanActionVerbs = [
          '원해요', '원해', '필요해요', '필요해', '먹어요', '먹고 싶어요', '마셔요', '마시고 싶어요',
          '놀아요', '놀고 싶어요', '가요', '가고 싶어요', '봐요', '보고 싶어요', '도와줘요',
          '도와주세요', '피곤해요', '배고파요', '아파요', '슬퍼요', '기뻐요', '좋아요'
        ];
        if (firstLabel === 'ME' && actionVerbs.includes(nextWord)) {
          updated[0] = {
            ...updated[0],
            label: 'I',
            speechText: 'I',
            originalLabel: 'I',
          };
        } else if ((firstLabel === 'MOI' || firstLabel === 'ME') && frenchActionVerbs.includes(nextWord)) {
          updated[0] = {
            ...updated[0],
            label: 'Je',
            speechText: 'Je',
            originalLabel: 'I',
          };
        } else if ((firstLabel === 'MICH' || firstLabel === 'MIR' || (language.startsWith('de') && firstLabel === 'ME')) && germanActionVerbs.includes(nextWord)) {
          updated[0] = {
            ...updated[0],
            label: 'Ich',
            speechText: 'Ich',
            originalLabel: 'I',
          };
        } else if ((firstLabel === 'ΜΕ' || firstLabel === 'ΜΕΝΑ' || firstLabel === 'ΕΜΕΝΑ' || (language.startsWith('el') && firstLabel === 'ME')) && greekActionVerbs.includes(nextWord)) {
          updated[0] = {
            ...updated[0],
            label: 'Εγώ',
            speechText: 'Εγώ',
            originalLabel: 'I',
          };
        } else if ((firstLabel === 'ME' || firstLabel === 'MÍ' || firstLabel === 'MI' || (language.startsWith('es') && firstLabel === 'ME')) && spanishActionVerbs.includes(nextWord)) {
          updated[0] = {
            ...updated[0],
            label: 'Yo',
            speechText: 'Yo',
            originalLabel: 'I',
          };
        } else if ((firstLabel === 'МЕНЯ' || firstLabel === 'МНЕ' || (language.startsWith('ru') && firstLabel === 'ME')) && russianActionVerbs.includes(nextWord)) {
          updated[0] = {
            ...updated[0],
            label: 'Я',
            speechText: 'Я',
            originalLabel: 'I',
          };
        } else if ((firstLabel === 'EM' || firstLabel === 'CON' || firstLabel === 'MÌNH' || firstLabel === 'MINH' || (language.startsWith('vi') && firstLabel === 'ME')) && vietnameseActionVerbs.includes(nextWord)) {
          updated[0] = {
            ...updated[0],
            label: 'Tôi',
            speechText: 'Tôi',
            originalLabel: 'I',
          };
        } else if ((firstLabel === 'ME' && language.startsWith('zh')) && chineseActionVerbs.includes(nextWord)) {
          updated[0] = {
            ...updated[0],
            label: '我',
            speechText: '我',
            originalLabel: 'I',
          };
        } else if (((firstLabel === 'ME' || firstLabel === '僕' || firstLabel === 'ぼく') && language.startsWith('ja')) && japaneseActionVerbs.includes(nextWord)) {
          updated[0] = {
            ...updated[0],
            label: '私',
            speechText: '私',
            originalLabel: 'I',
          };
        } else if (((firstLabel === 'ME' || firstLabel === '저' || firstLabel === '내가') && language.startsWith('ko')) && koreanActionVerbs.includes(nextWord)) {
          updated[0] = {
            ...updated[0],
            label: '나',
            speechText: '나',
            originalLabel: 'I',
          };
        }
      }
      return updated;
    });
    if (autoSpeakSentence && !options?.skipAutoSpeak) {
      if (item.audioDataUrl) {
        playAudioUrl(item.audioDataUrl, item.speechText || item.label);
      } else {
        speak(item.speechText || item.label, { gestureTime: options?.gestureTime });
      }
    }
  };

  const recordSentenceSpoken = (text: string, emoji?: string) => {
    const rawClean = text.trim();
    if (!rawClean) return;
    const cleanText = normalizeAacSentenceToEnglish(rawClean);
    if (!cleanText) return;

    setFavoriteSentences((prev) => {
      const existingIdx = prev.findIndex((s) => s.text.toLowerCase() === cleanText.toLowerCase());
      if (existingIdx >= 0) {
        const updated = [...prev];
        updated[existingIdx] = {
          ...updated[existingIdx],
          usageCount: (updated[existingIdx].usageCount || 0) + 1,
          lastUsedAt: new Date().toISOString(),
        };
        return updated;
      } else {
        const newFav: FavoriteSentence = {
          id: `fav-used-${Date.now()}`,
          text: cleanText,
          speechText: cleanText,
          emoji: emoji || 'message',
          stickerSrc: getFavoriteSentenceSticker({ emoji: emoji || 'message', text: cleanText }),
          usageCount: 1,
          lastUsedAt: new Date().toISOString(),
          isCustom: true,
          category: 'favorites',
        };
        return [...prev, newFav];
      }
    });
  };

  const addFavoriteSentence = (
    fav: Omit<FavoriteSentence, 'id' | 'usageCount'> & { usageCount?: number; id?: string }
  ) => {
    const cleanText = fav.text.trim();
    if (!cleanText) return;
    setFavoriteSentences((prev) => {
      const existingIdx = prev.findIndex(
        (s) => (fav.id && s.id === fav.id) || s.text.toLowerCase() === cleanText.toLowerCase()
      );
      if (existingIdx >= 0) {
        const updated = [...prev];
        updated[existingIdx] = {
          ...updated[existingIdx],
          usageCount: (updated[existingIdx].usageCount || 0) + 1,
          isParentPinned:
            fav.isParentPinned !== undefined ? fav.isParentPinned : updated[existingIdx].isParentPinned,
          emoji: fav.emoji || updated[existingIdx].emoji,
          stickerSrc: fav.stickerSrc || getFavoriteSentenceSticker(fav) || updated[existingIdx].stickerSrc,
          speechText: fav.speechText || updated[existingIdx].speechText,
          audioDataUrl: fav.audioDataUrl || updated[existingIdx].audioDataUrl,
          audioRecordedBy: fav.audioRecordedBy || updated[existingIdx].audioRecordedBy,
          lastUsedAt: new Date().toISOString(),
        };
        return updated;
      } else {
        const newFav: FavoriteSentence = {
          id: fav.id || `fav-custom-${Date.now()}`,
          text: cleanText,
          speechText: fav.speechText || cleanText,
          emoji: fav.emoji || 'message',
          stickerSrc: fav.stickerSrc || getFavoriteSentenceSticker(fav),
          usageCount: fav.usageCount || 1,
          isParentPinned: fav.isParentPinned !== undefined ? fav.isParentPinned : true,
          isCustom: true,
          audioDataUrl: fav.audioDataUrl,
          audioRecordedBy: fav.audioRecordedBy,
          lastUsedAt: new Date().toISOString(),
          category: fav.category || 'favorites',
        };
        return [newFav, ...prev];
      }
    });
    if (soundEffects) playChime('star');
  };

  const deleteFavoriteSentence = (id: string) => {
    setFavoriteSentences((prev) => prev.filter((f) => f.id !== id));
    if (soundEffects) playChime('clear');
  };

  const togglePinFavoriteSentence = (id: string) => {
    setFavoriteSentences((prev) =>
      prev.map((f) => (f.id === id ? { ...f, isParentPinned: !f.isParentPinned } : f))
    );
    if (soundEffects) playChime('tap');
  };

  const speakSentence = async (gestureTime?: number) => {
    if (sentence.length === 0) return;
    // Learn personal phrase transitions completely on-device
    recordSpokenSentenceFrequency(sentence);
    // If single tile, prioritize authentic caregiver recording if present, otherwise speak directly
    if (sentence.length === 1) {
      const singleSpoken = sentence[0].speechText || sentence[0].label;
      const canonicalSingle = sentence[0].originalLabel || sentence[0].label;
      recordSentenceSpoken(canonicalSingle, sentence[0].emoji);
      void syncChildStatusToCaregiver({
        childName: childName || 'Child',
        lastAacSentence: singleSpoken,
        currentMood: currentMood as any,
      }).catch(() => {});
      if (sentence[0].audioDataUrl) {
        await playAudioUrl(sentence[0].audioDataUrl, singleSpoken);
      } else {
        await speak(singleSpoken, { gestureTime });
      }
      return;
    }
    const fullText = autocorrectAacGrammar(sentence, language);
    // Always compute the canonical English sentence for cross-lingual persistence and accurate recording:
    const englishTokens = sentence.map((item) => item.originalLabel || item.label);
    const englishSentence = autocorrectAacGrammar(englishTokens, 'en');

    recordSentenceSpoken(englishSentence, sentence[0]?.emoji);
    void syncChildStatusToCaregiver({
      childName: childName || 'Child',
      lastAacSentence: fullText,
      currentMood: currentMood as any,
    }).catch(() => {});
    const sentenceWords = sentence.map((item) => (item.speechText || item.label));
    await speak(fullText, { sentenceWords, gestureTime });
  };

  const clearSentence = () => {
    if (soundEffects) playChime('clear');
    setSentence([]);
  };

  const removeLastFromSentence = () => {
    if (soundEffects) playChime('tap');
    setSentence((prev) => prev.slice(0, -1));
  };

  const removeSentenceItemAtIndex = (index: number) => {
    if (soundEffects) playChime('tap');
    setSentence((prev) => prev.filter((_, idx) => idx !== index));
  };

  const saveSentenceAsQuickPhrase = () => {
    if (sentence.length === 0) return;
    const localizedText = autocorrectAacGrammar(sentence, language);
    const englishTokens = sentence.map((item) => item.originalLabel || item.label);
    const englishText = autocorrectAacGrammar(englishTokens, 'en');

    addFavoriteSentence({
      text: englishText, // Store canonical English key so it dynamically translates into any language
      speechText: englishText,
      emoji: sentence[0]?.emoji || 'message',
      isParentPinned: true,
      audioDataUrl: sentence.length === 1 ? sentence[0].audioDataUrl : undefined,
      audioRecordedBy: sentence.length === 1 ? sentence[0].audioRecordedBy : undefined,
    });
    const newQP: QuickPhrase = {
      id: `qp-custom-${Date.now()}`,
      text: localizedText,
      emoji: sentence[0]?.emoji || 'message',
      isCustom: true,
      audioDataUrl: sentence.length === 1 ? sentence[0].audioDataUrl : undefined,
      audioRecordedBy: sentence.length === 1 ? sentence[0].audioRecordedBy : undefined,
    };
    setQuickPhrases((prev) => [newQP, ...prev]);
    if (soundEffects) playChime('star');
  };

  const addAacItem = (
    item: Omit<AACItem, 'id' | 'motorIndex'> & { id?: string; isFavorite?: boolean }
  ) => {
    if (!canCaregiverEditAac()) {
      console.warn('[Security] Caregiver permission denied: cannot add AAC items.');
      return;
    }
    if (item.id) {
      clearDeletedAacId(item.id);
    }
    const cleanLabel = (item.label || '').trim().toLowerCase();

    setAacItems((prev) => {
      const targetCat = item.category || 'core';
      const existingIdx = prev.findIndex(
        (i) =>
          (i.label || '').trim().toLowerCase() === cleanLabel &&
          (i.category || 'core') === targetCat
      );
      if (existingIdx !== -1) {
        return prev.map((it, idx) =>
          idx === existingIdx
            ? {
                ...it,
                speechText: item.speechText || it.speechText,
                emoji: item.emoji || it.emoji,
                photoUrl: item.photoUrl !== undefined ? item.photoUrl : it.photoUrl,
                symbolId: item.symbolId !== undefined ? item.symbolId : it.symbolId,
                symbolSource: item.symbolSource !== undefined ? item.symbolSource : it.symbolSource,
                arasaacId: item.arasaacId !== undefined ? item.arasaacId : it.arasaacId,
                category: item.category || it.category,
                colorType: item.colorType || it.colorType,
                isFavorite: item.isFavorite !== undefined ? item.isFavorite : it.isFavorite,
                audioDataUrl: item.audioDataUrl !== undefined ? item.audioDataUrl : it.audioDataUrl,
                audioRecordedBy: item.audioRecordedBy !== undefined ? item.audioRecordedBy : it.audioRecordedBy,
                audioRecordedAt: item.audioRecordedAt !== undefined ? item.audioRecordedAt : it.audioRecordedAt,
                customDrawingUrl: item.customDrawingUrl !== undefined ? item.customDrawingUrl : it.customDrawingUrl,
                updatedAt: Date.now(),
              }
            : it
        );
      }

      const newItem: AACItem = {
        id: item.id || `aac-${Date.now()}`,
        label: item.label,
        speechText: item.speechText || item.label,
        emoji: item.emoji || '',
        photoUrl: item.photoUrl,
        symbolId: item.symbolId,
        symbolSource: item.symbolSource || (item.photoUrl ? 'custom' : 'mulberry'),
        arasaacId: item.arasaacId,
        category: item.category,
        colorType: item.colorType,
        motorIndex: prev.length,
        isCustom: true,
        isFavorite: item.isFavorite !== undefined ? item.isFavorite : item.category === 'favorites',
        audioDataUrl: item.audioDataUrl,
        audioRecordedBy: item.audioRecordedBy,
        audioRecordedAt: item.audioRecordedAt,
        customDrawingUrl: item.customDrawingUrl,
        updatedAt: item.updatedAt || Date.now(),
      };
      return [...prev, newItem];
    });

    if (soundEffects) playChime('star');
  };

  const updateAacItem = (updated: AACItem) => {
    if (!canCaregiverEditAac()) {
      console.warn('[Security] Caregiver permission denied: cannot update AAC items.');
      return;
    }
    const itemWithTimestamp: AACItem = {
      ...updated,
      updatedAt: Date.now(),
    };
    setAacItems((prev) => prev.map((item) => (item.id === updated.id ? itemWithTimestamp : item)));
    if (soundEffects) playChime('tap');
  };

  const toggleAacFavorite = (id: string) => {
    if (!canCaregiverEditAac()) {
      console.warn('[Security] Caregiver permission denied: cannot modify AAC favorites.');
      return;
    }
    setAacItems((prev) =>
      prev.map((item) => (item.id === id ? { ...item, isFavorite: !item.isFavorite, updatedAt: Date.now() } : item))
    );
    if (soundEffects) playChime('star');
  };

  const importAacPack = (items: Array<Omit<AACItem, 'id' | 'motorIndex'>>) => {
    if (!canCaregiverEditAac()) {
      console.warn('[Security] Caregiver permission denied: cannot import AAC pack.');
      return;
    }
    setAacItems((prev) => {
      const existingLabelMap = new Map<string, AACItem>();
      prev.forEach((item) => {
        existingLabelMap.set(item.label.toLowerCase().trim(), item);
      });

      const newItemsToAdd: AACItem[] = [];
      let nextIndex = prev.length;

      for (const item of items) {
        const key = item.label.toLowerCase().trim();
        const existing = existingLabelMap.get(key);
        if (!existing) {
          const newItem: AACItem = {
            id: `aac-pack-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
            label: item.label,
            speechText: item.speechText || item.label,
            emoji: item.emoji || '',
            photoUrl: item.photoUrl,
            category: 'core',
            colorType: item.colorType || 'noun',
            motorIndex: nextIndex++,
            isCustom: true,
            isFavorite: true,
            updatedAt: Date.now(),
          };
          newItemsToAdd.push(newItem);
          existingLabelMap.set(key, newItem);
        }
      }

      const updatedPrev = prev.map((item) => {
        const matchingPackItem = items.find(
          (p) => p.label.toLowerCase().trim() === item.label.toLowerCase().trim()
        );
        if (matchingPackItem) {
          return {
            ...item,
            category: 'core' as AACCategory,
            isFavorite: true,
            photoUrl: matchingPackItem.photoUrl || item.photoUrl,
            speechText: matchingPackItem.speechText || item.speechText || item.label,
            colorType: matchingPackItem.colorType || item.colorType,
            updatedAt: Date.now(),
          };
        }
        return item;
      });

      return [...updatedPrev, ...newItemsToAdd];
    });
    if (soundEffects) playChime('complete');
  };

  const upgradeAllAacToClinicalSymbols = () => {
    if (!canCaregiverEditAac()) {
      console.warn('[Security] Caregiver permission denied: cannot upgrade AAC symbols.');
      return;
    }
    const defaultLabelMap = new Map(
      DEFAULT_AAC_ITEMS.map((item) => [item.label.toLowerCase().trim(), item.photoUrl])
    );
    const defaultIdMap = new Map(DEFAULT_AAC_ITEMS.map((item) => [item.id, item.photoUrl]));

    setAacItems((prev) =>
      prev.map((item) => {
        if (item.photoUrl?.startsWith('data:image')) return item;
        const verifiedPhoto =
          defaultIdMap.get(item.id) ||
          defaultLabelMap.get((item.label || '').toLowerCase().trim()) ||
          resolveAacImageUrl(item);
        return { ...item, photoUrl: verifiedPhoto, updatedAt: Date.now() };
      })
    );
    if (soundEffects) playChime('complete');
  };

  const deleteAacItem = (id: string) => {
    if (!canCaregiverEditAac()) {
      console.warn('[Security] Caregiver permission denied: cannot delete AAC items.');
      return;
    }
    recordDeletedAacId(id);
    setAacItems((prev) => prev.filter((item) => item.id !== id));
  };

  const addQuickPhrase = (phrase: Omit<QuickPhrase, 'id'>) => {
    const newQP: QuickPhrase = {
      id: `qp-custom-${Date.now()}`,
      ...phrase,
      isCustom: true,
    };
    setQuickPhrases((prev) => [newQP, ...prev]);
    if (soundEffects) playChime('star');
  };

  const updateQuickPhrase = (phrase: QuickPhrase) => {
    setQuickPhrases((prev) => prev.map((qp) => (qp.id === phrase.id ? phrase : qp)));
    if (soundEffects) playChime('tap');
  };

  const deleteQuickPhrase = (id: string) => {
    setQuickPhrases((prev) => prev.filter((qp) => qp.id !== id));
  };

  const addAacFolder = (folderData: Omit<AACFolder, 'id'> & { id?: string }) => {
    const targetId = folderData.id;
    const targetLabel = (folderData.label || '').trim().toLowerCase();
    const targetCategory = folderData.category;

    let createdOrUpdated: AACFolder = {
      id: targetId || `folder-custom-${Date.now()}`,
      parentBoard: folderData.parentBoard || 'core',
      isCustom: true,
      colorType: folderData.colorType || 'noun',
      ...folderData,
      category: targetCategory || targetId || `folder-cat-${Date.now()}`,
    };

    setAacFolders((prev) => {
      const existingIdx = prev.findIndex(
        (f) =>
          (targetId && f.id === targetId) ||
          (targetCategory && f.category === targetCategory) ||
          (targetLabel && f.label.trim().toLowerCase() === targetLabel)
      );

      if (existingIdx !== -1) {
        createdOrUpdated = {
          ...prev[existingIdx],
          ...folderData,
          id: prev[existingIdx].id,
          category: prev[existingIdx].category || createdOrUpdated.category,
        };
        return prev.map((f, idx) => (idx === existingIdx ? createdOrUpdated : f));
      }
      return [...prev, createdOrUpdated];
    });

    if (soundEffects) playChime('complete');
    return createdOrUpdated;
  };

  const updateAacFolder = (folder: AACFolder) => {
    setAacFolders((prev) => prev.map((f) => (f.id === folder.id ? folder : f)));
    if (soundEffects) playChime('complete');
  };

  const deleteAacFolder = (id: string) => {
    setAacFolders((prev) => prev.filter((f) => f.id !== id));
    if (soundEffects) playChime('complete');
  };

  return {
    aacItems,
    setAacItems,
    aacFolders,
    setAacFolders,
    addAacFolder,
    updateAacFolder,
    deleteAacFolder,
    sentence,
    setSentence,
    quickPhrases,
    setQuickPhrases,
    favoriteSentences,
    setFavoriteSentences,
    showAacGuideModal,
    setShowAacGuideModal,
    showAacKeyboardModal,
    setShowAacKeyboardModal,
    aacActiveScene,
    setAacActiveScene,
    addToSentence,
    speakSentence,
    clearSentence,
    removeLastFromSentence,
    removeSentenceItemAtIndex,
    saveSentenceAsQuickPhrase,
    recordSentenceSpoken,
    addFavoriteSentence,
    deleteFavoriteSentence,
    togglePinFavoriteSentence,
    addAacItem,
    updateAacItem,
    toggleAacFavorite,
    importAacPack,
    upgradeAllAacToClinicalSymbols,
    deleteAacItem,
    addQuickPhrase,
    updateQuickPhrase,
    deleteQuickPhrase,
  };
}
