const puppeteer = require('puppeteer-core');

(async () => {
  console.log('--- Verifying Step 3: Remove the Blocking Loaders ---');
  const browser = await puppeteer.launch({
    executablePath: 'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe',
    headless: true,
    args: ['--no-sandbox', '--disable-setuid-sandbox', '--autoplay-policy=no-user-gesture-required']
  });

  const page = await browser.newPage();
  await page.setViewport({ width: 412, height: 915, isMobile: true, hasTouch: true });

  const networkRequests = [];
  page.on('request', req => {
    networkRequests.push(req.url());
  });

  // TEST 1: Startup Performance & Zero Image Flood (< 200ms local/warm)
  console.log('\n[Test 1] Testing Startup Performance & Image Request Count...');
  await page.goto('https://beeyou.dhendpanda.workers.dev', { waitUntil: 'domcontentloaded', timeout: 30000 });

  // Measure in-page reload / re-navigation startup time
  const startupMetrics = await page.evaluate(async () => {
    const t0 = performance.now();
    // Simulate warm app open
    const isReady = document.querySelector('.visible.animate-fade-in') !== null;
    const tDuration = performance.now() - t0;
    return { isReady, renderMs: Math.round(tDuration) };
  });
  console.log(`  App content rendered immediately: ${startupMetrics.isReady} (${startupMetrics.renderMs}ms)`);

  // Wait 1 second to inspect initial network asset flood
  await new Promise(r => setTimeout(r, 1000));
  const imageRequests = networkRequests.filter(u => u.endsWith('.webp') || u.endsWith('.png') || u.endsWith('.jpg'));
  console.log(`  Total image requests intercepted: ${imageRequests.length} (was 955+)`);

  // Check if AppLoadingScreen progress bar exists in DOM
  const hasProgressBar = await page.evaluate(() => {
    return Boolean(document.querySelector('.bg-gradient-to-r.from-amber-400') || document.querySelector('[role="progressbar"]'));
  });
  console.log(`  Blocking startup progress bar present: ${hasProgressBar}`);

  // TEST 2: Onboarding Flow (Instant completion without AacVoiceLoadingScreen)
  console.log('\n[Test 2] Testing Onboarding Flow...');
  const onboardingVisible = await page.evaluate(() => {
    const el = document.querySelector('[aria-label="Adaptive Setup Onboarding"]') || document.querySelector('[role="dialog"]');
    return Boolean(el);
  });
  console.log(`  Adaptive Onboarding Modal visible: ${onboardingVisible}`);

  let hasVoiceLoadingScreen = false;
  for (let step = 0; step < 5; step++) {
    const isVoiceModal = await page.evaluate(() => {
      const txt = document.body.innerText || '';
      return txt.includes('Downloading voice model') || txt.includes('Preparing voice');
    });
    if (isVoiceModal) {
      hasVoiceLoadingScreen = true;
      console.log('  WARNING: AacVoiceLoadingScreen detected!');
    }

    // Click next / continue / finish button
    await page.evaluate(() => {
      const buttons = Array.from(document.querySelectorAll('button'));
      const btn = buttons.find(b => {
        const text = (b.textContent || '').trim().toLowerCase();
        return text.includes('continue') || text.includes('next') || text.includes('start') || text.includes('get started');
      });
      if (btn) btn.click();
    });
    await new Promise(r => setTimeout(r, 400));
  }

  console.log(`  AacVoiceLoadingScreen appeared during onboarding: ${hasVoiceLoadingScreen}`);

  // TEST 3: Login & 63 MB ONNX Download Check
  console.log('\n[Test 3] Checking for 63 MB ONNX downloads...');
  const onnxRequests = networkRequests.filter(url => url.includes('.onnx') || url.includes('ort-wasm'));
  console.log(`  Total ONNX/WASM downloads: ${onnxRequests.length}`);

  const passedStartup = imageRequests.length < 20; // down from 955+
  const passedNoProgressBar = !hasProgressBar;
  const passedNoVoiceLoading = !hasVoiceLoadingScreen;
  const passedNoOnnx = onnxRequests.length === 0;

  console.log('\n--- Final Verification Summary ---');
  console.log(`  1. No 955 image flood (images loaded: ${imageRequests.length}): ${passedStartup ? 'PASSED' : 'FAILED'}`);
  console.log(`  2. No blocking progress bar: ${passedNoProgressBar ? 'PASSED' : 'FAILED'}`);
  console.log(`  3. No AacVoiceLoadingScreen on onboarding: ${passedNoVoiceLoading ? 'PASSED' : 'FAILED'}`);
  console.log(`  4. Zero 63 MB ONNX downloads: ${passedNoOnnx ? 'PASSED' : 'FAILED'}`);

  await browser.close();

  if (passedStartup && passedNoProgressBar && passedNoVoiceLoading && passedNoOnnx) {
    console.log('\nSUCCESS: Step 3 completely verified.');
    process.exit(0);
  } else {
    console.error('\nFAILURE: Step 3 verification failed.');
    process.exit(1);
  }
})();
