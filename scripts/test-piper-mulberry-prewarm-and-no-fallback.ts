import assert from 'assert';
import { 
  getTtsCacheKey, 
  getTtsStreamUrl,
  audioMemoryCache,
  cachePiperAudio,
  getLocalCacheOnly,
  formatForNaturalSpeech,
  cancelBackgroundPrewarming,
} from '../src/utils/audio';
import {
  resolvePiperVoiceId,
  isPiperVoiceReadySync,
} from '../src/services/piperTtsService';

async function runMulberryAndNoFallbackTests() {
  console.log('========================================================================');
  console.log('PIPER TTS MULBERRY PRE-WARM, HOMEPAGE & TRANSLATED VOICES SUITE');
  console.log('========================================================================\n');

  let passed = 0;
  let total = 0;

  function runTest(name: string, fn: () => void | Promise<void>) {
    total++;
    try {
      const res = fn();
      if (res instanceof Promise) {
        return res.then(() => {
          console.log(`  [PASS] ${name}`);
          passed++;
        }).catch((err) => {
          console.error(`  [FAIL] ${name}:`, err?.message || err);
        });
      }
      console.log(`  [PASS] ${name}`);
      passed++;
    } catch (err: any) {
      console.error(`  [FAIL] ${name}:`, err?.message || err);
    }
  }

  // Suite 1: Mulberry Symbols Formatting & Cache Key Consistency
  console.log('--- Suite 1: Mulberry Symbols Cache Key Consistency ---');
  
  const testMulberryWords = [
    'Paint',
    'Orange fizzy drink',
    'Chicken house',
    'Scoop',
    'Orange'
  ];

  for (const word of testMulberryWords) {
    runTest(`Cache key consistency for Mulberry word: "${word}"`, () => {
      const formatted = formatForNaturalSpeech(word);
      assert(formatted, 'Formatted text must not be empty');
      const persona = 'ryan';
      const lang = 'en';
      const key1 = getTtsCacheKey(persona, lang, formatted);
      const key2 = getTtsCacheKey(persona, lang, formatForNaturalSpeech(word));
      assert.strictEqual(key1, key2, 'Keys from pre-warm and tile click must match identically');
      assert(key1.includes('ryan'), 'Key must contain selected persona');
    });
  }

  // Suite 2: Homepage Phrases Verification
  console.log('\n--- Suite 2: Homepage Phrases Verification ---');

  const homepagePhrases = [
    'I want food',
    'I want a drink',
    'I want to play',
    'Go somewhere',
    'How I feel',
    'I need a break',
    'I want this',
    'I need help',
    'Please stop'
  ];

  for (const phrase of homepagePhrases) {
    await runTest(`Homepage phrase immediate cache & retrieval: "${phrase}"`, async () => {
      const persona = 'amy';
      const lang = 'en';
      const formatted = formatForNaturalSpeech(phrase);
      const cacheKey = getTtsCacheKey(persona, lang, formatted);
      const streamUrl = getTtsStreamUrl(persona, lang, formatted);

      const fakeWav = new Uint8Array(44);
      fakeWav.set([0x52, 0x49, 0x46, 0x46]); // 'RIFF'
      fakeWav.set([0x57, 0x41, 0x56, 0x45], 8); // 'WAVE'

      cachePiperAudio(persona, lang, formatted, fakeWav.buffer);

      assert(audioMemoryCache.has(cacheKey), `audioMemoryCache must have entry for ${cacheKey}`);
      const cached = await getLocalCacheOnly(streamUrl, cacheKey);
      assert(cached, `getLocalCacheOnly must return cached entry for ${phrase}`);
      assert(cached.buffer.byteLength === 44, 'Cached buffer must match stored byte length');
    });
  }

  // Suite 3: Translated Voice Personas Resolution (Piper)
  console.log('\n--- Suite 3: Translated Voices Resolution (Piper Supported) ---');

  const translatedPersonas = [
    { persona: 'claude', lang: 'es', expected: 'es_MX-claude-high' },
    { persona: 'davefx', lang: 'es', expected: 'es_ES-davefx-medium' },
    { persona: 'upmc', lang: 'fr', expected: 'fr_FR-upmc-medium' },
    { persona: 'gilles', lang: 'fr', expected: 'fr_FR-gilles-low' },
    { persona: 'thorsten', lang: 'de', expected: 'de_DE-thorsten-medium' },
    { persona: 'paola', lang: 'it', expected: 'it_IT-paola-medium' },
    { persona: 'faber', lang: 'pt', expected: 'pt_BR-faber-medium' },
    { persona: 'irina', lang: 'ru', expected: 'ru_RU-irina-medium' },
    { persona: 'vais', lang: 'vi', expected: 'vi_VN-vais1000-medium' },
    { persona: 'rapunzelina', lang: 'el', expected: 'el_GR-rapunzelina-low' },
    { persona: 'xiaobei', lang: 'zh', expected: 'zh_CN-huayan-medium' },
  ];

  for (const { persona, lang, expected } of translatedPersonas) {
    runTest(`Translated voice resolution: ${persona} (${lang}) -> ${expected}`, () => {
      const voiceId = resolvePiperVoiceId(persona, lang);
      assert.strictEqual(voiceId, expected, `Voice for ${persona} (${lang}) must resolve to ${expected}`);
    });
  }

  // Suite 4: Non-Piper Languages (Japanese, Korean, System)
  console.log('\n--- Suite 4: Non-Piper Languages (Browser Speech Fallback) ---');

  runTest('Japanese Haruto persona correctly yields empty string for Piper routing', () => {
    const voiceId = resolvePiperVoiceId('haruto', 'ja');
    assert.strictEqual(voiceId, '', 'Haruto must route to browser speech (empty Piper voice)');
  });

  runTest('Japanese Sakura persona correctly yields empty string for Piper routing', () => {
    const voiceId = resolvePiperVoiceId('sakura', 'ja');
    assert.strictEqual(voiceId, '', 'Sakura must route to browser speech (empty Piper voice)');
  });

  runTest('Korean Minjun persona correctly yields empty string for Piper routing', () => {
    const voiceId = resolvePiperVoiceId('minjun', 'ko');
    assert.strictEqual(voiceId, '', 'Minjun must route to browser speech (empty Piper voice)');
  });

  runTest('Korean Seo-yeon persona correctly yields empty string for Piper routing', () => {
    const voiceId = resolvePiperVoiceId('seo-yeon', 'ko');
    assert.strictEqual(voiceId, '', 'Seo-yeon must route to browser speech (empty Piper voice)');
  });

  // Suite 5: Preemption & Cancellation
  console.log('\n--- Suite 5: Preemption & Cancellation ---');

  runTest('cancelBackgroundPrewarming can be called safely without error', () => {
    assert.doesNotThrow(() => {
      cancelBackgroundPrewarming();
    });
  });

  console.log('\n========================================================================');
  console.log(`Results: ${passed} passed, ${total - passed} failed`);
  console.log('========================================================================\n');

  if (passed !== total) {
    process.exit(1);
  }
}

runMulberryAndNoFallbackTests().catch((err) => {
  console.error('Fatal test error:', err);
  process.exit(1);
});
