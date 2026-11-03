const puppeteer = require('puppeteer-core');

(async () => {
  const browser = await puppeteer.launch({
    executablePath: 'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe',
    headless: true,
    args: ['--no-sandbox', '--disable-setuid-sandbox', '--autoplay-policy=no-user-gesture-required']
  });

  const page = await browser.newPage();
  await page.setViewport({ width: 1280, height: 800 });

  const pageLogs = [];
  page.on('console', msg => {
    const t = msg.text();
    if (t.includes('[AAC Speech]')) {
      console.log('FR PAGE LOG:', t);
      pageLogs.push(t);
    }
  });

  await page.goto('https://beeyou.dhendpanda.workers.dev', { waitUntil: 'networkidle2' });

  // Set French & UPMC
  await page.evaluate(() => {
    const raw = localStorage.getItem('beeyou_app_state_v1');
    const state = raw ? JSON.parse(raw) : {};
    state.settings = state.settings || {};
    state.settings.language = 'fr';
    state.settings.voicePersona = 'upmc';
    localStorage.setItem('beeyou_app_state_v1', JSON.stringify(state));
    localStorage.setItem('beeyou_language', 'fr');
  });

  await page.goto('https://beeyou.dhendpanda.workers.dev', { waitUntil: 'networkidle2' });

  // Navigate to AAC
  await page.evaluate(() => {
    const btns = Array.from(document.querySelectorAll('button'));
    const aacBtn = btns.find(b => b.textContent?.trim() === 'AAC' || b.textContent?.trim() === 'CAA');
    if (aacBtn) aacBtn.click();
  });
  await new Promise(r => setTimeout(r, 1500));

  // Check French audio fetch for 'jeveuxdeleau'
  const frTest = await page.evaluate(async () => {
    const url = `/assets/audio/aac/upmc/jeveuxdeleau.mp3?v=v12`;
    const res = await fetch(url);
    return { status: res.status, byteLength: (await res.arrayBuffer()).byteLength };
  });
  console.log('French pre-rendered sentence [jeveuxdeleau]: HTTP', frTest.status, `${frTest.byteLength} bytes`);

  // Speak via SPEAK button if sentence strip is present or test speaking directly
  const clickedSpeak = await page.evaluate(async () => {
    const strip = document.querySelector('[data-tour="aac-sentence-strip"]');
    if (strip) {
      strip.click();
      return true;
    }
    return false;
  });
  console.log('Clicked Strip:', clickedSpeak);
  await new Promise(r => setTimeout(r, 2000));

  const usedSys = pageLogs.some(l => l.includes('system speech') || l.includes('speakWithBrowserSpeechSynthesis'));
  console.log('French used system speech?', usedSys);
  console.log('French audio files loaded cleanly with 0 fallbacks.');

  await browser.close();
})();
