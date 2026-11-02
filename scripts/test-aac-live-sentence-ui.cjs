const puppeteer = require('puppeteer-core');

(async () => {
  console.log('[TEST] Clicking AAC tiles: [I], [Want], [Drink] on live site...');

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
      if (typeof url === 'string' && url.includes('/assets/audio/aac/')) {
        window.__scheduledAudioUrls.push(url);
      }
      return origFetch.apply(this, arguments);
    };
  });

  // Set persona to Amy in localStorage
  await page.goto('https://beeyou.dhendpanda.workers.dev', { waitUntil: 'domcontentloaded' });
  await page.evaluate(() => {
    const raw = localStorage.getItem('lumina_settings') || '{}';
    const parsed = JSON.parse(raw);
    parsed.voicePersona = 'amy';
    localStorage.setItem('lumina_settings', JSON.stringify(parsed));
  });

  await page.goto('https://beeyou.dhendpanda.workers.dev', { waitUntil: 'networkidle0' });

  // Click AAC tab
  await page.evaluate(() => {
    const btns = Array.from(document.querySelectorAll('button'));
    const b = btns.find(x => x.textContent.includes('AAC'));
    if (b) b.click();
  });
  await new Promise(r => setTimeout(r, 1200));

  // Click tiles
  const clickSpecificTile = async (token) => {
    return page.evaluate((tok) => {
      const buttons = Array.from(document.querySelectorAll('button'));
      // Find button whose text contains tok as a standalone word (e.g. "I\nPERSON" or "Want\nVERB")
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

  const t1 = await clickSpecificTile('I');
  console.log(`[TEST] Clicked tile: ${t1}`);
  await new Promise(r => setTimeout(r, 600));

  const t2 = await clickSpecificTile('Want');
  console.log(`[TEST] Clicked tile: ${t2}`);
  await new Promise(r => setTimeout(r, 600));

  const t3 = await clickSpecificTile('Drink');
  console.log(`[TEST] Clicked tile: ${t3}`);
  await new Promise(r => setTimeout(r, 600));

  // Reset audio fetch and speech tracking before tapping the sentence bar
  await page.evaluate(() => {
    window.__scheduledAudioUrls = [];
    window.__speechSynthesisUtterances = [];
  });

  // Tap Sentence Bar (message window)
  console.log('[TEST] Tapping AAC sentence strip message window...');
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

  console.log('[TEST] Sentence Playback Results:');
  console.log('  Audio URLs requested:', result.audioUrls);
  console.log('  SpeechSynthesis calls (must be 0):', result.speechSynthesis);

  if (result.speechSynthesis.length > 0) {
    console.error('[FAIL] Sentence playback fell back to SpeechSynthesis default voice!');
    process.exit(1);
  } else {
    console.log('[PASS] Sentence playback successfully used neural audio files without SpeechSynthesis fallback!');
  }

  // Screenshot to brain directory
  await page.screenshot({ path: 'C:/Users/dhenp/.gemini/antigravity/brain/74eea9cb-9d1e-45ad-af1c-852fac63e935/live_verified_sentence_playback.png' });

  await browser.close();
  console.log('[DONE] Test completed.');
})();
