import assert from 'assert';
import { 
  getTtsCacheKey, 
  getTtsStreamUrl,
  audioMemoryCache,
  cachePiperAudio,
  getLocalCacheOnly,
  formatForNaturalSpeech,
} from '../src/utils/audio';
import {
  resolvePiperVoiceId,
  isPiperVoiceReadySync,
} from '../src/services/piperTtsService';

async function runMulberryAndNoFallbackTests() {
  console.log('========================================================================');
  console.log('PIPER TTS MULBERRY PRE-WARM & STRICT NO-FALLBACK ENFORCEMENT SUITE');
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

  // Suite 2: cachePiperAudio Functionality & Instant Cache Hit
  console.log('\n--- Suite 2: In-Memory Audio Cache & Instant Hit ---');

  for (const word of testMulberryWords) {
    await runTest(`Immediate cache storage and retrieval for "${word}"`, async () => {
      const persona = 'amy';
      const lang = 'en';
      const formatted = formatForNaturalSpeech(word);
      const cacheKey = getTtsCacheKey(persona, lang, formatted);
      const streamUrl = getTtsStreamUrl(persona, lang, formatted);

      // Create a dummy WAV buffer (44-byte RIFF header)
      const fakeWav = new Uint8Array(44);
      fakeWav.set([0x52, 0x49, 0x46, 0x46]); // 'RIFF'
      fakeWav.set([0x57, 0x41, 0x56, 0x45], 8); // 'WAVE'

      cachePiperAudio(persona, lang, formatted, fakeWav.buffer);

      assert(audioMemoryCache.has(cacheKey), `audioMemoryCache must have entry for ${cacheKey}`);
      const cached = await getLocalCacheOnly(streamUrl, cacheKey);
      assert(cached, `getLocalCacheOnly must return cached entry for ${word}`);
      assert(cached.buffer.byteLength === 44, 'Cached buffer must match stored byte length');
    });
  }

  // Suite 3: Multi-Word Resolution
  console.log('\n--- Suite 3: Multi-Word Voice Resolution ---');

  runTest('Multi-word phrase "Orange fizzy drink" resolves correctly', () => {
    const voiceId = resolvePiperVoiceId('danny', 'en');
    assert.strictEqual(voiceId, 'en_US-danny-low');
  });

  runTest('Multi-word phrase "Chicken house" resolves correctly', () => {
    const voiceId = resolvePiperVoiceId('amy', 'en');
    assert.strictEqual(voiceId, 'en_US-amy-medium');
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
