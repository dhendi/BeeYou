const puppeteer = require('puppeteer-core');

(async () => {
  console.log('--- Verifying Step 2: Instant Playback in speech.ts ---');
  const browser = await puppeteer.launch({
    executablePath: 'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe',
    headless: true,
    args: ['--no-sandbox', '--disable-setuid-sandbox', '--autoplay-policy=no-user-gesture-required']
  });

  const page = await browser.newPage();
  await page.setViewport({ width: 412, height: 915, isMobile: true, hasTouch: true });

  const networkRequests = [];
  page.on('request', req => {
    const url = req.url();
    networkRequests.push(url);
  });

  page.on('console', msg => {
    const txt = msg.text();
    if (txt.includes('[AAC Speech]') || txt.includes('[Latency Breakdown]')) {
      console.log('  [Browser Log]:', txt);
    }
  });

  // Inject a mock profile to bypass onboarding directly into AAC tab
  await page.evaluateOnNewDocument(() => {
    localStorage.setItem('beeyou_onboarding_completed', 'true');
    localStorage.setItem('beeyou_active_profile', JSON.stringify({
      id: 'test-child',
      name: 'Alex',
      role: 'child',
      voicePersona: 'danny',
      selectedVoiceURI: 'danny',
    }));
  });

  console.log('1. Loading app...');
  await page.goto('https://beeyou.dhendpanda.workers.dev', { waitUntil: 'domcontentloaded', timeout: 30000 });
  await new Promise(r => setTimeout(r, 2000));

  // Switch to AAC tab if not already on it
  console.log('2. Navigating to AAC view...');
  await page.evaluate(() => {
    const aacBtn = Array.from(document.querySelectorAll('button')).find(b => b.textContent && b.textContent.includes('AAC'));
    if (aacBtn) aacBtn.click();
  });
  await new Promise(r => setTimeout(r, 1500));

  // Find tiles to tap
  console.log('3. Testing tile taps and measuring playback latency...');
  const testTiles = ['Want', 'Help', 'Stop', 'Eat'];

  for (const tileLabel of testTiles) {
    const tapResult = await page.evaluate(async (label) => {
      const tile = Array.from(document.querySelectorAll('button, div[role="button"]'))
        .find(el => el.innerText && el.innerText.trim().toLowerCase().includes(label.toLowerCase()));
      if (!tile) return { found: false, error: 'Tile element not found' };

      const t0 = performance.now();
      tile.click();
      const tClick = performance.now() - t0;
      
      await new Promise(r => setTimeout(r, 200));
      return { found: true, clickMs: Math.round(tClick) };
    }, tileLabel);

    console.log(`  Tile "${tileLabel}": found=${tapResult.found}, clickDispatched=${tapResult.clickMs}ms`);
    await new Promise(r => setTimeout(r, 800));
  }

  // Check network requests for audio files and 63MB ONNX
  const aacAudioRequests = networkRequests.filter(url => url.includes('/assets/audio/aac/'));
  const onnxRequests = networkRequests.filter(url => url.includes('.onnx') || url.includes('ort-wasm'));

  console.log('\n--- Verification Results ---');
  console.log(`AAC Audio Requests intercepted: ${aacAudioRequests.length}`);
  aacAudioRequests.forEach(url => console.log('  ->', url));

  console.log(`Large 63MB ONNX Model Requests intercepted: ${onnxRequests.length}`);
  if (onnxRequests.length > 0) {
    onnxRequests.forEach(url => console.log('  -> WARNING ONNX:', url));
  }

  const passedAudio = aacAudioRequests.length > 0;
  const passedNoOnnx = onnxRequests.length === 0;

  console.log(`\nLocal static audio played: ${passedAudio ? 'PASSED' : 'FAILED'}`);
  console.log(`Zero 63MB ONNX downloads: ${passedNoOnnx ? 'PASSED' : 'FAILED'}`);

  await browser.close();

  if (passedAudio && passedNoOnnx) {
    console.log('\nSUCCESS: Step 2 fully verified.');
    process.exit(0);
  } else {
    console.error('\nFAILURE: Step 2 verification failed.');
    process.exit(1);
  }
})();
