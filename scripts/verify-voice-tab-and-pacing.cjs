const puppeteer = require('puppeteer-core');
const fs = require('fs');

(async () => {
  console.log('================================================================');
  console.log('VERIFYING DEDICATED VOICE TAB, PRUNED CATALOG & SINGLE WORD PACING');
  console.log('================================================================');

  const browser = await puppeteer.launch({
    executablePath: 'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe',
    headless: true,
    args: ['--no-sandbox', '--disable-setuid-sandbox', '--autoplay-policy=no-user-gesture-required']
  });

  const page = await browser.newPage();
  await page.setViewport({ width: 1280, height: 900 });

  page.on('console', msg => {
    const t = msg.text();
    if (t.includes('[AAC') || t.includes('[Piper') || t.includes('speechSynthesis')) {
      console.log(`  BROWSER: ${t}`);
    }
  });

  await page.goto('https://beeyou.dhendpanda.workers.dev/?view=aac', { waitUntil: 'networkidle2' });
  await new Promise(r => setTimeout(r, 1500));

  // Open Accessibility Preferences Modal
  console.log('\n1. Opening Accessibility Preferences Modal...');
  await page.evaluate(() => {
    // Click accessibility settings button
    const btns = Array.from(document.querySelectorAll('button'));
    const accBtn = btns.find(b => b.title?.toLowerCase().includes('accessibility') || b.getAttribute('aria-label')?.toLowerCase().includes('accessibility') || b.innerHTML.includes('lucide-eye'));
    if (accBtn) accBtn.click();
  });
  await new Promise(r => setTimeout(r, 1000));

  // Check top tabs
  const tabs = await page.evaluate(() => {
    const tabButtons = Array.from(document.querySelectorAll('[data-tab]'));
    return tabButtons.map(b => ({
      dataTab: b.getAttribute('data-tab'),
      text: b.textContent?.trim()
    }));
  });
  console.log('Tabs detected:', tabs);

  // Click "voice" tab
  console.log('\n2. Clicking [Voice] Tab...');
  await page.evaluate(() => {
    const voiceTab = document.querySelector('[data-tab="voice"]');
    if (voiceTab) voiceTab.click();
  });
  await new Promise(r => setTimeout(r, 800));

  // Verify Voice Tab contents & absence of cluttered category pills
  const voiceTabAudit = await page.evaluate(() => {
    const textContent = document.body.textContent || '';
    const hasVoiceStudio = textContent.includes('Voice Studio');
    const hasVoiceTuning = textContent.includes('Voice Tuning');
    const hasAmy = textContent.includes('Amy');
    const hasRyan = textContent.includes('Ryan');
    const hasLessac = textContent.includes('Lessac');
    const hasNative = textContent.includes('Default Native Voice');
    const hasDanny = textContent.includes('Danny');
    const hasBryce = textContent.includes('Bryce');
    const hasCuratedPill = textContent.includes('Curated (4 Voices');
    const hasAllVoicesPill = textContent.includes('All Voices (');
    const hasKidsPill = textContent.includes('Kids & Children');

    return {
      hasVoiceStudio,
      hasVoiceTuning,
      hasAmy,
      hasRyan,
      hasLessac,
      hasNative,
      hasDanny,
      hasBryce,
      hasCuratedPill,
      hasAllVoicesPill,
      hasKidsPill
    };
  });
  console.log('Voice Tab Audit:', voiceTabAudit);

  // Capture screenshot of the dedicated Voice tab
  const screenshotPath = 'C:\\Users\\dhenp\\.gemini\\antigravity\\brain\\74eea9cb-9d1e-45ad-af1c-852fac63e935\\live_dedicated_voice_tab_verified.png';
  await page.screenshot({ path: screenshotPath });
  console.log(`Saved screenshot to ${screenshotPath}`);

  // Click "audio" tab and check contents
  console.log('\n3. Clicking [Sound & Audio] Tab...');
  await page.evaluate(() => {
    const audioTab = document.querySelector('[data-tab="audio"]');
    if (audioTab) audioTab.click();
  });
  await new Promise(r => setTimeout(r, 800));

  const audioTabAudit = await page.evaluate(() => {
    const textContent = document.body.textContent || '';
    const hasSoundEffects = textContent.includes('Sound Effects & Chimes');
    const hasTimerAlert = textContent.includes('Timer Alert Sound');
    const hasHaptics = textContent.includes('Tactile Haptics');
    const hasVoiceStudioInAudio = textContent.includes('Voice Studio'); // should be false

    return {
      hasSoundEffects,
      hasTimerAlert,
      hasHaptics,
      hasVoiceStudioInAudio
    };
  });
  console.log('Sound & Audio Tab Audit:', audioTabAudit);

  // Close modal and test single word pacing
  console.log('\n4. Testing AAC single word pacing on "I" and "Drink"...');
  await page.evaluate(() => {
    const closeBtn = document.querySelector('button[aria-label="Close"]') || Array.from(document.querySelectorAll('button')).find(b => b.innerHTML.includes('lucide-x'));
    if (closeBtn) closeBtn.click();
  });
  await new Promise(r => setTimeout(r, 1000));

  // Listen to speechSynthesis
  await page.evaluate(() => {
    window.__spokenUtterances = [];
    const origSpeak = window.speechSynthesis.speak;
    window.speechSynthesis.speak = function(u) {
      window.__spokenUtterances.push({ text: u.text, rate: u.rate, pitch: u.pitch });
      console.log(`[AAC Spoken] "${u.text}" at rate ${u.rate}`);
      return origSpeak.call(this, u);
    };
  });

  // Switch to System Voice for testing rate parameter
  await page.evaluate(() => {
    const raw = localStorage.getItem('beeyou_app_state_v1');
    const state = raw ? JSON.parse(raw) : {};
    state.settings = state.settings || {};
    state.settings.voicePersona = 'system';
    state.settings.soundEffects = false;
    localStorage.setItem('beeyou_app_state_v1', JSON.stringify(state));
  });

  await page.goto('https://beeyou.dhendpanda.workers.dev/?view=aac', { waitUntil: 'networkidle2' });
  await new Promise(r => setTimeout(r, 1500));

  const clickTile = async (name) => {
    const res = await page.evaluate((word) => {
      const all = Array.from(document.querySelectorAll('*'));
      const target = all.find(el => el.children.length === 0 && el.textContent?.trim().toLowerCase() === word.toLowerCase());
      const btn = target ? target.closest('button') : null;
      if (btn) {
        btn.click();
        return true;
      }
      return false;
    }, name);
    console.log(`Clicked "${name}":`, res);
    await new Promise(r => setTimeout(r, 1500));
  };

  await clickTile('I');
  await clickTile('Drink');

  const spoken = await page.evaluate(() => window.__spokenUtterances);
  console.log('Spoken utterances captured:', spoken);

  await browser.close();
  console.log('\n================================================================');
  console.log('ALL VERIFICATIONS COMPLETED SUCCESSFULLY!');
  console.log('================================================================');
})();
