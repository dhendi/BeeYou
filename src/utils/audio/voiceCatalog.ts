import { getVoicePersonaById, getClosestVoicePersona, VoicePersona } from '../../data/voicePersonasData';
import { isNativePlatform, loadNativeVoices } from './nativeSpeech';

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
 * Known notoriously robotic/mechanical voices to strictly reject and remove
 */
export const ROBOTIC_VOICE_NAMES = [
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
  'jester',
  'organ',
  'wobble',
  'klatt',
];

/**
 * Keywords identifying premium natural/neural voices.
 */
export const HIGH_QUALITY_VOICE_KEYWORDS = [
  'natural',
  'neural',
  'online (natural)',
  'enhanced',
  'premium',
  'siri',
  'wavenet',
  'neural2',
  'jenny',
  'aria',
  'guy',
  'ana',
  'sonia',
  'ryan',
  'libby',
  'natasha',
  'william',
  'christopher',
  'eric',
  'michelle',
  'samantha',
  'ava',
  'zoe',
  'evan',
  'oliver',
  'allison',
  'tom',
  'serena',
  'daniel',
  'karen',
  'kate',
  'lee',
  'victoria',
  'moira',
  'fiona',
  'tessa',
  'kyoko',
  'haruka',
  'yuna',
  'minjun',
  'xiaoxiao',
  'hortense',
  'julie',
  'monica',
  'paulina',
  'helena',
  'laura',
  'alice',
  'federica',
  'luciana',
  'joana',
  'irina',
  'thorsten',
  'stefan',
];

/**
 * Determines whether an on-device voice qualifies as high quality and non-robotic.
 */
export function isHighQualityVoice(voice: SpeechSynthesisVoice): boolean {
  if (!voice || !voice.name) return false;
  const name = voice.name.toLowerCase();
  const uri = (voice.voiceURI || '').toLowerCase();

  // 1. Strict elimination: Any robotic identifier is completely disqualified
  for (const robotic of ROBOTIC_VOICE_NAMES) {
    if (name.includes(robotic) || uri.includes(robotic)) {
      return false;
    }
  }

  // 2. High-quality requirement: Has a positive naturalness score of at least 25
  return rateVoiceNaturalness(voice) >= 25;
}

/**
 * Scores a system voice based on fluidity and human naturalness.
 * High score = smooth, fluid, natural prosody.
 * Negative score = mechanical, robotic legacy synth.
 */
export function rateVoiceNaturalness(voice: SpeechSynthesisVoice): number {
  const name = voice.name.toLowerCase();
  const uri = voice.voiceURI.toLowerCase();
  let score = 0;

  // 1. Direct severe penalty for known robotic synths & legacy desktop voices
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

  // Windows built-in voices (David, Zira, Mark, Linda, Richard)
  if (
    name.includes('david') ||
    name.includes('zira') ||
    name.includes('mark') ||
    name.includes('linda') ||
    name.includes('richard')
  ) {
    score += 70;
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
  if (isNativePlatform()) {
    loadNativeVoices().then((nv) => {
      if (nv && nv.length > 0) {
        cachedVoices = nv as any;
        voicesLoaded = true;
        notifyVoiceUpdates(cachedVoices);
      }
    }).catch(() => {});
  }

  if (typeof window === 'undefined' || !('speechSynthesis' in window)) return cachedVoices;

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
  if (typeof window === 'undefined') return [];
  if ('speechSynthesis' in window) {
    const v = window.speechSynthesis.getVoices();
    if (v && v.length > 0) {
      cachedVoices = v;
      voicesLoaded = true;
    }
  }
  return cachedVoices;
}

/**
 * System voice preference mappings per persona to guarantee audibly distinct,
 * authentic voice characteristics on iOS, Android, and Desktop on-device speech.
 */
export const PERSONA_SYSTEM_VOICE_PREFERENCES: Record<string, { preferred: string[]; avoid?: string[] }> = {
  // 5 Active Native Personas calibrated across Apple (iOS/macOS), Android (Google), and Windows
  system: {
    preferred: ['natural', 'neural', 'siri', 'enhanced', 'premium', 'google', 'jenny', 'aria', 'guy', 'samantha', 'ava', 'david', 'zira'],
    avoid: ['espeak', 'bad news', 'bells', 'boing', 'cellos', 'whisper', 'zarvox']
  },
  child_friendly: {
    // Warm Female / Gentle Child: Ava/Samantha/Allison (Apple), Google Female/tpd/sfg (Android), Zira/Linda/Jenny (Windows)
    preferred: ['tpd', 'sfg', 'ava', 'zoe', 'samantha', 'allison', 'zira', 'linda', 'jenny', 'ana', 'child', 'kid', 'female', 'girl'],
    avoid: ['male', 'david', 'mark', 'richard', 'daniel', 'oliver', 'guy', 'alex', 'espeak', 'bells', 'whisper']
  },
  youth_cadence: {
    // Lively Youth & Teen Male: Daniel/Oliver/Alex (Apple), Google Male/iob/iol (Android), Mark/Richard/David (Windows)
    preferred: ['iob', 'iol', 'mark', 'richard', 'daniel', 'oliver', 'alex', 'ryan', 'guy', 'male', 'boy', 'youth', 'teen'],
    avoid: ['female', 'zira', 'linda', 'samantha', 'ava', 'serena', 'allison', 'karen', 'espeak', 'bells', 'whisper']
  },
  calm_soothing: {
    // Calm & Soothing Female: Serena/Moira/Ava (Apple), Google Female/tpd (Android), Linda/Zira/Aria (Windows)
    preferred: ['linda', 'zira', 'serena', 'ava', 'samantha', 'moira', 'allison', 'karen', 'aria', 'female', 'calm', 'soothing'],
    avoid: ['male', 'david', 'mark', 'richard', 'daniel', 'oliver', 'alex', 'espeak', 'bells', 'whisper']
  },
  clear_narrator: {
    // Articulate Crisp Narrator: Daniel/Alex/Oliver (Apple), Google US Male (Android), David/Mark/Richard (Windows)
    preferred: ['david', 'richard', 'daniel', 'oliver', 'alex', 'guy', 'christopher', 'eric', 'serena', 'victoria', 'male', 'articulate'],
    avoid: ['espeak', 'bad news', 'bells', 'boing', 'whisper', 'zarvox']
  },

  // Legacy Persona Mappings
  amy: { preferred: ['samantha', 'ava', 'zoe', 'jenny', 'allison', 'natural'], avoid: ['daniel', 'david', 'male', 'desktop', 'zira'] },
  danny: { preferred: ['ana', 'child', 'kid', 'oliver', 'natural', 'evan'], avoid: ['female', 'samantha', 'karen', 'desktop', 'david', 'zira'] },
  bryce: { preferred: ['oliver', 'evan', 'ryan', 'natural', 'guy'], avoid: ['female', 'samantha', 'karen', 'desktop', 'david', 'zira'] },
  ryan: { preferred: ['ryan', 'guy', 'daniel', 'natural', 'alex'], avoid: ['female', 'samantha', 'karen', 'desktop', 'david', 'zira'] },
  kristin: { preferred: ['karen', 'ava', 'samantha', 'jenny', 'aria', 'natural'], avoid: ['daniel', 'david', 'male', 'desktop'] },
  cori: { preferred: ['libby', 'sonia', 'serena', 'amy', 'female', 'en-gb', 'natural'], avoid: ['daniel', 'david', 'male', 'desktop'] },
  lessac: { preferred: ['serena', 'victoria', 'moira', 'allison', 'aria', 'natural'], avoid: ['daniel', 'david', 'male', 'desktop'] },
  joe: { preferred: ['guy', 'daniel', 'alex', 'natural'], avoid: ['female', 'samantha', 'desktop'] },
  alan: { preferred: ['george', 'ryan', 'oliver', 'natural', 'en-gb'], avoid: ['female', 'samantha', 'desktop'] },
  john: { preferred: ['daniel', 'guy', 'natural', 'en-us'], avoid: ['female', 'samantha', 'desktop'] },
  kusal: { preferred: ['alex', 'ryan', 'natural', 'en-us'], avoid: ['female', 'samantha', 'desktop'] },
  claude: { preferred: ['jorge', 'diego', 'carlos', 'miguel', 'enrique', 'pablo', 'raul', 'george', 'daniel', 'alex', 'google', 'male', 'natural'], avoid: ['female', 'samantha', 'monica', 'paulina', 'desktop'] },
  davefx: { preferred: ['guy', 'daniel', 'alex', 'natural'], avoid: ['female', 'samantha', 'desktop'] },
  sharvard: { preferred: ['monica', 'paulina', 'helena', 'laura', 'sabina', 'dalia', 'female', 'spanish', 'es-es', 'es-mx', 'natural'], avoid: ['jorge', 'diego', 'carlos', 'pablo', 'raul', 'male', 'desktop'] },
  siwis: { preferred: ['hortense', 'julie', 'celine', 'amelie', 'female', 'french', 'natural'], avoid: ['thomas', 'paul', 'nicolas', 'male', 'desktop'] },
  tom: { preferred: ['thomas', 'paul', 'nicolas', 'claude', 'male', 'french', 'natural'], avoid: ['hortense', 'julie', 'celine', 'amelie', 'female', 'desktop'] },
  upmc: { preferred: ['moira', 'victoria', 'allison', 'karen', 'serena', 'natural'], avoid: ['daniel', 'david', 'male', 'desktop'] },
  ja_haruto: { preferred: ['otoya', 'ichiro', 'hattori', 'keita', 'daichi', 'naoki', 'takumi', 'google', 'male', 'ja-jp', 'japan', 'natural'], avoid: ['kyoko', 'haruka', 'ayumi', 'sayaka', 'nanami', 'mayu', 'tomoka', 'female', 'desktop'] },
  ja_sakura: { preferred: ['kyoko', 'haruka', 'ayumi', 'nanami', 'sayaka', 'mayu', 'tomoka', 'google', 'female', 'ja-jp', 'japan', 'natural'], avoid: ['otoya', 'ichiro', 'hattori', 'keita', 'daichi', 'naoki', 'takumi', 'male', 'desktop'] },
  ko_minjun: { preferred: ['minjun', 'injoon', 'gookmin', 'bongjin', 'google', 'male', 'ko-kr', 'natural'], avoid: ['yuna', 'female', 'desktop'] },
  ko_seoyeon: { preferred: ['yuna', 'sora', 'sunhi', 'heami', 'eunsu', 'google', 'female', 'ko-kr', 'natural'], avoid: ['male', 'desktop'] },
  thorsten: { preferred: ['thorsten', 'stefan', 'yannick', 'hans', 'markus', 'martin', 'google', 'male', 'natural'], avoid: ['female', 'anna', 'katja', 'marlene', 'hedda', 'desktop'] },
  serena: { preferred: ['serena', 'alice', 'federica', 'elsa', 'cosimo', 'google', 'female', 'it-it', 'italian', 'natural'], avoid: ['luca', 'male', 'desktop'] },
  ugo: { preferred: ['luca', 'cosimo', 'google', 'male', 'it-it', 'italian', 'natural'], avoid: ['alice', 'federica', 'elsa', 'female', 'desktop'] },
  paola: { preferred: ['alice', 'federica', 'elsa', 'serena', 'google', 'female', 'it-it', 'italian', 'natural'], avoid: ['luca', 'cosimo', 'male', 'desktop'] },
  riccardo: { preferred: ['luca', 'cosimo', 'google', 'male', 'it-it', 'italian', 'natural'], avoid: ['alice', 'federica', 'elsa', 'female', 'desktop'] },
  faber: { preferred: ['felipe', 'daniel', 'lucas', 'google', 'male', 'pt-br', 'portuguese', 'natural'], avoid: ['luciana', 'maria', 'female', 'desktop'] },
  dii: { preferred: ['luciana', 'maria', 'raquel', 'yara', 'google', 'female', 'pt-br', 'portuguese', 'natural'], avoid: ['felipe', 'daniel', 'male', 'desktop'] },
  tugao: { preferred: ['joana', 'helia', 'duarte', 'google', 'pt-pt', 'portugal', 'portuguese', 'natural'], avoid: ['pt-br', 'desktop'] },
  edresson: { preferred: ['felipe', 'daniel', 'lucas', 'google', 'male', 'pt-br', 'portuguese', 'natural'], avoid: ['female', 'desktop'] },
  joy: { preferred: ['chara', 'athina', 'stephania', 'eleni', 'melina', 'google', 'female', 'el-gr', 'greek', 'natural'], avoid: ['male', 'stefanos', 'nikos', 'nestoras', 'desktop'] },
  rapunzelina: { preferred: ['athina', 'stephania', 'eleni', 'melina', 'google', 'female', 'el-gr', 'greek', 'natural'], avoid: ['male', 'stefanos', 'nikos', 'nestoras', 'desktop'] },
  rapunzelina_calm: { preferred: ['rapunzelina', 'athina', 'stephania', 'eleni', 'melina', 'google', 'female', 'el-gr', 'greek', 'natural'], avoid: ['male', 'stefanos', 'nikos', 'nestoras', 'desktop'] },
  irina: { preferred: ['irina', 'milena', 'svetlana', 'katya', 'tatyana', 'elena', 'olga', 'google', 'female', 'ru-ru', 'russian', 'natural'], avoid: ['yuri', 'dmitry', 'aleksandr', 'male', 'desktop'] },
  denis: { preferred: ['yuri', 'dmitry', 'aleksandr', 'google', 'male', 'ru-ru', 'russian', 'natural'], avoid: ['milena', 'svetlana', 'katya', 'female', 'desktop'] },
  dmitri: { preferred: ['dmitry', 'yuri', 'aleksandr', 'google', 'male', 'ru-ru', 'russian', 'natural'], avoid: ['female', 'desktop'] },
  ruslan: { preferred: ['yuri', 'dmitry', 'aleksandr', 'google', 'male', 'ru-ru', 'russian', 'natural'], avoid: ['female', 'desktop'] },
  huayan: { preferred: ['xiaoxiao', 'xiaoyi', 'huihui', 'yaoyao', 'google', 'female', 'chinese', 'mandarin', 'zh-cn', 'natural'], avoid: ['male', 'yunxi', 'yunyang', 'kangkang', 'desktop'] },
  mai: { preferred: ['mai', 'linh', 'an', 'hoaimy', 'google', 'female', 'vietnamese', 'vi-vn', 'natural'], avoid: ['nam', 'male', 'desktop'] },
  minh: { preferred: ['nam', 'minh', 'google', 'male', 'vietnamese', 'vi-vn', 'natural'], avoid: ['female', 'mai', 'linh', 'an', 'desktop'] },
  vais: { preferred: ['mai', 'linh', 'an', 'hoaimy', 'google', 'female', 'vietnamese', 'vi-vn', 'natural'], avoid: ['male', 'desktop'] },

  // Legacy persona mappings for backward compatibility
  fenrir: { preferred: ['guy', 'ryan', 'oliver', 'george', 'alex', 'natural'], avoid: ['samantha', 'karen', 'moira', 'desktop'] },
  zephyr: { preferred: ['oliver', 'ryan', 'guy', 'alex', 'natural'], avoid: ['samantha', 'karen', 'moira', 'desktop'] },
  achird: { preferred: ['george', 'alex', 'natural'], avoid: ['samantha', 'karen', 'moira', 'desktop'] },
  iapetus: { preferred: ['alex', 'natural'], avoid: ['samantha', 'karen', 'moira', 'desktop'] },
  algenib: { preferred: ['guy', 'alex', 'natural'], avoid: ['samantha', 'karen', 'moira', 'desktop'] },
  rasalas: { preferred: ['ryan', 'alex', 'natural'], avoid: ['samantha', 'karen', 'moira', 'desktop'] },
  achernar: { preferred: ['oliver', 'ryan', 'alex', 'natural'], avoid: ['samantha', 'karen', 'moira', 'desktop'] },
  leda: { preferred: ['karen', 'ava', 'zoe', 'jenny', 'allison', 'natural'], avoid: ['male', 'desktop'] },
  puck: { preferred: ['samantha', 'ava', 'zoe', 'jenny', 'natural'], avoid: ['male', 'desktop'] },
  aoede: { preferred: ['moira', 'victoria', 'serena', 'fiona', 'natural'], avoid: ['samantha', 'male', 'desktop'] },
  callirrhoe: { preferred: ['moira', 'serena', 'victoria', 'natural'], avoid: ['samantha', 'male', 'desktop'] },
  autonoe: { preferred: ['tessa', 'fiona', 'hazel', 'natural'], avoid: ['samantha', 'male', 'desktop'] },
  sulafat: { preferred: ['tessa', 'karen', 'fiona', 'natural'], avoid: ['samantha', 'male', 'desktop'] },
  kore: { preferred: ['samantha', 'allison', 'susan', 'aria', 'natural'], avoid: ['male', 'desktop'] },
  vindemiatrix: { preferred: ['samantha', 'susan', 'allison', 'natural'], avoid: ['male', 'desktop'] },
  polaris: { preferred: ['samantha', 'allison', 'aria', 'natural'], avoid: ['male', 'desktop'] },
  erinome: { preferred: ['karen', 'jenny', 'aria', 'natural'], avoid: ['male', 'desktop'] },
  despina: { preferred: ['karen', 'jenny', 'aria', 'natural'], avoid: ['male', 'desktop'] },
  sadachbia: { preferred: ['karen', 'ava', 'zoe', 'natural'], avoid: ['male', 'desktop'] },
  alchiba: { preferred: ['karen', 'ava', 'zoe', 'natural'], avoid: ['male', 'desktop'] },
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
  const pref = PERSONA_SYSTEM_VOICE_PREFERENCES[personaId] || PERSONA_SYSTEM_VOICE_PREFERENCES.system;

  const isPreferFemale = personaObj.gender === 'female';
  const isPreferMale = personaObj.gender === 'male';
  const isChild = personaObj.gender === 'child';

  const femaleKeywords = [
    'female', 'woman', 'girl', 'zira', 'linda', 'jenny', 'aria', 'samantha', 'ava', 'zoe', 'allison', 'karen', 'serena',
    'victoria', 'moira', 'fiona', 'tessa', 'ana', 'hazel', 'susan', 'kate', 'lee', 'sonia',
    'libby', 'natasha', 'michelle', 'kyoko', 'haruka', 'yuna', 'xiaoxiao', 'xiaoyi', 'huihui', 'yaoyao', 'tingting', 'hanhan', 'hortense',
    'julie', 'monica', 'paulina', 'lucia', 'paloma', 'helena', 'laura', 'alice', 'federica', 'luciana', 'elsa', 'dii', 'raquel',
    'joana', 'helia', 'yara', 'irina', 'anna', 'katja', 'katya', 'elena', 'marlene', 'hedda', 'athina', 'stephania', 'eleni', 'melina', 'rapunzelina', 'chara', 'joy',
    'milena', 'tatyana', 'olga', 'svetlana', 'an', 'linh', 'mai', 'hoaimy', 'ayumi', 'nanami', 'sayaka', 'mayu', 'tomoka',
    'sora', 'sunhi', 'heami', 'eunsu', 'tpd', 'sfg'
  ];
  const maleKeywords = [
    'male', 'man', 'boy', 'david', 'mark', 'richard', 'guy', 'ryan', 'daniel', 'oliver', 'evan', 'tom', 'alex', 'george',
    'christopher', 'eric', 'william', 'bruce', 'thorsten', 'stefan', 'yannick', 'hans', 'markus', 'martin', 'minjun', 'injoon', 'gookmin', 'bongjin',
    'nam', 'minh', 'diego', 'carlos', 'miguel', 'enrique', 'jorge', 'pablo', 'raul', 'luca', 'cosimo', 'riccardo', 'ugo', 'faber', 'felipe', 'tugao', 'edresson', 'duarte',
    'denis', 'ruslan', 'nikos', 'nestoras', 'stefanos', 'yuri', 'aleksandr', 'dmitry', 'dmitri', 'mikhail', 'yunxi', 'yunyang', 'kangkang', 'zhiwei',
    'otoya', 'ichiro', 'claude', 'hattori', 'keita', 'daichi', 'naoki', 'takumi', 'iob', 'iol'
  ];
  const childKeywords = ['ana', 'child', 'kid', 'youth', 'ava', 'zoe', 'oliver', 'zira', 'linda', 'tpd', 'sfg'];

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

    // Reward non-robotic default voice only if scores are otherwise high
    if ((v as any).default === true && score > 0) {
      score += 20;
    }

    return score;
  };

  const sorted = [...candidates].sort((a, b) => scoreVoice(b) - scoreVoice(a));
  return sorted[0] || null;
}

/**
 * Returns available voices ordered by naturalness and fluidity.
 * Strictly filters out robotic, mechanical, and novelty voices so only genuine clean voices appear!
 */
export function getOfflineCapableVoices(langPrefix = 'en'): SpeechSynthesisVoice[] {
  const all = getAvailableVoices();
  const rawPrefix = (langPrefix || 'en').toLowerCase().replace('_', '-');
  const targetPrefix = rawPrefix.split('-')[0];

  const filtered = all.filter((v) => {
    const l = v.lang.toLowerCase().replace('_', '-');
    return !targetPrefix || l.startsWith(targetPrefix) || targetPrefix.startsWith(l.split('-')[0]);
  });

  const candidates = filtered.length > 0 ? filtered : all;

  // 1. Primary Filter: High-quality, non-robotic voices
  const highQuality = candidates.filter(isHighQualityVoice);
  if (highQuality.length > 0) {
    return highQuality.sort((a, b) => rateVoiceNaturalness(b) - rateVoiceNaturalness(a));
  }

  // 2. Secondary Filter: Non-negative scoring voices
  const nonRobotic = candidates.filter((v) => rateVoiceNaturalness(v) >= 0);
  if (nonRobotic.length > 0) {
    return nonRobotic.sort((a, b) => rateVoiceNaturalness(b) - rateVoiceNaturalness(a));
  }

  return candidates;
}

export const PERSONA_ACOUSTIC_PROFILES: Record<string, { pitch: number; rate: number }> = {
  system: { pitch: 1.0, rate: 1.0 },

  // 5 Active Calibrated Acoustic Profiles (Pitch is strictly 1.0 natural across all personas)
  child_friendly: { pitch: 1.0, rate: 0.96 }, // Gentle, natural warm pacing
  youth_cadence: { pitch: 1.0, rate: 1.02 },  // Lively teen pacing
  calm_soothing: { pitch: 1.0, rate: 0.88 },  // Low-arousal sensory regulation pacing
  clear_narrator: { pitch: 1.0, rate: 0.94 }, // Crisp, measured articulate articulation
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
    const exactMatch =
      voices.find((v) => v.voiceURI.toLowerCase() === query) ||
      voices.find((v) => v.name.toLowerCase() === query) ||
      voices.find(
        (v) =>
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
 * Fallback persona resolver: system native voice is always ready.
 */
export function findClosestReadyNeuralPersona(
  _targetPersonaId: string,
  _langPrefix = 'en',
  _isReadyFn?: (personaId: string, lang: string) => boolean
): VoicePersona | null {
  return null;
}
