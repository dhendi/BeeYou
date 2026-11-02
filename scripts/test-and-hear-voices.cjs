const puppeteer = require('puppeteer-core');
const fs = require('fs');
const path = require('path');

const ARTIFACT_DIR = 'C:\\Users\\dhenp\\.gemini\\antigravity\\brain\\74eea9cb-9d1e-45ad-af1c-852fac63e935';
const LIVE_URL = 'https://beeyou.dhendpanda.workers.dev';

(async () => {
  console.log('--- Testing Live App Audio Playback for Danny, Amy, and Ryan ---');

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

  const playedAudios = {};

  // Hook into AudioContext.decodeAudioData and fetch to capture exact audio buffers played
  await page.evaluateOnNewDocument(() => {
    window.__capturedAudios = [];
    const origDecodeAudioData = AudioContext.prototype.decodeAudioData;
    AudioContext.prototype.decodeAudioData = function(buffer, success, error) {
      try {
        const copy = buffer.slice(0);
        window.__capturedAudios.push({
          type: 'decoded',
          byteLength: copy.byteLength,
          bytes: Array.from(new Uint8Array(copy))
        });
      } catch (e) {}
      return origDecodeAudioData.apply(this, arguments);
    };
  });

  page.on('console', msg => console.log('[PAGE LOG]', msg.text()));
  page.on('pageerror', err => console.log('[PAGE ERR]', err.message));

  const capturedUrls = [];
  page.on('response', async res => {
    const url = res.url();
    if (url.includes('/assets/audio/') || url.includes('/api/piper-model/')) {
      capturedUrls.push({ url, status: res.status() });
    }
  });

  await page.goto(LIVE_URL, { waitUntil: 'networkidle2' });

  // Test function for a persona
  async function testPersonaTile(personaId, tileLabel) {
    console.log(`\nTesting Persona: ${personaId} on Tile "${tileLabel}"...`);
    // Clear captured audios
    await page.evaluate(() => { window.__capturedAudios = []; });

    // Set active persona in localStorage and state
    await page.evaluate((pid) => {
      localStorage.setItem('beeyou_voice_persona', pid);
      localStorage.setItem('beeyou_aac_voice_persona', pid);
      // Dispatch storage event to notify components
      window.dispatchEvent(new Event('storage'));
    }, personaId);

    // Reload or navigate to AAC view
    await page.evaluate(() => {
      // Navigate to AAC
      const aacBtn = Array.from(document.querySelectorAll('button, [role="button"]'))
        .find(b => (b.innerText || '').includes('AAC') || (b.getAttribute('aria-label') || '').includes('AAC'));
      if (aacBtn) aacBtn.click();
    });

    await new Promise(r => setTimeout(r, 1000));

    // Tap tile
    const tapResult = await page.evaluate(async (label, pid) => {
      // Find tile
      const tiles = Array.from(document.querySelectorAll('button, div[role="button"]'));
      const tile = tiles.find(el => (el.innerText || '').trim().toLowerCase() === label.toLowerCase());
      if (!tile) return { found: false };

      // Tap tile
      tile.click();
      await new Promise(r => setTimeout(r, 500));

      const captured = window.__capturedAudios || [];
      return {
        found: true,
        capturedCount: captured.length,
        lastAudioBytes: captured[captured.length - 1]?.bytes || null
      };
    }, tileLabel, personaId);

    console.log('Tap Result:', { found: tapResult.found, capturedCount: tapResult.capturedCount });

    if (tapResult.lastAudioBytes) {
      const buf = Buffer.from(tapResult.lastAudioBytes);
      const outPath = path.join(ARTIFACT_DIR, `live_audio_${personaId}_${tileLabel.toLowerCase()}.mp3`);
      fs.writeFileSync(outPath, buf);
      console.log(`Saved captured audio: ${outPath} (${buf.length} bytes)`);
      return buf;
    }
    return null;
  }

  const dannyBuf = await testPersonaTile('danny', 'Want');
  const amyBuf = await testPersonaTile('amy', 'Want');
  const ryanBuf = await testPersonaTile('ryan', 'Want');

  console.log('\n--- Audio Comparison ---');
  if (dannyBuf && amyBuf && ryanBuf) {
    const crypto = require('crypto');
    const hDanny = crypto.createHash('md5').update(dannyBuf).digest('hex');
    const hAmy = crypto.createHash('md5').update(amyBuf).digest('hex');
    const hRyan = crypto.createHash('md5').update(ryanBuf).digest('hex');
    console.log('Danny hash:', hDanny, 'size:', dannyBuf.length);
    console.log('Amy hash:  ', hAmy, 'size:', amyBuf.length);
    console.log('Ryan hash: ', hRyan, 'size:', ryanBuf.length);
    console.log('Are Danny and Amy different?', hDanny !== hAmy);
    console.log('Are Danny and Ryan different?', hDanny !== hRyan);
    console.log('Are Amy and Ryan different?', hAmy !== hRyan);
  } else {
    console.warn('Some audio was not captured!');
  }

  await browser.close();
})().catch(console.error);
