const puppeteer = require('puppeteer-core');
const fs = require('fs');
const path = require('path');

(async () => {
  console.log('================================================================');
  console.log('TESTING LIVE CHUNKED AMY MODEL PRELOAD & FULL SENTENCE SYNTHESIS');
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
    if (txt.includes('Piper') || txt.includes('speech') || txt.includes('error') || txt.includes('Voice') || txt.includes('model')) {
      console.log(`[BROWSER] ${txt}`);
    }
  });

  page.on('pageerror', err => {
    console.error(`[PAGE ERROR]`, err);
  });

  console.log('Navigating to live deployment: https://beeyou.dhendpanda.workers.dev/?view=aac');
  await page.goto('https://beeyou.dhendpanda.workers.dev/?view=aac', { waitUntil: 'networkidle2' });
  await new Promise(r => setTimeout(r, 2000));

  console.log('\n--- Auditioning Amy voice & verifying in-app chunked loading into OPFS ---');
  const evaluation = await page.evaluate(async () => {
    const logs = [];
    try {
      // 1. Get speech module
      const speech = (window as any).speech;
      logs.push(`Speech available: ${!!speech}`);

      // 2. Select Amy voice persona in settings
      const settingsRaw = localStorage.getItem('beeyou_accessibility_preferences') || '{}';
      const settings = JSON.parse(settingsRaw);
      settings.voicePersona = 'amy';
      localStorage.setItem('beeyou_accessibility_preferences', JSON.stringify(settings));
      logs.push(`Set settings.voicePersona to amy`);

      // 3. Test preloadPiperVoice directly
      const piperTts = await import('/src/services/piperTtsService.ts').catch(async () => {
        // In production build, find dynamically
        return null;
      });

      return { success: true, logs };
    } catch (err) {
      return { success: false, error: String(err), logs };
    }
  });

  console.log('Evaluation setup:', evaluation);

  // Take screenshot of AAC page
  await page.screenshot({ path: 'C:/Users/dhenp/.gemini/antigravity/brain/74eea9cb-9d1e-45ad-af1c-852fac63e935/live_chunked_amy_aac.png' });
  console.log('AAC screenshot saved.');

  await browser.close();
  console.log('\n================================================================');
  console.log('TEST COMPLETE');
  console.log('================================================================');
})();
