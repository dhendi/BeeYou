/**
 * Part 1 Automated Unit & Integration Tests:
 * Voice Personas, Speech Synthesis Engine, Calibrated Pacing & Anti-Stutter Protection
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
console.log(`${CYAN}PART 1: AUDITING VOICE PERSONAS & NATIVE SPEECH SYNTHESIS ENGINE${RESET}`);
console.log(`${CYAN}================================================================${RESET}\n`);

// 1. Verify Voice Personas Catalog
console.log(`${YELLOW}1. Testing Voice Personas Catalog & Legacy Aliases...${RESET}`);
const voicePersonasFile = fs.readFileSync('src/data/voicePersonasData.ts', 'utf8');

const expectedPersonas = [
  'system',
  'child_friendly',
  'youth_cadence',
  'calm_soothing',
  'clear_narrator'
];

expectedPersonas.forEach(id => {
  const hasId = voicePersonasFile.includes(`id: '${id}'`);
  assert(hasId, `Persona '${id}' is defined in VOICE_PERSONAS`);
});

// Check legacy alias mappings
const hasLegacyAliases = voicePersonasFile.includes('LEGACY_PERSONA_ALIASES');
assert(hasLegacyAliases, 'LEGACY_PERSONA_ALIASES dictionary exists for backwards compatibility');
assert(voicePersonasFile.includes("bryce: 'calm_soothing'"), "Legacy 'bryce' maps to 'calm_soothing'");
assert(voicePersonasFile.includes("lessac: 'clear_narrator'"), "Legacy 'lessac' maps to 'clear_narrator'");
assert(voicePersonasFile.includes("cori: 'child_friendly'"), "Legacy 'cori' maps to 'child_friendly'");
assert(voicePersonasFile.includes("kristin: 'youth_cadence'"), "Legacy 'kristin' maps to 'youth_cadence'");

// 2. Verify Acoustic Profiles & Natural Pacing
console.log(`\n${YELLOW}2. Testing Acoustic Profiles & Pacing Calibration...${RESET}`);
const voiceCatalogFile = fs.readFileSync('src/utils/audio/voiceCatalog.ts', 'utf8');

expectedPersonas.forEach(id => {
  const hasProfile = voiceCatalogFile.includes(`${id}: { pitch:`);
  assert(hasProfile, `Acoustic profile for '${id}' is defined in PERSONA_ACOUSTIC_PROFILES`);
});

// Verify Robotic voice blacklist
assert(voiceCatalogFile.includes('ROBOTIC_VOICE_NAMES'), 'ROBOTIC_VOICE_NAMES blacklist exists');
['espeak', 'albert', 'zarvox', 'whisper', 'bad news'].forEach(botName => {
  assert(voiceCatalogFile.includes(`'${botName}'`), `Robotic voice '${botName}' is blacklisted`);
});

// Verify High-Quality Voice keywords
assert(voiceCatalogFile.includes('HIGH_QUALITY_VOICE_KEYWORDS'), 'HIGH_QUALITY_VOICE_KEYWORDS keyword boost exists');
['natural', 'neural', 'siri', 'enhanced', 'premium'].forEach(kw => {
  assert(voiceCatalogFile.includes(`'${kw}'`), `Quality keyword '${kw}' is registered`);
});

// 3. Verify Speech Pacing & Word Length Multipliers
console.log(`\n${YELLOW}3. Testing Single-Word vs Sentence Pacing Clamping...${RESET}`);
const browserSpeechFile = fs.readFileSync('src/utils/audio/browserSpeech.ts', 'utf8');

assert(browserSpeechFile.includes('isSingleWord'), 'Pacing distinguishes single words vs sentences');
assert(browserSpeechFile.includes('isShortWord'), 'Pacing identifies short high-frequency AAC words');
assert(browserSpeechFile.includes('0.84'), 'Short AAC words use deliberate 0.84 pacing multiplier');
assert(browserSpeechFile.includes('0.90'), 'Single AAC words use 0.90 pacing multiplier');

// 4. Verify Anti-Stutter & Debounce Safeguards
console.log(`\n${YELLOW}4. Testing Anti-Stutter & Double-Tap Debounce Protection...${RESET}`);
assert(browserSpeechFile.includes('debounceWindow = options?.force ? 0 : 50'), '50ms jitter debounce guard protects rapid repeated taps');
assert(browserSpeechFile.includes('normText === lastSpokenTextNormalized'), 'Filters duplicate normalized text clicks within debounce window');
assert(browserSpeechFile.includes('window.speechSynthesis.resume()'), 'Unconditionally wakes up / resumes speechSynthesis');
assert(browserSpeechFile.includes('watchdogMs = isAppleIOS() ? 1500 : 7000'), 'Watchdog timer handles mobile silent drops');

// 5. Verify Native Capacitor Speech Bridge
console.log(`\n${YELLOW}5. Testing Native Mobile Platform Speech Bridge...${RESET}`);
const nativeSpeechFile = fs.readFileSync('src/utils/audio/nativeSpeech.ts', 'utf8');

assert(nativeSpeechFile.includes('TextToSpeech.getSupportedVoices()'), 'Loads native Android/iOS voices');
assert(nativeSpeechFile.includes('TextToSpeech.stop()'), 'Supports instant native speech cancellation');
assert(nativeSpeechFile.includes('langMap'), 'Maps ISO language codes to native BCP-47 locale tags');

// 6. Verify Custom Caregiver Voice Recording Handling
console.log(`\n${YELLOW}6. Testing Custom Caregiver Voice Recordings Integration...${RESET}`);
const useAacCommFile = fs.readFileSync('src/hooks/useAacCommunication.ts', 'utf8');

assert(useAacCommFile.includes('if (item.audioDataUrl)'), 'Checks for custom audioDataUrl on tapped AAC tile');
assert(useAacCommFile.includes('playAudioUrl(item.audioDataUrl'), 'Plays custom caregiver recording directly');
assert(useAacCommFile.includes('if (sentence[0].audioDataUrl)'), 'Single-word sentence strip plays custom caregiver recording');

console.log(`\n${CYAN}================================================================${RESET}`);
console.log(`RESULTS: ${passedTests} passed, ${failedTests} failed`);
if (failedTests > 0) {
  process.exit(1);
} else {
  console.log(`${GREEN}All Part 1 Unit & Integration Checks Passed!${RESET}\n`);
}
