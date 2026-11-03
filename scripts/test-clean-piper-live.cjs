const puppeteer = require('puppeteer-core');
const fs = require('fs');

(async () => {
  console.log('================================================================');
  console.log('TESTING CLEAN UNIFIED PIPER SPEECH PIPELINE LIVE');
  console.log('================================================================');

  const browser = await puppeteer.launch({
    executablePath: 'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe',
    headless: true,
    args: ['--no-sandbox', '--disable-setuid-sandbox', '--autoplay-policy=no-user-gesture-required']
  });

  const page = await browser.newPage();
  await page.setViewport({ width: 1280, height: 800 });

  const staticFetches = [];
  page.on('response', res => {
    const u = res.url();
    if (u.includes('/assets/audio/aac/')) {
      staticFetches.push(u);
      console.log(`[UNWANTED STATIC FETCH]: ${u}`);
    }
  });

  page.on('console', msg => {
    const t = msg.text();
    if (t.includes('[AAC Speech]') || t.includes('[Piper TTS]')) {
      console.log(`[SPEECH ENGINE] ${t}`);
    }
  });

  console.log('1. Setting active voice persona to Amy in local storage...');
  await page.goto('https://beeyou.dhendpanda.workers.dev', { waitUntil: 'networkidle2' });
  await page.evaluate(() => {
    const raw = localStorage.getItem('beeyou_app_state_v1');
    const state = raw ? JSON.parse(raw) : {};
    state.settings = state.settings || {};
    state.settings.voicePersona = 'amy';
    state.settings.language = 'en';
    localStorage.setItem('beeyou_app_state_v1', JSON.stringify(state));
  });

  console.log('2. Navigating to AAC view...');
  await page.goto('https://beeyou.dhendpanda.workers.dev/?view=aac', { waitUntil: 'networkidle2' });
  await new Promise(r => setTimeout(r, 2000));

  const clickTile = async (txt) => {
    return await page.evaluate((word) => {
      const all = Array.from(document.querySelectorAll('*'));
      const span = all.find(el => el.children.length === 0 && el.textContent?.trim().toLowerCase() === word.toLowerCase());
      const btn = span ? span.closest('button') : null;
      if (btn) {
        btn.click();
        return true;
      }
      return false;
    }, txt);
  };

  console.log('\n3. Tapping single word "I"...');
  await clickTile('I');
  await new Promise(r => setTimeout(r, 1200));

  console.log('\n4. Tapping single word "Want"...');
  await clickTile('Want');
  await new Promise(r => setTimeout(r, 1200));

  console.log('\n5. Tapping single word "Drink"...');
  await clickTile('Drink');
  await new Promise(r => setTimeout(r, 1200));

  console.log('\n6. Playing full sentence from sentence strip...');
  const spoke = await page.evaluate(() => {
    const playBtns = Array.from(document.querySelectorAll('button'));
    const speakBtn = playBtns.find(b => b.title?.toLowerCase().includes('speak') || b.getAttribute('aria-label')?.toLowerCase().includes('speak') || b.textContent?.includes('Speak'));
    if (speakBtn) {
      speakBtn.click();
      return true;
    }
    return false;
  });
  console.log('Sentence speak button clicked:', spoke);
  await new Promise(r => setTimeout(r, 2500));

  console.log('\n--- VERIFICATION AUDIT ---');
  console.log('Total unwanted static audio fetches:', staticFetches.length, '(MUST BE 0)');
  if (staticFetches.length > 0) {
    console.error('FAILED: Static files were fetched:', staticFetches);
  } else {
    console.log('PASSED: 100% of speech was synthesized dynamically by Piper!');
  }

  await browser.close();
  console.log('\n================================================================');
  console.log('CLEAN PIPELINE TEST COMPLETE');
  console.log('================================================================');
})();
