import { getVoicePersonaById } from '../../data/voicePersonasData';
import { preloadPiperVoice, resolvePiperVoiceId } from '../../services/piperTtsService';

export const CORE_AAC_VOCABULARY = [
  // 24 Core Board Tiles (in exact motorIndex order so visible Core Board tiles are always hydrated first)
  'I',
  'You',
  'We',
  'My',
  'Want',
  'Need',
  'Like',
  'Go',
  'See',
  'Feel',
  'Eat',
  'Drink',
  'Play',
  'Help',
  'Help me',
  'Stop',
  'Wait',
  'Wait please',
  'More',
  'All Done',
  "Don't",
  'Yes',
  'No',
  'Break',
  'I need a break',
  'Please',
  'What Next?',
  "What's next?",
  // 9 Tactile AAC Sensory Board Communicative Phrases
  'I want food',
  'I want a drink',
  'I want to play',
  'Go somewhere',
  'How I feel',
  'I want this',
  'I need help',
  'Please stop',
  // High-frequency Favorites & Category Starters
  'Water',
  'Thank You',
  'Happy',
  'I am happy',
  'Calm',
  'I feel calm',
  'Sad',
  'I feel sad',
  'Angry',
  'I feel angry',
  'Tired',
  'I am tired',
  'Apple',
  'Pizza',
  'Bathroom',
  'Toilet',
  'I need to use the toilet',
  'Home',
  'Mom',
  'Dad',
  'Tablet',
  'Hurt',
  'Something hurts',
  'Headphones',
  'I need my headphones',
  'Food',
  'This',
  'A',
  'To',
  // Sensory Needs
  'Too loud',
  'It is too loud',
  'Too bright',
  'It is too bright',
];

export const BUNDLED_CORE_SLUGS = new Set<string>(
  CORE_AAC_VOCABULARY.map((phrase) => phrase.toLowerCase().replace(/[^a-z0-9]/g, ''))
);

export function getActivePrewarmingPhrase(): string | null {
  return null;
}

function normalizeLangCode(lang: string = 'en'): string {
  const l = (lang || 'en').toLowerCase();
  if (l === 'fr_ca' || l === 'fr-ca') return 'fr_ca';
  if (l === 'zh' || l.startsWith('zh')) return 'zh';
  return l.substring(0, 2);
}

/**
 * Interactive user speech has immediate priority over any background loading.
 */
export function cancelBackgroundPrewarming(_phraseToPreserve?: string): void {
  // Interactive user speech has immediate priority
}

/**
 * Pre-warms the active Piper neural voice model into persistent on-device storage.
 */
export async function prewarmCoreAudioVocabulary(persona: string = 'system', lang: string = 'en'): Promise<void> {
  if (typeof window === 'undefined') return;
  const personaObj = getVoicePersonaById(persona);
  if (!personaObj || personaObj.category === 'system' || !personaObj.piperVoice) return;

  const normalizedLang = normalizeLangCode(lang);
  if (!resolvePiperVoiceId(personaObj.id, normalizedLang)) return;

  preloadPiperVoice(personaObj.id, normalizedLang).catch(() => {});
}

/**
 * Pre-warms visible phrases: no-op since Piper synthesizes dynamically on demand.
 */
export function prewarmPhrases(_phrases: string[], _persona: string = 'system', _lang: string = 'en'): void {
  // Dynamic synthesis handles phrases on-demand with 0ms L1 RAM cache for repeats
}
