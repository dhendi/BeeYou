import { AACItem } from '../types';
import { resolveAacImageUrl } from '../services/symbolService';

/**
 * SmartFlow Semantic Next-Word Prediction Engine
 * Provides natural grammar-based motor planning branching and visual pathfinding.
 */

// Core Sentence Starters when the sentence strip is empty
const STARTER_PREDICTIONS = ['I', 'You', 'Want', 'Help', 'Can', 'Stop', 'More', 'Like'];

// Known word class sets for fast grammatical categorization
const THIRD_PERSON_SUBJECTS = new Set([
  'he', 'she', 'it', 'mom', 'dad', 'teacher', 'doctor', 'nurse', 'friend', 'someone', 'who', 'dog', 'cat'
]);

const FIRST_SECOND_SUBJECTS = new Set([
  'i', 'you', 'we', 'they', 'i / me', 'i/me', 'me', 'us'
]);

// Map verbs to typical direct objects and grammatical complements
const VERB_NEXT_WORDS: Record<string, string[]> = {
  want: ['to', 'more', 'food', 'water', 'it', 'play', 'help', 'break', 'snack', 'that'],
  wants: ['to', 'more', 'food', 'water', 'it', 'play', 'help', 'break', 'snack', 'that'],
  need: ['to', 'help', 'break', 'water', 'food', 'medicine', 'bathroom', 'more', 'it'],
  needs: ['to', 'help', 'break', 'water', 'food', 'medicine', 'bathroom', 'more', 'it'],
  like: ['to', 'it', 'this', 'play', 'food', 'music', 'you', 'game', 'more'],
  likes: ['to', 'it', 'this', 'play', 'food', 'music', 'you', 'game', 'more'],
  go: ['to', 'home', 'outside', 'school', 'park', 'bathroom', 'car', 'in', 'out'],
  goes: ['to', 'home', 'outside', 'school', 'park', 'bathroom', 'car', 'in', 'out'],
  went: ['to', 'home', 'outside', 'school', 'park', 'bathroom', 'store'],
  going: ['to', 'home', 'outside', 'school', 'park', 'bathroom', 'now'],
  eat: ['food', 'snack', 'apple', 'banana', 'bread', 'pizza', 'lunch', 'dinner', 'more', 'it'],
  eats: ['food', 'snack', 'apple', 'banana', 'bread', 'pizza', 'lunch', 'dinner', 'more', 'it'],
  drink: ['water', 'juice', 'milk', 'drink', 'cold', 'more', 'cup', 'it'],
  drinks: ['water', 'juice', 'milk', 'drink', 'cold', 'more', 'cup', 'it'],
  play: ['with', 'game', 'toys', 'outside', 'blocks', 'music', 'ball', 'tablet'],
  plays: ['with', 'game', 'toys', 'outside', 'blocks', 'music', 'ball', 'tablet'],
  feel: ['happy', 'sad', 'tired', 'good', 'mad', 'sick', 'calm', 'hungry', 'excited', 'overwhelmed'],
  feels: ['happy', 'sad', 'tired', 'good', 'mad', 'sick', 'calm', 'hungry', 'excited', 'overwhelmed'],
  am: ['happy', 'sad', 'tired', 'good', 'mad', 'sick', 'calm', 'hungry', 'excited', 'overwhelmed', 'ready'],
  is: ['good', 'happy', 'sad', 'tired', 'mad', 'sick', 'big', 'small', 'here', 'there', 'nice'],
  are: ['good', 'happy', 'sad', 'tired', 'mad', 'sick', 'here', 'nice'],
  see: ['you', 'that', 'it', 'book', 'friend', 'dog', 'cat', 'car'],
  sees: ['you', 'that', 'it', 'book', 'friend', 'dog', 'cat', 'car'],
  look: ['at', 'here', 'there', 'that', 'it', 'book', 'dog'],
  help: ['me', 'please', 'with', 'now', 'it', 'that'],
  helps: ['me', 'us', 'with', 'please'],
  stop: ['please', 'it', 'that', 'now', 'doing that'],
  have: ['more', 'turn', 'it', 'snack', 'toy', 'fun', 'question'],
  has: ['more', 'turn', 'it', 'snack', 'toy', 'fun', 'question'],
  can: ['I', 'you', 'we', 'have', 'help', 'go', 'play', 'see'],
  get: ['it', 'more', 'water', 'food', 'toy', 'help', 'ready'],
  make: ['it', 'food', 'drawing', 'art', 'noise', 'fun'],
  read: ['book', 'story', 'with me', 'it', 'more'],
  hear: ['music', 'that', 'noise', 'sound', 'you'],
};

// Map prepositions to expected complement classes
const PREPOSITION_NEXT_WORDS: Record<string, string[]> = {
  to: ['go', 'eat', 'play', 'home', 'school', 'see', 'bathroom', 'park', 'sleep'],
  with: ['you', 'me', 'mom', 'dad', 'friend', 'toys', 'ball', 'blocks'],
  in: ['home', 'car', 'room', 'bed', 'box', 'school'],
  on: ['table', 'chair', 'bed', 'floor', 'car', 'computer'],
  at: ['home', 'school', 'park', 'table', 'store'],
  for: ['me', 'you', 'help', 'break', 'snack', 'fun'],
  from: ['home', 'school', 'store', 'you', 'me'],
};

// Map question starters to grammatical branches
const QUESTION_NEXT_WORDS: Record<string, string[]> = {
  what: ['is', 'that', 'happened', 'time', 'do you want?'],
  where: ['is', 'are', 'go', 'we', 'my'],
  who: ['is', 'that', 'came', 'helps'],
  when: ['is', 'are we going?', 'can we go?'],
  why: ['is that?', 'not?', 'sad?'],
  how: ['are you?', 'do I do this?', 'much?'],
};

// Fitzgerald key color-type heuristics for unmapped candidates
function inferColorType(word: string): AACItem['colorType'] {
  const w = word.toLowerCase().trim();
  if (['i', 'you', 'we', 'they', 'he', 'she', 'it', 'mom', 'dad', 'teacher', 'doctor', 'nurse', 'friend', 'me', 'us'].includes(w)) {
    return 'subject';
  }
  if ([
    'want', 'wants', 'like', 'likes', 'need', 'needs', 'go', 'goes', 'went', 'going',
    'eat', 'eats', 'eating', 'drink', 'drinks', 'play', 'plays', 'feel', 'feels',
    'see', 'sees', 'look', 'help', 'helps', 'stop', 'have', 'has', 'get', 'make',
    'read', 'hear', 'am', 'is', 'are', 'can', 'sleep'
  ].includes(w)) {
    return 'verb';
  }
  if ([
    'happy', 'sad', 'tired', 'mad', 'sick', 'calm', 'hungry', 'excited', 'overwhelmed',
    'good', 'bad', 'big', 'small', 'hot', 'cold', 'more', 'new', 'clean', 'dirty',
    'fast', 'slow', 'loud', 'quiet', 'ready', 'nice'
  ].includes(w)) {
    return 'adjective';
  }
  if ([
    'hello', 'hi', 'please', 'thank you', 'goodbye', 'bye', 'excuse me', 'how are you',
    'yes', 'no', 'okay', 'maybe', 'sorry', 'welcome', 'love you'
  ].includes(w)) {
    return 'social';
  }
  if (['help', 'stop', 'hurt', 'emergency', 'pain', 'danger', 'too loud', 'too bright'].includes(w)) {
    return 'emergency';
  }
  return 'noun';
}

/**
 * Predicts the next most probable words given the sentence tokens in SmartFlow.
 */
export function getSmartFlowPredictions(
  sentence: AACItem[] = [],
  availableItems: AACItem[] = [],
  options?: {
    limit?: number;
    language?: string;
  }
): AACItem[] {
  const limit = options?.limit || 8;

  // 1. Empty Sentence: Recommend top starters
  if (!sentence || sentence.length === 0) {
    return resolveCandidateItems(STARTER_PREDICTIONS, availableItems, limit);
  }

  const lastItem = sentence[sentence.length - 1];
  const secondLastItem = sentence.length >= 2 ? sentence[sentence.length - 2] : null;
  const lastLabel = (lastItem.label || '').trim().toLowerCase();
  const lastColor = lastItem.colorType;

  let candidates: string[] = [];

  // Case A: Question words
  if (QUESTION_NEXT_WORDS[lastLabel]) {
    candidates = QUESTION_NEXT_WORDS[lastLabel];
  }
  // Case B: Prepositions / Particles
  else if (PREPOSITION_NEXT_WORDS[lastLabel]) {
    if (lastLabel === 'to') {
      const prevLabel = secondLastItem?.label?.trim().toLowerCase() || '';
      if (['want', 'wants', 'like', 'likes', 'need', 'needs', 'wish'].includes(prevLabel)) {
        candidates = ['go', 'eat', 'play', 'see', 'sleep', 'draw', 'help', 'stop'];
      } else if (['go', 'goes', 'went', 'going'].includes(prevLabel)) {
        candidates = ['home', 'school', 'bathroom', 'park', 'bed', 'outside', 'store'];
      } else {
        candidates = PREPOSITION_NEXT_WORDS.to;
      }
    } else {
      candidates = PREPOSITION_NEXT_WORDS[lastLabel];
    }
  }
  // Case C: Known Action / Verb
  else if (VERB_NEXT_WORDS[lastLabel]) {
    candidates = VERB_NEXT_WORDS[lastLabel];
  }
  // Case D: Subject / Pronoun
  else if (lastColor === 'subject' || FIRST_SECOND_SUBJECTS.has(lastLabel) || THIRD_PERSON_SUBJECTS.has(lastLabel)) {
    if (THIRD_PERSON_SUBJECTS.has(lastLabel)) {
      candidates = ['wants', 'likes', 'needs', 'goes', 'is', 'eats', 'plays', 'has', 'feels', 'sees'];
    } else {
      candidates = ['want', 'like', 'need', 'go', 'am', 'see', 'feel', 'play', 'eat', 'drink', 'have'];
    }
  }
  // Case E: Verb by colorType (unmapped custom verbs)
  else if (lastColor === 'verb') {
    candidates = ['to', 'more', 'it', 'please', 'food', 'water', 'with', 'now', 'that'];
  }
  // Case F: Descriptor / Adjective
  else if (lastColor === 'adjective' || lastLabel === 'more') {
    if (lastLabel === 'more') {
      candidates = ['water', 'food', 'play', 'time', 'help', 'juice', 'snack', 'please'];
    } else if (['happy', 'sad', 'tired', 'mad', 'sick', 'calm', 'hungry', 'excited'].includes(lastLabel)) {
      candidates = ['now', 'today', 'because', 'please', 'and'];
    } else {
      candidates = ['one', 'water', 'food', 'toy', 'car', 'room', 'it', 'please'];
    }
  }
  // Case G: Social / Manner
  else if (lastColor === 'social') {
    if (['hello', 'hi', 'hey'].includes(lastLabel)) {
      candidates = ['how are you', 'friend', 'teacher', 'mom', 'dad'];
    } else if (['please'].includes(lastLabel)) {
      candidates = ['help', 'more', 'can I have?', 'stop', 'thank you'];
    } else if (['thank you', 'thanks'].includes(lastLabel)) {
      candidates = ['very much', 'friend', 'mom', 'dad'];
    } else {
      candidates = ['please', 'thank you', 'more', 'help', 'friend'];
    }
  }
  // Case H: Emergency / Urgent
  else if (lastColor === 'emergency') {
    candidates = ['please', 'now', 'help', 'break', 'quiet room', 'headphones', 'hurt'];
  }
  // Case I: Noun / Object
  else {
    // If we already have Subject + Verb + Noun, recommend sentence-closers or connectives
    const hasVerb = sentence.some((it) => it.colorType === 'verb' || Boolean(VERB_NEXT_WORDS[it.label?.toLowerCase() || '']));
    if (hasVerb) {
      candidates = ['please', 'thank you', 'and', 'more', 'now', 'with'];
    } else {
      candidates = ['please', 'is good', 'more', 'want', 'like', 'thank you'];
    }
  }

  // Filter out immediate duplicates (e.g. don't suggest "want" if last was "want")
  const filteredCandidates = candidates.filter((c) => c.toLowerCase().trim() !== lastLabel);

  return resolveCandidateItems(filteredCandidates, availableItems, limit);
}

/**
 * Resolves prediction strings into full AACItem objects, prioritizing user's board tiles.
 */
function resolveCandidateItems(
  candidates: string[],
  availableItems: AACItem[],
  limit: number
): AACItem[] {
  const result: AACItem[] = [];
  const seenLabels = new Set<string>();

  for (const candidate of candidates) {
    if (result.length >= limit) break;
    const cleanCand = candidate.trim().toLowerCase();
    if (seenLabels.has(cleanCand)) continue;
    seenLabels.add(cleanCand);

    // Try to find exact match on user's active board
    const matched = availableItems.find(
      (it) => (it.label || '').trim().toLowerCase() === cleanCand
    );

    if (matched) {
      result.push(matched);
    } else {
      // Synthesize clean item with authentic Mulberry symbol and Fitzgerald color
      const colorType = inferColorType(candidate);
      const photoUrl = resolveAacImageUrl({
        label: candidate,
        category: colorType === 'subject' ? 'people' : colorType === 'verb' ? 'actions' : 'core',
      });

      result.push({
        id: `smartflow-pred-${cleanCand.replace(/\s+/g, '-')}`,
        label: candidate,
        speechText: candidate,
        emoji: '',
        photoUrl,
        category: 'core',
        colorType,
        motorIndex: result.length,
        isFavorite: false,
      });
    }
  }

  return result;
}

/**
 * Checks whether a given board tile matches one of the active SmartFlow predictions.
 */
export function isSmartFlowMatch(item: AACItem, predictedItems: AACItem[]): boolean {
  if (!predictedItems || predictedItems.length === 0) return false;
  const itemLabel = (item.label || '').trim().toLowerCase();
  return predictedItems.some(
    (p) =>
      p.id === item.id ||
      (p.label && p.label.trim().toLowerCase() === itemLabel)
  );
}
