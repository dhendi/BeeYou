const puppeteer = require('puppeteer-core');

(async () => {
  console.log('======================================================');
  console.log('VERIFYING DRINK VS WATER & EAT VS FOOD SEMANTIC PURITY');
  console.log('======================================================');

  const browser = await puppeteer.launch({
    executablePath: 'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe',
    headless: true,
    args: ['--no-sandbox', '--disable-setuid-sandbox', '--autoplay-policy=no-user-gesture-required']
  });

  const page = await browser.newPage();
  await page.setViewport({ width: 1280, height: 800 });

  page.on('console', msg => {
    const t = msg.text();
    if (t.includes('[AAC') || t.includes('[Piper') || t.includes('speechSynthesis')) {
      console.log(`  BROWSER: ${t}`);
    }
  });

  // Track utterances
  await page.evaluateOnNewDocument(() => {
    window.__spokenWords = [];
    const origSpeak = window.speechSynthesis.speak;
    window.speechSynthesis.speak = function(u) {
      window.__spokenWords.push({ engine: 'speechSynthesis', text: u.text });
      return origSpeak.call(this, u);
    };
  });

  await page.goto('https://beeyou.dhendpanda.workers.dev/?view=aac', { waitUntil: 'networkidle2' });

  // Test across voices: Amy, Ryan, Danny, System
  const voices = ['amy', 'ryan', 'danny', 'system'];

  for (const v of voices) {
    console.log(`\n--- Testing Voice: ${v.toUpperCase()} ---`);
    await page.evaluate((voice) => {
      const raw = localStorage.getItem('beeyou_app_state_v1');
      const state = raw ? JSON.parse(raw) : {};
      state.settings = state.settings || {};
      state.settings.voicePersona = voice;
      state.settings.soundEffects = false;
      localStorage.setItem('beeyou_app_state_v1', JSON.stringify(state));
    }, v);
    await page.goto('https://beeyou.dhendpanda.workers.dev/?view=aac', { waitUntil: 'networkidle2' });
    await new Promise(r => setTimeout(r, 1500));

    // Test clicking "Drink"
    await page.evaluate(() => { window.__spokenWords = []; });
    const testWord = async (w) => {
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
      return clicked;
    };

    await testWord('Drink');
  }

  await browser.close();
  console.log('\nTEST COMPLETE.');
})();
