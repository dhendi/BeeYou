import { getVoicePersonaById, getClosestVoicePersona, VoicePersona } from '../../data/voicePersonasData';

let cachedVoices: SpeechSynthesisVoice[] = [];
let voicesLoaded = false;
const voiceUpdateListeners: Set<(voices: SpeechSynthesisVoice[]) => void> = new Set();

export function subscribeToVoiceUpdates(listener: (voices: SpeechSynthesisVoice[]) => void): () => void {
  voiceUpdateListeners.add(listener);
  if (voicesLoaded && cachedVoices.length > 0) {
    listener(cachedVoices);
  }
  return () => {
    voiceUpdateListeners.delete(listener);
  };
}

export function notifyVoiceUpdates(voices: SpeechSynthesisVoice[]): void {
  voiceUpdateListeners.forEach((listener) => {
    try {
      listener(voices);
    } catch (e) {
      console.error(e);
    }
  });
}

/**
 * Known notoriously robotic/mechanical voices to heavily penalize
 */
const ROBOTIC_VOICE_NAMES = [
  'espeak',
  'espeak-ng',
  'albert',
  'bad news',
  'bahh',
  'bells',
  'boing',
  'cellos',
  'deranged',
  'good news',
  'hysterical',
  'pipe organ',
  'trinoids',
  'whisper',
  'zarvox',
  'fred',
  'junior',
  'ralph',
];

/**
 * Scores a system voice based on fluidity and human naturalness.
 * High score = smooth, fluid, natural prosody.
 * Negative score = mechanical, robotic legacy synth.
 */
export function rateVoiceNaturalness(voice: SpeechSynthesisVoice): number {
  const name = voice.name.toLowerCase();
  const uri = voice.voiceURI.toLowerCase();
  let score = 0;

  // 1. Direct penalty for known robotic synths
  for (const roboticName of ROBOTIC_VOICE_NAMES) {
    if (name.includes(roboticName) || uri.includes(roboticName)) {
      return -500;
    }
  }

  // 2. Microsoft Natural / Online voices (Industry-leading fluidity)
  if (name.includes('natural')) score += 200;
  if (name.includes('online (natural)')) score += 220;
  if (name.includes('neural')) score += 180;

  // 3. Apple Enhanced / Premium / Siri voices
  if (name.includes('enhanced')) score += 160;
  if (name.includes('premium')) score += 150;
  if (name.includes('siri')) score += 140;

  // 4. Google Neural / Standard Natural voices
  if (name.includes('google') && !name.includes('espeak')) {
    score += 100;
    if (name.includes('natural') || name.includes('wavenet') || name.includes('neural2')) {
      score += 120;
    }
  }

  // 5. Specific high-fluidity human voice personas
  if (
    name.includes('jenny') ||
    name.includes('aria') ||
    name.includes('guy') ||
    name.includes('sonia') ||
    name.includes('ryan') ||
    name.includes('ana') ||
    name.includes('christopher')
  ) {
    score += 80;
  }

  if (
    name.includes('samantha') ||
    name.includes('ava') ||
    name.includes('zoe') ||
    name.includes('evan') ||
    name.includes('oliver') ||
    name.includes('allison') ||
    name.includes('tom') ||
    name.includes('serena') ||
    name.includes('daniel') ||
    name.includes('karen')
  ) {
    score += 60;
  }

  // General OS clean voices
  if (name.includes('victoria') || name.includes('moira') || name.includes('fiona') || name.includes('tessa')) {
    score += 40;
  }

  // Penalize desktop/compact legacy tags
  if (name.includes('desktop')) score -= 50;
  if (name.includes('compact')) score -= 30;

  // Boost if on-device localService for 100% offline zero-latency guarantee
  if (voice.localService) {
    score += 15;
  }

  return score;
}

export function querySystemVoices(): SpeechSynthesisVoice[] {
  if (typeof window === 'undefined' || !('speechSynthesis' in window)) return [];
  const voices = window.speechSynthesis.getVoices();
  if (voices && voices.length > 0) {
    cachedVoices = voices;
    voicesLoaded = true;
    notifyVoiceUpdates(voices);
  }
  return cachedVoices;
}

export function initSpeechSynthesis(): SpeechSynthesisVoice[] {
  if (typeof window === 'undefined' || !('speechSynthesis' in window)) return [];

  cachedVoices = window.speechSynthesis.getVoices();
  if (cachedVoices.length > 0) {
    voicesLoaded = true;
  }

  window.speechSynthesis.onvoiceschanged = () => {
    const voices = window.speechSynthesis.getVoices();
    if (voices && voices.length > 0) {
      cachedVoices = voices;
      voicesLoaded = true;
      notifyVoiceUpdates(voices);
    }
  };

  setTimeout(() => {
    if (cachedVoices.length === 0) {
      querySystemVoices();
    }
  }, 200);

  return cachedVoices;
}

if (typeof window !== 'undefined') {
  initSpeechSynthesis();
}

/**
 * Get all available system voices
 */
export function getAvailableVoices(): SpeechSynthesisVoice[] {
  if (typeof window === 'undefined' || !('speechSynthesis' in window)) return [];
  if (!voicesLoaded || cachedVoices.length === 0) {
    cachedVoices = window.speechSynthesis.getVoices();
  }
  return cachedVoices;
}

/**
 * System voice preference mappings per persona to guarantee audibly distinct,
 * authentic voice characteristics on iOS, Android, and Desktop on-device speech.
 */
export const PERSONA_SYSTEM_VOICE_PREFERENCES: Record<string, { preferred: string[]; avoid?: string[] }> = {
  // Piper Neural Personas
  amy: { preferred: ['samantha', 'ava', 'zoe', 'jenny', 'allison', 'zira', 'female'], avoid: ['daniel', 'david', 'male'] },
  danny: { preferred: ['junior', 'oliver', 'kid', 'child', 'daniel', 'evan', 'david', 'male'], avoid: ['female', 'samantha', 'karen', 'zira'] },
  bryce: { preferred: ['oliver', 'evan', 'ryan', 'daniel', 'guy', 'david'], avoid: ['female', 'samantha', 'karen', 'zira'] },
  ryan: { preferred: ['ryan', 'guy', 'daniel', 'david', 'alex', 'male'], avoid: ['female', 'samantha', 'karen', 'zira'] },
  kristin: { preferred: ['karen', 'ava', 'samantha', 'jenny', 'aria', 'zira', 'female'], avoid: ['daniel', 'david', 'male'] },
  cori: { preferred: ['libby', 'sonia', 'serena', 'amy', 'female', 'en-gb'], avoid: ['daniel', 'david', 'male'] },
  lessac: { preferred: ['serena', 'victoria', 'moira', 'allison', 'aria', 'zira'], avoid: ['daniel', 'david', 'male'] },
  joe: { preferred: ['david', 'daniel', 'alex', 'mark', 'bruce'], avoid: ['female', 'samantha'] },
  alan: { preferred: ['george', 'ryan', 'oliver', 'male', 'en-gb'], avoid: ['female', 'samantha'] },
  john: { preferred: ['daniel', 'guy', 'david', 'male', 'en-us'], avoid: ['female', 'samantha'] },
  kusal: { preferred: ['alex', 'ryan', 'david', 'male', 'en-us'], avoid: ['female', 'samantha'] },
  claude: { preferred: ['jorge', 'diego', 'carlos', 'miguel', 'enrique', 'pablo', 'raul', 'george', 'bruce', 'daniel', 'alex', 'david', 'google', 'male'], avoid: ['female', 'samantha', 'monica', 'paulina'] },
  davefx: { preferred: ['bruce', 'david', 'daniel', 'alex', 'guy'], avoid: ['female', 'samantha'] },
  sharvard: { preferred: ['monica', 'paulina', 'helena', 'laura', 'sabina', 'dalia', 'female', 'spanish', 'es-es', 'es-mx'], avoid: ['jorge', 'diego', 'carlos', 'pablo', 'raul', 'male'] },
  siwis: { preferred: ['hortense', 'julie', 'celine', 'amelie', 'female', 'french'], avoid: ['thomas', 'paul', 'nicolas', 'male'] },
  tom: { preferred: ['thomas', 'paul', 'nicolas', 'claude', 'male', 'french'], avoid: ['hortense', 'julie', 'celine', 'amelie', 'female'] },
  upmc: { preferred: ['moira', 'victoria', 'allison', 'karen', 'serena'], avoid: ['daniel', 'david', 'male'] },
  ja_haruto: { preferred: ['otoya', 'ichiro', 'hattori', 'keita', 'daichi', 'naoki', 'takumi', 'google', 'male', 'ja-jp', 'japan'], avoid: ['kyoko', 'haruka', 'ayumi', 'sayaka', 'nanami', 'mayu', 'tomoka', 'female'] },
  ja_sakura: { preferred: ['kyoko', 'haruka', 'ayumi', 'nanami', 'sayaka', 'mayu', 'tomoka', 'google', 'female', 'ja-jp', 'japan'], avoid: ['otoya', 'ichiro', 'hattori', 'keita', 'daichi', 'naoki', 'takumi', 'male'] },
  ko_minjun: { preferred: ['minjun', 'injoon', 'gookmin', 'bongjin', 'google', 'male', 'ko-kr'], avoid: ['yuna', 'female'] },
  ko_seoyeon: { preferred: ['yuna', 'sora', 'sunhi', 'heami', 'eunsu', 'google', 'female', 'ko-kr'], avoid: ['male'] },
  thorsten: { preferred: ['thorsten', 'stefan', 'yannick', 'hans', 'markus', 'martin', 'google', 'male'], avoid: ['female', 'anna', 'katja', 'marlene', 'hedda'] },
  serena: { preferred: ['serena', 'alice', 'federica', 'elsa', 'cosimo', 'google', 'female', 'it-it', 'italian'], avoid: ['luca', 'male'] },
  ugo: { preferred: ['luca', 'cosimo', 'google', 'male', 'it-it', 'italian'], avoid: ['alice', 'federica', 'elsa', 'female'] },
  paola: { preferred: ['alice', 'federica', 'elsa', 'serena', 'google', 'female', 'it-it', 'italian'], avoid: ['luca', 'cosimo', 'male'] },
  riccardo: { preferred: ['luca', 'cosimo', 'google', 'male', 'it-it', 'italian'], avoid: ['alice', 'federica', 'elsa', 'female'] },
  faber: { preferred: ['felipe', 'daniel', 'lucas', 'google', 'male', 'pt-br', 'portuguese'], avoid: ['luciana', 'maria', 'female'] },
  dii: { preferred: ['luciana', 'maria', 'raquel', 'yara', 'google', 'female', 'pt-br', 'portuguese'], avoid: ['felipe', 'daniel', 'male'] },
  tugao: { preferred: ['joana', 'helia', 'duarte', 'google', 'pt-pt', 'portugal', 'portuguese'], avoid: ['pt-br'] },
  edresson: { preferred: ['felipe', 'daniel', 'lucas', 'google', 'male', 'pt-br', 'portuguese'], avoid: ['female'] },
  joy: { preferred: ['chara', 'athina', 'stephania', 'eleni', 'melina', 'google', 'female', 'el-gr', 'greek'], avoid: ['male', 'stefanos', 'nikos', 'nestoras'] },
  rapunzelina: { preferred: ['athina', 'stephania', 'eleni', 'melina', 'google', 'female', 'el-gr', 'greek'], avoid: ['male', 'stefanos', 'nikos', 'nestoras'] },
  rapunzelina_calm: { preferred: ['rapunzelina', 'athina', 'stephania', 'eleni', 'melina', 'google', 'female', 'el-gr', 'greek'], avoid: ['male', 'stefanos', 'nikos', 'nestoras'] },
  irina: { preferred: ['irina', 'milena', 'svetlana', 'katya', 'tatyana', 'elena', 'olga', 'google', 'female', 'ru-ru', 'russian'], avoid: ['yuri', 'dmitry', 'aleksandr', 'male'] },
  denis: { preferred: ['yuri', 'dmitry', 'aleksandr', 'google', 'male', 'ru-ru', 'russian'], avoid: ['milena', 'svetlana', 'katya', 'female'] },
  dmitri: { preferred: ['dmitry', 'yuri', 'aleksandr', 'google', 'male', 'ru-ru', 'russian'], avoid: ['female'] },
  ruslan: { preferred: ['yuri', 'dmitry', 'aleksandr', 'google', 'male', 'ru-ru', 'russian'], avoid: ['female'] },
  huayan: { preferred: ['xiaoxiao', 'xiaoyi', 'huihui', 'yaoyao', 'google', 'female', 'chinese', 'mandarin', 'zh-cn'], avoid: ['male', 'yunxi', 'yunyang', 'kangkang'] },
  mai: { preferred: ['mai', 'linh', 'an', 'hoaimy', 'google', 'female', 'vietnamese', 'vi-vn'], avoid: ['nam', 'male'] },
  minh: { preferred: ['nam', 'minh', 'google', 'male', 'vietnamese', 'vi-vn'], avoid: ['female', 'mai', 'linh', 'an'] },
  vais: { preferred: ['mai', 'linh', 'an', 'hoaimy', 'google', 'female', 'vietnamese', 'vi-vn'], avoid: ['male'] },

  // Legacy persona mappings for backward compatibility
  fenrir: { preferred: ['daniel', 'david', 'guy', 'ryan', 'oliver', 'george', 'mark', 'alex'], avoid: ['samantha', 'karen', 'moira', 'zira', 'female'] },
  zephyr: { preferred: ['daniel', 'oliver', 'ryan', 'david', 'guy', 'alex'], avoid: ['samantha', 'karen', 'moira', 'zira', 'female'] },
  achird: { preferred: ['daniel', 'george', 'david', 'mark', 'alex'], avoid: ['samantha', 'karen', 'moira', 'zira', 'female'] },
  iapetus: { preferred: ['daniel', 'david', 'bruce', 'alex'], avoid: ['samantha', 'karen', 'moira', 'female'] },
  algenib: { preferred: ['daniel', 'guy', 'david', 'alex'], avoid: ['samantha', 'karen', 'moira', 'female'] },
  rasalas: { preferred: ['daniel', 'ryan', 'david', 'alex'], avoid: ['samantha', 'karen', 'moira', 'female'] },
  achernar: { preferred: ['daniel', 'oliver', 'ryan', 'alex'], avoid: ['samantha', 'karen', 'moira', 'female'] },
  leda: { preferred: ['karen', 'ava', 'zoe', 'jenny', 'allison'], avoid: ['daniel', 'david', 'male'] },
  puck: { preferred: ['samantha', 'ava', 'zoe', 'jenny'], avoid: ['daniel', 'david', 'male'] },
  aoede: { preferred: ['moira', 'victoria', 'serena', 'fiona'], avoid: ['daniel', 'david', 'samantha', 'male'] },
  callirrhoe: { preferred: ['moira', 'serena', 'victoria'], avoid: ['daniel', 'david', 'samantha', 'male'] },
  autonoe: { preferred: ['tessa', 'fiona', 'hazel'], avoid: ['daniel', 'david', 'samantha', 'male'] },
  sulafat: { preferred: ['tessa', 'karen', 'fiona'], avoid: ['daniel', 'david', 'samantha', 'male'] },
  kore: { preferred: ['samantha', 'allison', 'susan', 'aria'], avoid: ['daniel', 'david', 'male'] },
  vindemiatrix: { preferred: ['samantha', 'susan', 'allison'], avoid: ['daniel', 'david', 'male'] },
  polaris: { preferred: ['samantha', 'allison', 'aria'], avoid: ['daniel', 'david', 'male'] },
  erinome: { preferred: ['karen', 'zira', 'jenny', 'aria'], avoid: ['daniel', 'david', 'male'] },
  despina: { preferred: ['karen', 'zira', 'jenny', 'aria'], avoid: ['daniel', 'david', 'male'] },
  sadachbia: { preferred: ['karen', 'ava', 'zoe'], avoid: ['daniel', 'david', 'male'] },
  alchiba: { preferred: ['karen', 'ava', 'zoe'], avoid: ['daniel', 'david', 'male'] },
};

/**
 * Finds and returns the single highest-quality, most fluid system voice
 * available on the user's device for a given language.
 */
export function getBestSystemVoice(langPrefix = 'en', persona?: string): SpeechSynthesisVoice | null {
  const voices = getAvailableVoices();
  if (!voices || voices.length === 0) return null;

  const rawPrefix = (langPrefix || 'en').toLowerCase().replace('_', '-');
  const isCanadianFrench = rawPrefix === 'fr-ca' || rawPrefix === 'fr_ca';
  const targetPrefix = isCanadianFrench ? 'fr' : rawPrefix.split('-')[0];

  const matchingVoices = voices.filter((v) => {
    const l = v.lang.toLowerCase().replace('_', '-');
    if (isCanadianFrench) {
      return l.startsWith('fr');
    }
    return l.startsWith(targetPrefix) || targetPrefix.startsWith(l.split('-')[0]);
  });

  // Never fall back to English voices if a non-English language was requested
  const candidates = matchingVoices.length > 0 ? matchingVoices : (targetPrefix === 'en' ? voices : []);
  if (candidates.length === 0) return null;

  const personaObj = getVoicePersonaById(persona);
  const personaId = (personaObj.id || '').toLowerCase();
  if (personaId === 'system') {
    const defaultVoice = candidates.find((v) => (v as any).default === true);
    if (defaultVoice) return defaultVoice;
    const localVoice = candidates.find((v) => (v as any).localService === true);
    if (localVoice) return localVoice;
    return candidates[0] || null;
  }
  const pref = PERSONA_SYSTEM_VOICE_PREFERENCES[personaId];

  const isPreferFemale = personaObj.gender === 'female';
  const isPreferMale = personaObj.gender === 'male';
  const isChild = personaObj.gender === 'child';

  const femaleKeywords = ['female', 'zira', 'jenny', 'aria', 'samantha', 'ava', 'zoe', 'allison', 'karen', 'serena', 'victoria', 'moira', 'fiona', 'tessa', 'ana', 'hazel', 'susan', 'cathy', 'agnes', 'anna', 'katja', 'marlene', 'hedda', 'athina', 'stephania', 'eleni', 'melina', 'rapunzelina', 'chara', 'joy', 'monica', 'paulina', 'lucia', 'paloma', 'irina', 'milena', 'tatyana', 'olga', 'svetlana', 'an', 'linh', 'mai', 'hoaimy', 'xiaoxiao', 'xiaoyi', 'huihui', 'yaoyao', 'tingting', 'hanhan', 'kyoko', 'haruka', 'ayumi', 'nanami', 'sayaka', 'mayu', 'tomoka', 'yuna', 'sora', 'sunhi', 'heami', 'eunsu'];
  const maleKeywords = ['male', 'david', 'puck', 'guy', 'ryan', 'daniel', 'oliver', 'evan', 'tom', 'alex', 'george', 'mark', 'christopher', 'fred', 'bruce', 'ralph', 'stefan', 'yannick', 'hans', 'markus', 'thorsten', 'martin', 'nikos', 'nestoras', 'stefanos', 'jorge', 'diego', 'carlos', 'miguel', 'enrique', 'pablo', 'raul', 'yuri', 'aleksandr', 'dmitry', 'mikhail', 'nam', 'yunxi', 'yunyang', 'kangkang', 'zhiwei', 'otoya', 'ichiro', 'hattori', 'keita', 'daichi', 'naoki', 'takumi', 'minjun', 'injoon', 'gookmin', 'bongjin'];
  const childKeywords = ['child', 'junior', 'kid', 'youth', 'puck', 'ava', 'zoe'];

  const scoreVoice = (v: SpeechSynthesisVoice): number => {
    let score = rateVoiceNaturalness(v);
    const n = v.name.toLowerCase();

    if (isCanadianFrench) {
      if (v.lang.toLowerCase().includes('ca') || n.includes('canada') || n.includes('canad')) score += 600;
    }

    // Persona-specific preference boost
    if (pref) {
      if (pref.preferred.some((k) => n.includes(k))) score += 800;
      if (pref.avoid && pref.avoid.some((k) => n.includes(k))) score -= 600;
    }

    if (isPreferMale) {
      if (maleKeywords.some((k) => n.includes(k))) score += 500;
      if (femaleKeywords.some((k) => n.includes(k))) score -= 500;
    } else if (isPreferFemale) {
      if (femaleKeywords.some((k) => n.includes(k))) score += 500;
      if (maleKeywords.some((k) => n.includes(k))) score -= 500;
    } else if (isChild) {
      if (childKeywords.some((k) => n.includes(k))) score += 600;
      if (pref && pref.avoid?.includes('female')) {
        if (maleKeywords.some((k) => n.includes(k))) score += 300;
        if (femaleKeywords.some((k) => n.includes(k))) score -= 500;
      } else {
        if (femaleKeywords.some((k) => n.includes(k))) score += 200;
      }
    }
    return score;
  };

  const sorted = [...candidates].sort((a, b) => scoreVoice(b) - scoreVoice(a));
  return sorted[0] || null;
}

/**
 * Returns available voices ordered by naturalness and fluidity.
 */
export function getOfflineCapableVoices(langPrefix = 'en'): SpeechSynthesisVoice[] {
  const all = getAvailableVoices();
  const filtered = all.filter((v) => {
    return !langPrefix || v.lang.toLowerCase().startsWith(langPrefix.toLowerCase());
  });

  return filtered.sort((a, b) => rateVoiceNaturalness(b) - rateVoiceNaturalness(a));
}

export const PERSONA_ACOUSTIC_PROFILES: Record<string, { pitch: number; rate: number }> = {
  system: { pitch: 1.0, rate: 1.0 },

  // Piper On-Device Neural Personas - Distinct Characteristic Acoustic Profiles
  amy: { pitch: 1.04, rate: 0.96 },      // Warm child voice, unhurried natural cadence
  ryan: { pitch: 1.00, rate: 0.98 },     // Clear & relatable teenage boy
  lessac: { pitch: 0.96, rate: 0.95 },   // Articulate, measured narrator
  // Fallbacks for legacy/pruned personas
  danny: { pitch: 1.04, rate: 0.96 },
  bryce: { pitch: 1.04, rate: 0.96 },
  kristin: { pitch: 1.00, rate: 0.98 },
  cori: { pitch: 1.00, rate: 0.98 },
  joe: { pitch: 0.96, rate: 0.95 },
  alan: { pitch: 0.96, rate: 0.95 },
  john: { pitch: 1.00, rate: 0.98 },
  kusal: { pitch: 1.00, rate: 0.98 },
  claude: { pitch: 0.92, rate: 0.98 },   // Warm, friendly conversational male
  davefx: { pitch: 0.85, rate: 0.94 },   // Relaxed, deep baritone male
  sharvard: { pitch: 1.00, rate: 0.98 }, // Clear, articulate Spanish female voice
  upmc: { pitch: 1.12, rate: 0.94 },     // Gentle, soothing caregiver
  siwis: { pitch: 1.00, rate: 1.00 },    // Gentle articulate pedagogical French female voice
  tom: { pitch: 1.00, rate: 1.05 },      // Youthful French male voice
  gilles: { pitch: 1.00, rate: 1.05 },
  thorsten: { pitch: 1.00, rate: 1.00 }, // Studio clarity German male voice
  thorsten_high: { pitch: 1.00, rate: 1.00 },
  huayan: { pitch: 1.15, rate: 1.00 },   // Cheerful, articulate Chinese child
  mai: { pitch: 1.00, rate: 0.98 },      // Natural, caring Vietnamese female voice
  minh: { pitch: 1.00, rate: 0.98 },     // Clear, confident Vietnamese youth male voice
  vais: { pitch: 1.04, rate: 0.98 },     // Natural, caring Vietnamese female voice
  ja_haruto: { pitch: 1.05, rate: 1.00 }, // Clear, friendly Japanese youth male
  ja_sakura: { pitch: 1.12, rate: 0.98 }, // Gentle, natural Japanese youth female
  ko_minjun: { pitch: 1.04, rate: 1.00 }, // Natural, bright Korean youth male
  ko_seoyeon: { pitch: 1.12, rate: 0.98 }, // Caring, sweet Korean youth female
  joy: { pitch: 1.00, rate: 1.00 },              // Natural, expressive Greek female voice
  rapunzelina: { pitch: 1.02, rate: 0.98 },      // Natural, melodic Greek female voice
  rapunzelina_calm: { pitch: 0.96, rate: 0.88 }, // Soothing, calm Greek female voice with gentle pacing

  // Legacy Persona mappings for backward compatibility
  puck: { pitch: 1.00, rate: 1.04 },
  leda: { pitch: 1.00, rate: 1.00 },
  sadachbia: { pitch: 1.00, rate: 1.00 },
  achernar: { pitch: 1.00, rate: 1.00 },
  alchiba: { pitch: 1.00, rate: 1.00 },
  zephyr: { pitch: 1.00, rate: 1.00 },
  fenrir: { pitch: 1.00, rate: 1.00 },
  aoede: { pitch: 1.00, rate: 1.00 },
  callirrhoe: { pitch: 1.00, rate: 1.00 },
  autonoe: { pitch: 1.00, rate: 1.00 },
  sulafat: { pitch: 1.00, rate: 1.00 },
  kore: { pitch: 1.00, rate: 1.00 },
  vindemiatrix: { pitch: 1.00, rate: 1.00 },
  polaris: { pitch: 1.00, rate: 1.00 },
  erinome: { pitch: 1.00, rate: 1.00 },
  despina: { pitch: 1.00, rate: 1.00 },
  algieba: { pitch: 1.00, rate: 1.00 },
  charon: { pitch: 1.00, rate: 1.00 },
  kalyke: { pitch: 1.00, rate: 1.00 },
  vega: { pitch: 1.00, rate: 1.00 },
  schedar: { pitch: 1.00, rate: 1.00 },
  achird: { pitch: 1.00, rate: 1.00 },
  umbriel: { pitch: 1.00, rate: 1.00 },
  zubenelgenubi: { pitch: 1.00, rate: 1.00 },
  rasalas: { pitch: 1.00, rate: 1.00 },
  capella: { pitch: 1.00, rate: 1.00 },
  iapetus: { pitch: 1.00, rate: 1.00 },
  sadaltager: { pitch: 1.00, rate: 1.00 },
  tarazed: { pitch: 1.00, rate: 1.00 },
};

/**
 * Resolves the requested system voice URI, or automatically replaces it with the closest
 * matching installed system voice (by gender, accent/locale, and naturalness) if the
 * requested voice is unavailable on this device.
 */
export function findClosestSystemVoice(
  requestedVoiceURI?: string,
  langPrefix = 'en',
  persona?: string
): SpeechSynthesisVoice | null {
  const voices = getAvailableVoices();
  if (!voices || voices.length === 0) return null;

  const isOffline = typeof navigator !== 'undefined' && navigator.onLine === false;
  const rawPrefix = (langPrefix || 'en').toLowerCase().replace('_', '-');
  const isCanadianFrench = rawPrefix === 'fr-ca' || rawPrefix === 'fr_ca';
  const targetPrefix = isCanadianFrench ? 'fr' : rawPrefix.split('-')[0];

  if (requestedVoiceURI && requestedVoiceURI.trim()) {
    const query = requestedVoiceURI.trim().toLowerCase();
    const exactMatch = voices.find(
      (v) =>
        v.voiceURI.toLowerCase() === query ||
        v.name.toLowerCase() === query ||
        v.voiceURI.toLowerCase().includes(query) ||
        v.name.toLowerCase().includes(query)
    );

    if (exactMatch) {
      const vLang = exactMatch.lang.toLowerCase().replace('_', '-');
      const langCompatible =
        (targetPrefix === 'en' && vLang.startsWith('en')) ||
        vLang.startsWith(targetPrefix) ||
        targetPrefix.startsWith(vLang.split('-')[0]) ||
        (isCanadianFrench && vLang.startsWith('fr'));

      // Use exact match if compatible and available (or if localService when offline)
      if (langCompatible && (!isOffline || exactMatch.localService)) {
        return exactMatch;
      }
    }

    // Requested voice URI is unavailable on this device (or requires network while offline).
    // Infer gender and regional accent traits from the requested voice URI to pick the closest match!
    const femaleHints = ['female', 'zira', 'jenny', 'aria', 'samantha', 'ava', 'zoe', 'allison', 'karen', 'serena', 'victoria', 'moira', 'fiona', 'tessa', 'ana', 'hazel', 'susan', 'kyoko', 'haruka', 'yuna', 'paola', 'alice', 'federica', 'elsa', 'dii', 'raquel', 'luciana', 'maria', 'joana', 'helia', 'yara', 'irina', 'anna', 'katja', 'katya', 'elena', 'marlene', 'hedda', 'athina', 'stephania', 'eleni', 'melina', 'rapunzelina', 'chara', 'joy', 'monica', 'paulina', 'lucia', 'paloma', 'milena', 'tatyana', 'olga', 'svetlana', 'an', 'linh', 'mai', 'hoaimy', 'xiaoxiao', 'xiaoyi', 'huihui', 'yaoyao', 'tingting', 'hanhan', 'ayumi', 'nanami', 'sayaka', 'mayu', 'tomoka', 'sora', 'sunhi', 'heami', 'eunsu'];
    const maleHints = ['male', 'david', 'guy', 'ryan', 'daniel', 'oliver', 'evan', 'tom', 'alex', 'george', 'mark', 'christopher', 'bruce', 'otoya', 'ichiro', 'claude', 'thorsten', 'stefan', 'yannick', 'hans', 'markus', 'martin', 'ugo', 'luca', 'cosimo', 'riccardo', 'faber', 'felipe', 'tugao', 'edresson', 'duarte', 'denis', 'ruslan', 'nikos', 'nestoras', 'stefanos', 'jorge', 'diego', 'carlos', 'miguel', 'enrique', 'pablo', 'raul', 'yuri', 'aleksandr', 'dmitry', 'dmitri', 'mikhail', 'nam', 'minh', 'yunxi', 'yunyang', 'kangkang', 'zhiwei', 'hattori', 'keita', 'daichi', 'naoki', 'takumi', 'minjun', 'injoon', 'gookmin', 'bongjin'];
    const childHints = ['child', 'junior', 'kid', 'youth', 'ana'];

    const wantsFemale = femaleHints.some((k) => query.includes(k));
    const wantsMale = maleHints.some((k) => query.includes(k));
    const wantsChild = childHints.some((k) => query.includes(k));
    const wantsBritish = query.includes('en-gb') || query.includes('en_gb') || query.includes('uk') || query.includes('british') || query.includes('united kingdom');
    const wantsAustralian = query.includes('en-au') || query.includes('en_au') || query.includes('australia');

    const matchingVoices = voices.filter((v) => {
      const l = v.lang.toLowerCase().replace('_', '-');
      if (isCanadianFrench) return l.startsWith('fr');
      return l.startsWith(targetPrefix) || targetPrefix.startsWith(l.split('-')[0]);
    });
    const candidates = matchingVoices.length > 0 ? matchingVoices : (targetPrefix === 'en' ? voices : []);
    if (candidates.length > 0) {
      const scoreFallback = (v: SpeechSynthesisVoice): number => {
        let s = rateVoiceNaturalness(v);
        const n = `${v.name} ${v.voiceURI}`.toLowerCase();
        const l = v.lang.toLowerCase();
        if (isOffline && v.localService) s += 250;
        if (isCanadianFrench && (l.includes('ca') || n.includes('canada') || n.includes('canad'))) s += 600;
        if (wantsChild && childHints.some((k) => n.includes(k))) s += 500;
        if (wantsFemale) {
          if (femaleHints.some((k) => n.includes(k))) s += 450;
          if (maleHints.some((k) => n.includes(k))) s -= 450;
        } else if (wantsMale) {
          if (maleHints.some((k) => n.includes(k))) s += 450;
          if (femaleHints.some((k) => n.includes(k))) s -= 450;
        }
        if (wantsBritish && (l.includes('gb') || n.includes('uk') || n.includes('british'))) s += 200;
        if (wantsAustralian && (l.includes('au') || n.includes('australia'))) s += 200;
        return s;
      };
      const sorted = [...candidates].sort((a, b) => scoreFallback(b) - scoreFallback(a));
      if (sorted[0]) return sorted[0];
    }
  }

  return getBestSystemVoice(langPrefix, persona);
}

/**
 * If the user's selected neural voice persona is not yet downloaded or unavailable for the
 * active language, finds the closest neural voice persona that IS already ready on the device.
 */
export function findClosestReadyNeuralPersona(
  targetPersonaId: string,
  langPrefix = 'en',
  isReadyFn: (personaId: string, lang: string) => boolean
): VoicePersona | null {
  const closest = getClosestVoicePersona(targetPersonaId, langPrefix, (candidate) => {
    return Boolean(candidate.piperVoice && isReadyFn(candidate.id, langPrefix));
  });
  if (closest && closest.id !== 'system' && closest.piperVoice && isReadyFn(closest.id, langPrefix)) {
    return closest;
  }
  return null;
}
