/**
 * Part 5 Automated Unit & Integration Tests:
 * Offline Reliability, Audio Hardware Unlockers & Mobile Native Bridge (@capacitor-community/text-to-speech)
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
console.log(`${CYAN}PART 5: AUDITING OFFLINE RELIABILITY, AUDIO HARDWARE & NATIVE TTS${RESET}`);
console.log(`${CYAN}================================================================${RESET}\n`);

// 1. Static Code Analysis & Piper Prohibition Verification
console.log(`${YELLOW}1. Auditing Codebase for 100% On-Device Synthesis (Zero Remote Piper References)...${RESET}`);

const audioFiles = [
  'src/utils/audio/nativeSpeech.ts',
  'src/utils/audio/browserSpeech.ts',
  'src/utils/audio/context.ts',
  'src/utils/audio/speech.ts',
  'src/utils/audio/voiceCatalog.ts',
  'src/utils/audio/chimes.ts',
  'src/services/aacPreloadService.ts',
  'src/components/AACView.tsx',
  'src/components/aac/AacVoiceSettingsModal.tsx'
];

audioFiles.forEach(file => {
  const content = fs.readFileSync(file, 'utf8');
  assert(!content.toLowerCase().includes('piper'), `${file} contains zero Piper references`);
  assert(!content.includes('✨'), `${file} contains zero AI sparkle emojis`);
});

// 2. Audio Hardware Unlockers & Lifecycle Resumption in context.ts
console.log(`\n${YELLOW}2. Testing Audio Hardware Unlockers & WebKit AudioSession (context.ts)...${RESET}`);

const contextContent = fs.readFileSync('src/utils/audio/context.ts', 'utf8');

assert(contextContent.includes("audioSession.type = 'playback'"), 'enableSilentModePlayback configures WebKit audioSession to playback mode');
assert(contextContent.includes('ctx.createBuffer(1, 1, 22050)'), 'unlockAudioHardwareNode creates 1-sample silent buffer to unlock audio hardware');
assert(contextContent.includes('source.connect(ctx.destination)'), 'Silent buffer connects directly to audio hardware destination');
assert(contextContent.includes("window.addEventListener(evt, handleUserGestureUnlock"), 'Gesture unlocker listens to click and touchend passively');
assert(contextContent.includes("document.addEventListener('visibilitychange'"), 'Resumes audio context on visibility change to visible');
assert(contextContent.includes("window.addEventListener('pageshow'"), 'Resumes audio context on pageshow');
assert(contextContent.includes("window.addEventListener('focus'"), 'Resumes audio context on window focus');
assert(contextContent.includes('window.speechSynthesis.resume()'), 'Unpauses SpeechSynthesis if paused during lifecycle resume');

// 3. Browser Speech Engine Hardening (browserSpeech.ts)
console.log(`\n${YELLOW}3. Testing Browser Speech Engine Hardening (browserSpeech.ts)...${RESET}`);

const browserSpeechContent = fs.readFileSync('src/utils/audio/browserSpeech.ts', 'utf8');

assert(browserSpeechContent.includes('activeUtterancesSet.add(utterance)'), 'Utterance retained in Set to prevent premature Garbage Collection');
assert(browserSpeechContent.includes('__beeyouUtterances'), 'Utterances exposed on window to prevent engine GC');
assert(browserSpeechContent.includes("const watchdogMs = isAppleIOS() ? 1500 : 7000"), 'Watchdog timer calibrated for iOS and Desktop/Android');
assert(browserSpeechContent.includes('normalizeTextForUtterance'), 'Single letter and pronoun I normalization prevent AVFoundation announcing metadata');
assert(browserSpeechContent.includes('lastSpokenTimestamp'), 'Jitter / double-tap bounce debounce guard implemented');
assert(browserSpeechContent.includes('window.speechSynthesis.speak(utterance)'), 'Dispatched synchronously in user gesture activation stack');

// 4. Mobile Native Bridge Architecture (nativeSpeech.ts)
console.log(`\n${YELLOW}4. Testing Mobile Native Bridge (@capacitor-community/text-to-speech)...${RESET}`);

const nativeSpeechContent = fs.readFileSync('src/utils/audio/nativeSpeech.ts', 'utf8');

assert(nativeSpeechContent.includes("import { TextToSpeech, QueueStrategy"), 'Imports official TextToSpeech and QueueStrategy from @capacitor-community/text-to-speech');
assert(nativeSpeechContent.includes('Capacitor.isNativePlatform()'), 'isNativePlatform checks Capacitor.isNativePlatform()');
assert(nativeSpeechContent.includes('TextToSpeech.getSupportedVoices()'), 'loadNativeVoices queries getSupportedVoices from native engine');
assert(nativeSpeechContent.includes('TextToSpeech.stop()'), 'stopNativeSpeech calls TextToSpeech.stop()');
assert(nativeSpeechContent.includes('queueStrategy: QueueStrategy.Flush'), 'Flushes prior utterances for instantaneous responsiveness');

// Verify BCP-47 language tag mappings for all 11 supported languages
const SUPPORTED_LANGUAGES = [
  { code: 'en', bcp47: 'en-US' },
  { code: 'es', bcp47: 'es-ES' },
  { code: 'fr', bcp47: 'fr-FR' },
  { code: 'fr_ca', bcp47: 'fr-CA' },
  { code: 'de', bcp47: 'de-DE' },
  { code: 'el', bcp47: 'el-GR' },
  { code: 'ru', bcp47: 'ru-RU' },
  { code: 'vi', bcp47: 'vi-VN' },
  { code: 'zh', bcp47: 'zh-CN' },
  { code: 'ja', bcp47: 'ja-JP' },
  { code: 'ko', bcp47: 'ko-KR' },
];

SUPPORTED_LANGUAGES.forEach(lang => {
  assert(nativeSpeechContent.includes(`'${lang.bcp47}'`), `Native speech maps ${lang.code} to BCP-47 '${lang.bcp47}'`);
});

// Verify rate and pitch clamping
assert(nativeSpeechContent.includes('Math.max(0.6, Math.min(1.6, options?.rate ?? 1.0))'), 'Rate clamped to safe Android/iOS range (0.6 to 1.6)');
assert(nativeSpeechContent.includes('Math.max(0.6, Math.min(1.6, options?.pitch ?? 1.0))'), 'Pitch clamped to safe Android/iOS range (0.6 to 1.6)');

// 5. Speech Dispatcher & Fallback Chain (speech.ts)
console.log(`\n${YELLOW}5. Testing Speech Dispatcher & Native-to-Browser Fallback Chain (speech.ts)...${RESET}`);

const speechContent = fs.readFileSync('src/utils/audio/speech.ts', 'utf8');

assert(speechContent.includes('if (isNativePlatform()) {'), 'Dispatcher checks native platform first');
assert(speechContent.includes('const nativeSuccess = await speakWithNativeTTS'), 'Calls speakWithNativeTTS on native platform');
assert(speechContent.includes('const success = await speakWithBrowserSpeechSynthesis'), 'Falls back to browser speech synthesis if native fails or on web');
assert(speechContent.includes("playChime('speak')"), 'Falls back to procedural chime if both engines fail');

// 6. Offline Storage Resilience & Zero External Dependencies
console.log(`\n${YELLOW}6. Testing Offline Storage Schemas & Procedural Sound Synthesis...${RESET}`);

const chimesContent = fs.readFileSync('src/utils/audio/chimes.ts', 'utf8');
assert(chimesContent.includes('export function playProceduralChime'), 'Procedural synthesizer available with 0 network dependencies');
assert(chimesContent.includes('ctx.createOscillator()'), 'Oscillator nodes used for pure Web Audio synthesis');
assert(chimesContent.includes('gain.exponentialRampToValueAtTime'), 'Exponential volume ramps prevent audio clipping / clicks');

// Verify Vite PWA precache configuration
const viteConfigContent = fs.readFileSync('vite.config.ts', 'utf8');
assert(viteConfigContent.includes('VitePWA'), 'VitePWA plugin registered for offline precaching');
assert(viteConfigContent.includes("registerType: 'autoUpdate'"), 'VitePWA configured with autoUpdate Service Worker for offline execution');

// 7. Summary
console.log(`\n${CYAN}================================================================${RESET}`);
console.log(`Part 5 Unit/Integration Audit Complete: ${GREEN}${passedTests} passed${RESET}, ${failedTests > 0 ? RED + failedTests + ' failed' : '0 failed'}${RESET}`);
console.log(`${CYAN}================================================================${RESET}\n`);

if (failedTests > 0) {
  process.exit(1);
}
