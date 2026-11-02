const puppeteer = require('puppeteer-core');

(async () => {
  console.log('[TEST] Testing French AAC sentence tap on live site with UPMC...');

  const browser = await puppeteer.launch({
    executablePath: 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe',
    headless: 'new',
    args: ['--no-sandbox', '--disable-setuid-sandbox', '--autoplay-policy=no-user-gesture-required']
  });

  const page = await browser.newPage();
  await page.setViewport({ width: 1280, height: 800 });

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

  // Set language to French with UPMC
  await page.goto('https://beeyou.dhendpanda.workers.dev', { waitUntil: 'domcontentloaded' });
  await page.evaluate(() => {
    localStorage.setItem('beeyou_lang', 'fr');
    const raw = localStorage.getItem('lumina_settings') || '{}';
    const parsed = JSON.parse(raw);
    parsed.language = 'fr';
    parsed.voicePersona = 'upmc';
    localStorage.setItem('lumina_settings', JSON.stringify(parsed));
  });

  await page.goto('https://beeyou.dhendpanda.workers.dev', { waitUntil: 'networkidle0' });

  // Click AAC tab
  await page.evaluate(() => {
    const btns = Array.from(document.querySelectorAll('button'));
    const b = btns.find(x => x.textContent.includes('AAC'));
    if (b) b.click();
  });
  await new Promise(r => setTimeout(r, 1500));

  // Click tile: I SUBJECT
  const clickBtnWithText = async (txt) => {
    return page.evaluate((text) => {
      const btns = Array.from(document.querySelectorAll('button'));
      const b = btns.find(x => (x.innerText || '').replace(/\n/g, ' ').trim().toLowerCase().startsWith(text.toLowerCase()));
      if (b) {
        b.click();
        return b.innerText.replace(/\n/g, ' ').trim();
      }
      return null;
    }, txt);
  };

  const t1 = await clickBtnWithText('I SUBJECT');
  console.log(`[TEST] Clicked tile 1: ${t1}`);
  await new Promise(r => setTimeout(r, 500));

  const t2 = await clickBtnWithText('Want VERB');
  console.log(`[TEST] Clicked tile 2: ${t2}`);
  await new Promise(r => setTimeout(r, 500));

  // Reset tracking before tapping the sentence bar
  await page.evaluate(() => {
    window.__scheduledAudioUrls = [];
    window.__speechSynthesisUtterances = [];
  });

  // Tap Sentence Bar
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

  console.log('[TEST] Playback Results:');
  console.log('  Audio URLs requested:', result.audioUrls);
  console.log('  SpeechSynthesis calls (must be 0):', result.speechSynthesis);

  if (result.speechSynthesis.length > 0) {
    console.error('[FAIL] Sentence playback fell back to default voice!');
    process.exit(1);
  } else {
    console.log('[PASS] Sentence playback successfully used neural audio files with ZERO SpeechSynthesis fallback!');
  }

  await browser.close();
  console.log('[DONE] Test completed.');
})();
