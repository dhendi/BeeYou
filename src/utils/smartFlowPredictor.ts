import { AACItem } from '../types';
import { resolveAacImageUrl } from '../services/symbolService';
import { rankCandidatesWithPersonalHistory } from './smartFlowFrequency';

/**
 * SmartFlow Semantic Next-Word Prediction Engine
 * Provides natural grammar-based motor planning branching and visual pathfinding.
 */

// Core Sentence Starters when the sentence strip is empty
const STARTER_PREDICTIONS = ['I', 'You', 'Want', 'Help', 'Can', 'Stop', 'More', 'Like'];

export type SmartFlowIntentMode = 'talk' | 'ask' | 'refuse' | 'action';

export const INTENT_STARTERS: Record<SmartFlowIntentMode, string[]> = {
  talk: ['I', 'You', 'Want', 'Help', 'Can', 'Stop', 'More', 'Like'],
  ask: ['Can I have', 'Where is', 'What is', 'Can we go', 'Do you want', 'Who is', 'Why', 'How are you'],
  refuse: ["Don't want", "Can't", 'Not now', 'Stop', "Don't like", 'No thank you', 'Not ready', 'No'],
  action: ['Want to', 'Going to', 'Need to', 'Like to', 'Have to', 'Eat', 'Play', 'Help'],
};

// Known word class sets for fast grammatical categorization
const THIRD_PERSON_SUBJECTS = new Set([
  'he', 'she', 'it', 'mom', 'dad', 'teacher', 'doctor', 'nurse', 'friend', 'someone', 'who', 'dog', 'cat'
]);

const FIRST_SECOND_SUBJECTS = new Set([
  'i', 'you', 'we', 'they', 'i / me', 'i/me', 'me', 'us'
]);

// Negation modifiers and refusal triggers (Phase 4)
const NEGATION_NEXT_WORDS: Record<string, string[]> = {
  "don't": ['want', 'like', 'touch', 'know', 'have', 'eat', 'go', 'yell', 'stop'],
  "doesn't": ['want', 'like', 'know', 'have', 'eat', 'go', 'listen', 'stop'],
  "can't": ['do it', 'reach', 'find', 'go', 'sleep', 'hear', 'see', 'stop'],
  "won't": ['go', 'eat', 'stop', 'listen', 'play'],
  'not': ['now', 'good', 'ready', 'happy', 'that', 'okay', 'mine', 'today', 'fair'],
  'no': ['thank you', 'more', 'way', 'please', "don't", 'stop'],
  'never': ['mind', 'again', 'stop'],
  "don't want": ['that', 'it', 'food', 'now', 'this', 'more', 'to go'],
  "doesn't want": ['that', 'it', 'food', 'now', 'this', 'more', 'to go'],
  "don't like": ['that', 'this', 'it', 'noise', 'food'],
  "not now": ['please', 'thank you', 'later', 'tired'],
  "not ready": ['yet', 'wait', 'please'],
  "no thank you": ['please', 'all done', 'later'],
};

// Compound modal action linkers (Phase 4)
const MODAL_COMPOUND_NEXT_WORDS: Record<string, string[]> = {
  'want to': ['go', 'eat', 'play', 'sleep', 'see', 'draw', 'help', 'stop', 'drink'],
  'wants to': ['go', 'eat', 'play', 'sleep', 'see', 'draw', 'help', 'stop', 'drink'],
  'need to': ['go', 'bathroom', 'eat', 'sleep', 'rest', 'take a break', 'help', 'wash hands'],
  'needs to': ['go', 'bathroom', 'eat', 'sleep', 'rest', 'take a break', 'help', 'wash hands'],
  'like to': ['play', 'eat', 'draw', 'read', 'listen to music', 'go outside', 'swim'],
  'likes to': ['play', 'eat', 'draw', 'read', 'listen to music', 'go outside', 'swim'],
  'going to': ['home', 'school', 'park', 'bathroom', 'eat', 'sleep', 'store'],
  'have to': ['go', 'bathroom', 'stop', 'leave', 'clean up', 'wait'],
  'has to': ['go', 'bathroom', 'stop', 'leave', 'clean up', 'wait'],
};

// Question inverters (Phase 4)
const QUESTION_INVERTER_NEXT_WORDS: Record<string, string[]> = {
  'can i': ['have', 'go', 'play', 'see', 'eat', 'help', 'get', 'drink'],
  'can i have': ['water', 'food', 'snack', 'juice', 'turn', 'toy', 'break', 'more', 'that', 'hug'],
  'can we': ['go', 'play', 'eat', 'watch', 'leave', 'stop'],
  'can we go': ['home', 'outside', 'park', 'store', 'playground', 'pool'],
  'where is': ['mom', 'dad', 'bathroom', 'home', 'school', 'backpack', 'dog', 'my', 'toy', 'shoes'],
  'what is': ['that', 'this', 'next', 'happening', 'for snack', 'for lunch', 'it'],
  'do you want': ['this', 'that', 'more', 'food', 'water', 'to play', 'help'],
  'do you have': ['water', 'snack', 'toy', 'time', 'more', 'it'],
  'is it': ['time', 'ready', 'my turn', 'okay', 'good', 'done'],
  'who is': ['that', 'coming', 'there', 'helping'],
  'why': ['is that?', 'not?', 'sad?', 'mad?', 'waiting?'],
  'how are you': ['good', 'fine', 'happy', 'tired', 'friend', 'teacher'],
};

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
  if (['i', 'you', 'we', 'they', 'he', 'she', 'it', 'mom', 'dad', 'teacher', 'doctor', 'nurse', 'friend', 'someone', 'who', 'dog', 'cat', 'me', 'us'].includes(w)) {
    return 'subject';
  }
  if ([
    "don't want", "doesn't want", "can't", "not now", "stop", "don't like", "no thank you", "not ready", "no",
    "don't", "doesn't", "won't", "not", "hurt", "emergency", "pain", "danger", "too loud", "too bright"
  ].includes(w)) {
    return 'emergency';
  }
  if ([
    'can i have', 'where is', 'what is', 'can we go', 'do you want', 'do you have', 'is it', 'who is', 'why', 'how are you',
    'what', 'where', 'when', 'how', 'hello', 'hi', 'please', 'thank you', 'goodbye', 'bye', 'excuse me', 'yes', 'okay', 'sorry'
  ].includes(w)) {
    return 'social';
  }
  if ([
    'want to', 'wants to', 'need to', 'needs to', 'like to', 'likes to', 'going to', 'have to', 'has to',
    'want', 'wants', 'like', 'likes', 'need', 'needs', 'go', 'goes', 'went', 'going',
    'eat', 'eats', 'eating', 'drink', 'drinks', 'play', 'plays', 'feel', 'feels',
    'see', 'sees', 'look', 'help', 'helps', 'have', 'has', 'get', 'make',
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
    intentMode?: SmartFlowIntentMode;
    enableFrequencyLearning?: boolean;
  }
): AACItem[] {
  const limit = options?.limit || 8;
  const intent = options?.intentMode || 'talk';

  // 1. If sentence is empty OR non-talk intent mode is requested:
  if (!sentence || sentence.length === 0) {
    const starters = INTENT_STARTERS[intent] || INTENT_STARTERS.talk;
    return resolveCandidateItems(starters, availableItems, limit);
  }

  // If intentMode is explicitly non-talk and sentence is already started, prioritize intent starters if requested
  if (intent !== 'talk' && sentence.length === 0) {
    return resolveCandidateItems(INTENT_STARTERS[intent], availableItems, limit);
  }

  const cleanTokens = sentence.map((it) => (it.label || '').trim().toLowerCase());
  const last3 = cleanTokens.slice(-3).join(' ');
  const last2 = cleanTokens.slice(-2).join(' ');
  const last1 = cleanTokens[cleanTokens.length - 1];
  const lastItem = sentence[sentence.length - 1];
  const lastColor = lastItem.colorType;

  let candidates: string[] = [];

  // 1. Check 3-token compounds (e.g. "can i have", "can we go")
  if (QUESTION_INVERTER_NEXT_WORDS[last3]) {
    candidates = QUESTION_INVERTER_NEXT_WORDS[last3];
  }
  // 2. Check 2-token question inverters (e.g. "where is", "what is", "can i", "is it")
  else if (QUESTION_INVERTER_NEXT_WORDS[last2]) {
    candidates = QUESTION_INVERTER_NEXT_WORDS[last2];
  }
  // 3. Check 2-token modal compounds (e.g. "want to", "need to", "like to", "going to")
  else if (MODAL_COMPOUND_NEXT_WORDS[last2]) {
    candidates = MODAL_COMPOUND_NEXT_WORDS[last2];
  }
  // 4. Check 2-token negations (e.g. "don't want", "don't like", "not now")
  else if (NEGATION_NEXT_WORDS[last2]) {
    candidates = NEGATION_NEXT_WORDS[last2];
  }
  // 5. Check 1-token modal compounds (e.g. tile itself is "want to")
  else if (MODAL_COMPOUND_NEXT_WORDS[last1]) {
    candidates = MODAL_COMPOUND_NEXT_WORDS[last1];
  }
  // 6. Check 1-token question inverters (e.g. tile itself is "can i have" or "where is")
  else if (QUESTION_INVERTER_NEXT_WORDS[last1]) {
    candidates = QUESTION_INVERTER_NEXT_WORDS[last1];
  }
  // 7. Check 1-token negations (e.g. "don't", "can't", "not", "no")
  else if (NEGATION_NEXT_WORDS[last1]) {
    candidates = NEGATION_NEXT_WORDS[last1];
  }
  // 8. Check question words (what, where, who, when, why, how)
  else if (QUESTION_NEXT_WORDS[last1]) {
    candidates = QUESTION_NEXT_WORDS[last1];
  }
  // 9. Check Prepositions / Particles ("to", "with", "in", "on", "at", "for", "from")
  else if (PREPOSITION_NEXT_WORDS[last1]) {
    if (last1 === 'to') {
      const prevLabel = cleanTokens.length >= 2 ? cleanTokens[cleanTokens.length - 2] : '';
      if (['want', 'wants', 'like', 'likes', 'need', 'needs', 'wish', 'love'].includes(prevLabel)) {
        candidates = ['go', 'eat', 'play', 'see', 'sleep', 'draw', 'help', 'stop'];
      } else if (['go', 'goes', 'went', 'going'].includes(prevLabel)) {
        candidates = ['home', 'school', 'bathroom', 'park', 'bed', 'outside', 'store'];
      } else {
        candidates = PREPOSITION_NEXT_WORDS.to;
      }
    } else {
      candidates = PREPOSITION_NEXT_WORDS[last1];
    }
  }
  // 10. Check Known Action / Verb
  else if (VERB_NEXT_WORDS[last1]) {
    candidates = VERB_NEXT_WORDS[last1];
  }
  // 11. Check Subject / Pronoun (He, She, I, You, Mom, Dad, etc.)
  else if (lastColor === 'subject' || FIRST_SECOND_SUBJECTS.has(last1) || THIRD_PERSON_SUBJECTS.has(last1)) {
    if (THIRD_PERSON_SUBJECTS.has(last1)) {
      candidates = ['wants', "doesn't want", 'likes', 'needs', 'goes', 'is', 'eats', 'plays', 'has', 'can', 'feels'];
    } else {
      candidates = ['want', "don't want", 'like', 'need', 'go', 'am', 'see', 'feel', 'can', 'play', 'eat', 'have'];
    }
  }
  // 12. Verb by colorType (unmapped custom verbs)
  else if (lastColor === 'verb') {
    candidates = ['to', 'more', 'it', 'please', 'food', 'water', 'with', 'now', 'that'];
  }
  // 13. Descriptor / Adjective
  else if (lastColor === 'adjective' || last1 === 'more') {
    if (last1 === 'more') {
      candidates = ['water', 'food', 'play', 'time', 'help', 'juice', 'snack', 'please'];
    } else if (['happy', 'sad', 'tired', 'mad', 'sick', 'calm', 'hungry', 'excited'].includes(last1)) {
      candidates = ['now', 'today', 'because', 'please', 'and'];
    } else {
      candidates = ['one', 'water', 'food', 'toy', 'car', 'room', 'it', 'please'];
    }
  }
  // 14. Social / Manner
  else if (lastColor === 'social') {
    if (['hello', 'hi', 'hey'].includes(last1)) {
      candidates = ['how are you', 'friend', 'teacher', 'mom', 'dad'];
    } else if (['please'].includes(last1)) {
      candidates = ['help', 'more', 'can I have?', 'stop', 'thank you'];
    } else if (['thank you', 'thanks'].includes(last1)) {
      candidates = ['very much', 'friend', 'mom', 'dad'];
    } else {
      candidates = ['please', 'thank you', 'more', 'help', 'friend'];
    }
  }
  // 15. Emergency / Urgent
  else if (lastColor === 'emergency') {
    candidates = ['please', 'now', 'help', 'break', 'quiet room', 'headphones', 'hurt'];
  }
  // 16. Noun / Object
  else {
    const hasVerb = sentence.some((it) => it.colorType === 'verb' || Boolean(VERB_NEXT_WORDS[it.label?.toLowerCase() || '']));
    if (hasVerb) {
      candidates = ['please', 'thank you', 'and', 'more', 'now', 'with'];
    } else {
      candidates = ['please', 'is good', 'more', 'want', 'like', 'thank you'];
    }
  }

  // Filter out immediate duplicates (e.g. don't suggest "want" if last was "want")
  const filteredCandidates = candidates.filter((c) => c.toLowerCase().trim() !== last1);

  // Blend with child's personal phrase frequency history
  const rankedCandidates = options?.enableFrequencyLearning !== false
    ? rankCandidatesWithPersonalHistory(filteredCandidates, cleanTokens, availableItems, limit)
    : filteredCandidates;

  return resolveCandidateItems(rankedCandidates, availableItems, limit);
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
