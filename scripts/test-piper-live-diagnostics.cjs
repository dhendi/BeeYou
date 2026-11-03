const puppeteer = require('puppeteer-core');
const fs = require('fs');
const path = require('path');

(async () => {
  console.log('================================================================');
  console.log('LIVE PIPER DIAGNOSTICS: TESTING AAC WORDS AND FULL SENTENCES');
  console.log('================================================================');

  const browser = await puppeteer.launch({
    executablePath: 'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe',
    headless: true,
    args: ['--no-sandbox', '--disable-setuid-sandbox', '--autoplay-policy=no-user-gesture-required']
  });

  const page = await browser.newPage();
  await page.setViewport({ width: 1280, height: 800 });

  page.on('console', msg => {
    const txt = msg.text();
    console.log(`[BROWSER CONSOLE] ${txt}`);
  });

  page.on('pageerror', err => {
    console.error(`[PAGE ERROR]`, err);
  });

  await page.goto('https://beeyou.dhendpanda.workers.dev/?view=aac', { waitUntil: 'networkidle2' });
  await new Promise(r => setTimeout(r, 2000));

  // Run direct tests inside page context using the actual speech engine
  console.log('\n--- Running synthesis test suite in browser context ---');
  const testResults = await page.evaluate(async () => {
    const results = [];

    // Helper to test speak function
    const testCases = [
      { persona: 'amy', text: 'I', isSentence: false },
      { persona: 'amy', text: 'Drink', isSentence: false },
      { persona: 'amy', text: 'I want a drink.', isSentence: true },
      { persona: 'ryan', text: 'I', isSentence: false },
      { persona: 'ryan', text: 'Help', isSentence: false },
      { persona: 'ryan', text: 'I need some help please.', isSentence: true },
      { persona: 'lessac', text: 'Water', isSentence: false },
      { persona: 'lessac', text: 'Can I have some water please.', isSentence: true }
    ];

    for (const tc of testCases) {
      const t0 = performance.now();
      let error = null;

      try {
        if (typeof window.__beeyouSpeakText === 'function') {
          await window.__beeyouSpeakText(tc.text, {
            voicePersona: tc.persona,
            force: true,
            onAudibleStart: () => {}
          });
        } else {
          error = '__beeyouSpeakText not found on window';
        }
      } catch (e) {
        error = String(e);
      }

      const elapsed = Math.round(performance.now() - t0);
      results.push({ ...tc, elapsedMs: elapsed, error });
      await new Promise(r => setTimeout(r, 1000));
    }

    return results;
  });

  console.log('\n--- Test Results Summary ---');
  console.log(JSON.stringify(testResults, null, 2));

  await browser.close();
  console.log('\nDIAGNOSTICS FINISHED.');
})();
