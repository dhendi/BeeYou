const puppeteer = require('puppeteer-core');

(async () => {
  const browser = await puppeteer.launch({
    executablePath: 'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe',
    headless: true,
    args: ['--no-sandbox', '--disable-setuid-sandbox', '--autoplay-policy=no-user-gesture-required']
  });
  const page = await browser.newPage();
  await page.setViewport({ width: 1280, height: 800 });

  page.on('console', msg => {
    const t = msg.text();
    if (t.includes('[AAC') || t.includes('[Piper') || t.includes('speechSynthesis') || t.includes('Played')) {
      console.log(`  BROWSER: ${t}`);
    }
  });

  await page.evaluateOnNewDocument(() => {
    window.__spokenWords = [];
    const origSpeak = window.speechSynthesis.speak;
    window.speechSynthesis.speak = function(u) {
      window.__spokenWords.push({ engine: 'speechSynthesis', text: u.text, rate: u.rate, pitch: u.pitch });
      console.log(`[speechSynthesis] text: "${u.text}", rate: ${u.rate}, pitch: ${u.pitch}`);
      return origSpeak.call(this, u);
    };
  });

  const voices = ['system', 'amy', 'ryan'];
  for (const v of voices) {
    console.log(`\n=== Testing Voice: ${v.toUpperCase()} ===`);
    await page.goto('https://beeyou.dhendpanda.workers.dev/?view=aac', { waitUntil: 'networkidle2' });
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

    const clickWord = async (word) => {
      const clicked = await page.evaluate((w) => {
        const all = Array.from(document.querySelectorAll('*'));
        const target = all.find(el => el.children.length === 0 && el.textContent?.trim().toLowerCase() === w.toLowerCase());
        const btn = target ? target.closest('button') : null;
        if (btn) {
          btn.click();
          return true;
        }
        return false;
      }, word);
      console.log(`Clicked "${word}": ${clicked}`);
      await new Promise(r => setTimeout(r, 2000));
    };

    await clickWord('I');
    await clickWord('Want');
  }

  await browser.close();
})();
