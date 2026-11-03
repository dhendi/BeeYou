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
    name: 'Native System Voice (Default)',
    label: 'Native System Voice (Default)',
    language: 'all',
    style: 'standard natural on-device speech',
    category: 'system',
    categoryLabel: 'Native Speech',
    gender: 'system',
    pitch: 1.0,
    rate: 1.0,
    emoji: '',
    tagline: 'Recommended • High Clarity Natural Speech',
    description: "Uses your device's built-in high-quality speech engine. Fluid, natural speech with zero delay and zero network data.",
    previewText: 'Hello. I am ready to communicate with BeeYou.',
  },
  {
    id: 'child_friendly',
    name: 'Friendly Child',
    label: 'Friendly Child (Warm & Gentle)',
    language: 'all',
    style: 'warm gentle child-friendly cadence, lighter pitch',
    category: 'kids',
    categoryLabel: 'Kids',
    gender: 'child',
    pitch: 1.08,
    rate: 0.94,
    emoji: '',
    tagline: 'Child Calibrated • Gentle Flow',
    description: 'Natural, gentle, patient cadence ideal for young AAC communicators without unnatural distortion.',
    previewText: 'Hi there! I am ready to play and talk.',
  },
  {
    id: 'youth_cadence',
    name: 'Youth & Teen',
    label: 'Youth & Teen (Lively & Expressive)',
    language: 'all',
    style: 'expressive, modern lively cadence',
    category: 'teens',
    categoryLabel: 'Teens',
    gender: 'female',
    pitch: 1.04,
    rate: 1.02,
    emoji: '',
    tagline: 'Expressive • Everyday Flow',
    description: 'Energetic, natural speech cadence calibrated for older children and teenagers.',
    previewText: 'Awesome! Let us see what is on the schedule.',
  },
  {
    id: 'calm_soothing',
    name: 'Calm & Soothing',
    label: 'Calm & Soothing (Sensory Regulation)',
    language: 'all',
    style: 'calm, gentle, low-arousal soothing cadence',
    category: 'caring',
    categoryLabel: 'Caring & Soothing',
    gender: 'female',
    pitch: 0.96,
    rate: 0.88,
    emoji: '',
    tagline: 'Sensory Friendly • Relaxed',
    description: 'Slower pacing and relaxing cadence designed to minimize sensory overload and auditory fatigue.',
    previewText: 'Take a deep breath. You are safe and doing great.',
  },
  {
    id: 'clear_narrator',
    name: 'Clear Narrator',
    label: 'Clear Narrator (Articulate & Crisp)',
    language: 'all',
    style: 'crystal-clear pronunciation, articulate cadence',
    category: 'pro',
    categoryLabel: 'Narrators & Coaches',
    gender: 'system',
    pitch: 1.0,
    rate: 0.92,
    emoji: '',
    tagline: 'Articulate • Maximum Clarity',
    description: 'Crisp phonetic articulation and measured pace for maximum intelligibility in classroom and community settings.',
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
