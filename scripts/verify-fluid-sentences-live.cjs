const puppeteer = require('puppeteer-core');
const fs = require('fs');
const path = require('path');

const ARTIFACT_DIR = 'C:\\Users\\dhenp\\.gemini\\antigravity\\brain\\74eea9cb-9d1e-45ad-af1c-852fac63e935';

(async () => {
  console.log('=== Verifying Live AAC Interaction & Sentence Playback ===\n');

  const browser = await puppeteer.launch({
    executablePath: 'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe',
    headless: true,
    args: ['--no-sandbox', '--disable-setuid-sandbox', '--autoplay-policy=no-user-gesture-required']
  });

  const page = await browser.newPage();
  await page.setViewport({ width: 1280, height: 800 });

  await page.goto('https://beeyou.dhendpanda.workers.dev', { waitUntil: 'networkidle2' });

  // Navigate to AAC view
  await page.evaluate(() => {
    const btns = Array.from(document.querySelectorAll('button'));
    const aacBtn = btns.find(b => b.textContent && b.textContent.trim().toUpperCase() === 'AAC');
    if (aacBtn) aacBtn.click();
  });

  await new Promise(r => setTimeout(r, 1500));

  // Click [I] tile, then [Want] tile, then [Water] or [Drink] tile
  const tileResult = await page.evaluate(async () => {
    const findTile = (label) => {
      const allBtns = Array.from(document.querySelectorAll('button'));
      return allBtns.find(b => {
        const text = b.textContent ? b.textContent.trim().toLowerCase() : '';
        return text === label.toLowerCase() || text.startsWith(label.toLowerCase() + '\n');
      });
    };

    const iTile = findTile('I') || findTile('ME');
    if (iTile) iTile.click();
    await new Promise(r => setTimeout(r, 200));

    const wantTile = findTile('Want');
    if (wantTile) wantTile.click();
    await new Promise(r => setTimeout(r, 200));

    const waterTile = findTile('Water') || findTile('Drink');
    if (waterTile) waterTile.click();
    await new Promise(r => setTimeout(r, 300));

    // Get current sentence bar text
    const sentenceBar = document.querySelector('[aria-label*="Sentence"], [class*="sentence"]');
    return {
      clicked: { i: !!iTile, want: !!wantTile, water: !!waterTile },
      sentenceText: sentenceBar ? sentenceBar.textContent : null
    };
  });

  console.log('Tile interaction result:', tileResult);

  // Take screenshot of constructed sentence in AAC
  const screenshotPath = path.join(ARTIFACT_DIR, 'live_verified_fluid_sentence_bar.png');
  await page.screenshot({ path: screenshotPath });
  console.log(`Saved screenshot to ${screenshotPath}`);

  await browser.close();
  console.log('=== All Live Verification Complete ===');
})().catch(console.error);
