/**
 * Lightweight Zero-Bloat On-Demand Translator
 * Uses static public/locales/*.json + localStorage cache + dynamic background translation
 */

import { normalizeAacSentenceToEnglish, normalizeDualLabel } from '../utils/aacGrammar';
import { apiFetch } from './apiClient';

function getInitialLanguage(): string {
  if (typeof window === 'undefined') return 'en';
  try {
    const params = new URLSearchParams(window.location.search);
    const urlLang = params.get('lang') || params.get('l');
    if (urlLang) {
      localStorage.setItem('beeyou_lang', urlLang);
      return urlLang;
    }
  } catch {}
  return localStorage.getItem('beeyou_lang') || 'en';
}

let currentLang = getInitialLanguage();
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

// Clean up legacy bloated dictionary strings from localStorage to free 3+ MB of quota
if (typeof localStorage !== 'undefined') {
  try {
    for (let i = localStorage.length - 1; i >= 0; i--) {
      const key = localStorage.key(i);
      if (key && key.startsWith('beeyou_dict_')) {
        localStorage.removeItem(key);
      }
    }
  } catch {}
}

// Load dictionary from Service Worker CacheStorage / HTTP cache on start
if (typeof window !== 'undefined' && currentLang !== 'en') {
  fetch(`/locales/${currentLang}.json`)
    .then((res) => (res.ok ? res.json() : null))
    .then((data) => {
      if (data) {
        dictionary = { ...dictionary, ...data };
        localeDictionaries[currentLang] = dictionary;
        rebuildLowerDictionary();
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
    // 1. Instant synchronous load from in-memory cache if already loaded
    if (localeDictionaries[lang]) {
      dictionary = localeDictionaries[lang];
      rebuildLowerDictionary();
    } else {
      // 2. Fetch fresh static dictionary from Service Worker CacheStorage / network
      try {
        const res = await fetch(`/locales/${lang}.json`);
        if (res.ok) {
          const freshData = await res.json();
          dictionary = { ...dictionary, ...freshData };
          localeDictionaries[lang] = dictionary;
          rebuildLowerDictionary();
        }
      } catch (e) {
        console.warn(`Could not load /locales/${lang}.json:`, e);
      }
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
      // Background populate from CacheStorage / network for subsequent requests
      fetch(`/locales/${effectiveLang}.json`)
        .then((res) => (res.ok ? res.json() : null))
        .then((data) => {
          if (data) {
            localeDictionaries[effectiveLang] = data;
          }
        })
        .catch(() => {});
    } else {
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

  // Multi-word compound translation fallback ONLY for short AAC symbol sequences (e.g. "I want water")
  // Strictly prevent partial or token-by-token word replacement on sentences, punctuation, numbers, or UI text
  if (
    trimmed.includes(' ') &&
    !/[.,!?:;"'()&$%+0-9\-_/\\<>{}[\]~`]/.test(trimmed)
  ) {
    const words = trimmed.split(/\s+/);
    if (words.length >= 2 && words.length <= 4 && words.every(w => /^[a-zA-Z]+$/.test(w))) {
      // Require ALL words to have an explicit multi-letter dictionary match so UI prose is never partially translated
      const allTranslated = words.every(w => {
        const wLower = w.toLowerCase();
        return w.length > 1 && (lowerDict[wLower] || dict[w]);
      });
      if (allTranslated) {
        const translatedWords = words.map(w => lowerDict[w.toLowerCase()] || dict[w] || w);
        return translatedWords.join(' ');
      }
    }
  }

  return englishKey;
}

export async function translateDynamic(text: string): Promise<string> {
  if (!text || currentLang === 'en') return text;
  if (dictionary[text]) return dictionary[text];
  try {
    const res = await apiFetch(`/api/translate?text=${encodeURIComponent(text)}&to=${currentLang}`);
    if (res.ok) {
      const data = await res.json();
      if (data?.translated) {
        dictionary[text] = data.translated;
        lowerDictionary[text.toLowerCase()] = data.translated;
        if (localeDictionaries[currentLang]) {
          localeDictionaries[currentLang][text] = data.translated;
        }
        return data.translated;
      }
    }
  } catch {}
  return text;
}
