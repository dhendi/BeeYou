const puppeteer = require('puppeteer-core');

(async () => {
  const browser = await puppeteer.launch({
    executablePath: 'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe',
    headless: true,
    args: ['--no-sandbox', '--disable-setuid-sandbox', '--autoplay-policy=no-user-gesture-required']
  });

  const page = await browser.newPage();
  await page.setViewport({ width: 1280, height: 800 });

  const networkFetches = [];
  const consoleLogs = [];

  page.on('console', msg => {
    const t = msg.text();
    consoleLogs.push(t);
    if (t.includes('[AAC Speech]') || t.includes('speech') || t.includes('audio') || t.includes('Voice')) {
      console.log('PAGE LOG:', t);
    }
  });

  page.on('response', res => {
    const u = res.url();
    if (u.includes('/assets/audio/') || u.includes('/piper') || u.includes('piper')) {
      networkFetches.push({ status: res.status(), url: u });
      console.log('NETWORK FETCH:', res.status(), u);
    }
  });

  console.log('Step 1: Navigating to live worker as a fresh user...');
  await page.goto('https://beeyou.dhendpanda.workers.dev', { waitUntil: 'networkidle2' });

  console.log('Step 2: Checking default voicePersona in localStorage:');
  const initialStorage = await page.evaluate(() => {
    return localStorage.getItem('beeyou_settings') || localStorage.getItem('beeyou_app_state_v1');
  });
  console.log('Initial Storage:', initialStorage);

  console.log('Step 3: Clicking AAC in bottom bar...');
  await page.evaluate(() => {
    const btns = Array.from(document.querySelectorAll('button'));
    const aacBtn = btns.find(b => b.textContent?.trim() === 'AAC');
    if (aacBtn) aacBtn.click();
  });
  await new Promise(r => setTimeout(r, 1500));

  console.log('Step 4: Looking for Voice Settings button to select Amy...');
  const openedSettings = await page.evaluate(() => {
    const btns = Array.from(document.querySelectorAll('button'));
    const voiceBtn = btns.find(b => 
      b.title?.toLowerCase().includes('voice') || 
      b.getAttribute('aria-label')?.toLowerCase().includes('voice') ||
      b.textContent?.toLowerCase().includes('voice')
    );
    if (voiceBtn) {
      voiceBtn.click();
      return true;
    }
    return false;
  });
  console.log('Voice settings button clicked:', openedSettings);
  await new Promise(r => setTimeout(r, 1000));

  // If modal opened, select Amy and click Save
  const selectedAmy = await page.evaluate(() => {
    const btns = Array.from(document.querySelectorAll('button'));
    const amyBtn = btns.find(b => b.textContent?.includes('Amy'));
    if (amyBtn) {
      amyBtn.click();
      return true;
    }
    return false;
  });
  console.log('Clicked Amy button in modal:', selectedAmy);
  await new Promise(r => setTimeout(r, 500));

  const savedModal = await page.evaluate(() => {
    const btns = Array.from(document.querySelectorAll('button'));
    const saveBtn = btns.find(b => b.textContent?.includes('Save Preferences') || b.textContent?.includes('Save'));
    if (saveBtn) {
      saveBtn.click();
      return true;
    }
    return false;
  });
  console.log('Saved/closed modal:', savedModal);
  await new Promise(r => setTimeout(r, 1000));

  console.log('Step 5: Tapping I, Want, Water on grid...');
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

  console.log('Click I:', await clickTile('I'));
  await new Promise(r => setTimeout(r, 1000));

  console.log('Click Want:', await clickTile('Want'));
  await new Promise(r => setTimeout(r, 1000));

  console.log('Click Water (or Drink if Water not on core):');
  let clickedWater = await clickTile('Water');
  if (!clickedWater) {
    console.log('Water not visible, clicking Drink...');
    await clickTile('Drink');
  }
  await new Promise(r => setTimeout(r, 1500));

  console.log('Step 6: Checking sentence strip text...');
  const stripText = await page.evaluate(() => {
    const strip = document.querySelector('[data-tour="aac-sentence-strip"]');
    return strip ? strip.innerText.replace(/\n+/g, ' ') : '';
  });
  console.log('Sentence strip contains:', stripText);

  console.log('Step 7: Clicking SPEAK...');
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

  console.log('Step 8: Taking screenshot...');
  await page.screenshot({ path: 'C:/Users/dhenp/.gemini/antigravity/brain/74eea9cb-9d1e-45ad-af1c-852fac63e935/live_user_journey_test.png' });

  await browser.close();
})();
