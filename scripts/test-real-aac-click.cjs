const puppeteer = require('puppeteer-core');

(async () => {
  const browser = await puppeteer.launch({
    executablePath: 'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe',
    headless: true,
    args: ['--no-sandbox', '--disable-setuid-sandbox', '--autoplay-policy=no-user-gesture-required']
  });
  const page = await browser.newPage();
  await page.setViewport({ width: 1280, height: 800 });

  page.on('console', msg => {
    const t = msg.text();
    if (t.includes('[AAC Speech]') || t.includes('[Audio]')) {
      console.log('[LOG]', t);
    }
  });

  page.on('response', res => {
    const u = res.url();
    if (u.includes('/assets/audio/aac/')) {
      console.log('[AUDIO FETCH]', res.status(), u);
    }
  });

  // Set Amy voice in local storage before load
  await page.evaluateOnNewDocument(() => {
    const state = {
      settings: {
        voicePersona: 'amy',
        language: 'en'
      }
    };
    localStorage.setItem('beeyou_app_state_v1', JSON.stringify(state));
  });

  console.log('Navigating...');
  await page.goto('https://beeyou.dhendpanda.workers.dev', { waitUntil: 'networkidle2' });
  
  await page.evaluate(() => {
    const btns = Array.from(document.querySelectorAll('button'));
    const aacBtn = btns.find(b => b.textContent?.trim() === 'AAC');
    if (aacBtn) aacBtn.click();
  });
  await new Promise(r => setTimeout(r, 1500));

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

  console.log('\n--- 1. Clicking I ---');
  console.log('Clicked I:', await clickTile('I'));
  await new Promise(r => setTimeout(r, 800));

  console.log('\n--- 2. Clicking Want ---');
  console.log('Clicked Want:', await clickTile('Want'));
  await new Promise(r => setTimeout(r, 800));

  console.log('\n--- 3. Clicking Water ---');
  console.log('Clicked Water:', await clickTile('Water'));
  await new Promise(r => setTimeout(r, 800));

  // Check the sentence strip
  const sentenceText = await page.evaluate(() => {
    const strip = document.querySelector('[data-tour="aac-sentence-strip"]');
    return strip ? strip.innerText : 'strip not found';
  });
  console.log('\nSentence strip text:\n', sentenceText);

  // Now click SPEAK!
  console.log('\n--- 4. Clicking SPEAK on Sentence Bar ---');
  const clickedSpeak = await page.evaluate(() => {
    const btns = Array.from(document.querySelectorAll('button'));
    const speakBtn = btns.find(b => b.textContent?.includes('SPEAK') && !b.disabled);
    if (speakBtn) {
      speakBtn.click();
      return true;
    }
    return false;
  });
  console.log('Clicked SPEAK button:', clickedSpeak);
  await new Promise(r => setTimeout(r, 3000));

  const screenshotPath = 'C:/Users/dhenp/.gemini/antigravity/brain/74eea9cb-9d1e-45ad-af1c-852fac63e935/live_real_aac_click.png';
  await page.screenshot({ path: screenshotPath });
  console.log('Screenshot saved to:', screenshotPath);

  await browser.close();
})();
