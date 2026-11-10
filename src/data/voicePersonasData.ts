export interface VoicePersona {
  id: string;
  name: string;
  label: string;
  language?: string;
  style: string;
  category: 'system' | 'kids' | 'teens' | 'caring' | 'pro' | 'custom';
  categoryLabel: string;
  gender: 'child' | 'female' | 'male' | 'system';
  pitch?: number;
  rate?: number;
  emoji: string;
  tagline: string;
  description: string;
  previewText: string;
}

/**
 * Explicit TTS Generation Version for Cache Invalidation & Audio Consistency.
 */
export const TTS_GENERATION_VERSION = 'v24';

/**
 * BeeYou Native System Voice Profiles.
 * Uses 100% genuine on-device speech synthesis (window.speechSynthesis)
 * with calibrated pitch, rate, and cadence for authentic AAC communication.
 */
export const VOICE_PERSONAS: VoicePersona[] = [
  {
    id: 'system',
    name: 'Native System Voice',
    label: 'Native System Voice',
    language: 'all',
    style: 'standard natural on-device speech',
    category: 'system',
    categoryLabel: 'Native Speech',
    gender: 'system',
    pitch: 1.0,
    rate: 1.0,
    emoji: '',
    tagline: '',
    description: "Uses your device's built-in default speech voice at natural pitch with zero delay.",
    previewText: 'Hello. I am ready to communicate with BeeYou.',
  },
  {
    id: 'child_friendly',
    name: 'Friendly Child',
    label: 'Friendly Child',
    language: 'all',
    style: 'warm gentle cadence, natural pitch',
    category: 'kids',
    categoryLabel: 'Native Speech',
    gender: 'child',
    pitch: 1.0,
    rate: 0.96,
    emoji: '',
    tagline: '',
    description: 'On-device natural speech voice.',
    previewText: 'Hi there! I am ready to play and talk.',
  },
  {
    id: 'youth_cadence',
    name: 'Youth & Teen',
    label: 'Youth & Teen',
    language: 'all',
    style: 'expressive, modern lively cadence',
    category: 'teens',
    categoryLabel: 'Native Speech',
    gender: 'male',
    pitch: 1.0,
    rate: 1.0,
    emoji: '',
    tagline: '',
    description: 'On-device natural speech voice.',
    previewText: 'Awesome! Let us see what is on the schedule.',
  },
  {
    id: 'calm_soothing',
    name: 'Calm & Soothing',
    label: 'Calm & Soothing',
    language: 'all',
    style: 'calm, gentle, low-arousal soothing cadence',
    category: 'caring',
    categoryLabel: 'Native Speech',
    gender: 'female',
    pitch: 1.0,
    rate: 0.92,
    emoji: '',
    tagline: '',
    description: 'On-device natural speech voice.',
    previewText: 'Take a deep breath. You are safe and doing great.',
  },
  {
    id: 'clear_narrator',
    name: 'Clear Narrator',
    label: 'Clear Narrator',
    language: 'all',
    style: 'crystal-clear pronunciation, articulate cadence',
    category: 'pro',
    categoryLabel: 'Native Speech',
    gender: 'male',
    pitch: 1.0,
    rate: 0.95,
    emoji: '',
    tagline: '',
    description: 'On-device natural speech voice.',
    previewText: 'Water. Please give me a cup of water.',
  },
];

/**
 * Legacy voice ID map to ensure complete backwards compatibility.
 * Any saved persona IDs (including former Piper voice names) seamlessly map to system profiles.
 */
export const LEGACY_PERSONA_ALIASES: Record<string, string> = {
  amy: 'system',
  ryan: 'system',
  danny: 'system',
  bryce: 'calm_soothing',
  lessac: 'clear_narrator',
  cori: 'child_friendly',
  kristin: 'youth_cadence',
  joe: 'system',
  alan: 'clear_narrator',
  john: 'system',
  kusal: 'system',
  huayan: 'system',
  claude: 'system',
  davefx: 'system',
  sharvard: 'system',
  siwis: 'system',
  tom: 'system',
  thorsten: 'system',
  serena: 'system',
  ugo: 'system',
  paola: 'system',
  faber: 'system',
  dii: 'system',
  tugao: 'system',
  irina: 'system',
  denis: 'system',
  giong_nu: 'system',
  joy: 'system',
  puck: 'system',
  leda: 'system',
  fenrir: 'system',
  aoede: 'clear_narrator',
  callirrhoe: 'system',
  autonoe: 'system',
  kore: 'system',
  zephyr: 'system',
  sulafat: 'system',
  vindemiatrix: 'system',
  erinome: 'clear_narrator',
  despina: 'system',
  algieba: 'clear_narrator',
  achird: 'system',
  umbriel: 'clear_narrator',
  zubenelgenubi: 'system',
  iapetus: 'clear_narrator',
  sadaltager: 'clear_narrator',
  sadachbia: 'system',
  achernar: 'system',
  xiaobei: 'system',
};

export function getVoicePersonaById(id?: string | null): VoicePersona {
  const defaultSystem = VOICE_PERSONAS[0];
  if (!id) return defaultSystem;
  const clean = id.trim().toLowerCase();
  if (clean === 'system' || clean === 'default' || clean === 'free') {
    return defaultSystem;
  }

  // Check legacy alias map
  const mappedId = LEGACY_PERSONA_ALIASES[clean] || clean;

  const found = VOICE_PERSONAS.find(
    (p) =>
      p.id.toLowerCase() === mappedId ||
      p.name.toLowerCase() === mappedId
  );
  return found || defaultSystem;
}

export function getClosestVoicePersona(
  targetPersonaId?: string | null,
  _lang: string = 'en',
  _isAvailableFilter?: (persona: VoicePersona) => boolean
): VoicePersona {
  return getVoicePersonaById(targetPersonaId);
}

export function getDefaultVoicePersonaForLanguage(_lang: string = 'en'): string {
  return 'system';
}

export function getVoicePersonasForLanguage(_lang: string = 'en'): VoicePersona[] {
  return VOICE_PERSONAS;
}
