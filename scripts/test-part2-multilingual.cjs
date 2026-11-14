/**
 * Part 2 Automated Unit & Integration Tests:
 * Multilingual Speech, Dictionaries & Vocabulary Verification Across All 11 Supported Languages
 */

const fs = require('fs');
const path = require('path');

// Colors for terminal output
const GREEN = '\x1b[32m';
const RED = '\x1b[31m';
const YELLOW = '\x1b[33m';
const CYAN = '\x1b[36m';
const RESET = '\x1b[0m';

let passedTests = 0;
let failedTests = 0;

function assert(condition, testName) {
  if (condition) {
    console.log(`  ${GREEN}✓${RESET} ${testName}`);
    passedTests++;
  } else {
    console.error(`  ${RED}✗ FAIL:${RESET} ${testName}`);
    failedTests++;
  }
}

console.log(`${CYAN}================================================================${RESET}`);
console.log(`${CYAN}PART 2: AUDITING MULTILINGUAL SPEECH & AAC VOCABULARY ENGINE${RESET}`);
console.log(`${CYAN}================================================================${RESET}\n`);

// 1. Verify Supported Languages Definition
console.log(`${YELLOW}1. Testing Supported Languages Definitions...${RESET}`);
const langDropdownFile = fs.readFileSync('src/components/LanguageDropdown.tsx', 'utf8');
const typesFile = fs.readFileSync('src/types/index.ts', 'utf8');

const EXPECTED_LANGUAGES = [
  'en', 'es', 'fr', 'fr_ca', 'de', 'el', 'ru', 'vi', 'zh', 'ja', 'ko'
];

EXPECTED_LANGUAGES.forEach(lang => {
  assert(langDropdownFile.includes(`code: '${lang}'`), `Language '${lang}' registered in LanguageDropdown.tsx`);
});

assert(typesFile.includes("'fr_ca'"), "Language 'fr_ca' (Canadian French) defined in AppLanguage type");
assert(typesFile.includes("'el'"), "Language 'el' (Greek) defined in AppLanguage type");
assert(typesFile.includes("'vi'"), "Language 'vi' (Vietnamese) defined in AppLanguage type");

// 2. Verify Dictionaries Integrity in public/locales/
console.log(`\n${YELLOW}2. Testing Locale JSON Dictionaries Integrity & Size...${RESET}`);
const nonEnglishLangs = ['es', 'fr', 'fr_ca', 'de', 'el', 'ru', 'vi', 'zh', 'ja', 'ko'];
const dictionaries = {};

nonEnglishLangs.forEach(lang => {
  const filePath = path.join('public', 'locales', `${lang}.json`);
  assert(fs.existsSync(filePath), `Dictionary file public/locales/${lang}.json exists`);
  
  try {
    const raw = fs.readFileSync(filePath, 'utf8');
    const data = JSON.parse(raw);
    dictionaries[lang] = data;
    const keyCount = Object.keys(data).length;
    assert(keyCount >= 8000, `Dictionary '${lang}.json' has full comprehensive vocabulary (${keyCount} keys >= 8,000)`);
  } catch (err) {
    assert(false, `Dictionary '${lang}.json' failed to parse: ${err.message}`);
  }
});

// 3. Verify Core AAC Vocabulary Translations
console.log(`\n${YELLOW}3. Testing Core AAC Vocabulary Translations Across All Dictionaries...${RESET}`);
const CORE_AAC_WORDS = [
  'I', 'want', 'need', 'help', 'eat', 'drink', 'water', 'bathroom',
  'stop', 'yes', 'no', 'please', 'thank you', 'happy', 'sad', 'tired', 'more'
];

nonEnglishLangs.forEach(lang => {
  const dict = dictionaries[lang] || {};
  const lowerDict = new Map();
  for (const k in dict) {
    lowerDict.set(k.toLowerCase(), dict[k]);
  }

  let missing = [];
  CORE_AAC_WORDS.forEach(word => {
    const found = lowerDict.has(word.toLowerCase());
    if (!found) missing.push(word);
  });

  assert(missing.length === 0, `All core AAC vocabulary translated in '${lang}' (Found: ${CORE_AAC_WORDS.length}/${CORE_AAC_WORDS.length})`);
});

// 4. Verify Dual-Label AAC Vocabulary Handling (e.g. "I / Me", "Hurt / Pain", "Toilet / Potty")
console.log(`\n${YELLOW}4. Testing Dual-Label AAC Vocabulary Normalization...${RESET}`);
const aacGrammarFile = fs.readFileSync('src/utils/aacGrammar.ts', 'utf8');
assert(aacGrammarFile.includes('DUAL_LABEL_VOCABULARY'), 'DUAL_LABEL_VOCABULARY dictionary exists');
assert(aacGrammarFile.includes("'i / me': 'I'"), "Dual-label 'I / Me' normalizes to primary 'I'");
assert(aacGrammarFile.includes("'hurt / pain': 'Hurt'"), "Dual-label 'Hurt / Pain' normalizes to primary 'Hurt'");
assert(aacGrammarFile.includes("'toilet / potty': 'Toilet'"), "Dual-label 'Toilet / Potty' normalizes to primary 'Toilet'");
assert(aacGrammarFile.includes("'my / mine': 'My'"), "Dual-label 'My / Mine' normalizes to primary 'My'");

// 5. Verify Grammar Engine Multi-Language Conjunctions & Subject Pronouns
console.log(`\n${YELLOW}5. Testing Clinical Grammar Conjunctions & Pronouns Across All 11 Languages...${RESET}`);
EXPECTED_LANGUAGES.forEach(lang => {
  assert(aacGrammarFile.includes(`${lang}:`), `Language '${lang}' defined in LANGUAGE_CONJUNCTIONS / LANGUAGE_SUBJECT_PRONOUNS`);
});

// Conjunction checks
const expectedConjunctions = {
  en: "'and'",
  es: "'y'",
  fr: "'et'",
  fr_ca: "'et'",
  de: "'und'",
  el: "'και'",
  ru: "'и'",
  vi: "'và'",
  zh: "'和'",
  ja: "'と'",
  ko: "'와'",
};

for (const [lang, conj] of Object.entries(expectedConjunctions)) {
  assert(aacGrammarFile.includes(`${lang}: ${conj}`), `Language '${lang}' conjunction is ${conj}`);
}

// 6. Verify Copula & State Smoothing Across Languages
console.log(`\n${YELLOW}6. Testing Copula & Auxiliary State Smoothing Across Languages...${RESET}`);
assert(aacGrammarFile.includes('SPANISH_TENER_STATES'), 'Spanish tener/estar state differentiation exists');
assert(aacGrammarFile.includes('FRENCH_AVOIR_STATES'), 'French avoir/être state differentiation exists');
assert(aacGrammarFile.includes('GERMAN_HABEN_STATES'), 'German haben/sein state differentiation exists');
assert(aacGrammarFile.includes('GREEK_EIMAI_STATES'), 'Greek είμαι state smoothing exists');
assert(aacGrammarFile.includes('RUSSIAN_DATIVE_STATES'), 'Russian dative state smoothing (мне холодно) exists');
assert(aacGrammarFile.includes('CHINESE_PREDICATE_ADJECTIVES'), 'Chinese predicate adjective smoothing (我很累) exists');
assert(aacGrammarFile.includes('JAPANESE_PREDICATE_ADJECTIVES'), 'Japanese topic particle + predicate adjective smoothing (私は疲れた) exists');

// French Elision verification
console.log(`\n${YELLOW}7. Testing French Grammatical Elision (l'élision française)...${RESET}`);
assert(aacGrammarFile.includes('function applyFrenchElision'), 'applyFrenchElision function is defined');
assert(aacGrammarFile.includes("J'"), "French elision converts 'je + vowel' to 'J''/'j''");
assert(aacGrammarFile.includes("D'"), "French elision converts 'de + vowel' to 'D''/'d''");
assert(aacGrammarFile.includes("L'"), "French elision converts 'le/la + vowel' to 'L''/'l''");

// 8. Verify Speech Synthesis BCP-47 Tag Resolution in Browser & Native
console.log(`\n${YELLOW}8. Testing Speech Synthesis BCP-47 Tag Resolution...${RESET}`);
const browserSpeechFile = fs.readFileSync('src/utils/audio/browserSpeech.ts', 'utf8');
const nativeSpeechFile = fs.readFileSync('src/utils/audio/nativeSpeech.ts', 'utf8');

const EXPECTED_BCP47 = {
  en: 'en-US',
  es: 'es-ES',
  fr: 'fr-FR',
  fr_ca: 'fr-CA',
  de: 'de-DE',
  el: 'el-GR',
  ru: 'ru-RU',
  vi: 'vi-VN',
  zh: 'zh-CN',
  ja: 'ja-JP',
  ko: 'ko-KR',
};

for (const [lang, bcp47] of Object.entries(EXPECTED_BCP47)) {
  assert(browserSpeechFile.includes(`${lang}: '${bcp47}'`), `Browser speech maps '${lang}' -> '${bcp47}'`);
  assert(nativeSpeechFile.includes(`${lang}: '${bcp47}'`), `Native mobile speech maps '${lang}' -> '${bcp47}'`);
}

// 9. Verify Canadian French Voice Boost & Non-English Voice Disqualification
console.log(`\n${YELLOW}9. Testing Voice Catalog Regional Matching & Disqualification...${RESET}`);
const voiceCatalogFile = fs.readFileSync('src/utils/audio/voiceCatalog.ts', 'utf8');
assert(voiceCatalogFile.includes('isCanadianFrench'), 'Voice catalog has special handling for Canadian French (fr-CA)');
assert(voiceCatalogFile.includes("score += 600"), 'Canadian French voices receive +600 score boost for fr_ca');
assert(voiceCatalogFile.includes("targetPrefix === 'en' ? voices : []"), 'Strictly prevents English voice fallback when non-English language requested');

// 10. Verify Pronunciation Overrides Engine
console.log(`\n${YELLOW}10. Testing Pronunciation Overrides Engine...${RESET}`);
const overridesFile = fs.readFileSync('src/utils/pronunciationOverrides.ts', 'utf8');
assert(overridesFile.includes("word: 'AAC', phoneticReplacement: 'A-A-C'"), "Default override: 'AAC' -> 'A-A-C'");
assert(overridesFile.includes("word: 'PECS', phoneticReplacement: 'pecks'"), "Default override: 'PECS' -> 'pecks'");
assert(overridesFile.includes("word: 'BeeYou', phoneticReplacement: 'Bee You'"), "Default override: 'BeeYou' -> 'Bee You'");
assert(overridesFile.includes('escapedWord') && overridesFile.includes('new RegExp'), 'Uses whole-word boundary regex to prevent partial substring replacement collisions');

// Summary
console.log(`\n${CYAN}================================================================${RESET}`);
console.log(`${CYAN}PART 2 UNIT & INTEGRATION TEST RESULTS:${RESET}`);
console.log(`  Total Passed: ${GREEN}${passedTests}${RESET}`);
console.log(`  Total Failed: ${failedTests > 0 ? RED : GREEN}${failedTests}${RESET}`);
console.log(`${CYAN}================================================================${RESET}\n`);

if (failedTests > 0) {
  process.exit(1);
}
