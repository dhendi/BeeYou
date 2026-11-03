const puppeteer = require('puppeteer-core');

(async () => {
  console.log('======================================================');
  console.log('TESTING SYSTEM VOICE ISOLATION & ZERO DANNY INTERCEPTION');
  console.log('======================================================');

  const browser = await puppeteer.launch({
    executablePath: 'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe',
    headless: true,
    args: ['--no-sandbox', '--disable-setuid-sandbox', '--autoplay-policy=no-user-gesture-required']
  });

  const page = await browser.newPage();
  await page.setViewport({ width: 1280, height: 800 });

  let dannyDetected = false;

  page.on('console', msg => {
    const t = msg.text();
    if (t.toLowerCase().includes('danny')) {
      console.log(`  ALERT! DANNY DETECTED IN LOG: ${t}`);
      dannyDetected = true;
    }
    if (t.includes('[AAC') || t.includes('[Piper') || t.includes('speechSynthesis')) {
      console.log(`  BROWSER: ${t}`);
    }
  });

  // Track utterances
  await page.evaluateOnNewDocument(() => {
    window.__spokenUtterances = [];
    const origSpeak = window.speechSynthesis.speak;
    window.speechSynthesis.speak = function(u) {
      window.__spokenUtterances.push({
        text: u.text,
        lang: u.lang,
        voiceName: u.voice ? u.voice.name : 'default',
        timestamp: Date.now()
      });
      return origSpeak.call(this, u);
    };
  });

  // Set persona to 'system'
  await page.goto('https://beeyou.dhendpanda.workers.dev/?view=aac', { waitUntil: 'networkidle2' });
  await page.evaluate(() => {
    const raw = localStorage.getItem('beeyou_app_state_v1');
    const state = raw ? JSON.parse(raw) : {};
    state.settings = state.settings || {};
    state.settings.voicePersona = 'system';
    state.settings.language = 'en';
    state.settings.soundEffects = false;
    localStorage.setItem('beeyou_app_state_v1', JSON.stringify(state));
  });

  await page.goto('https://beeyou.dhendpanda.workers.dev/?view=aac', { waitUntil: 'networkidle2' });
  await new Promise(r => setTimeout(r, 1000));

  const tapWord = async (w) => {
    await page.evaluate(() => { window.__spokenUtterances = []; });
    const clicked = await page.evaluate((word) => {
      const all = Array.from(document.querySelectorAll('*'));
      const target = all.find(el => el.children.length === 0 && el.textContent?.trim().toLowerCase() === word.toLowerCase());
      const btn = target ? target.closest('button') : null;
      if (btn) {
        btn.click();
        return true;
      }
      return false;
    }, w);
    await new Promise(r => setTimeout(r, 1200));
    const utterances = await page.evaluate(() => window.__spokenUtterances);
    console.log(`  Word [${w}]: clicked=${clicked}, utterances:`, JSON.stringify(utterances));
    return utterances;
  };

  console.log('\n1. Tapping single words on AAC board:');
  const uDrink = await tapWord('Drink');
  const uWant = await tapWord('Want');
  const uI = await tapWord('I');

  console.log('\n2. Clicking SPEAK on Sentence Bar:');
  await page.evaluate(() => { window.__spokenUtterances = []; });
  await page.evaluate(() => {
    const strip = document.querySelector('[data-tour="aac-sentence-strip"]');
    if (strip) {
      const btns = Array.from(strip.querySelectorAll('button'));
      const speakBtn = btns.find(b => b.textContent?.includes('SPEAK'));
      if (speakBtn) speakBtn.click();
      else strip.click();
    }
  });
  await new Promise(r => setTimeout(r, 2000));
  const uSentence = await page.evaluate(() => window.__spokenUtterances);
  console.log('  Sentence SPEAK utterances:', JSON.stringify(uSentence));

  console.log('\n3. Testing Audition in Voice Settings:');
  await page.evaluate(() => {
    const btns = Array.from(document.querySelectorAll('button'));
    const voiceBtn = btns.find(b => b.title?.includes('Voice') || b.textContent?.includes('system'));
    if (voiceBtn) voiceBtn.click();
  });
  await new Promise(r => setTimeout(r, 800));

  // Click Test button in modal
  await page.evaluate(() => { window.__spokenUtterances = []; });
  await page.evaluate(() => {
    const btns = Array.from(document.querySelectorAll('button'));
    const testBtn = btns.find(b => b.textContent?.includes('Test Voice') || b.textContent?.includes('Test'));
    if (testBtn) testBtn.click();
  });
  await new Promise(r => setTimeout(r, 2000));
  const uTest = await page.evaluate(() => window.__spokenUtterances);
  console.log('  Modal Test Voice utterances:', JSON.stringify(uTest));

  console.log('\n------------------------------------------------------');
  console.log(`Danny Detected in System Mode: ${dannyDetected ? 'YES (BUG!)' : 'NO (PASSED!)'}`);
  console.log('------------------------------------------------------');

  await browser.close();
})();
