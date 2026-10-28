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

const FIRST_PERSON_SUBJECTS = new Set([
  'i', 'me', 'i / me', 'i/me'
]);

const SECOND_PERSON_SUBJECTS = new Set([
  'you'
]);

const PLURAL_SUBJECTS = new Set([
  'we', 'they', 'us'
]);

// Verbs that frequently take a possessive determiner ("my", "your", "his", "her", etc.)
const POSSESSIVE_COMPATIBLE_VERBS = new Set([
  'want', 'wants', 'need', 'needs', 'like', 'likes', 'love', 'loves',
  'have', 'has', 'get', 'gets', 'take', 'takes', 'see', 'sees',
  'find', 'finds', 'feel', 'feels', 'hear', 'eat', 'eats', 'drink', 'drinks',
  'wash', 'brush', 'hold', 'lose', 'lost', 'miss', 'give', 'make', 'wear', 'bring'
]);

// Possessive determiners mapping to top natural continuations (nouns/objects)
const POSSESSIVE_NEXT_WORDS: Record<string, string[]> = {
  my: [
    'turn', 'mom', 'dad', 'toy', 'food', 'water', 'backpack', 'medicine',
    'tablet', 'shoes', 'break', 'blanket', 'bed', 'dog', 'cat', 'room',
    'friend', 'family', 'teacher', 'book', 'clothes', 'cup', 'snack'
  ],
  your: ['turn', 'help', 'toy', 'car', 'name', 'friend', 'house'],
  his: ['toy', 'turn', 'mom', 'dad', 'car', 'dog', 'shoes'],
  her: ['toy', 'turn', 'mom', 'dad', 'car', 'cat', 'shoes'],
  our: ['turn', 'family', 'home', 'school', 'game', 'teacher'],
  their: ['turn', 'toys', 'house', 'car', 'school'],
};

// Negation modifiers and refusal triggers (Phase 4)
const NEGATION_NEXT_WORDS: Record<string, string[]> = {
  "don't": ['want', 'like', 'touch', 'know', 'have', 'eat', 'go', 'yell', 'stop'],
  "doesn't": ['want', 'like', 'know', 'have', 'eat', 'go', 'listen', 'stop'],
  "can't": ['do it', 'reach', 'find', 'go', 'sleep', 'hear', 'see', 'stop'],
  "won't": ['go', 'eat', 'stop', 'listen', 'play'],
  'not': ['now', 'good', 'ready', 'happy', 'that', 'okay', 'mine', 'today', 'fair'],
  'no': ['thank you', 'more', 'way', 'please', "don't", 'stop'],
  'never': ['mind', 'again', 'stop'],
  "don't want": ['my', 'that', 'it', 'food', 'now', 'this', 'more', 'to go'],
  "doesn't want": ['his', 'her', 'that', 'it', 'food', 'now', 'this', 'more', 'to go'],
  "don't like": ['my', 'that', 'this', 'it', 'noise', 'food'],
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
  want: ['to', 'my', 'more', 'food', 'water', 'it', 'play', 'help', 'break', 'snack', 'that'],
  wants: ['to', 'his', 'her', 'my', 'more', 'food', 'water', 'it', 'play', 'help', 'break', 'snack', 'that'],
  need: ['to', 'my', 'help', 'break', 'water', 'food', 'medicine', 'bathroom', 'more', 'it'],
  needs: ['to', 'his', 'her', 'my', 'help', 'break', 'water', 'food', 'medicine', 'bathroom', 'more', 'it'],
  like: ['to', 'my', 'it', 'this', 'play', 'food', 'music', 'you', 'game', 'more'],
  likes: ['to', 'his', 'her', 'my', 'it', 'this', 'play', 'food', 'music', 'you', 'game', 'more'],
  love: ['my', 'you', 'mom', 'dad', 'it', 'family', 'dog'],
  loves: ['his', 'her', 'my', 'mom', 'dad', 'it', 'family'],
  go: ['to', 'home', 'outside', 'school', 'park', 'bathroom', 'car', 'in', 'out'],
  goes: ['to', 'home', 'outside', 'school', 'park', 'bathroom', 'car', 'in', 'out'],
  went: ['to', 'home', 'outside', 'school', 'park', 'bathroom', 'store'],
  going: ['to', 'home', 'outside', 'school', 'park', 'bathroom', 'now'],
  eat: ['my', 'food', 'snack', 'apple', 'banana', 'bread', 'pizza', 'lunch', 'dinner', 'more', 'it'],
  eats: ['his', 'her', 'my', 'food', 'snack', 'apple', 'banana', 'bread', 'pizza', 'lunch', 'dinner', 'more', 'it'],
  drink: ['my', 'water', 'juice', 'milk', 'drink', 'cold', 'more', 'cup', 'it'],
  drinks: ['his', 'her', 'my', 'water', 'juice', 'milk', 'drink', 'cold', 'more', 'cup', 'it'],
  play: ['with', 'my', 'game', 'toys', 'outside', 'blocks', 'music', 'ball', 'tablet'],
  plays: ['with', 'his', 'her', 'my', 'game', 'toys', 'outside', 'blocks', 'music', 'ball', 'tablet'],
  feel: ['happy', 'sad', 'tired', 'good', 'mad', 'sick', 'calm', 'hungry', 'excited', 'overwhelmed'],
  feels: ['happy', 'sad', 'tired', 'good', 'mad', 'sick', 'calm', 'hungry', 'excited', 'overwhelmed'],
  am: ['happy', 'sad', 'tired', 'good', 'mad', 'sick', 'calm', 'hungry', 'excited', 'overwhelmed', 'ready'],
  is: ['good', 'happy', 'sad', 'tired', 'mad', 'sick', 'big', 'small', 'here', 'there', 'nice'],
  are: ['good', 'happy', 'sad', 'tired', 'mad', 'sick', 'here', 'nice'],
  see: ['my', 'you', 'that', 'it', 'book', 'friend', 'dog', 'cat', 'car'],
  sees: ['his', 'her', 'my', 'you', 'that', 'it', 'book', 'friend', 'dog', 'cat', 'car'],
  look: ['at', 'here', 'there', 'that', 'it', 'book', 'dog'],
  help: ['me', 'please', 'with', 'now', 'it', 'that'],
  helps: ['me', 'us', 'with', 'please'],
  stop: ['please', 'it', 'that', 'now', 'doing that'],
  have: ['my', 'more', 'turn', 'it', 'snack', 'toy', 'fun', 'question'],
  has: ['his', 'her', 'my', 'more', 'turn', 'it', 'snack', 'toy', 'fun', 'question'],
  can: ['I', 'you', 'we', 'have', 'help', 'go', 'play', 'see'],
  get: ['my', 'it', 'more', 'water', 'food', 'toy', 'help', 'ready'],
  make: ['it', 'food', 'drawing', 'art', 'noise', 'fun'],
  read: ['book', 'story', 'with me', 'it', 'more'],
  hear: ['music', 'that', 'noise', 'sound', 'you'],
  wash: ['my', 'hands', 'face', 'please'],
  brush: ['my', 'teeth', 'hair', 'please'],
  find: ['my', 'it', 'that', 'toy', 'shoes', 'backpack'],
  lose: ['my', 'it', 'toy', 'backpack'],
  lost: ['my', 'it', 'toy', 'shoes', 'backpack'],
  miss: ['my', 'you', 'mom', 'dad', 'home', 'friend'],
  take: ['my', 'turn', 'it', 'break', 'medicine', 'time'],
  hold: ['my', 'hand', 'it', 'please'],
  give: ['me', 'my', 'it', 'that', 'please'],
};

// Map prepositions to expected complement classes
const PREPOSITION_NEXT_WORDS: Record<string, string[]> = {
  to: ['go', 'eat', 'play', 'home', 'school', 'see', 'bathroom', 'park', 'sleep'],
  with: ['you', 'me', 'my', 'mom', 'dad', 'friend', 'toys', 'ball', 'blocks'],
  in: ['my', 'home', 'car', 'room', 'bed', 'box', 'school'],
  on: ['my', 'table', 'chair', 'bed', 'floor', 'car', 'computer'],
  at: ['home', 'school', 'park', 'table', 'store'],
  for: ['me', 'you', 'my', 'help', 'break', 'snack', 'fun'],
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
  if ([
    'i', 'you', 'we', 'they', 'he', 'she', 'it', 'mom', 'dad', 'teacher', 'doctor', 'nurse',
    'friend', 'someone', 'who', 'dog', 'cat', 'me', 'us', 'my', 'your', 'his', 'her', 'our', 'their', 'mine'
  ].includes(w)) {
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

  // Extract tokens in the current clause (after conjunctions or punctuation)
  let clauseTokens = [...cleanTokens];
  for (let i = cleanTokens.length - 1; i >= 0; i--) {
    if (['and', 'or', 'but', 'because', 'then', 'so', '.', '!', '?'].includes(cleanTokens[i])) {
      clauseTokens = cleanTokens.slice(i + 1);
      break;
    }
  }

  // Identify active grammatical subject of the current clause
  let clauseSubject: string | undefined;
  for (let i = clauseTokens.length - 1; i >= 0; i--) {
    const t = clauseTokens[i];
    if (FIRST_PERSON_SUBJECTS.has(t) || SECOND_PERSON_SUBJECTS.has(t) || THIRD_PERSON_SUBJECTS.has(t) || PLURAL_SUBJECTS.has(t)) {
      clauseSubject = t;
      break;
    }
  }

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
  // 10. Check Possessive Determiners (e.g. "my", "your", "his", "her", "our", "their")
  // Must execute BEFORE lastColor === 'subject' so possessives predict objects instead of verbs
  else if (POSSESSIVE_NEXT_WORDS[last1]) {
    const prevVerb = clauseTokens.slice(-4, -1).reverse().find((tok) =>
      ['want', 'wants', 'need', 'needs', 'like', 'likes', 'eat', 'eats', 'drink', 'drinks', 'see', 'sees', 'get', 'gets', 'wash', 'brush', 'find', 'play', 'take', 'have', 'lost', 'lose'].includes(tok)
    );

    if (prevVerb === 'need' || prevVerb === 'needs') {
      candidates = ['medicine', 'break', 'turn', 'backpack', 'water', 'shoes', 'glasses', 'help', 'tablet', 'blanket'];
    } else if (prevVerb === 'eat' || prevVerb === 'eats') {
      candidates = ['food', 'snack', 'lunch', 'apple', 'dinner', 'sandwich', 'banana', 'cookie'];
    } else if (prevVerb === 'drink' || prevVerb === 'drinks') {
      candidates = ['water', 'juice', 'milk', 'drink', 'cup'];
    } else if (prevVerb === 'wash' || prevVerb === 'brush') {
      candidates = ['hands', 'teeth', 'face', 'hair'];
    } else if (prevVerb === 'play' || prevVerb === 'plays') {
      candidates = ['toys', 'game', 'tablet', 'blocks', 'ball', 'friend'];
    } else if (prevVerb === 'take' || prevVerb === 'takes') {
      candidates = ['medicine', 'turn', 'break', 'time', 'shoes'];
    } else {
      candidates = POSSESSIVE_NEXT_WORDS[last1];
    }
  }
  // 11. Check Known Action / Verb
  else if (VERB_NEXT_WORDS[last1]) {
    candidates = [...VERB_NEXT_WORDS[last1]];
  }
  // 12. Check Subject / Pronoun (He, She, I, You, Mom, Dad, etc.)
  else if (lastColor === 'subject' || FIRST_SECOND_SUBJECTS.has(last1) || THIRD_PERSON_SUBJECTS.has(last1)) {
    if (THIRD_PERSON_SUBJECTS.has(last1)) {
      candidates = ['wants', "doesn't want", 'likes', 'needs', 'goes', 'is', 'eats', 'plays', 'has', 'can', 'feels'];
    } else {
      candidates = ['want', "don't want", 'like', 'need', 'go', 'am', 'see', 'feel', 'can', 'play', 'eat', 'have'];
    }
  }
  // 13. Verb by colorType (unmapped custom verbs)
  else if (lastColor === 'verb') {
    candidates = ['to', 'my', 'more', 'it', 'please', 'food', 'water', 'with', 'now', 'that'];
  }
  // 14. Descriptor / Adjective
  else if (lastColor === 'adjective' || last1 === 'more') {
    if (last1 === 'more') {
      candidates = ['water', 'food', 'play', 'time', 'help', 'juice', 'snack', 'please'];
    } else if (['happy', 'sad', 'tired', 'mad', 'sick', 'calm', 'hungry', 'excited'].includes(last1)) {
      candidates = ['now', 'today', 'because', 'please', 'and'];
    } else {
      candidates = ['one', 'water', 'food', 'toy', 'car', 'room', 'it', 'please'];
    }
  }
  // 15. Social / Manner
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
  // 16. Emergency / Urgent
  else if (lastColor === 'emergency') {
    candidates = ['please', 'now', 'help', 'break', 'quiet room', 'headphones', 'hurt'];
  }
  // 17. Noun / Object
  else {
    const hasVerb = sentence.some((it) => it.colorType === 'verb' || Boolean(VERB_NEXT_WORDS[it.label?.toLowerCase() || '']));
    if (hasVerb) {
      candidates = ['please', 'thank you', 'and', 'more', 'now', 'with'];
    } else {
      candidates = ['please', 'is good', 'more', 'want', 'like', 'thank you'];
    }
  }

  // Contextual possessive promotion:
  // When "I" and a verb like want or need is clicked, "My" should always be a primary suggestion!
  const isCurrentActionVerb = Boolean(VERB_NEXT_WORDS[last1]) || lastColor === 'verb' || POSSESSIVE_COMPATIBLE_VERBS.has(last1);

  if (isCurrentActionVerb && clauseSubject) {
    if (FIRST_PERSON_SUBJECTS.has(clauseSubject)) {
      const filtered = candidates.filter((c) => c.toLowerCase().trim() !== 'my');
      const toIndex = filtered.findIndex((c) => c.toLowerCase().trim() === 'to');
      if (toIndex !== -1) {
        // Place right after infinitive "to" (e.g. ["to", "my", "more", "food", ...])
        candidates = [
          ...filtered.slice(0, toIndex + 1),
          'my',
          ...filtered.slice(toIndex + 1),
        ];
      } else {
        candidates = ['my', ...filtered];
      }
    } else if (SECOND_PERSON_SUBJECTS.has(clauseSubject)) {
      const filtered = candidates.filter((c) => c.toLowerCase().trim() !== 'your');
      const toIndex = filtered.findIndex((c) => c.toLowerCase().trim() === 'to');
      candidates = toIndex !== -1
        ? [...filtered.slice(0, toIndex + 1), 'your', ...filtered.slice(toIndex + 1)]
        : ['your', ...filtered];
    } else if (clauseSubject === 'he') {
      const filtered = candidates.filter((c) => c.toLowerCase().trim() !== 'his');
      const toIndex = filtered.findIndex((c) => c.toLowerCase().trim() === 'to');
      candidates = toIndex !== -1
        ? [...filtered.slice(0, toIndex + 1), 'his', ...filtered.slice(toIndex + 1)]
        : ['his', ...filtered];
    } else if (clauseSubject === 'she') {
      const filtered = candidates.filter((c) => c.toLowerCase().trim() !== 'her');
      const toIndex = filtered.findIndex((c) => c.toLowerCase().trim() === 'to');
      candidates = toIndex !== -1
        ? [...filtered.slice(0, toIndex + 1), 'her', ...filtered.slice(toIndex + 1)]
        : ['her', ...filtered];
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

      // Capitalize first letter for display label (e.g. "my" -> "My")
      const displayLabel = candidate.length > 0
        ? candidate.charAt(0).toUpperCase() + candidate.slice(1)
        : candidate;

      result.push({
        id: `smartflow-pred-${cleanCand.replace(/\s+/g, '-')}`,
        label: displayLabel,
        speechText: displayLabel,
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
