export interface VoicePersona {
  id: string;
  name: string;
  label: string;
  language?: string;
  piperVoice?: string;
  geminiVoice?: string;
  style: string;
  category: 'kids' | 'teens' | 'caring_women' | 'pro_women' | 'caring_men' | 'pro_men' | 'multilingual' | 'system';
  categoryLabel: string;
  gender: 'child' | 'female' | 'male' | 'system';
  emoji: string;
  tagline: string;
  description: string;
  previewText: string;
}

/**
 * Explicit TTS Generation Version for Cache Invalidation & Audio Consistency.
 */
export const TTS_GENERATION_VERSION = 'v23';

export const VOICE_PERSONAS: VoicePersona[] = [
  // --- Group 0: Default System Voice (On-Device Built-In) ---
  {
    id: 'system',
    name: 'Default Native Voice (System Speech)',
    label: 'Default Native Voice (System Speech)',
    language: 'all',
    piperVoice: '',
    geminiVoice: '',
    style: 'standard',
    category: 'system',
    categoryLabel: 'Native Voice',
    gender: 'system',
    emoji: '',
    tagline: 'Default • On-Device',
    description: 'Uses your phone or computer built-in speech engine. Fast on-device fallback.',
    previewText: 'This is the default voice built into your device.',
  },

  // --- Group 1: English - Authentic AAC Communication Voices (4 Females & 4 Males) ---
  // Female Voices
  {
    id: 'amy',
    name: 'Amy',
    label: 'Amy (Cozy & Warm Child)',
    language: 'en',
    piperVoice: 'en_US-amy-medium',
    geminiVoice: 'Puck',
    style: 'warm friendly conversational female child voice, natural cadence, clear everyday AAC speech',
    category: 'kids',
    categoryLabel: 'Kids',
    gender: 'child',
    emoji: '',
    tagline: 'Recommended • Warm & Fluid',
    description: 'Warm, friendly child voice with natural cadence and clear everyday articulation.',
    previewText: 'Hello. I am ready to communicate with BeeYou.',
  },
  {
    id: 'lessac',
    name: 'Lessac',
    label: 'Lessac (Storybook Narrator)',
    language: 'en',
    piperVoice: 'en_US-lessac-medium',
    geminiVoice: 'Aoede',
    style: 'expressive articulate narrator, crystal-clear pronunciation, rich cadence',
    category: 'pro_women',
    categoryLabel: 'Narrators & Coaches',
    gender: 'female',
    emoji: '',
    tagline: 'Narrator • Articulate & Precise',
    description: 'Expressive picture-book narrator voice with crystal-clear phonetic pronunciation.',
    previewText: 'Water. Please give me a cup of water.',
  },
  {
    id: 'cori',
    name: 'Cori',
    label: 'Cori (Gentle & Warm British)',
    language: 'en',
    piperVoice: 'en_GB-cori-medium',
    geminiVoice: 'Zephyr',
    style: 'gentle warm British female voice, clear everyday cadence',
    category: 'caring_women',
    categoryLabel: 'Friendly & Warm',
    gender: 'female',
    emoji: '',
    tagline: 'Gentle British • Natural Flow',
    description: 'Warm British female voice with gentle, reassuring cadence and clear pronunciation.',
    previewText: 'Hello. How can I help you today?',
  },
  {
    id: 'kristin',
    name: 'Kristin',
    label: 'Kristin (Expressive & Clear)',
    language: 'en',
    piperVoice: 'en_US-kristin-medium',
    geminiVoice: 'Leda',
    style: 'bright expressive American female voice, crisp everyday speech',
    category: 'pro_women',
    categoryLabel: 'Expressive & Bright',
    gender: 'female',
    emoji: '',
    tagline: 'Expressive • Bright & Clear',
    description: 'Bright, engaging American female voice with expressive cadence for active conversation.',
    previewText: 'I am excited to show you what I made.',
  },

  // Male Voices
  {
    id: 'bryce',
    name: 'Bryce',
    label: 'Bryce (Warm Everyday Male)',
    language: 'en',
    piperVoice: 'en_US-bryce-medium',
    geminiVoice: 'Fenrir',
    style: 'warm friendly everyday American male voice, natural pacing, clear articulation',
    category: 'teens',
    categoryLabel: 'Everyday & Friendly',
    gender: 'male',
    emoji: '',
    tagline: 'Warm Everyday • Natural Pacing',
    description: 'Warm, friendly American male voice with natural conversational cadence and clear speech.',
    previewText: 'Ready to check off our schedule for today.',
  },
  {
    id: 'alan',
    name: 'Alan',
    label: 'Alan (Distinguished British)',
    language: 'en',
    piperVoice: 'en_GB-alan-medium',
    geminiVoice: 'Orus',
    style: 'crisp articulate British male voice, distinguished clear cadence',
    category: 'pro_men',
    categoryLabel: 'Distinguished & Clear',
    gender: 'male',
    emoji: '',
    tagline: 'Distinguished British • Crisp & Measured',
    description: 'Articulate, distinguished British male voice with measured pronunciation and clear delivery.',
    previewText: 'Good morning. Let us get started with today’s activities.',
  },
  {
    id: 'john',
    name: 'John',
    label: 'John (Articulate & Crisp)',
    language: 'en',
    piperVoice: 'en_US-john-medium',
    geminiVoice: 'Charon',
    style: 'crisp articulate American male baritone, high presence and clarity',
    category: 'pro_men',
    categoryLabel: 'Articulate & Crisp',
    gender: 'male',
    emoji: '',
    tagline: 'Articulate • High Presence',
    description: 'Crisp, confident American male voice with excellent phonetic clarity for communication.',
    previewText: 'I would like something to eat, please.',
  },
  {
    id: 'kusal',
    name: 'Kusal',
    label: 'Kusal (Calm & Deep)',
    language: 'en',
    piperVoice: 'en_US-kusal-medium',
    geminiVoice: 'Kore',
    style: 'calm deep relaxed American male baritone, grounding presence',
    category: 'caring_men',
    categoryLabel: 'Calm & Grounded',
    gender: 'male',
    emoji: '',
    tagline: 'Calm & Relaxed • Grounded Baritone',
    description: 'Deep, relaxed American male baritone with a soothing, patient tone for low-stress communication.',
    previewText: 'I am taking a calm break right now.',
  },

  // --- Group 4: Chinese (Mandarin / 中文) ---
  {
    id: 'huayan',
    name: 'Xiaobei / Huayan',
    label: 'Xiaobei / Huayan (Natural Chinese Child)',
    language: 'zh',
    piperVoice: 'zh_CN-huayan-medium',
    geminiVoice: 'Puck',
    style: 'natural Mandarin Chinese youth voice, warm cadence and authentic pronunciation',
    category: 'kids',
    categoryLabel: 'Kids',
    gender: 'child',
    emoji: '',
    tagline: 'Recommended • Natural & Articulate',
    description: 'Warm and natural on-device neural voice for Chinese AAC communication with fluent prosody.',
    previewText: '你好！我准备好使用 Lumina 一起交流了。',
  },

  // --- Group 5: Spanish (Español) ---
  {
    id: 'claude',
    name: 'Claude',
    label: 'Claude (Español Neutro / México)',
    language: 'es',
    piperVoice: 'es_MX-claude-high',
    geminiVoice: 'Fenrir',
    style: 'native Spanish speech, authentic cadence, Mexican / Latin American Spanish',
    category: 'caring_men',
    categoryLabel: 'Caring Men',
    gender: 'male',
    emoji: '',
    tagline: 'Español Neutro • Voz HD',
    description: 'Voz neural nativa en español neutro con dicción clara y cadencia natural.',
    previewText: 'Hola. Estoy listo para comunicarme contigo.',
  },
  {
    id: 'davefx',
    name: 'Dave',
    label: 'Dave (Español España)',
    language: 'es',
    piperVoice: 'es_ES-davefx-medium',
    geminiVoice: 'Fenrir',
    style: 'native European Spanish speech, clear pronunciation',
    category: 'caring_men',
    categoryLabel: 'Caring Men',
    gender: 'male',
    emoji: '',
    tagline: 'Castellano • Dicción Clara',
    description: 'Voz nativa de España con pronunciación articulada.',
    previewText: 'Buenos días. Vamos a revisar las tareas de hoy.',
  },
  {
    id: 'sharvard',
    name: 'Sharvard',
    label: 'Sharvard (Español Claro)',
    language: 'es',
    piperVoice: 'es_ES-sharvard-medium',
    geminiVoice: 'Kore',
    style: 'clear Spanish female voice, structured and articulate',
    category: 'pro_women',
    categoryLabel: 'Narrators & Coaches',
    gender: 'female',
    emoji: '',
    tagline: 'Español • Clara y Articulada',
    description: 'Voz femenina natural en español para narración y frases AAC.',
    previewText: 'Hola a todos. Hoy es un buen día para aprender.',
  },

  // --- Group 6: French (Français) ---
  {
    id: 'siwis',
    name: 'Siwis',
    label: 'Siwis (Français Clair)',
    language: 'fr',
    piperVoice: 'fr_FR-siwis-medium',
    geminiVoice: 'Kore',
    style: 'gentle articulate pedagogical French female voice, smooth cadence',
    category: 'caring_women',
    categoryLabel: 'Caring Women',
    gender: 'female',
    emoji: '',
    tagline: 'Français • Voix Recommandée',
    description: 'Voix féminine claire et douce avec une prononciation naturelle.',
    previewText: 'Bonjour à tous. Passons une très belle journée ensemble.',
  },
  {
    id: 'tom',
    name: 'Tom',
    label: 'Tom (Français Dynamique)',
    language: 'fr',
    piperVoice: 'fr_FR-tom-medium',
    geminiVoice: 'Fenrir',
    style: 'youthful articulate French male voice, engaging natural cadence',
    category: 'caring_men',
    categoryLabel: 'Caring Men',
    gender: 'male',
    emoji: '',
    tagline: 'Français • Voix Masculine Naturelle',
    description: 'Voix masculine claire et expressive avec une excellente articulation.',
    previewText: 'Bonjour ! Je suis prêt pour nos activités aujourd\'hui.',
  },

  // --- Group 7: German (Deutsch) ---
  {
    id: 'thorsten',
    name: 'Thorsten HD',
    label: 'Thorsten HD (Deutsch Studio)',
    language: 'de',
    piperVoice: 'de_DE-thorsten-high',
    geminiVoice: 'Charon',
    style: 'high-definition German male voice, studio clarity and natural prosody',
    category: 'caring_men',
    categoryLabel: 'Caring Men',
    gender: 'male',
    emoji: '',
    tagline: 'Deutsch • Studioqualität HD',
    description: 'Hochauflösende deutsche Studio-Stimme für beste Sprachverständlichkeit.',
    previewText: 'Guten Tag. Ich bin bereit für unseren gemeinsamen Tag.',
  },

  // --- Group 8: Italian (Italiano) ---
  {
    id: 'serena',
    name: 'Serena',
    label: 'Serena (Italiano Studio HD)',
    language: 'it',
    piperVoice: 'it_IT-serena-high',
    geminiVoice: 'Kore',
    style: 'expressive, crystal-clear high definition Italian female voice',
    category: 'caring_women',
    categoryLabel: 'Caring Women',
    gender: 'female',
    emoji: '',
    tagline: 'Italiano • Studio HD',
    description: 'Voce italiana ad alta definizione, chiara, fluida e naturale.',
    previewText: 'Ciao! Sono pronta a comunicare insieme a te con Lumina.',
  },
  {
    id: 'ugo',
    name: 'Ugo',
    label: 'Ugo (Italiano Naturale)',
    language: 'it',
    piperVoice: 'it_IT-ugo-medium',
    geminiVoice: 'Fenrir',
    style: 'warm articulate Italian male voice with clear cadence',
    category: 'caring_men',
    categoryLabel: 'Caring Men',
    gender: 'male',
    emoji: '',
    tagline: 'Italiano • Voce Naturale',
    description: 'Voce maschile italiana profonda, espressiva e articolata.',
    previewText: 'Ciao a tutti! Sono pronto per le nostre attività di oggi.',
  },
  {
    id: 'paola',
    name: 'Paola',
    label: 'Paola (Italiano Calmo)',
    language: 'it',
    piperVoice: 'it_IT-paola-medium',
    geminiVoice: 'Kore',
    style: 'gentle expressive Italian female voice',
    category: 'caring_women',
    categoryLabel: 'Caring Women',
    gender: 'female',
    emoji: '',
    tagline: 'Italiano • Voce Calma',
    description: 'Voce italiana naturale, calma ed espressiva.',
    previewText: 'Ciao! Possiamo fare un passo alla volta con calma.',
  },

  // --- Group 9: Portuguese (Português) ---
  {
    id: 'faber',
    name: 'Faber',
    label: 'Faber (Português Brasil)',
    language: 'pt',
    piperVoice: 'pt_BR-faber-medium',
    geminiVoice: 'Fenrir',
    style: 'warm Brazilian Portuguese male voice with friendly cadence',
    category: 'caring_men',
    categoryLabel: 'Caring Men',
    gender: 'male',
    emoji: '',
    tagline: 'Brasil • Voz Masculina Clara',
    description: 'Voz natural em português do Brasil com entonação amigável e clara.',
    previewText: 'Olá! Estou pronto para nos comunicarmos com o Lumina.',
  },
  {
    id: 'dii',
    name: 'Dii',
    label: 'Dii (Português Expressivo)',
    language: 'pt',
    piperVoice: 'pt_BR-dii-medium',
    geminiVoice: 'Kore',
    style: 'warm expressive Brazilian Portuguese female voice with clear prosody',
    category: 'caring_women',
    categoryLabel: 'Caring Women',
    gender: 'female',
    emoji: '',
    tagline: 'Brasil • Voz Feminina Natural',
    description: 'Voz feminina brasileira suave, acolhedora e expressiva.',
    previewText: 'Olá! Estou pronta para te ajudar a comunicar o que você quiser.',
  },
  {
    id: 'tugao',
    name: 'Tugão',
    label: 'Tugão (Português Portugal)',
    language: 'pt',
    piperVoice: 'pt_PT-tugao-medium',
    geminiVoice: 'Charon',
    style: 'native European Portuguese voice with authentic phonology',
    category: 'caring_men',
    categoryLabel: 'Caring Men',
    gender: 'male',
    emoji: '',
    tagline: 'Portugal • Voz Europeia',
    description: 'Voz nativa de Portugal com pronúncia autêntica e clara.',
    previewText: 'Olá a todos. Estou pronto para começar o nosso dia.',
  },

  // --- Group 10: Russian (Русский) ---
  {
    id: 'irina',
    name: 'Irina',
    label: 'Irina (Русский)',
    language: 'ru',
    piperVoice: 'ru_RU-irina-medium',
    geminiVoice: 'Kore',
    style: 'pleasant articulate Russian female voice',
    category: 'caring_women',
    categoryLabel: 'Caring Women',
    gender: 'female',
    emoji: '',
    tagline: 'Русский • Естественный Голос',
    description: 'Приятный и четкий женский голос для общения.',
    previewText: 'Привет! Я готова общаться и помогать тебе каждый день.',
  },
  {
    id: 'denis',
    name: 'Denis',
    label: 'Denis (Русский)',
    language: 'ru',
    piperVoice: 'ru_RU-denis-medium',
    geminiVoice: 'Charon',
    style: 'clear expressive Russian male voice',
    category: 'caring_men',
    categoryLabel: 'Caring Men',
    gender: 'male',
    emoji: '',
    tagline: 'Русский • Чёткий Голос',
    description: 'Четкий мужской голос с хорошей артикуляцией.',
    previewText: 'Привет. Давай проверим наше расписание на сегодня.',
  },

  // --- Group 11: Vietnamese (Tiếng Việt) ---
  {
    id: 'mai',
    name: 'Mai',
    label: 'Mai (Tiếng Việt Tự Nhiên)',
    language: 'vi',
    piperVoice: 'vi_VN-giong_nu_pho_thong-medium',
    geminiVoice: 'Kore',
    style: 'warm natural Vietnamese female voice with authentic tones and clear pacing',
    category: 'caring_women',
    categoryLabel: 'Caring Women',
    gender: 'female',
    emoji: '',
    tagline: 'Việt Nam • Giọng Nữ Tự Nhiên',
    description: 'Giọng nữ truyền cảm, tự nhiên với ngữ điệu chuẩn và phát âm rõ ràng.',
    previewText: 'Xin chào! Mình đã sẵn sàng đồng hành cùng bạn hôm nay.',
  },
  {
    id: 'minh',
    name: 'Minh',
    label: 'Minh (Tiếng Việt Tự Tin)',
    language: 'vi',
    piperVoice: 'vi_VN-thanh_nien_tu_tin-medium',
    geminiVoice: 'Fenrir',
    style: 'clear confident Vietnamese youth male voice with natural cadence',
    category: 'teens',
    categoryLabel: 'Teens',
    gender: 'male',
    emoji: '',
    tagline: 'Việt Nam • Giọng Nam Rõ Ràng',
    description: 'Giọng nam trẻ trung, rõ ràng và tự tin cho giao tiếp hằng ngày.',
    previewText: 'Chào bạn. Hãy cùng nhau hoàn thành các mục tiêu hôm nay.',
  },

  // --- Group 12: Greek (Ελληνικά) ---
  {
    id: 'joy',
    name: 'Joy / Χαρά',
    label: 'Joy / Χαρά (Ελληνική Φωνή)',
    language: 'el',
    piperVoice: 'el_GR-joy-medium',
    geminiVoice: 'Aoede',
    style: 'natural melodic Greek female voice with clear articulation and authentic cadence',
    category: 'caring_women',
    categoryLabel: 'Caring Women',
    gender: 'female',
    emoji: '',
    tagline: 'Ελληνικά • Φυσική Φωνή',
    description: 'Φυσική και καθαρή ελληνική φωνή με άριστη προφορά για καθημερινή επικοινωνία.',
    previewText: 'Γεια σου! Είμαι έτοιμη να επικοινωνήσουμε μαζί με το Lumina.',
  },

  // --- Group 13: Japanese (日本語 - On-Device Native) ---
  {
    id: 'ja_haruto',
    name: 'Haruto',
    label: 'Haruto / 陽翔 (Japanese Youth Voice)',
    language: 'ja',
    piperVoice: '',
    geminiVoice: 'Fenrir',
    style: 'friendly youthful Japanese male speech',
    category: 'kids',
    categoryLabel: 'Kids',
    gender: 'male',
    emoji: '',
    tagline: '日本語 • 明るい声',
    description: '明るく親しみやすい日本語の音声で、日々のコミュニケーションを支援します。',
    previewText: 'こんにちは！今日もいっしょに楽しくお話ししようね。',
  },
  {
    id: 'ja_sakura',
    name: 'Sakura',
    label: 'Sakura / さくら (Japanese Gentle Voice)',
    language: 'ja',
    piperVoice: '',
    geminiVoice: 'Kore',
    style: 'gentle reassuring Japanese female speech',
    category: 'caring_women',
    categoryLabel: 'Caring Women',
    gender: 'female',
    emoji: '',
    tagline: '日本語 • 穏やかな声',
    description: '穏やかで優しいトーンの日本語音声で、落ち着いてお話できます。',
    previewText: 'こんにちは。穏やかな気持ちで一日を始めましょう。',
  },

  // --- Group 14: Korean (한국어 - On-Device Native) ---
  {
    id: 'ko_minjun',
    name: 'Minjun',
    label: 'Minjun / 민준 (Korean Youth Voice)',
    language: 'ko',
    piperVoice: '',
    geminiVoice: 'Fenrir',
    style: 'friendly youthful Korean male speech',
    category: 'kids',
    categoryLabel: 'Kids',
    gender: 'male',
    emoji: '',
    tagline: '한국어 • 밝고 또렷한 목소리',
    description: '밝고 또렷한 한국어 목소리로 일상 소통을 돕습니다.',
    previewText: '안녕하세요! 오늘도 즐겁게 함께 이야기해요.',
  },
  {
    id: 'ko_seoyeon',
    name: 'Seo-yeon',
    label: 'Seo-yeon / 서연 (Korean Gentle Voice)',
    language: 'ko',
    piperVoice: '',
    geminiVoice: 'Kore',
    style: 'gentle reassuring Korean female speech',
    category: 'caring_women',
    categoryLabel: 'Caring Women',
    gender: 'female',
    emoji: '',
    tagline: '한국어 • 따뜻하고 차분한 목소리',
    description: '따뜻하고 차분한 한국어 음성으로 편안한 대화를 지원합니다.',
    previewText: '안녕하세요. 차분하고 편안한 하루를 함께 시작해요.',
  },
];

export const DEFAULT_VOICE_PERSONA_ID = 'system';

/**
 * Dedicated default voice personas mapped by language code.
 */
export const DEFAULT_LANGUAGE_VOICES: Record<string, string> = {
  en: 'amy',
  zh: 'huayan',
  es: 'claude',
  fr: 'siwis',
  fr_ca: 'system',
  de: 'thorsten',
  it: 'serena',
  pt: 'faber',
  ru: 'irina',
  vi: 'mai',
  el: 'joy',
  ja: 'ja_haruto',
  ko: 'ko_minjun',
};

/**
 * Returns the dedicated default voice persona ID for a given language.
 */
export function getDefaultVoicePersonaForLanguage(lang: string = 'en'): string {
  const clean = (lang || 'en').toLowerCase().replace('-', '_');
  if (DEFAULT_LANGUAGE_VOICES[clean]) {
    return DEFAULT_LANGUAGE_VOICES[clean];
  }
  const norm = clean.split('_')[0];
  return DEFAULT_LANGUAGE_VOICES[norm] || 'system';
}

/**
 * Returns only the voice personas that are dedicated to or compatible with a specific language.
 * Always includes the native free system voice as an accessible zero-storage option.
 */
export function getVoicePersonasForLanguage(lang: string = 'en'): VoicePersona[] {
  const norm = (lang || 'en').toLowerCase().split(/[-_]/)[0];
  return VOICE_PERSONAS.filter((p) => {
    if (p.category === 'system' || p.language === 'all') return true;
    const pLang = (p.language || 'en').toLowerCase().split(/[-_]/)[0];
    return pLang === norm;
  });
}

/**
 * Mapping of legacy Gemini persona IDs and language aliases to modern Piper personas
 * so existing saved settings seamlessly transition without breaking.
 */
const LEGACY_PERSONA_ALIASES: Record<string, string> = {
  // Legacy French mappings
  upmc: 'siwis',
  gilles: 'tom',
  fr_default: 'siwis',

  // Legacy Spanish mappings
  ald: 'claude',
  carlfm: 'davefx',
  daniela: 'sharvard',
  mls_9972: 'davefx',
  mls_10246: 'davefx',
  es_default: 'claude',

  // Legacy German mappings
  thorsten_high: 'thorsten',
  karlsson: 'thorsten',
  kerstin: 'thorsten',
  ramona: 'thorsten',
  eva_k: 'thorsten',
  pavoque: 'thorsten',
  de_default: 'thorsten',

  // Legacy Italian mappings
  riccardo: 'ugo',
  aurora: 'serena',
  serena_high: 'serena',
  it_default: 'serena',

  // Legacy Portuguese mappings
  edresson: 'faber',
  pt_default: 'faber',

  // Legacy Russian mappings
  dmitri: 'denis',
  ruslan: 'denis',
  ru_default: 'irina',

  // Legacy Vietnamese mappings
  vais: 'mai',
  vivos: 'mai',
  h25hours: 'minh',
  giong_nu: 'mai',
  thanh_nien: 'minh',
  vi_default: 'mai',

  // Legacy Greek mappings
  rapunzelina: 'joy',
  rapunzelina_calm: 'joy',
  rapunzelina_medium: 'joy',
  rapunzelina_low: 'joy',
  el_default: 'joy',

  // Legacy Chinese mappings
  xiaobei: 'huayan',
  xiaobei_playful: 'huayan',
  huayan_lite: 'huayan',
  huayan_compact: 'huayan',
  zh_default: 'huayan',

  // Pruned and legacy voice mappings
  ryan: 'bryce',
  danny: 'john',
  joe: 'bryce',
  norman: 'john',
  mike: 'bryce',
  sam: 'kusal',
  hfc_male: 'john',
  northern: 'alan',
  northern_english_male: 'alan',
  puck: 'amy',
  leda: 'kristin',
  fenrir: 'bryce',
  aoede: 'lessac',
  callirrhoe: 'bryce',
  autonoe: 'amy',
  kore: 'kusal',
  zephyr: 'cori',
  sulafat: 'amy',
  vindemiatrix: 'amy',
  erinome: 'lessac',
  despina: 'bryce',
  algieba: 'lessac',
  achird: 'bryce',
  umbriel: 'lessac',
  zubenelgenubi: 'bryce',
  iapetus: 'lessac',
  sadaltager: 'lessac',
  sadachbia: 'amy',
  achernar: 'amy',
  xiaobei: 'huayan',
};

export function getVoicePersonaById(id?: string | null): VoicePersona {
  const defaultAmy = VOICE_PERSONAS.find((p) => p.id === 'amy') || VOICE_PERSONAS[0];
  if (!id) return defaultAmy;
  const clean = id.trim().toLowerCase();
  if (clean === 'system') {
    return VOICE_PERSONAS[0];
  }
  if (clean === 'default' || clean === 'free') {
    return defaultAmy;
  }

  // Check alias map first
  const mappedId = LEGACY_PERSONA_ALIASES[clean] || clean;

  const found = VOICE_PERSONAS.find(
    (p) =>
      p.id.toLowerCase() === mappedId ||
      p.name.toLowerCase() === mappedId ||
      (p.piperVoice && p.piperVoice.toLowerCase() === mappedId)
  );
  return found || VOICE_PERSONAS[0];
}

/**
 * Finds the closest matching VoicePersona for a target language and optional availability filter.
 * Matches by gender, age/category, and vocal style keywords so if a user's selected voice
 * is unavailable, another voice with closely matching characteristics replaces it.
 */
export function getClosestVoicePersona(
  targetPersonaId?: string | null,
  lang: string = 'en',
  isAvailableFilter?: (persona: VoicePersona) => boolean
): VoicePersona {
  const target = getVoicePersonaById(targetPersonaId);
  const normLang = (lang || 'en').toLowerCase().split(/[-_]/)[0];

  const langCandidates = VOICE_PERSONAS.filter((p) => {
    if (p.id === 'system' || p.category === 'system') return false;
    const pLang = (p.language || 'en').toLowerCase().split(/[-_]/)[0];
    return pLang === normLang;
  });

  const pool = isAvailableFilter
    ? langCandidates.filter(isAvailableFilter)
    : langCandidates;

  if (pool.length === 0) {
    const defaultForLang = getVoicePersonaById(getDefaultVoicePersonaForLanguage(lang));
    if (!isAvailableFilter || isAvailableFilter(defaultForLang)) {
      return defaultForLang;
    }
    return VOICE_PERSONAS[0];
  }

  // Exact match if present in pool
  const exact = pool.find((p) => p.id.toLowerCase() === target.id.toLowerCase());
  if (exact) return exact;

  const targetKeywords = (target.style || '')
    .toLowerCase()
    .split(/[\s,]+/)
    .filter((w) => w.length > 3);

  const scoreCandidate = (candidate: VoicePersona): number => {
    let score = 0;

    // 1. Gender similarity
    if (candidate.gender === target.gender) {
      score += 500;
    } else if (
      (target.gender === 'child' && candidate.gender === 'female') ||
      (target.gender === 'female' && candidate.gender === 'child')
    ) {
      score += 200;
    }

    // 2. Category similarity (kids, teens, caring_women, pro_women, caring_men, pro_men)
    if (candidate.category === target.category) {
      score += 350;
    } else if (
      (target.category.includes('women') && candidate.category.includes('women')) ||
      (target.category.includes('men') && candidate.category.includes('men')) ||
      ((target.category === 'kids' || target.category === 'teens') &&
        (candidate.category === 'kids' || candidate.category === 'teens'))
    ) {
      score += 175;
    }

    // 3. Shared vocal style traits (warm, gentle, calm, cheerful, british, etc.)
    const candStyle = (candidate.style || '').toLowerCase();
    for (const kw of targetKeywords) {
      if (candStyle.includes(kw)) {
        score += 45;
      }
    }

    // 4. Prefer recommended primary models when tied
    if (candidate.tagline.toLowerCase().includes('recommended')) {
      score += 25;
    }

    return score;
  };

  const sorted = [...pool].sort((a, b) => scoreCandidate(b) - scoreCandidate(a));
  return sorted[0] || VOICE_PERSONAS[0];
}
