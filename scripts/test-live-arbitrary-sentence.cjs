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
    if (t.includes('[AAC Speech]') || t.includes('speechSynthesis') || t.includes('stitched')) {
      console.log('PAGE LOG:', t);
      aacLogs.push(t);
    }
  });

  await page.goto('https://beeyou.dhendpanda.workers.dev', { waitUntil: 'networkidle2' });

  // Set persona to Amy in localStorage
  await page.evaluate(() => {
    const s = JSON.parse(localStorage.getItem('beeyou_settings') || '{}');
    s.voicePersona = 'amy';
    localStorage.setItem('beeyou_settings', JSON.stringify(s));
  });

  await page.goto('https://beeyou.dhendpanda.workers.dev', { waitUntil: 'networkidle2' });

  // Navigate to AAC
  await page.evaluate(() => {
    const btns = Array.from(document.querySelectorAll('button'));
    const aacBtn = btns.find(b => b.textContent?.trim() === 'AAC');
    if (aacBtn) aacBtn.click();
  });
  await new Promise(r => setTimeout(r, 1000));

  // Click arbitrary words to compose a custom sentence not in pre-rendered dictionary: "I", "Like", "Food", "Water"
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
  console.log('Clicking Water:', await clickTile('Water'));
  await new Promise(r => setTimeout(r, 600));

  console.log('Now clicking SPEAK on the custom multi-word sentence...');
  const clickedSpeak = await page.evaluate(() => {
    const btns = Array.from(document.querySelectorAll('button'));
    const speakBtn = btns.find(b => b.textContent?.includes('SPEAK') && !b.disabled);
    if (speakBtn) {
      speakBtn.click();
      return true;
    }
    return false;
  });
  console.log('Clicked SPEAK:', clickedSpeak);
  await new Promise(r => setTimeout(r, 3000));

  console.log('\n--- VERIFICATION AUDIT ---');
  console.log('Total AAC Logs Captured:', aacLogs.length);
  const usedSystem = aacLogs.some(l => l.includes('system speech') || l.includes('speakWithBrowserSpeechSynthesis'));
  const usedStitched = aacLogs.some(l => l.includes('Playing stitched neural sentence in amy\'s voice'));
  console.log('Used System Speech Fallback (Robotic Default)?', usedSystem);
  console.log('Used Stitched Neural Voice (Amy)?', usedStitched);

  await browser.close();
})();
