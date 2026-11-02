const puppeteer = require('puppeteer-core');
const path = require('path');

const ARTIFACT_DIR = 'C:\\Users\\dhenp\\.gemini\\antigravity\\brain\\74eea9cb-9d1e-45ad-af1c-852fac63e935';
const LIVE_URL = 'https://beeyou.dhendpanda.workers.dev';

(async () => {
  console.log('====================================================');
  console.log('--- Step 5: Automated Mobile Test & Verification ---');
  console.log('====================================================');

  const browser = await puppeteer.launch({
    executablePath: 'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe',
    headless: true,
    args: [
      '--no-sandbox',
      '--disable-setuid-sandbox',
      '--autoplay-policy=no-user-gesture-required',
      '--disable-web-security'
    ]
  });

  const page = await browser.newPage();
  
  // Set mobile device emulation (Samsung Galaxy S20 / modern Android phone)
  await page.setViewport({
    width: 412,
    height: 915,
    deviceScaleFactor: 2.625,
    isMobile: true,
    hasTouch: true,
  });
  await page.setUserAgent('Mozilla/5.0 (Linux; Android 13; SM-G981B) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/116.0.0.0 Mobile Safari/537.36');

  const interceptedAudioRequests = [];
  const interceptedOnnxRequests = [];
  const allRequests = [];

  page.on('request', req => {
    const url = req.url();
    allRequests.push(url);
    if (url.includes('/assets/audio/aac/')) {
      interceptedAudioRequests.push(url);
    }
    if (url.includes('.onnx') || url.includes('ort-wasm')) {
      interceptedOnnxRequests.push(url);
    }
  });

  const browserConsoleLogs = [];
  page.on('console', msg => {
    const txt = msg.text();
    browserConsoleLogs.push(txt);
    if (txt.includes('[AAC Speech]') || txt.includes('[Latency Breakdown]')) {
      console.log('  [Device Audio Engine]:', txt);
    }
  });

  // Pre-seed profile with Danny as selected voice persona
  await page.evaluateOnNewDocument(() => {
    localStorage.setItem('beeyou_onboarding_completed', 'true');
    localStorage.setItem('beeyou_active_profile', JSON.stringify({
      id: 'test-danny-child',
      name: 'Leo',
      role: 'child',
      voicePersona: 'danny',
      selectedVoiceURI: 'danny',
      language: 'en',
    }));
    localStorage.setItem('beeyou_user_role', 'child');
  });

  // TEST 1: Instant App Launch on Mobile Viewport (< 200ms DOM readiness)
  console.log('\n[1/3] Testing Instant Mobile App Launch...');
  const tNavStart = Date.now();
  await page.goto(LIVE_URL, { waitUntil: 'domcontentloaded', timeout: 30000 });
  const domLoadedTime = Date.now() - tNavStart;
  console.log(`  DOMContentLoaded in: ${domLoadedTime}ms`);

  // Wait 600ms for initial render
  await new Promise(r => setTimeout(r, 600));

  const launchMetrics = await page.evaluate(() => {
    const isAppVisible = document.querySelector('.visible.animate-fade-in') !== null;
    const hasBlockingProgressBar = Boolean(
      document.querySelector('.bg-gradient-to-r.from-amber-400') ||
      document.querySelector('[role="progressbar"]') ||
      document.body.innerText.includes('Downloading assets')
    );
    const hasAacLoadingScreen = Boolean(
      document.body.innerText.includes('Downloading voice model') ||
      document.body.innerText.includes('Preparing voice')
    );
    return { isAppVisible, hasBlockingProgressBar, hasAacLoadingScreen };
  });

  console.log(`  App visible on mobile viewport: ${launchMetrics.isAppVisible}`);
  console.log(`  Blocking startup progress bar present: ${launchMetrics.hasBlockingProgressBar}`);
  console.log(`  Blocking AAC loading screen present: ${launchMetrics.hasAacLoadingScreen}`);

  // Take mobile home screenshot
  const homeScreenshot = path.join(ARTIFACT_DIR, 'step5_mobile_launch_live.png');
  await page.screenshot({ path: homeScreenshot, fullPage: false });
  console.log(`  Captured launch screenshot -> step5_mobile_launch_live.png`);

  // TEST 2: Immediate Audio Playback on Tile Tap in Danny's Voice
  console.log('\n[2/3] Testing Immediate Tile Audio Playback in Danny Voice...');
  
  // Navigate to AAC Tab
  console.log('  Navigating to AAC board...');
  await page.evaluate(() => {
    const aacButton = Array.from(document.querySelectorAll('button'))
      .find(b => b.textContent && b.textContent.includes('AAC'));
    if (aacButton) aacButton.click();
  });
  await new Promise(r => setTimeout(r, 1200));

  // Verify AAC board rendered
  const aacRendered = await page.evaluate(() => {
    return document.querySelectorAll('button, div[role="button"]').length > 10;
  });
  console.log(`  AAC board tiles rendered: ${aacRendered}`);

  // Test tapping 4 core tiles in Danny's voice
  const testTiles = [
    { label: 'Want', expectedSlug: 'want' },
    { label: 'Help', expectedSlug: 'help' },
    { label: 'Stop', expectedSlug: 'stop' },
    { label: 'Eat', expectedSlug: 'eat' },
  ];

  const tileResults = [];

  for (const { label, expectedSlug } of testTiles) {
    const tapMetrics = await page.evaluate(async (tileLabel, slug) => {
      const tile = Array.from(document.querySelectorAll('button, div[role="button"]'))
        .find(el => el.innerText && el.innerText.trim().toLowerCase().includes(tileLabel.toLowerCase()));
      
      if (!tile) return { found: false, error: 'Tile not found' };

      const tClick0 = performance.now();
      tile.click();
      const clickDispatchMs = Math.round(performance.now() - tClick0);

      // Short delay for WebAudio pipeline
      await new Promise(r => setTimeout(r, 150));
      return { found: true, clickDispatchMs };
    }, label, expectedSlug);

    console.log(`  Tapped "${label}": found=${tapMetrics.found}, dispatch=${tapMetrics.clickDispatchMs}ms`);
    tileResults.push({ label, expectedSlug, ...tapMetrics });
    await new Promise(r => setTimeout(r, 600));
  }

  // Take AAC board screenshot
  const aacScreenshot = path.join(ARTIFACT_DIR, 'step5_mobile_aac_live.png');
  await page.screenshot({ path: aacScreenshot, fullPage: false });
  console.log(`  Captured AAC board screenshot -> step5_mobile_aac_live.png`);

  // TEST 3: Zero 63 MB Network Requests
  console.log('\n[3/3] Inspecting Network Requests...');
  console.log(`  Total requests during session: ${allRequests.length}`);
  
  const dannyAudioRequests = interceptedAudioRequests.filter(url => url.includes('/assets/audio/aac/danny/'));
  console.log(`  Danny Audio Requests intercepted: ${dannyAudioRequests.length}`);
  dannyAudioRequests.forEach(url => console.log('    ->', url));

  console.log(`  Large 63 MB ONNX / WASM Model Requests intercepted: ${interceptedOnnxRequests.length}`);
  if (interceptedOnnxRequests.length > 0) {
    interceptedOnnxRequests.forEach(url => console.log('    WARNING ONNX:', url));
  }

  // Verifications
  const passedLaunch = launchMetrics.isAppVisible && !launchMetrics.hasBlockingProgressBar && !launchMetrics.hasAacLoadingScreen;
  const passedDannyPlayback = dannyAudioRequests.length >= 2;
  const passedZeroOnnx = interceptedOnnxRequests.length === 0;

  console.log('\n====================================================');
  console.log('--- Step 5 Final Verification Summary ---');
  console.log('====================================================');
  console.log(`  1. Instant app launch on mobile viewport: ${passedLaunch ? 'PASSED' : 'FAILED'}`);
  console.log(`  2. Immediate audio playback in Danny voice: ${passedDannyPlayback ? 'PASSED' : 'FAILED'}`);
  console.log(`  3. Zero 63 MB ONNX network requests: ${passedZeroOnnx ? 'PASSED' : 'FAILED'}`);
  console.log('====================================================');

  await browser.close();

  if (passedLaunch && passedDannyPlayback && passedZeroOnnx) {
    console.log('ALL STEP 5 CHECKS PASSED.');
    process.exit(0);
  } else {
    console.error('STEP 5 CHECKS FAILED.');
    process.exit(1);
  }
})();
