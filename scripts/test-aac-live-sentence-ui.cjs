const puppeteer = require('puppeteer-core');
const path = require('path');

(async () => {
  const browser = await puppeteer.launch({
    executablePath: 'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe',
    headless: true,
    args: ['--no-sandbox', '--disable-setuid-sandbox']
  });

  const page = await browser.newPage();
  await page.setViewport({ width: 1280, height: 800 });

  const logs = [];
  page.on('console', msg => {
    const t = msg.text();
    if (t.includes('[AAC Speech]')) logs.push(t);
  });

  await page.goto('https://beeyou.dhendpanda.workers.dev', { waitUntil: 'networkidle2' });

  // Navigate to AAC
  await page.evaluate(() => {
    // Set Amy voice
    localStorage.setItem('beeyou_selected_voice', 'amy');
    localStorage.setItem('beeyou_voice_persona', 'amy');
    
    // Find AAC button in bottom navigation
    const buttons = Array.from(document.querySelectorAll('button, nav *'));
    const aacBtn = buttons.find(b => b.textContent && b.textContent.trim().toLowerCase() === 'aac');
    if (aacBtn) aacBtn.click();
  });

  await new Promise(r => setTimeout(r, 1500));

  // Click [I], [Want], [Water]
  await page.evaluate(() => {
    const allBtns = Array.from(document.querySelectorAll('button'));
    const clickTile = (txt) => {
      const b = allBtns.find(el => el.textContent && el.textContent.trim().toLowerCase() === txt.toLowerCase());
      if (b) b.click();
    };
    clickTile('I');
    clickTile('Want');
    clickTile('Water');
  });

  await new Promise(r => setTimeout(r, 1000));

  // Now click the SPEAK button to trigger full sentence speech
  const sentencePlayed = await page.evaluate(async () => {
    const allBtns = Array.from(document.querySelectorAll('button'));
    const speakBtn = allBtns.find(b => b.textContent && b.textContent.trim().toUpperCase() === 'SPEAK' && !b.disabled);
    if (speakBtn) {
      speakBtn.click();
      return true;
    }
    return false;
  });

  await new Promise(r => setTimeout(r, 1500));

  console.log('Sentence click triggered:', sentencePlayed);
  console.log('Captured Speech logs:');
  logs.forEach(l => console.log('  ', l));

  const screenshotPath = 'C:/Users/dhenp/.gemini/antigravity/brain/74eea9cb-9d1e-45ad-af1c-852fac63e935/live_verified_amy_identical_voice.png';
  await page.screenshot({ path: screenshotPath, fullPage: false });
  console.log('Screenshot saved to:', screenshotPath);

  await browser.close();
})();
