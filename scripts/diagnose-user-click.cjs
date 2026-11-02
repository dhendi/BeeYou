const puppeteer = require('puppeteer-core');

const LIVE_URL = 'https://beeyou.dhendpanda.workers.dev';

(async () => {
  console.log('--- Diagnosing Live App Tile Clicks and Audio Playback ---');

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
  await page.setViewport({ width: 412, height: 915, isMobile: true, hasTouch: true });

  const allLogs = [];
  page.on('console', msg => {
    const text = msg.text();
    allLogs.push(`[CONSOLE ${msg.type().toUpperCase()}] ${text}`);
    console.log(`[PAGE ${msg.type().toUpperCase()}]`, text);
  });
  page.on('pageerror', err => {
    allLogs.push(`[PAGE ERROR] ${err.message}\n${err.stack}`);
    console.error(`[PAGE ERROR]`, err.message);
  });

  page.on('requestfailed', req => {
    console.error(`[REQ FAILED] ${req.method()} ${req.url()} - ${req.failure()?.errorText}`);
  });

  page.on('response', res => {
    const url = res.url();
    if (url.includes('/assets/audio/') || url.includes('/api/')) {
      console.log(`[HTTP ${res.status()}] ${url} (${res.headers()['content-type']})`);
    }
  });

  console.log('Loading page:', LIVE_URL);
  await page.goto(LIVE_URL, { waitUntil: 'networkidle2' });

  // 1. Check initial state & what is on screen
  const pageState = await page.evaluate(() => {
    return {
      title: document.title,
      bodyTextSnippet: document.body.innerText.slice(0, 300),
      buttonsCount: document.querySelectorAll('button').length,
      buttonsText: Array.from(document.querySelectorAll('button')).map(b => (b.innerText || '').trim()).filter(Boolean).slice(0, 20),
      audioContextState: window.AudioContext ? 'supported' : 'none'
    };
  });
  console.log('Page initial state:', pageState);

  // 2. Direct test: call speakText('Want') directly from page context!
  console.log('\n--- Calling window.__beeyouSpeakText("Want") directly ---');
  const directSpeakResult = await page.evaluate(async () => {
    try {
      if (typeof window.__beeyouSpeakText !== 'function') {
        return { error: '__beeyouSpeakText is not on window!' };
      }
      const t0 = performance.now();
      await window.__beeyouSpeakText('Want', { force: true });
      return { success: true, elapsedMs: Math.round(performance.now() - t0) };
    } catch (e) {
      return { error: e.message, stack: e.stack };
    }
  });
  console.log('Direct speakText result:', directSpeakResult);

  // 3. Navigate to AAC if not there and find tiles
  console.log('\n--- Navigating to AAC and finding Want/Help tiles ---');
  await page.evaluate(() => {
    const btn = Array.from(document.querySelectorAll('button'))
      .find(b => (b.innerText || '').includes('AAC'));
    if (btn) btn.click();
  });
  await new Promise(r => setTimeout(r, 1200));

  const tilesOnScreen = await page.evaluate(() => {
    const all = Array.from(document.querySelectorAll('button, div[role="button"]'));
    return all.map(el => (el.innerText || '').trim()).filter(t => t.length > 0 && t.length < 30).slice(0, 30);
  });
  console.log('Tiles found on AAC board:', tilesOnScreen);

  // 4. Tap the "Want" tile directly in DOM
  console.log('\n--- Clicking the "Want" tile in DOM ---');
  const clickTileResult = await page.evaluate(async () => {
    const all = Array.from(document.querySelectorAll('button, div[role="button"]'));
    const wantTile = all.find(el => (el.innerText || '').trim().toLowerCase() === 'want');
    if (!wantTile) {
      return { found: false, availableButtons: all.map(b => (b.innerText || '').trim()).slice(0, 15) };
    }

    wantTile.click();
    await new Promise(r => setTimeout(r, 1500));
    return { found: true, clicked: true };
  });
  console.log('Click tile result:', clickTileResult);

  // 5. Test audio element / WebAudio output in browser
  console.log('\n--- Checking WebAudio and Audio element output ---');
  const audioContextReport = await page.evaluate(() => {
    const reports = {};
    if (window.__beeyouAudioContext) {
      const ctx = window.__beeyouAudioContext;
      reports.ctxState = ctx.state;
      reports.sampleRate = ctx.sampleRate;
    }
    return reports;
  });
  console.log('Audio Context Report:', audioContextReport);

  await browser.close();
  console.log('\n--- Diagnosis Complete ---');
})().catch(console.error);
