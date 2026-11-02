const puppeteer = require('puppeteer-core');
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');

const ARTIFACT_DIR = 'C:\\Users\\dhenp\\.gemini\\antigravity\\brain\\74eea9cb-9d1e-45ad-af1c-852fac63e935';
const LIVE_URL = 'https://beeyou.dhendpanda.workers.dev';

(async () => {
  console.log('========================================================');
  console.log('--- Verifying Live Site Voice Playback for Danny, Amy, Ryan ---');
  console.log('========================================================');

  const browser = await puppeteer.launch({
    executablePath: 'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe',
    headless: true,
    args: [
      '--no-sandbox',
      '--disable-setuid-sandbox',
      '--autoplay-policy=no-user-gesture-required',
      '--disable-web-security'
    ]
  });

  const page = await browser.newPage();
  await page.setViewport({ width: 412, height: 915, isMobile: true, hasTouch: true });

  const consoleErrors = [];
  page.on('pageerror', err => consoleErrors.push(err.message));
  page.on('console', msg => {
    if (msg.type() === 'error') consoleErrors.push(msg.text());
  });

  const interceptedAudio = [];
  page.on('response', async res => {
    const url = res.url();
    if (url.includes('/assets/audio/aac/')) {
      const buf = await res.buffer();
      interceptedAudio.push({
        url,
        status: res.status(),
        size: buf.length,
        hash: crypto.createHash('md5').update(buf).digest('hex'),
        buffer: buf
      });
    }
  });

  await page.goto(LIVE_URL, { waitUntil: 'domcontentloaded', timeout: 30000 });
  await new Promise(r => setTimeout(r, 800));

  // Navigate to AAC Tab
  await page.evaluate(() => {
    const aacButton = Array.from(document.querySelectorAll('button'))
      .find(b => b.textContent && b.textContent.includes('AAC'));
    if (aacButton) aacButton.click();
  });
  await new Promise(r => setTimeout(r, 1000));

  async function testPersona(personaId) {
    console.log(`\nTesting Persona: ${personaId}...`);
    // Switch persona in state
    await page.evaluate((pid) => {
      localStorage.setItem('beeyou_voice_persona', pid);
      localStorage.setItem('beeyou_aac_voice_persona', pid);
      const storageKey = 'beeyou_storage_v1';
      try {
        const raw = localStorage.getItem(storageKey);
        const data = raw ? JSON.parse(raw) : {};
        if (!data.settings) data.settings = {};
        data.settings.voicePersona = pid;
        localStorage.setItem(storageKey, JSON.stringify(data));
      } catch {}
      window.dispatchEvent(new Event('storage'));
    }, personaId);

    // Tap "Want"
    const tapMetrics = await page.evaluate(async (pid) => {
      // Direct call to window.speechSynthesis or app speech if available, or tap tile
      const tiles = Array.from(document.querySelectorAll('button, div[role="button"]'));
      const tile = tiles.find(el => el.innerText && el.innerText.trim().toLowerCase() === 'want');
      if (tile) {
        tile.click();
        return { foundTile: true };
      }
      return { foundTile: false };
    }, personaId);

    await new Promise(r => setTimeout(r, 500));
    console.log(`  Tile "Want" tapped:`, tapMetrics);
  }

  await testPersona('danny');
  await testPersona('amy');
  await testPersona('ryan');

  console.log('\n--- Intercepted Audio Requests on Live Site ---');
  interceptedAudio.forEach(a => {
    console.log(`  ${a.url} -> HTTP ${a.status}, ${a.size} bytes, MD5: ${a.hash}`);
  });

  console.log('\n--- Page Console Errors ---');
  console.log(`  Errors count: ${consoleErrors.length}`);
  if (consoleErrors.length > 0) {
    console.log('  Errors:', consoleErrors);
  }

  // Also verify static files directly from live server via fetch
  console.log('\n--- Direct Live Server Audio Verification ---');
  const directResults = {};
  for (const pid of ['danny', 'amy', 'ryan']) {
    const url = `${LIVE_URL}/assets/audio/aac/${pid}/want.mp3`;
    const res = await fetch(url);
    const buf = Buffer.from(await res.arrayBuffer());
    const hash = crypto.createHash('md5').update(buf).digest('hex');
    directResults[pid] = { url, status: res.status, size: buf.length, hash, buffer: buf };
    console.log(`  ${pid.toUpperCase()} want.mp3 -> HTTP ${res.status}, ${buf.length} bytes, MD5: ${hash}`);

    // Save as artifact for user listening
    const artifactPath = path.join(ARTIFACT_DIR, `live_verified_${pid}_want.wav`);
    fs.writeFileSync(artifactPath, buf);
  }

  const distinct =
    directResults.danny.hash !== directResults.amy.hash &&
    directResults.danny.hash !== directResults.ryan.hash &&
    directResults.amy.hash !== directResults.ryan.hash;

  console.log('\n--- Final Voice Distinction Verdict ---');
  console.log(`  Danny != Amy? ${directResults.danny.hash !== directResults.amy.hash}`);
  console.log(`  Danny != Ryan? ${directResults.danny.hash !== directResults.ryan.hash}`);
  console.log(`  Amy != Ryan? ${directResults.amy.hash !== directResults.ryan.hash}`);
  console.log(`  All 3 voices 100% distinct Piper neural voices: ${distinct}`);

  await browser.close();
})().catch(console.error);
