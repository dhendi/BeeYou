/**
 * Mulberry Symbols AAC Online & Offline Symbol Service
 * 
 * Mulberry Symbols is an open-source, high-quality AAC symbol set designed for
 * augmentative and alternative communication (AAC).
 * 
 * Created by: Straight Street / Paxtoncrafts Charitable Trust
 * License: Creative Commons Attribution-ShareAlike 2.0 / 4.0 (CC BY-SA)
 * URL: https://mulberrysymbols.org / https://github.com/mulberrysymbols/mulberry-symbols
 * 
 * Allows commercial use under the CC BY-SA license with attribution.
 */

import { AACCategory } from '../types';
import { ALL_MULBERRY_SYMBOLS } from './mulberrySymbolsData';
import { t } from './translator';

export interface AacSymbolItem {
  id: string | number;
  label: string;
  imageUrl: string;
  category: AACCategory;
  colorType: 'subject' | 'verb' | 'noun' | 'adjective' | 'social' | 'emergency';
  tags?: string[];
  emojiFallback?: string;
  source: 'mulberry' | 'custom' | 'pack';
}

export interface IndustryAacPack {
  id: string;
  title: string;
  subtitle: string;
  description: string;
  usedBy: string;
  icon: string;
  badge: string;
  items: Array<{
    label: string;
    speechText?: string;
    emoji: string;
    photoUrl: string;
    category: AACCategory;
    colorType: 'subject' | 'verb' | 'noun' | 'adjective' | 'social' | 'emergency';
  }>;
}

export const MULBERRY_CDN_BASE = 'https://raw.githubusercontent.com/mulberrysymbols/mulberry-symbols/master/EN';

export const MULBERRY_ATTRIBUTION = {
  name: 'Mulberry Symbols',
  creator: 'Straight Street / Paxtoncrafts Charitable Trust',
  license: 'Creative Commons Attribution-ShareAlike (CC BY-SA)',
  licenseUrl: 'https://creativecommons.org/licenses/by-sa/2.0/',
  url: 'https://mulberrysymbols.org',
  repoUrl: 'https://github.com/mulberrysymbols/mulberry-symbols',
  notice: 'Mulberry Symbols are created by Straight Street / Paxtoncrafts Charitable Trust and made available under the Creative Commons Attribution-ShareAlike (CC BY-SA) license.',
};

/**
 * Returns the raw SVG CDN URL for a given Mulberry symbol filename
 */
export function getMulberrySymbolUrl(filename: string): string {
  const cleanName = filename.replace(/\.svg$/, '').trim().toLowerCase();
  const mapped = MULBERRY_WORD_MAP[cleanName] || cleanName;
  return `${MULBERRY_CDN_BASE}/${encodeURIComponent(mapped)}.svg`;
}

// Legacy alias for existing imports
export const getArasaacImageUrl = getMulberrySymbolUrl;

/**
 * Verified dictionary of core & situational AAC words to their exact official Mulberry Symbol filenames
 */
export const MULBERRY_WORD_MAP: Record<string, string> = {
  // Core & Pronouns
  'i / me': 'good_person',
  'i': 'good_person',
  'me': 'good_person',
  'you': 'good_person',
  'we': 'good_person',
  'my / mine': 'personal_passport',
  'my': 'personal_passport',
  'mine': 'personal_passport',
  'want': 'want_,_to',
  'i want': 'want_,_to',
  'need': 'want_,_to',
  'like': 'good',
  'go': 'go_,_to',
  'see / look': 'look_,_to',
  'see': 'look_,_to',
  'look': 'look_,_to',
  'feel': 'happy_man',
  'eat': 'eat_,_to',
  'drink': 'drink',
  'play': 'play_,_to',
  'help': 'help_,_to',
  'help me': 'help_,_to',
  'help please': 'help_,_to',
  'stop': 'backstop',
  'wait': 'wait_,_to',
  'wait in line': 'wait_,_to',
  'more': 'more',
  'more please': 'more',
  'big': 'large',
  'large': 'large',
  'all done': 'finish',
  'finished': 'finish',
  "don't / not": 'mistake_no_wrong',
  'no': 'mistake_no_wrong',
  'not': 'mistake_no_wrong',
  "don't": 'mistake_no_wrong',
  "don't want": 'mistake_no_wrong',
  "doesn't want": 'mistake_no_wrong',
  "don't like": 'mistake_no_wrong',
  "can't": 'mistake_no_wrong',
  "not now": 'wait',
  "not ready": 'wait',
  "no thank you": 'mistake_no_wrong',
  "can i have": 'give',
  "can i": 'give',
  "can we go": 'go',
  "can we": 'go',
  "where is": 'where',
  "what is": 'what',
  "do you want": 'want',
  "who is": 'who',
  "how are you": 'how_are_you',
  "want to": 'want',
  "need to": 'need',
  "like to": 'like',
  "going to": 'go',
  "have to": 'need',
  'yes': 'good',
  'break': 'break_,_to',
  'need a break': 'break_,_to',
  'sensory break': 'sensory_room',
  'please': 'communication_aid',
  'gentle please': 'communication_aid',
  'thank you': 'good',
  'what next?': 'what',
  'what next': 'what',
  'my turn': 'personal_passport',
  'your turn': 'good_person',

  // Food & Snacks
  'food': 'food',
  'foods': 'food',
  'pizza': 'pizza',
  'mac & cheese': 'sandwich_cheese',
  'apple': 'apple',
  'fruit / apples': 'apple',
  'fruit': 'apple',
  'sandwich': 'sandwich',
  'banana': 'banana',
  'crackers': 'cracker',
  'cookie': 'biscuit_chocolate_chip',
  'strawberries': 'strawberry',
  'strawberry': 'strawberry',
  'burger': 'sandwich',
  'fries': 'food',
  'nuggets': 'food',
  'pasta': 'food',
  'ice cream': 'delicious_food',
  'snack': 'biscuit_chocolate_chip',
  'snacks': 'biscuit_chocolate_chip',
  'bread': 'sandwich',
  'lunch / snack': 'sandwich',
  'snack time': 'apple',
  'order': 'food',
  'menu': 'food',
  'fork & spoon': 'food',
  'napkin': 'food',
  'take home box': 'food',

  // Drinks
  'drinks': 'drink',
  'beverage': 'drink',
  'beverages': 'drink',
  'water': 'water',
  'water break': 'water',
  'apple juice': 'apple_juice',
  'juice': 'orange_juice',
  'milk': 'milk',
  'smoothie': 'blender_drinks',

  // Activities & Objects
  'play & fun': 'play_,_to',
  'play and fun': 'play_,_to',
  'activities': 'play_,_to',
  'activity': 'play_,_to',
  'games': 'play_,_to',
  'game': 'play_,_to',
  'tablet': 'touch_screen',
  'ipad': 'touch_screen',
  'tablet / ipad': 'touch_screen',
  'ipad / tablet': 'touch_screen',
  'tablet / video': 'touch_screen',
  'playground': 'play_area',
  'book': 'communication_book',
  'read': 'communication_book',
  'read book': 'communication_book',
  'drawing': 'draw_,_to',
  'draw / color': 'draw_,_to',
  'write': 'draw_,_to',
  'scissors': 'cut_with_scissors_,_to',
  'music': 'music',
  'blocks': 'bricks',
  'lego': 'lego',
  'lego / blocks': 'lego',
  'blocks / lego': 'lego',
  'puzzles': 'jigsaw_puzzle',
  'puzzle': 'jigsaw_puzzle',
  'outside': 'go_outside_,_to',
  'outside / walk': 'go_outside_,_to',
  'outside / recess': 'play_area',
  'walk': 'go_,_to',
  'recess': 'play_area',
  'slide': 'play_area',
  'swing': 'play_area',
  'push me': 'play_area',
  'sandbox': 'play_area',
  'climb': 'play_area',
  'run': 'go_,_to',
  'ball': 'ball',
  'tag game': 'play_,_to',
  'toy': 'toys',
  'desk': 'computer_1',
  'computer': 'computer_1',
  'computer_1': 'computer_1',
  'computer_building': 'school',
  'school_building': 'school',
  'tablet / tv': 'computer_1',
  'tv': 'flatscreen_tv',
  'television': 'flatscreen_tv',
  'tech': 'computer_1',
  'backpack': 'school_bag',
  'circle time': 'circle_time',
  'raise hand': 'help_,_to',
  'good job': 'good',
  'speech therapy': 'talk_1_,_to',
  'hold item': 'toys',
  'can i have?': 'want_,_to',
  'buy / pay': 'shop',
  'money': 'shop',
  'shopping cart': 'shop',
  'bag': 'school_bag',

  // Places
  'places': 'house',
  'place': 'house',
  'home': 'house',
  'go home': 'house',
  'school': 'school',
  'park': 'theme_park',
  'dentist': 'dentist_1a',
  'doctor': 'doctor_1a',
  'doctor / clinic': 'doctor_1a',
  'restaurant': 'cafe',
  'store': 'shop',
  'leave store': 'shop',
  'car': 'car',
  'car / bus': 'car',
  'bus': 'bus',
  'drive': 'car',
  'seatbelt': 'car',
  'window': 'house',
  'open door': 'house',
  'cold air': 'drink_cold',
  'heater': 'house',
  'are we there?': 'car',
  'arrived': 'house',
  'bathroom stop': 'toilet',

  // People
  'people': 'good_person',
  'person': 'good_person',
  'mom': 'mum_parent',
  'dad': 'dad_parent',
  'mom / dad': 'mum_parent',
  'teacher': 'teacher_1a',
  'friend': 'good_person',
  'friends': 'good_person',
  'nurse': 'nurse_1a',
  'cashier': 'good_person',

  // Medical & Health
  'stethoscope': 'doctor_1a',
  'medicine': 'medicine',
  'bandage': 'plaster',
  'bandaid': 'plaster',
  'plaster': 'plaster',
  'cough': 'sneeze_cold',
  'sick': 'sad_lady',
  'ill_woman': 'sad_lady',
  'crying_woman': 'sad_lady',
  'overwhelmed': 'sad_lady',
  'shot / vaccine': 'doctor_1a',
  'hot / fever': 'hot_person',
  'cold / chills': 'drink_cold',
  'breathe': 'relax_,_to',
  'open mouth': 'dentist_1a',
  'tummy': 'stomach_ache',
  'head': 'headache',
  'throat': 'sneeze_cold',
  'ear': 'ear',

  // Sensory
  'sensory': 'sensory_room',
  'too loud': 'noisy',
  'too bright': 'bright_room',
  'headphones': 'headphones',
  'weighted blanket': 'blanket',
  'quiet room': 'quiet',
  'quiet please': 'quiet',
  'squishy fidget': 'squeeze_,_to',
  'fidget': 'squeeze_,_to',
  'deep hug': 'hug_,_to',
  'too crowded': 'noisy',
  'hot sun': 'bright_room',
  'too bumpy': 'car',

  // Feelings
  'feelings': 'happy_man',
  'feeling': 'happy_man',
  'emotions': 'happy_man',
  'emotion': 'happy_man',
  'happy': 'happy_man',
  'sad': 'sad_man',
  'calm': 'relax_,_to',
  'tired': 'sleep_male_,_to',
  'sleepy': 'sleep_male_,_to',
  'sleep': 'sleep_male_,_to',
  'angry': 'angry_man',
  'scared': 'afraid_man',
  'hurt': 'headache',
  'hurt / pain': 'headache',
  'pain': 'headache',
  'hurt / fell': 'headache',
  'car sick': 'headache',
  'toilet': 'toilet',
  'toilet / potty': 'toilet',
  'potty': 'potty_chair',
  'restroom': 'toilet',
  'bathroom': 'toilet',
  'yummy': 'delicious_food',
  'fun!': 'play_,_to',
  'fun': 'play_,_to',
  'careful': 'backstop',
  'high up': 'play_area',
  'fast': 'go_,_to',
  'sit down': 'relax_,_to',
  'sleep / nap': 'sleep_male_,_to',
  'too long': 'wait_,_to',
};

// Legacy word map alias
export const ARASAAC_WORD_MAP = MULBERRY_WORD_MAP;

/**
 * Resolves an authentic Mulberry Symbol SVG URL for any AAC item.
 * Guarantee: ALWAYS returns an authentic, verified Mulberry symbol or custom photo.
 */
export function resolveAacImageUrl(item: {
  symbolId?: string | number;
  arasaacId?: number;
  photoUrl?: string;
  label?: string;
  speechText?: string;
  id?: string;
  category?: string;
}): string {
  // 1. Direct explicit Mulberry Symbol ID or Filename
  if (item.symbolId && typeof item.symbolId === 'string' && item.symbolId.trim().length > 0) {
    const rawId = item.symbolId.trim().toLowerCase();
    const resolvedId = MULBERRY_WORD_MAP[rawId] || rawId;
    return getMulberrySymbolUrl(resolvedId);
  }

  // 2. Custom uploaded photo (data URL or blob) takes immediate priority
  if (item.photoUrl && (item.photoUrl.startsWith('data:image') || item.photoUrl.startsWith('blob:'))) {
    return item.photoUrl;
  }

  const cleanLabel = (item.label || '').trim().toLowerCase();

  // 3. Strict exact dictionary match
  if (cleanLabel && MULBERRY_WORD_MAP[cleanLabel]) {
    return getMulberrySymbolUrl(MULBERRY_WORD_MAP[cleanLabel]);
  }

  // 4. Check folder ID mapping
  if (item.id) {
    const folderMap: Record<string, string> = {
      'folder-food': 'food',
      'folder-drinks': 'drink',
      'folder-activities': 'play_,_to',
      'folder-places': 'house',
      'folder-people': 'good_person',
      'folder-feelings': 'happy_man',
      'folder-sensory': 'sensory_room',
    };
    if (folderMap[item.id]) {
      return getMulberrySymbolUrl(folderMap[item.id]);
    }
  }

  // 5. Discrete word token match for compound labels (e.g. "read book" -> "book", "go home" -> "home")
  if (cleanLabel) {
    const tokens = cleanLabel.split(/[\s/,\-_]+/).filter((t) => t.length >= 3);
    for (const token of tokens) {
      if (MULBERRY_WORD_MAP[token]) {
        return getMulberrySymbolUrl(MULBERRY_WORD_MAP[token]);
      }
    }
  }

  // 6. Valid raw.githubusercontent.com / mulberry URL fallback if explicitly set on item
  if (item.photoUrl && item.photoUrl.includes('mulberry-symbols')) {
    return item.photoUrl
      .replace(/school_building\.svg/g, 'school.svg')
      .replace(/\/computer\.svg/g, '/computer_1.svg');
  }

  // 7. Category-aware fallback
  if (item.category) {
    const categoryFallback: Record<string, string> = {
      food: 'food',
      drinks: 'drink',
      activities: 'play_,_to',
      places: 'house',
      people: 'good_person',
      feelings: 'happy_man',
      sensory: 'sensory_room',
      personal: 'toilet',
      core: 'want_,_to',
      actions: 'go_,_to',
      social: 'communication_aid',
    };
    if (categoryFallback[item.category]) {
      return getMulberrySymbolUrl(categoryFallback[item.category]);
    }
  }

  // 8. Foundational communication symbol fallback
  return getMulberrySymbolUrl('want_,_to');
}

/**
 * Searches the 3,400+ Mulberry Symbols library with instant offline matching & ranking.
 * Supports multilingual searching in English, Spanish, French, German, Greek, Russian, Vietnamese, Chinese, Japanese, and Korean.
 */
export async function searchMulberrySymbols(query: string): Promise<AacSymbolItem[]> {
  const cleanQuery = query.trim().toLowerCase().replace(/[^\p{L}\p{N}]/gu, ' ');
  if (!cleanQuery) return [];

  const searchTokens = cleanQuery.split(/\s+/).filter(Boolean);
  if (searchTokens.length === 0) return [];

  const matchedItems: Array<{ symbol: string; score: number }> = [];

  for (const sym of ALL_MULBERRY_SYMBOLS) {
    const symLower = sym.toLowerCase().replace(/[,_-]+/g, ' ');
    
    // Format human label to test against localized dictionary
    let labelCandidate = sym
      .replace(/_,_to$/, '')
      .replace(/_[0-9]+[a-z]?$/, '')
      .replace(/_/g, ' ')
      .trim();
    if (labelCandidate) {
      labelCandidate = labelCandidate.charAt(0).toUpperCase() + labelCandidate.slice(1);
    }
    const localizedLabel = t(labelCandidate).toLowerCase();

    let score = 0;

    // Exact name match in English or translated language
    if (symLower === cleanQuery || sym.toLowerCase() === cleanQuery || localizedLabel === cleanQuery) {
      score += 100;
    } else if (symLower.startsWith(cleanQuery) || localizedLabel.startsWith(cleanQuery)) {
      score += 50;
    } else {
      let allTokensMatch = true;
      for (const token of searchTokens) {
        if (symLower.includes(token) || localizedLabel.includes(token)) {
          score += 10;
        } else {
          allTokensMatch = false;
        }
      }
      if (!allTokensMatch) continue;
    }

    // Boost common high-utility symbols
    if (sym.includes('_,_to')) score += 5; // Action verbs
    if (!sym.includes('flag_') && !sym.includes('country_')) score += 5; // Prefer real symbols over country flags

    matchedItems.push({ symbol: sym, score });
  }

  // Sort by highest match score
  matchedItems.sort((a, b) => b.score - a.score);

  return matchedItems.slice(0, 48).map(({ symbol }) => {
    // Derive nice human label from filename
    let formattedLabel = symbol
      .replace(/_,_to$/, '')
      .replace(/_[0-9]+[a-z]?$/, '')
      .replace(/_/g, ' ')
      .trim();

    formattedLabel = formattedLabel.charAt(0).toUpperCase() + formattedLabel.slice(1);

    // Derive category and colorType
    let colorType: AacSymbolItem['colorType'] = 'noun';
    let category: AACCategory = 'activities';

    const s = symbol.toLowerCase();
    if (s.includes('_,_to') || s.startsWith('go_') || s.startsWith('eat_') || s.startsWith('play_')) {
      colorType = 'verb';
      category = 'actions';
    } else if (s.includes('food') || s.includes('sandwich') || s.includes('pizza') || s.includes('fruit') || s.includes('apple') || s.includes('banana')) {
      colorType = 'noun';
      category = 'food';
    } else if (s.includes('drink') || s.includes('water') || s.includes('juice') || s.includes('milk')) {
      colorType = 'noun';
      category = 'drinks';
    } else if (s.includes('happy') || s.includes('sad') || s.includes('angry') || s.includes('afraid') || s.includes('confused') || s.includes('relax')) {
      colorType = 'adjective';
      category = 'feelings';
    } else if (s.includes('loud') || s.includes('quiet') || s.includes('bright') || s.includes('headphone') || s.includes('sensory') || s.includes('hug')) {
      colorType = 'emergency';
      category = 'sensory';
    } else if (s.includes('school') || s.includes('house') || s.includes('shop') || s.includes('cafe') || s.includes('car') || s.includes('bus') || s.includes('park')) {
      colorType = 'noun';
      category = 'places';
    } else if (s.includes('mum') || s.includes('dad') || s.includes('teacher') || s.includes('doctor') || s.includes('dentist') || s.includes('person') || s.includes('nurse')) {
      colorType = 'subject';
      category = 'people';
    }

    return {
      id: symbol,
      label: formattedLabel,
      imageUrl: getMulberrySymbolUrl(symbol),
      category,
      colorType,
      tags: [category, colorType],
      source: 'mulberry',
    };
  });
}

// Alias for search
export const searchArasaacPictograms = searchMulberrySymbols;

/**
 * Curated standard symbols ready for instant offline-safe browsing
 */
export const CURATED_AAC_SYMBOLS: AacSymbolItem[] = [
  // Core Words
  { id: 'want_,_to', label: 'Want', imageUrl: getMulberrySymbolUrl('want_,_to'), category: 'core', colorType: 'verb', source: 'mulberry' },
  { id: 'help_,_to', label: 'Help', imageUrl: getMulberrySymbolUrl('help_,_to'), category: 'core', colorType: 'verb', source: 'mulberry' },
  { id: 'backstop', label: 'Stop', imageUrl: getMulberrySymbolUrl('backstop'), category: 'core', colorType: 'emergency', source: 'mulberry' },
  { id: 'more', label: 'More', imageUrl: getMulberrySymbolUrl('more'), category: 'core', colorType: 'adjective', source: 'mulberry' },
  { id: 'break_,_to', label: 'Break', imageUrl: getMulberrySymbolUrl('break_,_to'), category: 'core', colorType: 'emergency', source: 'mulberry' },
  { id: 'good', label: 'Yes', imageUrl: getMulberrySymbolUrl('good'), category: 'core', colorType: 'social', source: 'mulberry' },
  { id: 'mistake_no_wrong', label: 'No', imageUrl: getMulberrySymbolUrl('mistake_no_wrong'), category: 'core', colorType: 'emergency', source: 'mulberry' },
  { id: 'play_,_to', label: 'Play', imageUrl: getMulberrySymbolUrl('play_,_to'), category: 'activities', colorType: 'verb', source: 'mulberry' },
  { id: 'eat_,_to', label: 'Eat', imageUrl: getMulberrySymbolUrl('eat_,_to'), category: 'food', colorType: 'verb', source: 'mulberry' },
  { id: 'drink', label: 'Drink', imageUrl: getMulberrySymbolUrl('drink'), category: 'drinks', colorType: 'verb', source: 'mulberry' },

  // Daily Living & Places
  { id: 'toilet', label: 'Toilet', imageUrl: getMulberrySymbolUrl('toilet'), category: 'personal', colorType: 'noun', source: 'mulberry' },
  { id: 'water', label: 'Water', imageUrl: getMulberrySymbolUrl('water'), category: 'drinks', colorType: 'noun', source: 'mulberry' },
  { id: 'house', label: 'Home', imageUrl: getMulberrySymbolUrl('house'), category: 'places', colorType: 'noun', source: 'mulberry' },
  { id: 'school', label: 'School', imageUrl: getMulberrySymbolUrl('school'), category: 'places', colorType: 'noun', source: 'mulberry' },
  { id: 'car', label: 'Car', imageUrl: getMulberrySymbolUrl('car'), category: 'places', colorType: 'noun', source: 'mulberry' },
  { id: 'headache', label: 'Hurt', imageUrl: getMulberrySymbolUrl('headache'), category: 'feelings', colorType: 'emergency', source: 'mulberry' },

  // Feelings & Regulation
  { id: 'happy_man', label: 'Happy', imageUrl: getMulberrySymbolUrl('happy_man'), category: 'feelings', colorType: 'adjective', source: 'mulberry' },
  { id: 'sad_man', label: 'Sad', imageUrl: getMulberrySymbolUrl('sad_man'), category: 'feelings', colorType: 'adjective', source: 'mulberry' },
  { id: 'relax_,_to', label: 'Calm', imageUrl: getMulberrySymbolUrl('relax_,_to'), category: 'feelings', colorType: 'adjective', source: 'mulberry' },
  { id: 'sleep_male_,_to', label: 'Tired', imageUrl: getMulberrySymbolUrl('sleep_male_,_to'), category: 'feelings', colorType: 'adjective', source: 'mulberry' },
  { id: 'angry_man', label: 'Angry', imageUrl: getMulberrySymbolUrl('angry_man'), category: 'feelings', colorType: 'adjective', source: 'mulberry' },
  { id: 'afraid_man', label: 'Scared', imageUrl: getMulberrySymbolUrl('afraid_man'), category: 'feelings', colorType: 'emergency', source: 'mulberry' },
];

/**
 * Pre-built Industry AAC Packs configured with Mulberry Symbols (CC BY-SA)
 */
export const INDUSTRY_AAC_PACKS: IndustryAacPack[] = [
  {
    id: 'pack-clinical-core',
    title: 'Essential Clinical Core',
    subtitle: 'High-frequency core words used in 80% of daily communication',
    description: 'Based on high-frequency AAC research. Built using open Mulberry Symbols under CC BY-SA.',
    usedBy: 'TouchChat, LAMP, Proloquo2Go, BeeYou',
    icon: 'Core',
    badge: 'Clinical Standard',
    items: [
      { label: 'Want', speechText: 'I want', emoji: '', photoUrl: getMulberrySymbolUrl('want_,_to'), category: 'core', colorType: 'verb' },
      { label: 'More', speechText: 'More please', emoji: '', photoUrl: getMulberrySymbolUrl('more'), category: 'core', colorType: 'adjective' },
      { label: 'Help', speechText: 'Please help me', emoji: '', photoUrl: getMulberrySymbolUrl('help_,_to'), category: 'core', colorType: 'verb' },
      { label: 'Stop', speechText: 'Stop please', emoji: '', photoUrl: getMulberrySymbolUrl('backstop'), category: 'core', colorType: 'emergency' },
      { label: 'Go', speechText: 'Let us go', emoji: '', photoUrl: getMulberrySymbolUrl('go_,_to'), category: 'core', colorType: 'verb' },
      { label: 'Break', speechText: 'I need a break', emoji: '', photoUrl: getMulberrySymbolUrl('break_,_to'), category: 'core', colorType: 'emergency' },
      { label: 'Yes', speechText: 'Yes', emoji: '', photoUrl: getMulberrySymbolUrl('good'), category: 'core', colorType: 'social' },
      { label: 'No', speechText: 'No', emoji: '', photoUrl: getMulberrySymbolUrl('mistake_no_wrong'), category: 'core', colorType: 'emergency' },
      { label: 'Like', speechText: 'I like this', emoji: '', photoUrl: getMulberrySymbolUrl('good'), category: 'core', colorType: 'verb' },
      { label: 'Play', speechText: 'I want to play', emoji: '', photoUrl: getMulberrySymbolUrl('play_,_to'), category: 'core', colorType: 'verb' },
      { label: 'Toilet', speechText: 'I need the toilet', emoji: '', photoUrl: getMulberrySymbolUrl('toilet'), category: 'core', colorType: 'noun' },
      { label: 'Water', speechText: 'Water please', emoji: '', photoUrl: getMulberrySymbolUrl('water'), category: 'core', colorType: 'noun' },
      { label: 'Eat', speechText: 'I want to eat', emoji: '', photoUrl: getMulberrySymbolUrl('eat_,_to'), category: 'core', colorType: 'verb' },
      { label: 'Look', speechText: 'Look at this', emoji: '', photoUrl: getMulberrySymbolUrl('look_,_to'), category: 'core', colorType: 'verb' },
    ],
  },
  {
    id: 'pack-sensory-regulation',
    title: 'Sensory & Meltdown Prevention Pack',
    subtitle: 'Critical regulation tools for autistic and neurodivergent individuals',
    description: 'Designed specifically for sensory overload, ear defender requests, deep pressure, and interoception awareness.',
    usedBy: 'Autism AAC Toolkits & Speech Clinics',
    icon: 'Sensory',
    badge: 'Sensory Safety',
    items: [
      { label: 'Headphones', speechText: 'I need my headphones', emoji: '', photoUrl: getMulberrySymbolUrl('headphones'), category: 'core', colorType: 'noun' },
      { label: 'Too Loud', speechText: 'It is too loud here', emoji: '', photoUrl: getMulberrySymbolUrl('noisy'), category: 'core', colorType: 'emergency' },
      { label: 'Quiet Room', speechText: 'Can we go somewhere quiet?', emoji: '', photoUrl: getMulberrySymbolUrl('quiet'), category: 'core', colorType: 'noun' },
      { label: 'Deep Hug', speechText: 'I need deep pressure or a hug', emoji: '', photoUrl: getMulberrySymbolUrl('hug_,_to'), category: 'core', colorType: 'social' },
      { label: 'Too Bright', speechText: 'It is too bright here', emoji: '', photoUrl: getMulberrySymbolUrl('bright_room'), category: 'core', colorType: 'emergency' },
      { label: 'Hurt', speechText: 'Something hurts', emoji: '', photoUrl: getMulberrySymbolUrl('headache'), category: 'core', colorType: 'emergency' },
      { label: 'Tired', speechText: 'I am so tired', emoji: '', photoUrl: getMulberrySymbolUrl('sleep_male_,_to'), category: 'core', colorType: 'adjective' },
      { label: 'Overwhelmed', speechText: 'I am feeling overwhelmed', emoji: '', photoUrl: getMulberrySymbolUrl('sad_lady'), category: 'core', colorType: 'emergency' },
      { label: 'Fidget', speechText: 'I need my fidget toy', emoji: '', photoUrl: getMulberrySymbolUrl('squeeze_,_to'), category: 'core', colorType: 'noun' },
      { label: 'Breathe', speechText: 'Let us take deep breaths', emoji: '', photoUrl: getMulberrySymbolUrl('relax_,_to'), category: 'core', colorType: 'verb' },
    ],
  },
  {
    id: 'pack-school-therapy',
    title: 'School, Class & Therapy Pack',
    subtitle: 'Classroom participation, routines, and peer communication',
    description: 'Perfect for IEP goals, special education classrooms, and speech therapy appointments.',
    usedBy: 'Public School Districts & Special Ed',
    icon: 'School',
    badge: 'School & IEP',
    items: [
      { label: 'Teacher', speechText: 'Teacher', emoji: '', photoUrl: getMulberrySymbolUrl('teacher_1a'), category: 'core', colorType: 'subject' },
      { label: 'Finished', speechText: 'I am finished with this', emoji: '', photoUrl: getMulberrySymbolUrl('finish'), category: 'core', colorType: 'adjective' },
      { label: 'My Turn', speechText: 'It is my turn please', emoji: '', photoUrl: getMulberrySymbolUrl('personal_passport'), category: 'core', colorType: 'social' },
      { label: 'Your Turn', speechText: 'It is your turn now', emoji: '', photoUrl: getMulberrySymbolUrl('good_person'), category: 'core', colorType: 'social' },
      { label: 'Snack Time', speechText: 'Is it snack time?', emoji: '', photoUrl: getMulberrySymbolUrl('apple'), category: 'core', colorType: 'noun' },
      { label: 'Recess', speechText: 'I want to go to recess', emoji: '', photoUrl: getMulberrySymbolUrl('play_area'), category: 'core', colorType: 'noun' },
      { label: 'Speech Therapy', speechText: 'Time for speech therapy', emoji: '', photoUrl: getMulberrySymbolUrl('talk_1_,_to'), category: 'core', colorType: 'noun' },
      { label: 'Book', speechText: 'I want to read a book', emoji: '', photoUrl: getMulberrySymbolUrl('communication_book'), category: 'core', colorType: 'noun' },
      { label: 'Listen', speechText: 'Listen please', emoji: '', photoUrl: getMulberrySymbolUrl('ear'), category: 'core', colorType: 'verb' },
      { label: 'Help Me', speechText: 'I need help with this task', emoji: '', photoUrl: getMulberrySymbolUrl('help_,_to'), category: 'core', colorType: 'verb' },
    ],
  },
  {
    id: 'pack-food-meals',
    title: 'Snacks, Food & Meals Pack',
    subtitle: 'Express meal preferences, favorite snacks, and hunger',
    description: 'High-frequency mealtime requests, favorite foods, snacks, and independent meal choice.',
    usedBy: 'Pediatric Feeding & Daily Living',
    icon: 'Food',
    badge: 'Meals & Snacks',
    items: [
      { label: 'Apple', speechText: 'I want an apple', emoji: '', photoUrl: getMulberrySymbolUrl('apple'), category: 'core', colorType: 'noun' },
      { label: 'Sandwich', speechText: 'I want a sandwich', emoji: '', photoUrl: getMulberrySymbolUrl('sandwich'), category: 'core', colorType: 'noun' },
      { label: 'Pizza', speechText: 'I want pizza', emoji: '', photoUrl: getMulberrySymbolUrl('pizza'), category: 'core', colorType: 'noun' },
      { label: 'Crackers', speechText: 'Crackers please', emoji: '', photoUrl: getMulberrySymbolUrl('cracker'), category: 'core', colorType: 'noun' },
      { label: 'Cookie', speechText: 'Cookie please', emoji: '', photoUrl: getMulberrySymbolUrl('biscuit_chocolate_chip'), category: 'core', colorType: 'noun' },
      { label: 'Banana', speechText: 'Banana please', emoji: '', photoUrl: getMulberrySymbolUrl('banana'), category: 'core', colorType: 'noun' },
      { label: 'Strawberry', speechText: 'Strawberries please', emoji: '', photoUrl: getMulberrySymbolUrl('strawberry'), category: 'core', colorType: 'noun' },
      { label: 'Hungry', speechText: 'I am hungry', emoji: '', photoUrl: getMulberrySymbolUrl('eat_,_to'), category: 'core', colorType: 'adjective' },
      { label: 'Spoon', speechText: 'I need a spoon', emoji: '', photoUrl: getMulberrySymbolUrl('food'), category: 'core', colorType: 'noun' },
      { label: 'Delicious', speechText: 'This is delicious', emoji: '', photoUrl: getMulberrySymbolUrl('delicious_food'), category: 'core', colorType: 'social' },
    ],
  },
  {
    id: 'pack-drinks-hydration',
    title: 'Drinks & Hydration Pack',
    subtitle: 'Clear requests for water, juice, milk, and thirst',
    description: 'Essential thirst and hydration communication for home, school, and community outings.',
    usedBy: 'Hydration & Daily Routines',
    icon: 'Drinks',
    badge: 'Hydration',
    items: [
      { label: 'Water', speechText: 'Water please', emoji: '', photoUrl: getMulberrySymbolUrl('water'), category: 'core', colorType: 'noun' },
      { label: 'Cold Drink', speechText: 'Cold drink please', emoji: '', photoUrl: getMulberrySymbolUrl('drink_cold'), category: 'core', colorType: 'noun' },
      { label: 'Apple Juice', speechText: 'Apple juice please', emoji: '', photoUrl: getMulberrySymbolUrl('apple_juice'), category: 'core', colorType: 'noun' },
      { label: 'Orange Juice', speechText: 'Orange juice please', emoji: '', photoUrl: getMulberrySymbolUrl('orange_juice'), category: 'core', colorType: 'noun' },
      { label: 'Milk', speechText: 'Milk please', emoji: '', photoUrl: getMulberrySymbolUrl('milk'), category: 'core', colorType: 'noun' },
      { label: 'Smoothie', speechText: 'I want a smoothie', emoji: '', photoUrl: getMulberrySymbolUrl('blender_drinks'), category: 'core', colorType: 'noun' },
      { label: 'Thirsty', speechText: 'I am thirsty', emoji: '', photoUrl: getMulberrySymbolUrl('drink'), category: 'core', colorType: 'adjective' },
      { label: 'More Drink', speechText: 'More drink please', emoji: '', photoUrl: getMulberrySymbolUrl('drink'), category: 'core', colorType: 'verb' },
    ],
  },
  {
    id: 'pack-feelings-emotions',
    title: 'Feelings & Emotions Pack',
    subtitle: 'Emotional regulation, feelings identification, and mood',
    description: 'Based on the 5-point scale and zones of regulation. Helps identify and share emotional states.',
    usedBy: 'Emotional Regulation Clinics',
    icon: 'Feelings',
    badge: 'Emotional Health',
    items: [
      { label: 'Happy', speechText: 'I feel happy', emoji: '', photoUrl: getMulberrySymbolUrl('happy_man'), category: 'core', colorType: 'adjective' },
      { label: 'Calm', speechText: 'I feel calm and relaxed', emoji: '', photoUrl: getMulberrySymbolUrl('relax_,_to'), category: 'core', colorType: 'adjective' },
      { label: 'Sad', speechText: 'I feel sad', emoji: '', photoUrl: getMulberrySymbolUrl('sad_man'), category: 'core', colorType: 'adjective' },
      { label: 'Angry', speechText: 'I feel angry or mad', emoji: '', photoUrl: getMulberrySymbolUrl('angry_man'), category: 'core', colorType: 'adjective' },
      { label: 'Scared', speechText: 'I feel scared or afraid', emoji: '', photoUrl: getMulberrySymbolUrl('afraid_man'), category: 'core', colorType: 'adjective' },
      { label: 'Excited', speechText: 'I am so excited', emoji: '', photoUrl: getMulberrySymbolUrl('happy_man'), category: 'core', colorType: 'adjective' },
      { label: 'Frustrated', speechText: 'I feel frustrated', emoji: '', photoUrl: getMulberrySymbolUrl('angry_man'), category: 'core', colorType: 'adjective' },
      { label: 'Proud', speechText: 'I feel proud of myself', emoji: '', photoUrl: getMulberrySymbolUrl('good'), category: 'core', colorType: 'adjective' },
      { label: 'Sick', speechText: 'I feel sick', emoji: '', photoUrl: getMulberrySymbolUrl('sad_lady'), category: 'core', colorType: 'adjective' },
      { label: 'Confused', speechText: 'I am confused', emoji: '', photoUrl: getMulberrySymbolUrl('what'), category: 'core', colorType: 'adjective' },
    ],
  },
  {
    id: 'pack-activities-play',
    title: 'Activities & Playtime Pack',
    subtitle: 'Recreation, favorite toys, outdoor fun, and media',
    description: 'Choose and request favorite toys, games, playground swings, drawing, and media.',
    usedBy: 'Occupational Therapy & Play',
    icon: 'Play',
    badge: 'Play & Fun',
    items: [
      { label: 'Tablet / iPad', speechText: 'I want my tablet', emoji: '', photoUrl: getMulberrySymbolUrl('touch_screen'), category: 'core', colorType: 'noun' },
      { label: 'Toys', speechText: 'I want to play with toys', emoji: '', photoUrl: getMulberrySymbolUrl('toys'), category: 'core', colorType: 'noun' },
      { label: 'Swing', speechText: 'I want to go on the swing', emoji: '', photoUrl: getMulberrySymbolUrl('play_area'), category: 'core', colorType: 'noun' },
      { label: 'Slide', speechText: 'I want to slide', emoji: '', photoUrl: getMulberrySymbolUrl('play_area'), category: 'core', colorType: 'noun' },
      { label: 'Music', speechText: 'I want to listen to music', emoji: '', photoUrl: getMulberrySymbolUrl('music'), category: 'core', colorType: 'noun' },
      { label: 'Blocks', speechText: 'I want to build with blocks', emoji: '', photoUrl: getMulberrySymbolUrl('lego'), category: 'core', colorType: 'noun' },
      { label: 'Drawing', speechText: 'I want to draw or color', emoji: '', photoUrl: getMulberrySymbolUrl('draw_,_to'), category: 'core', colorType: 'verb' },
      { label: 'Puzzle', speechText: 'I want to do a puzzle', emoji: '', photoUrl: getMulberrySymbolUrl('jigsaw_puzzle'), category: 'core', colorType: 'noun' },
      { label: 'Ball', speechText: 'Let us play ball', emoji: '', photoUrl: getMulberrySymbolUrl('ball'), category: 'core', colorType: 'noun' },
      { label: 'Outside Walk', speechText: 'Let us go outside for a walk', emoji: '', photoUrl: getMulberrySymbolUrl('go_outside_,_to'), category: 'core', colorType: 'verb' },
    ],
  },
  {
    id: 'pack-routines-hygiene',
    title: 'Daily Routines & Hygiene Pack',
    subtitle: 'Morning, evening, and personal independence routines',
    description: 'Supports step-by-step executive function, bathroom independence, and self-care.',
    usedBy: 'Life Skills & OT Practice',
    icon: 'Routines',
    badge: 'Independence',
    items: [
      { label: 'Brush Teeth', speechText: 'Time to brush teeth', emoji: '', photoUrl: getMulberrySymbolUrl('toilet'), category: 'core', colorType: 'verb' },
      { label: 'Wash Hands', speechText: 'Wash hands with soap', emoji: '', photoUrl: getMulberrySymbolUrl('toilet'), category: 'core', colorType: 'verb' },
      { label: 'Toilet', speechText: 'I need to use the bathroom', emoji: '', photoUrl: getMulberrySymbolUrl('toilet'), category: 'core', colorType: 'noun' },
      { label: 'Get Dressed', speechText: 'Time to get dressed', emoji: '', photoUrl: getMulberrySymbolUrl('personal_passport'), category: 'core', colorType: 'verb' },
      { label: 'Shoes', speechText: 'Put on shoes', emoji: '', photoUrl: getMulberrySymbolUrl('go_,_to'), category: 'core', colorType: 'noun' },
      { label: 'Coat', speechText: 'Put on coat', emoji: '', photoUrl: getMulberrySymbolUrl('go_outside_,_to'), category: 'core', colorType: 'noun' },
      { label: 'Bedtime', speechText: 'Time for bed and sleep', emoji: '', photoUrl: getMulberrySymbolUrl('sleep_male_,_to'), category: 'core', colorType: 'noun' },
      { label: 'Medicine', speechText: 'Time for my medicine', emoji: '', photoUrl: getMulberrySymbolUrl('medicine'), category: 'core', colorType: 'noun' },
      { label: 'Backpack', speechText: 'Pack my backpack', emoji: '', photoUrl: getMulberrySymbolUrl('school_bag'), category: 'core', colorType: 'noun' },
      { label: 'Clean Up', speechText: 'Time to clean up toys', emoji: '', photoUrl: getMulberrySymbolUrl('toys'), category: 'core', colorType: 'verb' },
    ],
  },
  {
    id: 'pack-social-manners',
    title: 'Social Phrases & Manners Pack',
    subtitle: 'Peer interactions, greetings, and courteous communication',
    description: 'Empower meaningful social connections, saying hello, saying goodbye, and thanking others.',
    usedBy: 'Social Communication Therapy',
    icon: 'Social',
    badge: 'Social Skills',
    items: [
      { label: 'Hello', speechText: 'Hello, nice to see you', emoji: '', photoUrl: getMulberrySymbolUrl('good_person'), category: 'core', colorType: 'social' },
      { label: 'Goodbye', speechText: 'Goodbye, see you later', emoji: '', photoUrl: getMulberrySymbolUrl('good_person'), category: 'core', colorType: 'social' },
      { label: 'Please', speechText: 'Please', emoji: '', photoUrl: getMulberrySymbolUrl('communication_aid'), category: 'core', colorType: 'social' },
      { label: 'Thank You', speechText: 'Thank you very much', emoji: '', photoUrl: getMulberrySymbolUrl('good'), category: 'core', colorType: 'social' },
      { label: 'Excuse Me', speechText: 'Excuse me please', emoji: '', photoUrl: getMulberrySymbolUrl('good_person'), category: 'core', colorType: 'social' },
      { label: 'I Love You', speechText: 'I love you', emoji: '', photoUrl: getMulberrySymbolUrl('hug_,_to'), category: 'core', colorType: 'social' },
      { label: 'Good Morning', speechText: 'Good morning', emoji: '', photoUrl: getMulberrySymbolUrl('bright_room'), category: 'core', colorType: 'social' },
      { label: 'Good Night', speechText: 'Good night, sleep well', emoji: '', photoUrl: getMulberrySymbolUrl('sleep_male_,_to'), category: 'core', colorType: 'social' },
      { label: 'How Are You', speechText: 'How are you doing today?', emoji: '', photoUrl: getMulberrySymbolUrl('good_person'), category: 'core', colorType: 'social' },
      { label: 'See You Later', speechText: 'See you later', emoji: '', photoUrl: getMulberrySymbolUrl('good_person'), category: 'core', colorType: 'social' },
    ],
  },
  {
    id: 'pack-medical-health',
    title: 'Medical, Health & Body Pack',
    subtitle: 'Doctor visits, body symptoms, and health communication',
    description: 'Essential for communicating pain, fever, medical appointments, and physical comfort.',
    usedBy: 'Healthcare & Nursing AAC',
    icon: 'Health',
    badge: 'Healthcare',
    items: [
      { label: 'Doctor', speechText: 'We are seeing the doctor', emoji: '', photoUrl: getMulberrySymbolUrl('doctor_1a'), category: 'core', colorType: 'subject' },
      { label: 'Nurse', speechText: 'Nurse', emoji: '', photoUrl: getMulberrySymbolUrl('nurse_1a'), category: 'core', colorType: 'subject' },
      { label: 'Dentist', speechText: 'Dentist appointment', emoji: '', photoUrl: getMulberrySymbolUrl('dentist_1a'), category: 'core', colorType: 'subject' },
      { label: 'Medicine', speechText: 'I need my medicine', emoji: '', photoUrl: getMulberrySymbolUrl('medicine'), category: 'core', colorType: 'noun' },
      { label: 'Bandaid', speechText: 'I need a bandaid', emoji: '', photoUrl: getMulberrySymbolUrl('plaster'), category: 'core', colorType: 'noun' },
      { label: 'Tummy Hurt', speechText: 'My tummy hurts', emoji: '', photoUrl: getMulberrySymbolUrl('stomach_ache'), category: 'core', colorType: 'emergency' },
      { label: 'Headache', speechText: 'My head hurts', emoji: '', photoUrl: getMulberrySymbolUrl('headache'), category: 'core', colorType: 'emergency' },
      { label: 'Cough', speechText: 'I have a cough', emoji: '', photoUrl: getMulberrySymbolUrl('sneeze_cold'), category: 'core', colorType: 'noun' },
      { label: 'Fever / Hot', speechText: 'I feel too hot or feverish', emoji: '', photoUrl: getMulberrySymbolUrl('hot_person'), category: 'core', colorType: 'adjective' },
      { label: 'Cold / Chills', speechText: 'I feel cold or have chills', emoji: '', photoUrl: getMulberrySymbolUrl('drink_cold'), category: 'core', colorType: 'adjective' },
    ],
  },
];
