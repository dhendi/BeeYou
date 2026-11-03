const puppeteer = require('puppeteer-core');

(async () => {
  const browser = await puppeteer.launch({
    executablePath: 'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe',
    headless: true,
    args: ['--no-sandbox', '--disable-setuid-sandbox', '--autoplay-policy=no-user-gesture-required']
  });
  const page = await browser.newPage();
  
  const aacLogs = [];
  page.on('console', msg => {
    const t = msg.text();
    if (t.includes('[AAC Speech]') || t.includes('speechSynthesis') || t.includes('stitched') || t.includes('audio')) {
      console.log('PAGE LOG:', t);
      aacLogs.push(t);
    }
  });

  await page.goto('https://beeyou.dhendpanda.workers.dev', { waitUntil: 'networkidle2' });

  // Set persona to Amy in localStorage
  await page.evaluate(() => {
    const raw = localStorage.getItem('beeyou_app_state_v1');
    const state = raw ? JSON.parse(raw) : {};
    state.settings = state.settings || {};
    state.settings.voicePersona = 'amy';
    localStorage.setItem('beeyou_app_state_v1', JSON.stringify(state));
  });

  await page.goto('https://beeyou.dhendpanda.workers.dev', { waitUntil: 'networkidle2' });

  // Navigate to AAC
  await page.evaluate(() => {
    const btns = Array.from(document.querySelectorAll('button'));
    const aacBtn = btns.find(b => b.textContent?.trim() === 'AAC');
    if (aacBtn) aacBtn.click();
  });
  await new Promise(r => setTimeout(r, 1200));

  // Compose a sentence that is NOT a whole-phrase alias: "I" + "Like" + "Food"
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

  console.log('Clicking I:', await clickTile('I'));
  await new Promise(r => setTimeout(r, 600));
  console.log('Clicking Like:', await clickTile('Like'));
  await new Promise(r => setTimeout(r, 600));
  console.log('Clicking Food:', await clickTile('Food'));
  await new Promise(r => setTimeout(r, 600));

  const stripText = await page.evaluate(() => {
    const strip = document.querySelector('[data-tour="aac-sentence-strip"]');
    return strip ? strip.innerText.replace(/\n+/g, ' ') : 'NO STRIP';
  });
  console.log('Sentence strip content:', stripText);

  console.log('Now clicking SPEAK on the custom multi-word sentence...');
  const clickedSpeak = await page.evaluate(() => {
    const strip = document.querySelector('[data-tour="aac-sentence-strip"]');
    if (!strip) return false;
    const btns = Array.from(strip.querySelectorAll('button'));
    const speakBtn = btns.find(b => b.textContent?.includes('SPEAK') || b.title?.includes('SPEAK'));
    if (speakBtn && !speakBtn.disabled) {
      speakBtn.click();
      return true;
    }
    // Also try clicking the strip container itself which triggers onSpeak
    strip.click();
    return true;
  });
  console.log('Clicked SPEAK:', clickedSpeak);
  await new Promise(r => setTimeout(r, 3500));

  console.log('\n--- VERIFICATION AUDIT ---');
  const usedSystem = aacLogs.some(l => l.includes('system speech') || l.includes('speakWithBrowserSpeechSynthesis'));
  const usedAmyStitched = aacLogs.some(l => l.includes('stitched neural sentence in amy\'s voice'));
  const usedAmyFile = aacLogs.some(l => l.includes('/assets/audio/aac/amy/'));

  console.log('Used System Fallback Voice?', usedSystem);
  console.log('Used Amy Stitched Neural Voice?', usedAmyStitched);
  console.log('Used Amy Authentic Audio Files?', usedAmyFile);

  await page.screenshot({ path: 'C:/Users/dhenp/.gemini/antigravity/brain/74eea9cb-9d1e-45ad-af1c-852fac63e935/live_verified_amy_stitched.png' });
  await browser.close();
})();
