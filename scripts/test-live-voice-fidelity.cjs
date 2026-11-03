const puppeteer = require('puppeteer-core');
const fs = require('fs');
const path = require('path');

(async () => {
  console.log('--- Testing Live Worker Audio Endpoints & Voice Persona Consistency ---');
  const browser = await puppeteer.launch({
    executablePath: 'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe',
    headless: true,
    args: ['--no-sandbox', '--disable-setuid-sandbox']
  });

  const page = await browser.newPage();
  
  const fetchedAudios = [];
  page.on('response', async (res) => {
    const url = res.url();
    if (url.includes('/assets/audio/aac/')) {
      const ct = res.headers()['content-type'] || '';
      const status = res.status();
      const buf = await res.buffer().catch(() => null);
      fetchedAudios.push({
        url,
        status,
        contentType: ct,
        byteLength: buf ? buf.length : 0
      });
      console.log(`[NETWORK] ${status} ${url} (${buf ? buf.length : 0} bytes, ${ct})`);
    }
  });

  page.on('console', msg => {
    const txt = msg.text();
    if (txt.includes('[AAC Speech]') || txt.includes('[Audio]')) {
      console.log(`[BROWSER CONSOLE] ${txt}`);
    }
  });

  console.log('Navigating to https://beeyou.dhendpanda.workers.dev ...');
  await page.goto('https://beeyou.dhendpanda.workers.dev', { waitUntil: 'networkidle2' });

  // 1. Set voice to Amy and test single words and full sentence
  console.log('\nTesting Amy (female child) on AAC Board...');
  await page.evaluate(async () => {
    localStorage.setItem('beeyou_selected_voice', 'amy');
    localStorage.setItem('beeyou_voice_persona', 'amy');
  });
  
  // Reload or trigger speech in Amy
  const amyResults = await page.evaluate(async () => {
    const results = [];
    const mod = await import('/src/utils/audio/speech.ts').catch(e => null);
    
    // Test direct fetch of Amy words & sentence
    const urls = [
      '/assets/audio/aac/amy/want.mp3',
      '/assets/audio/aac/amy/water.mp3',
      '/assets/audio/aac/amy/iwantwater.mp3'
    ];
    for (const u of urls) {
      const r = await fetch(u);
      const ab = await r.arrayBuffer();
      results.push({ url: u, status: r.status, byteLength: ab.byteLength });
    }
    return results;
  });

  console.log('Amy live fetch results:', amyResults);

  // 2. Test Bryce
  console.log('\nTesting Bryce (gentle boy) live fetch...');
  const bryceResults = await page.evaluate(async () => {
    const urls = [
      '/assets/audio/aac/bryce/want.mp3',
      '/assets/audio/aac/bryce/water.mp3',
      '/assets/audio/aac/bryce/iwantwater.mp3'
    ];
    const results = [];
    for (const u of urls) {
      const r = await fetch(u);
      const ab = await r.arrayBuffer();
      results.push({ url: u, status: r.status, byteLength: ab.byteLength });
    }
    return results;
  });
  console.log('Bryce live fetch results:', bryceResults);

  // 3. Test Ryan
  console.log('\nTesting Ryan (natural teen) live fetch...');
  const ryanResults = await page.evaluate(async () => {
    const urls = [
      '/assets/audio/aac/ryan/want.mp3',
      '/assets/audio/aac/ryan/water.mp3',
      '/assets/audio/aac/ryan/iwantwater.mp3'
    ];
    const results = [];
    for (const u of urls) {
      const r = await fetch(u);
      const ab = await r.arrayBuffer();
      results.push({ url: u, status: r.status, byteLength: ab.byteLength });
    }
    return results;
  });
  console.log('Ryan live fetch results:', ryanResults);

  // 4. Test UPMC (French)
  console.log('\nTesting UPMC (French caregiver) live fetch...');
  const upmcResults = await page.evaluate(async () => {
    const urls = [
      '/assets/audio/aac/upmc/je.mp3',
      '/assets/audio/aac/upmc/veux.mp3',
      '/assets/audio/aac/upmc/eau.mp3',
      '/assets/audio/aac/upmc/jeveuxdeleau.mp3'
    ];
    const results = [];
    for (const u of urls) {
      const r = await fetch(u);
      const ab = await r.arrayBuffer();
      results.push({ url: u, status: r.status, byteLength: ab.byteLength });
    }
    return results;
  });
  console.log('UPMC live fetch results:', upmcResults);

  // Download the files from the live server to disk to test their pitch
  const liveAmySentenceBuf = await page.evaluate(async () => {
    const r = await fetch('/assets/audio/aac/amy/iwantwater.mp3');
    const ab = await r.arrayBuffer();
    return Array.from(new Uint8Array(ab));
  });
  fs.writeFileSync('scripts/live_amy_iwantwater.mp3', Buffer.from(liveAmySentenceBuf));
  console.log(`Saved live_amy_iwantwater.mp3 (${liveAmySentenceBuf.length} bytes) from worker.`);

  await browser.close();
  console.log('\n--- LIVE TEST COMPLETE ---');
})();
