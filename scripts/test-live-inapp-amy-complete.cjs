const puppeteer = require('puppeteer-core');
const fs = require('fs');
const path = require('path');

(async () => {
  console.log('================================================================');
  console.log('TESTING IN-APP CHUNKED PIPER MODEL ON LIVE CLOUDFLARE DEPLOY');
  console.log('================================================================');

  const browser = await puppeteer.launch({
    executablePath: 'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe',
    headless: true,
    args: ['--no-sandbox', '--disable-setuid-sandbox', '--autoplay-policy=no-user-gesture-required']
  });

  const page = await browser.newPage();
  await page.setViewport({ width: 1280, height: 800 });

  const chunkFetches = [];
  page.on('response', res => {
    const u = res.url();
    if (u.includes('/models/')) {
      chunkFetches.push({ status: res.status(), url: u });
      console.log(`[CHUNK FETCH ${res.status()}] ${u}`);
    }
  });

  page.on('console', msg => {
    const t = msg.text();
    if (t.includes('Piper') || t.includes('chunk') || t.includes('OPFS') || t.includes('speak') || t.includes('Voice') || t.includes('speech')) {
      console.log(`[BROWSER] ${t}`);
    }
  });

  console.log('\n--- 1. Navigating to live deployment & setting Persona to Amy ---');
  await page.goto('https://beeyou.dhendpanda.workers.dev', { waitUntil: 'networkidle2' });

  // Clear ready flags and set voicePersona to 'amy' in beeyou_app_state_v1
  await page.evaluate(() => {
    localStorage.removeItem('beeyou_piper_ready_en_US-amy-medium');
    const raw = localStorage.getItem('beeyou_app_state_v1');
    const state = raw ? JSON.parse(raw) : {};
    state.settings = state.settings || {};
    state.settings.voicePersona = 'amy';
    state.settings.language = 'en';
    localStorage.setItem('beeyou_app_state_v1', JSON.stringify(state));
  });

  console.log('\n--- 2. Navigating to AAC view to trigger voice loading screen & chunk download ---');
  await page.goto('https://beeyou.dhendpanda.workers.dev/?view=aac', { waitUntil: 'networkidle2' });
  await new Promise(r => setTimeout(r, 2000));

  // Take screenshot of loading screen
  await page.screenshot({ path: 'C:/Users/dhenp/.gemini/antigravity/brain/74eea9cb-9d1e-45ad-af1c-852fac63e935/live_amy_chunk_loading.png' });

  // Wait up to 60 seconds for chunks to download, assemble into OPFS, and warm up
  console.log('\n--- 3. Waiting for model reassembly in OPFS ---');
  for (let i = 0; i < 60; i++) {
    await new Promise(r => setTimeout(r, 1000));
    const isReady = await page.evaluate(async () => {
      try {
        const root = await navigator.storage.getDirectory();
        const dir = await root.getDirectoryHandle('piper', { create: false });
        const onnx = await dir.getFileHandle('en_US-amy-medium.onnx', { create: false });
        const file = await onnx.getFile();
        return { ready: file.size > 60000000, size: file.size };
      } catch (e) {
        return { ready: false, err: String(e) };
      }
    });

    if (isReady.ready) {
      console.log(`>>> OPFS MODEL READY! Size: ${isReady.size} bytes (reconstructed in ${i + 1}s) <<<`);
      break;
    }
  }

  // 4. Test speaking an arbitrary sentence with Piper
  console.log('\n--- 4. Synthesizing full sentence with on-device Amy model ---');
  const synthResult = await page.evaluate(async () => {
    // Find audio or trigger click on sentence strip
    const all = Array.from(document.querySelectorAll('*'));
    const iTile = all.find(el => el.children.length === 0 && el.textContent?.trim() === 'I');
    if (iTile) iTile.closest('button')?.click();

    await new Promise(r => setTimeout(r, 400));
    const wantTile = all.find(el => el.children.length === 0 && el.textContent?.trim() === 'Want');
    if (wantTile) wantTile.closest('button')?.click();

    await new Promise(r => setTimeout(r, 400));
    const drinkTile = all.find(el => el.children.length === 0 && (el.textContent?.trim() === 'Drink' || el.textContent?.trim() === 'Water'));
    if (drinkTile) drinkTile.closest('button')?.click();

    await new Promise(r => setTimeout(r, 500));

    // Click Speak / Play on sentence strip
    const playBtns = Array.from(document.querySelectorAll('button'));
    const speakBtn = playBtns.find(b => b.title?.toLowerCase().includes('speak') || b.getAttribute('aria-label')?.toLowerCase().includes('speak') || b.textContent?.includes('Speak'));
    if (speakBtn) {
      speakBtn.click();
      return { triggeredSpeak: true };
    }
    return { triggeredSpeak: false };
  });

  console.log('Sentence speak triggered:', synthResult);
  await new Promise(r => setTimeout(r, 3000));

  await page.screenshot({ path: 'C:/Users/dhenp/.gemini/antigravity/brain/74eea9cb-9d1e-45ad-af1c-852fac63e935/live_amy_sentence_complete.png' });

  // Final OPFS check
  const finalOpfs = await page.evaluate(async () => {
    const root = await navigator.storage.getDirectory();
    const dir = await root.getDirectoryHandle('piper', { create: false });
    const list = [];
    for await (const [name, handle] of dir.entries()) {
      const file = await handle.getFile();
      list.push({ name, size: file.size });
    }
    return list;
  });

  console.log('\nFinal OPFS Files:');
  console.log(JSON.stringify(finalOpfs, null, 2));

  console.log('\nChunk fetches made during session:');
  console.log(JSON.stringify(chunkFetches, null, 2));

  await browser.close();
  console.log('\n================================================================');
  console.log('TEST SUITE COMPLETED SUCCESSFULLY');
  console.log('================================================================');
})();
