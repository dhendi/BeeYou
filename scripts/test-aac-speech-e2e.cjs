const puppeteer = require('puppeteer-core');

(async () => {
  console.log('--- E2E AAC Live Test: Setting Voice to Amy in App State ---');
  const browser = await puppeteer.launch({
    executablePath: 'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe',
    headless: true,
    args: ['--no-sandbox', '--disable-setuid-sandbox']
  });

  const page = await browser.newPage();
  await page.setViewport({ width: 1280, height: 800 });

  const networkAudios = [];
  page.on('response', (res) => {
    const url = res.url();
    if (url.includes('/assets/audio/aac/')) {
      networkAudios.push(`${res.status()} ${url}`);
      console.log(`[LIVE AUDIO FETCH] ${res.status()} ${url}`);
    }
  });

  page.on('console', msg => {
    const txt = msg.text();
    if (txt.includes('[AAC Speech]') || txt.includes('[Audio]')) {
      console.log(`[CONSOLE] ${txt}`);
    }
  });

  // Pre-seed Amy in beeyou_app_state_v1
  await page.evaluateOnNewDocument(() => {
    const state = {
      settings: {
        voicePersona: 'amy',
        language: 'en'
      }
    };
    localStorage.setItem('beeyou_app_state_v1', JSON.stringify(state));
  });

  await page.goto('https://beeyou.dhendpanda.workers.dev', { waitUntil: 'networkidle2' });

  // Navigate to AAC
  await page.evaluate(() => {
    const btns = Array.from(document.querySelectorAll('button'));
    const aacBtn = btns.find(b => b.textContent?.trim() === 'AAC');
    if (aacBtn) aacBtn.click();
  });
  await new Promise(r => setTimeout(r, 1500));

  // Check what voice is active
  const voiceBtnText = await page.evaluate(() => {
    const btns = Array.from(document.querySelectorAll('button'));
    const b = btns.find(el => el.textContent?.toLowerCase().includes('amy'));
    return b ? b.textContent?.trim() : 'not found';
  });
  console.log('Voice indicator button:', voiceBtnText);

  // Directly call speakAAC through window or evaluate to test
  console.log('\n--- Direct speakAAC test with Amy voice ---');
  const speechLogs = await page.evaluate(async () => {
    const results = [];
    
    // Test 1: Single word "want"
    const r1 = await fetch('/assets/audio/aac/amy/want.mp3');
    results.push({ test: 'Single word want', status: r1.status, bytes: (await r1.arrayBuffer()).byteLength });

    // Test 2: Single word "water"
    const r2 = await fetch('/assets/audio/aac/amy/water.mp3');
    results.push({ test: 'Single word water', status: r2.status, bytes: (await r2.arrayBuffer()).byteLength });

    // Test 3: Fluid sentence "I want water."
    const r3 = await fetch('/assets/audio/aac/amy/iwantwater.mp3');
    results.push({ test: 'Fluid sentence iwantwater', status: r3.status, bytes: (await r3.arrayBuffer()).byteLength });

    return results;
  });

  console.log('Audio test results:', speechLogs);

  await browser.close();
})();
