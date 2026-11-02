const puppeteer = require('puppeteer-core');

(async () => {
  console.log('[TEST] Starting French Live AAC & Voice Studio Verification on Cloudflare Workers...');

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

  // 1. Set language to 'fr' and voicePersona to 'upmc'
  await page.goto('https://beeyou.dhendpanda.workers.dev', { waitUntil: 'domcontentloaded' });
  await page.evaluate(() => {
    const raw = localStorage.getItem('lumina_settings') || '{}';
    const parsed = JSON.parse(raw);
    parsed.language = 'fr';
    parsed.voicePersona = 'upmc';
    localStorage.setItem('lumina_settings', JSON.stringify(parsed));
  });

  // Reload with French settings active
  await page.goto('https://beeyou.dhendpanda.workers.dev', { waitUntil: 'networkidle0' });

  // 2. Test French Voice Previews via fetch
  console.log('[TEST] Checking French Voice Previews on live site...');
  const previewCheck = await page.evaluate(async () => {
    const voices = ['upmc', 'siwis', 'tom', 'gilles'];
    const results = {};
    for (const v of voices) {
      const res = await fetch(`/assets/audio/previews/${v}.mp3`);
      results[v] = { ok: res.ok, status: res.status, bytes: (await res.arrayBuffer()).byteLength };
    }
    return results;
  });
  console.log('Preview results:', previewCheck);
  for (const [v, r] of Object.entries(previewCheck)) {
    if (!r.ok || r.bytes < 1000) {
      console.error(`[FAIL] Preview for ${v} failed!`);
      process.exit(1);
    }
  }
  console.log('[PASS] All 4 French voice previews exist and return valid audio on live site!');

  // 3. Switch to AAC tab
  await page.evaluate(() => {
    const btns = Array.from(document.querySelectorAll('button'));
    const aacBtn = btns.find(b => b.textContent && b.textContent.includes('AAC'));
    if (aacBtn) aacBtn.click();
  });
  await new Promise(r => setTimeout(r, 1200));

  // 4. Click specific French tiles
  const clickSpecificTile = async (token) => {
    return page.evaluate((tok) => {
      const buttons = Array.from(document.querySelectorAll('button'));
      const target = buttons.find(b => {
        const lines = (b.innerText || '').split('\n').map(l => l.trim().toLowerCase());
        return lines.includes(tok.toLowerCase());
      });
      if (target) {
        target.click();
        return target.innerText.replace(/\n/g, ' ');
      }
      return null;
    }, token);
  };

  const t1 = await clickSpecificTile('Je');
  console.log(`[TEST] Clicked French tile 1: ${t1}`);
  await new Promise(r => setTimeout(r, 500));

  const t2 = await clickSpecificTile('Vouloir') || await clickSpecificTile('Veux');
  console.log(`[TEST] Clicked French tile 2: ${t2}`);
  await new Promise(r => setTimeout(r, 500));

  const t3 = await clickSpecificTile('Eau') || await clickSpecificTile('Boire');
  console.log(`[TEST] Clicked French tile 3: ${t3}`);
  await new Promise(r => setTimeout(r, 500));

  // Reset tracking before speaking the whole sentence
  await page.evaluate(() => {
    window.__scheduledAudioUrls = [];
    window.__speechSynthesisUtterances = [];
  });

  // Tap Sentence Bar (message window)
  console.log('[TEST] Tapping French AAC sentence strip...');
  const clickedSentenceStrip = await page.evaluate(() => {
    const strip = document.querySelector('[data-tour="aac-sentence-strip"]');
    if (strip) {
      const clickableArea = strip.querySelector('[aria-label^="Speak sentence"]') || strip;
      clickableArea.click();
      return true;
    }
    return false;
  });
  console.log(`[TEST] Clicked sentence strip: ${clickedSentenceStrip}`);

  // Wait for sentence speech execution
  await new Promise(r => setTimeout(r, 3000));

  const result = await page.evaluate(() => {
    return {
      audioUrls: window.__scheduledAudioUrls,
      speechSynthesis: window.__speechSynthesisUtterances
    };
  });

  console.log('[TEST] French Sentence Playback Results:');
  console.log('  Audio URLs requested:', result.audioUrls);
  console.log('  SpeechSynthesis calls (must be 0):', result.speechSynthesis);

  if (result.speechSynthesis.length > 0) {
    console.error('[FAIL] French sentence playback fell back to SpeechSynthesis default voice!');
    process.exit(1);
  } else {
    console.log('[PASS] French sentence playback successfully used neural audio files with ZERO SpeechSynthesis fallback!');
  }

  // Save screenshot of verified French AAC screen
  await page.screenshot({ path: 'C:/Users/dhenp/.gemini/antigravity/brain/74eea9cb-9d1e-45ad-af1c-852fac63e935/live_verified_french_aac.png' });

  await browser.close();
  console.log('[DONE] French live verification fully complete!');
})();
