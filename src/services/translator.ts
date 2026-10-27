/**
 * Lightweight Zero-Bloat On-Demand Translator
 * Uses static public/locales/*.json + localStorage cache + dynamic background translation
 */

import { normalizeAacSentenceToEnglish, normalizeDualLabel } from '../utils/aacGrammar';

let currentLang = typeof window !== 'undefined' ? localStorage.getItem('beeyou_lang') || 'en' : 'en';
let dictionary: Record<string, string> = {};
let lowerDictionary: Record<string, string> = {};
const localeDictionaries: Record<string, Record<string, string>> = {};
const pendingDynamicTranslations = new Set<string>();

function rebuildLowerDictionary() {
  lowerDictionary = {};
  for (const k in dictionary) {
    lowerDictionary[k.toLowerCase()] = dictionary[k];
  }
}

function syncDocumentLanguage(lang: string) {
  if (typeof document !== 'undefined' && document.documentElement) {
    const htmlLang = lang === 'fr_ca' ? 'fr-CA' : lang;
    document.documentElement.lang = htmlLang;
  }
}

// Ensure document lang is synchronized on load for native browser hyphenation dictionaries
if (typeof window !== 'undefined') {
  syncDocumentLanguage(currentLang);
}

// Load cached dictionary from localStorage on start, and revalidate in background
if (typeof window !== 'undefined' && currentLang !== 'en') {
  try {
    const cached = localStorage.getItem(`beeyou_dict_${currentLang}`);
    if (cached) {
      dictionary = JSON.parse(cached);
      localeDictionaries[currentLang] = dictionary;
      rebuildLowerDictionary();
    }
  } catch {}
  fetch(`/locales/${currentLang}.json`)
    .then((res) => (res.ok ? res.json() : null))
    .then((data) => {
      if (data) {
        dictionary = { ...dictionary, ...data };
        localeDictionaries[currentLang] = dictionary;
        rebuildLowerDictionary();
        try {
          localStorage.setItem(`beeyou_dict_${currentLang}`, JSON.stringify(dictionary));
        } catch {}
        window.dispatchEvent(new CustomEvent('beeyou_lang_changed', { detail: { lang: currentLang } }));
      }
    })
    .catch(() => {});
}

export function getLanguage(): string {
  return currentLang;
}

export async function setLanguage(lang: string): Promise<void> {
  currentLang = lang;
  if (typeof window === 'undefined') return;
  localStorage.setItem('beeyou_lang', lang);
  syncDocumentLanguage(lang);

  if (lang === 'en') {
    dictionary = {};
    lowerDictionary = {};
  } else {
    // 1. Instant synchronous load from localStorage cache if available
    try {
      const cached = localStorage.getItem(`beeyou_dict_${lang}`);
      if (cached) {
        dictionary = JSON.parse(cached);
        localeDictionaries[lang] = dictionary;
        rebuildLowerDictionary();
      }
    } catch {}

    // 2. Fetch fresh static dictionary from server
    try {
      const res = await fetch(`/locales/${lang}.json`);
      if (res.ok) {
        const freshData = await res.json();
        dictionary = { ...dictionary, ...freshData };
        localeDictionaries[lang] = dictionary;
        rebuildLowerDictionary();
        localStorage.setItem(`beeyou_dict_${lang}`, JSON.stringify(dictionary));
      }
    } catch (e) {
      console.warn(`Could not load /locales/${lang}.json:`, e);
    }
  }

  window.dispatchEvent(new CustomEvent('beeyou_lang_changed', { detail: { lang } }));
}

export function subscribeToLanguage(listener: (lang: string) => void): () => void {
  if (typeof window === 'undefined') return () => {};
  const handler = (e: any) => {
    listener(e?.detail?.lang || currentLang);
  };
  window.addEventListener('beeyou_lang_changed', handler);
  return () => {
    window.removeEventListener('beeyou_lang_changed', handler);
  };
}

export function t(text: string, targetLang?: string): string {
  if (!text) return '';
  const effectiveLang = (targetLang && targetLang !== 'all') ? targetLang : currentLang;
  if (effectiveLang === 'en') {
    return normalizeAacSentenceToEnglish(text);
  }

  let dict = dictionary;
  let lowerDict = lowerDictionary;

  if (effectiveLang !== currentLang) {
    if (!localeDictionaries[effectiveLang]) {
      try {
        const cached = typeof localStorage !== 'undefined' ? localStorage.getItem(`beeyou_dict_${effectiveLang}`) : null;
        if (cached) {
          localeDictionaries[effectiveLang] = JSON.parse(cached);
        }
      } catch {}
    }
    if (localeDictionaries[effectiveLang]) {
      dict = localeDictionaries[effectiveLang];
      lowerDict = {};
      for (const k in dict) {
        lowerDict[k.toLowerCase()] = dict[k];
      }
    }
  }

  // 1. Direct dictionary match for exact text or trimmed/lowercase
  if (dict[text]) return dict[text];

  const trimmed = text.trim();
  if (dict[trimmed]) return dict[trimmed];

  const lower = trimmed.toLowerCase();
  if (lowerDict[lower]) return lowerDict[lower];

  // 2. If text was passed in a foreign language from legacy cache, normalize to English canonical key
  const englishKey = normalizeAacSentenceToEnglish(text);
  if (englishKey !== text) {
    if (dict[englishKey]) return dict[englishKey];

    const engTrimmed = englishKey.trim();
    if (dict[engTrimmed]) return dict[engTrimmed];

    const engLower = engTrimmed.toLowerCase();
    if (lowerDict[engLower]) return lowerDict[engLower];
  }

  // Handle recognized built-in dual-label AAC vocabulary (e.g. "I / Me", "My/Mine", "Hurt / Pain", "Toilet / Potty")
  // Return only the primary word so it never speaks "slash" or repeats both options.
  // Custom user phrases and unknown slash combinations (e.g. "red/blue", "coffee/tea") are strictly preserved.
  const normalizedDual = normalizeDualLabel(trimmed);
  if (normalizedDual.toLowerCase() !== lower) {
    return t(normalizedDual, effectiveLang);
  }

  // Multi-word compound translation fallback for AAC phrases
  if (trimmed.includes(' ')) {
    const words = trimmed.split(/\s+/);
    const translatedWords = words.map(w => {
      const wLower = w.toLowerCase();
      return lowerDict[wLower] || dict[w] || w;
    });
    const hasTranslation = translatedWords.some((tw, idx) => tw.toLowerCase() !== words[idx].toLowerCase());
    if (hasTranslation) {
      return translatedWords.join(' ');
    }
  }

  return englishKey;
}

export function translateItem<T extends { label?: string; speechText?: string }>(item: T): T {
  if (!item || currentLang === 'en') return item;
  return {
    ...item,
    label: item.label ? t(item.label) : item.label,
    speechText: item.speechText ? t(item.speechText) : (item.label ? t(item.label) : item.speechText),
  };
}

export async function translateDynamic(text: string): Promise<string> {
  if (!text || currentLang === 'en') return text;
  if (dictionary[text]) return dictionary[text];
  try {
    const res = await fetch(`/api/translate?text=${encodeURIComponent(text)}&to=${currentLang}`);
    if (res.ok) {
      const data = await res.json();
      if (data?.translated) {
        dictionary[text] = data.translated;
        lowerDictionary[text.toLowerCase()] = data.translated;
        try {
          localStorage.setItem(`beeyou_dict_${currentLang}`, JSON.stringify(dictionary));
        } catch {}
        return data.translated;
      }
    }
  } catch {}
  return text;
}
