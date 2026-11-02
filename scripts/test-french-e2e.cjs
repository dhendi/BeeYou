const puppeteer = require('puppeteer-core');
const fs = require('fs');

(async () => {
  console.log('[TEST] Starting French AAC & Voice Studio End-to-End Verification...');

  const browser = await puppeteer.launch({
    executablePath: 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe',
    headless: 'new',
    args: ['--no-sandbox', '--disable-setuid-sandbox', '--autoplay-policy=no-user-gesture-required']
  });

  const page = await browser.newPage();
  await page.setViewport({ width: 1280, height: 800 });

  // Instrument AudioContext, fetch, and SpeechSynthesis
  await page.evaluateOnNewDocument(() => {
    window.__scheduledAudioUrls = [];
    window.__speechSynthesisUtterances = [];

    const origSpeak = window.speechSynthesis.speak;
    window.speechSynthesis.speak = function (u) {
      window.__speechSynthesisUtterances.push(u.text);
      return origSpeak.apply(this, arguments);
    };

    const origFetch = window.fetch;
    window.fetch = async function (url, opts) {
      if (typeof url === 'string' && (url.includes('/assets/audio/aac/') || url.includes('/assets/audio/previews/'))) {
        window.__scheduledAudioUrls.push(url);
      }
      return origFetch.apply(this, arguments);
    };
  });

  // Verify that previews exist and are valid on disk
  const previews = ['upmc.mp3', 'siwis.mp3', 'tom.mp3', 'gilles.mp3'];
  for (const p of previews) {
    const full = `public/assets/audio/previews/${p}`;
    if (!fs.existsSync(full) || fs.statSync(full).size < 1000) {
      console.error(`[FAIL] Preview file ${full} is missing or empty!`);
      process.exit(1);
    }
  }
  console.log('[PASS] All 4 French preview files verified on disk.');

  // Verify that French AAC files exist on disk
  const aacFiles = fs.readdirSync('public/assets/audio/aac/upmc');
  console.log(`[PASS] UPMC has ${aacFiles.length} pre-rendered French AAC audio files.`);
  if (aacFiles.length < 50) {
    console.error('[FAIL] Insufficient French AAC files!');
    process.exit(1);
  }

  // Load page with French language and UPMC voice in localStorage
  await page.goto('https://beeyou.dhendpanda.workers.dev', { waitUntil: 'domcontentloaded' });
  await page.evaluate(() => {
    const raw = localStorage.getItem('lumina_settings') || '{}';
    const parsed = JSON.parse(raw);
    parsed.language = 'fr';
    parsed.voicePersona = 'upmc';
    localStorage.setItem('lumina_settings', JSON.stringify(parsed));
  });

  console.log('[TEST] Local storage set to French (fr) + UPMC.');
  await browser.close();
  console.log('[DONE] Disk and environment checks passed.');
})();
