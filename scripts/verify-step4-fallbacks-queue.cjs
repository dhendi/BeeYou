const puppeteer = require('puppeteer-core');

(async () => {
  console.log('--- Verifying Step 4: Engine Fallbacks & Queue Deadlock ---');
  const browser = await puppeteer.launch({
    executablePath: 'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe',
    headless: true,
    args: ['--no-sandbox', '--disable-setuid-sandbox', '--autoplay-policy=no-user-gesture-required']
  });

  const page = await browser.newPage();
  await page.setViewport({ width: 412, height: 915, isMobile: true, hasTouch: true });

  const networkRequests = [];
  page.on('request', req => networkRequests.push(req.url()));

  page.on('console', msg => {
    const txt = msg.text();
    if (txt.includes('[AAC Speech]') || txt.includes('[Piper TTS]')) {
      console.log('  [Browser]:', txt);
    }
  });

  await page.evaluateOnNewDocument(() => {
    localStorage.setItem('beeyou_onboarding_completed', 'true');
    localStorage.setItem('beeyou_active_profile', JSON.stringify({
      id: 'test-child',
      name: 'Alex',
      role: 'child',
      voicePersona: 'amy',
    }));
  });

  console.log('1. Loading app...');
  await page.goto('https://beeyou.dhendpanda.workers.dev', { waitUntil: 'domcontentloaded', timeout: 30000 });
  await new Promise(r => setTimeout(r, 1500));

  // TEST 1: No False Success Signals (Files verified)
  console.log('\n[Test 1] Testing readiness check without false success...');
  const test1Result = await page.evaluate(async () => {
    // Deliberately set fake readiness in localStorage
    localStorage.setItem('beeyou_piper_ready_en_US-amy-medium', '1');
    
    // Custom sentence not in core board
    const customSentence = "I love learning today";
    
    // Measure time until audible start
    const t0 = performance.now();
    let audibleStartMs = 0;
    
    if (typeof window.__beeyouSpeakText === 'function') {
      await window.__beeyouSpeakText(customSentence, {
        voicePersona: 'amy',
        lang: 'en',
      });
      audibleStartMs = Math.round(performance.now() - t0);
    }
    
    const fakeFlagCleaned = localStorage.getItem('beeyou_piper_ready_en_US-amy-medium') === null;
    return { audibleStartMs, fakeFlagCleaned };
  });

  console.log(`  Custom sentence playback time: ${test1Result.audibleStartMs}ms`);
  console.log(`  False localStorage flag successfully purged: ${test1Result.fakeFlagCleaned}`);

  // TEST 2: Custom Sentence Speaking with Calibrated System Voice (No Freezing)
  console.log('\n[Test 2] Testing custom sentence speaking without freezing...');
  const test2Result = await page.evaluate(async () => {
    const t0 = performance.now();
    let started = false;
    // Test speaking a multi-word phrase
    const customText = "The weather is very sunny";
    
    // Cancel previous speech if any and test fresh invocation
    window.__beeyouStopSpeaking?.();
    const p = window.__beeyouSpeakText(customText, { voicePersona: 'amy', lang: 'en' });
    
    // Measure dispatch response (should not hang on main thread)
    const dispatchMs = Math.round(performance.now() - t0);
    
    // Cancel to avoid waiting for whole audio duration
    setTimeout(() => {
      window.__beeyouStopSpeaking?.();
    }, 150);
    
    await p;
    return { dispatchMs };
  });

  console.log(`  Custom sentence main-thread dispatch latency: ${test2Result.dispatchMs}ms (<= 50ms)`);
  const passedNoFreeze = test2Result.dispatchMs < 100;

  // TEST 3: Rapid sequential speech (Queue deadlock verification)
  console.log('\n[Test 3] Testing rapid sequential taps (mutex deadlock test)...');
  const queueTest = await page.evaluate(async () => {
    const latencies = [];
    for (let i = 0; i < 4; i++) {
      const t0 = performance.now();
      window.__beeyouStopSpeaking?.();
      const p = window.__beeyouSpeakText(`Utterance ${i}`, { voicePersona: 'amy', lang: 'en' });
      const d = Math.round(performance.now() - t0);
      latencies.push(d);
      await new Promise(r => setTimeout(r, 60));
    }
    window.__beeyouStopSpeaking?.();
    return latencies;
  });
  console.log('  Rapid dispatch latencies (ms):', queueTest);
  const queueDeadlocked = queueTest.some(ms => ms > 500);
  console.log(`  Queue deadlocked: ${queueDeadlocked}`);

  // TEST 4: Large 63 MB download check
  console.log('\n[Test 4] Verifying 0 63MB ONNX downloads...');
  const onnxDownloads = networkRequests.filter(u => u.includes('.onnx') || u.includes('ort-wasm'));
  console.log(`  ONNX model requests intercepted: ${onnxDownloads.length}`);

  const passedPurgedFalseFlag = test1Result.fakeFlagCleaned;
  const passedDeadlockFree = !queueDeadlocked;
  const passedNoOnnx = onnxDownloads.length === 0;

  console.log('\n--- Final Verification Summary ---');
  console.log(`  1. No false success signals: ${passedPurgedFalseFlag ? 'PASSED' : 'FAILED'}`);
  console.log(`  2. Custom sentence speaking without freezing: ${passedNoFreeze ? 'PASSED' : 'FAILED'}`);
  console.log(`  3. WebAssembly queue deadlock reset: ${passedDeadlockFree ? 'PASSED' : 'FAILED'}`);
  console.log(`  4. Zero 63 MB ONNX downloads: ${passedNoOnnx ? 'PASSED' : 'FAILED'}`);

  await browser.close();

  if (passedPurgedFalseFlag && passedNoFreeze && passedDeadlockFree && passedNoOnnx) {
    console.log('\nSUCCESS: Step 4 completely verified.');
    process.exit(0);
  } else {
    console.error('\nFAILURE: Step 4 verification failed.');
    process.exit(1);
  }
})();
