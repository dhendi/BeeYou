import { AACItem } from '../types/index';
import { getWordInflections, WordInflection } from './aacInflections';
import { isVerbToken } from './aacGrammar';

/**
 * SmartFlow Dynamic On-Board Conjugation Engine (Phase 3)
 * 
 * Provides live, on-board subject-verb agreement (TouchChat / LAMP style):
 * When a 3rd-person singular subject (e.g. "He", "She", "Mom", "Dad", "Teacher", "Doctor")
 * is active in the sentence, core verb tiles dynamically morph to their conjugated forms
 * ("wants", "likes", "goes", "eats", "is", "plays", "has") with a subtle badge and spoken audio.
 */

export type SmartFlowGrammarState = 'base' | 'present_s' | 'past' | 'continuous';

export interface SmartFlowGrammarContext {
  state: SmartFlowGrammarState;
  activeSubject?: string;
  badge?: string;
  reason?: string;
}

// Third-person singular subjects that trigger "-s" present tense conjugation
const THIRD_PERSON_SINGULAR_SUBJECTS = new Set([
  'he', 'she', 'it', 'mom', 'mother', 'dad', 'father', 'brother', 'sister',
  'baby', 'grandma', 'grandmother', 'grandpa', 'grandfather', 'aunt', 'uncle',
  'cousin', 'teacher', 'doctor', 'nurse', 'therapist', 'friend', 'someone',
  'who', 'dog', 'cat', 'puppy', 'kitten', 'bird', 'boy', 'girl', 'man', 'woman',
  'person', 'child', 'kid', 'everybody', 'everyone', 'nobody'
]);

// First/second person or plural subjects that keep the base verb form ("I want", "You want", "We want")
const BASE_SUBJECTS = new Set([
  'i', 'you', 'we', 'they', 'i / me', 'i/me', 'me', 'us', 'people', 'friends',
  'parents', 'boys', 'girls', 'dogs', 'cats', 'them', 'these', 'those'
]);

// Past-tense triggering adverbs / indicators
const PAST_ADVERBS = new Set([
  'yesterday', 'earlier', 'before', 'already', 'last night', 'past'
]);

// Modal auxiliaries and infinitive particles that force the following verb to stay base form
// ("He can go", "She will eat", "Mom wants to play", "He doesn't want")
const BASE_OVERRIDE_TOKENS = new Set([
  'to', 'can', 'could', 'will', 'would', 'should', 'must', 'may', 'might',
  'do', 'does', 'did', "don't", "doesn't", "didn't", "can't", "won't", 'not'
]);

// Continuous auxiliary verbs that trigger "-ing" participle ("He is eating", "I am going")
const CONTINUOUS_AUXILIARIES = new Set([
  'is', 'am', 'are', 'was', 'were', 'be', 'being', 'been'
]);

/**
 * Analyzes the active AAC sentence strip to determine the current grammatical requirement for verbs.
 */
export function getSmartFlowGrammarContext(sentence: AACItem[] = []): SmartFlowGrammarContext {
  if (!sentence || sentence.length === 0) {
    return { state: 'base' };
  }

  // Inspect the tokens in the current clause (after conjunctions like "and", "or", "but")
  let clauseItems = [...sentence];
  for (let i = sentence.length - 1; i >= 0; i--) {
    const lbl = (sentence[i].label || '').trim().toLowerCase();
    if (['and', 'or', 'but', 'because', 'then', 'so', '.', '!', '?'].includes(lbl)) {
      clauseItems = sentence.slice(i + 1);
      break;
    }
  }

  if (clauseItems.length === 0) {
    return { state: 'base' };
  }

  const lastItem = clauseItems[clauseItems.length - 1];
  const lastLabel = (lastItem.label || '').trim().toLowerCase();

  // 1. If the last token is an infinitive marker or modal auxiliary ("to", "can", "will", "don't"):
  // Following verb MUST be base form ("He wants to GO", "She can EAT")
  if (BASE_OVERRIDE_TOKENS.has(lastLabel)) {
    return { state: 'base', reason: 'modal_or_infinitive' };
  }

  // 2. If the last token is a continuous auxiliary ("is", "am", "are", "was", "were"):
  // Following verb can be continuous ("He is EATING")
  if (CONTINUOUS_AUXILIARIES.has(lastLabel)) {
    return { state: 'continuous', badge: '+ING', reason: 'continuous_auxiliary' };
  }

  // 3. Scan the clause to check if a main verb has ALREADY been provided
  // (e.g. ["He", "wants"] -> verb is done; next words are nouns/complements)
  let foundVerb = false;
  for (const itm of clauseItems) {
    const lbl = (itm.label || '').trim().toLowerCase();
    if (isVerbToken(itm) && !CONTINUOUS_AUXILIARIES.has(lbl) && !BASE_OVERRIDE_TOKENS.has(lbl)) {
      foundVerb = true;
      break;
    }
  }

  if (foundVerb) {
    // Main verb is already placed in this clause
    return { state: 'base', reason: 'verb_already_present' };
  }

  // 4. Check for past-tense time adverbs in the clause ("Yesterday Mom called")
  for (const itm of clauseItems) {
    const lbl = (itm.label || '').trim().toLowerCase();
    if (PAST_ADVERBS.has(lbl)) {
      return { state: 'past', badge: '+ED', reason: 'past_adverb' };
    }
  }

  // 5. Look for the active subject in the clause
  let activeSubject: string | undefined;
  for (let i = clauseItems.length - 1; i >= 0; i--) {
    const itm = clauseItems[i];
    const lbl = (itm.label || '').trim().toLowerCase();
    if (itm.colorType === 'subject' || THIRD_PERSON_SINGULAR_SUBJECTS.has(lbl) || BASE_SUBJECTS.has(lbl)) {
      activeSubject = lbl;
      break;
    }
  }

  // If subject is 3rd-person singular, trigger present_s agreement!
  if (activeSubject && THIRD_PERSON_SINGULAR_SUBJECTS.has(activeSubject)) {
    return {
      state: 'present_s',
      activeSubject,
      badge: '+S',
      reason: `subject_${activeSubject}`
    };
  }

  return { state: 'base' };
}

/**
 * Returns a dynamically morphed AACItem if the item is a verb and the grammar state requires inflection.
 */
export function getMorphedVerbItem(
  item: AACItem,
  grammarState: SmartFlowGrammarState
): {
  morphedItem: AACItem;
  isMorphed: boolean;
  morphBadge: string | null;
} {
  if (grammarState === 'base' || !isVerbToken(item)) {
    return { morphedItem: item, isMorphed: false, morphBadge: null };
  }

  const inflections: WordInflection[] = getWordInflections(item.label, item.colorType);
  if (!inflections || inflections.length <= 1) {
    return { morphedItem: item, isMorphed: false, morphBadge: null };
  }

  const matched = inflections.find((inf) => inf.form === grammarState);
  if (!matched || matched.label.trim().toLowerCase() === item.label.trim().toLowerCase()) {
    return { morphedItem: item, isMorphed: false, morphBadge: null };
  }

  const badge = grammarState === 'present_s' ? '+S' : grammarState === 'past' ? '+ED' : '+ING';

  const morphedItem: AACItem = {
    ...item,
    originalLabel: item.originalLabel || item.label,
    label: matched.label,
    speechText: matched.speechText || matched.label,
  };

  return {
    morphedItem,
    isMorphed: true,
    morphBadge: badge,
  };
}
