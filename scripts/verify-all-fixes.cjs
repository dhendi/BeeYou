const puppeteer = require('puppeteer-core');
const path = require('path');

const ARTIFACT_DIR = 'C:/Users/dhenp/.gemini/antigravity/brain/74eea9cb-9d1e-45ad-af1c-852fac63e935';
const CHROME_PATH = 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe';
const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

(async () => {
  const browser = await puppeteer.launch({
    executablePath: CHROME_PATH,
    headless: true,
    args: ['--no-sandbox', '--disable-setuid-sandbox', '--autoplay-policy=no-user-gesture-required']
  });

  const page = await browser.newPage();
  await page.setViewport({ width: 390, height: 844, isMobile: true, hasTouch: true, deviceScaleFactor: 2 });

  page.on('console', msg => console.log('BROWSER:', msg.type(), msg.text()));

  await page.goto('http://localhost:3000/', { waitUntil: 'networkidle2' });

  await page.evaluate(() => {
    localStorage.clear();
    localStorage.setItem('beeyou_onboarding_completed', 'true');
    localStorage.setItem('beeyou_adaptive_onboarding_completed', 'true');
    localStorage.setItem('beeyou_onboarding_welcomed', 'true');
    localStorage.setItem('beeyou_welcome_dismissed', 'true');
    localStorage.setItem('beeyou_dashboard_setup_completed', 'true');
    localStorage.setItem('beeyou_guide_seen_home', 'true');
    localStorage.setItem('beeyou_guide_seen_home_default', 'true');
    localStorage.setItem('beeyou_guide_seen_schedule', 'true');
    localStorage.setItem('beeyou_guide_seen_adventures', 'true');
    localStorage.setItem('beeyou_guide_seen_stories', 'true');
    localStorage.setItem('beeyou_user_persona', 'child');
    localStorage.setItem('beeyou_theme', 'theme-bee');
  });

  await page.reload({ waitUntil: 'networkidle2' });
  await sleep(1000);
  await page.keyboard.press('Escape');
  await sleep(300);

  // 1. TEST PREFERENCES MODAL: SOUND TAB & PLAY BUTTONS
  console.log('=== TEST 1: Preferences Sound Tab Play Buttons ===');
  await page.evaluate(() => {
    const sensoryBtn = document.querySelector('button[aria-label="Sensory"]') || 
                       document.querySelector('button[title*="Sensory"]');
    if (sensoryBtn) sensoryBtn.click();
  });
  await sleep(600);

  // Switch to Sound tab
  await page.evaluate(() => {
    const soundTab = document.querySelector('button[data-tab="audio"]');
    if (soundTab) soundTab.click();
  });
  await sleep(600);

  // Click play button on Gentle Chime
  const soundTestResult = await page.evaluate(async () => {
    const playButtons = Array.from(document.querySelectorAll('button[aria-label*="Preview"]'));
    if (playButtons.length > 0) {
      playButtons[0].click(); // Gentle Chime
      return { clicked: true, count: playButtons.length };
    }
    return { clicked: false, count: 0 };
  });
  console.log('Sound test result:', soundTestResult);
  await sleep(600);
  await page.screenshot({ path: path.join(ARTIFACT_DIR, 'verify_fix_sound_tab.png') });

  // Close preferences
  await page.evaluate(() => {
    const doneBtn = Array.from(document.querySelectorAll('button')).find(b => b.textContent?.trim() === 'Done');
    if (doneBtn) doneBtn.click();
  });
  await sleep(600);

  // 2. TEST EMERGENCY SENSORY MODE SOUNDSCAPE
  console.log('=== TEST 2: Emergency Sensory Mode Soundscape ===');
  await page.evaluate(() => {
    const sosBtn = Array.from(document.querySelectorAll('button')).find(b => 
      b.getAttribute('aria-label')?.includes('Emergency Sensory Overload') ||
      b.textContent?.includes('Sensory SOS')
    );
    if (sosBtn) sosBtn.click();
  });
  await sleep(800);

  // Tap "Sound On"
  const sosAudioResult = await page.evaluate(async () => {
    const soundToggle = Array.from(document.querySelectorAll('button')).find(b => 
      b.textContent?.includes('Sound Off') || b.textContent?.includes('Sound On')
    );
    if (soundToggle) {
      soundToggle.click();
      await new Promise(r => setTimeout(r, 400));
      // Select River
      const select = document.querySelector('select');
      if (select) {
        select.value = 'stream';
        select.dispatchEvent(new Event('change', { bubbles: true }));
      }
      return { toggled: true, soundText: soundToggle.textContent };
    }
    return { toggled: false };
  });
  console.log('SOS audio result:', sosAudioResult);
  await sleep(600);
  await page.screenshot({ path: path.join(ARTIFACT_DIR, 'verify_fix_sos_sound.png') });

  // Close SOS mode
  await page.evaluate(() => {
    const closeBtn = document.querySelector('button[aria-label*="Close"]') || 
                     Array.from(document.querySelectorAll('button')).find(b => b.textContent?.includes('Close'));
    if (closeBtn) closeBtn.click();
  });
  await sleep(500);

  // 3. TEST ADVENTURES VIEW ALIGNMENT
  console.log('=== TEST 3: Adventures View Alignment ===');
  await page.evaluate(() => {
    // Navigate to Schedule / Adventures tab
    const navItems = Array.from(document.querySelectorAll('button, a'));
    const scheduleNav = navItems.find(el => el.textContent?.includes('Schedule'));
    if (scheduleNav) scheduleNav.click();
  });
  await sleep(800);

  // Switch to Adventures sub-tab if needed
  await page.evaluate(() => {
    const tab = Array.from(document.querySelectorAll('button')).find(b => b.textContent?.includes('Adventures'));
    if (tab) tab.click();
  });
  await sleep(600);
  await page.screenshot({ path: path.join(ARTIFACT_DIR, 'verify_fix_adventures_alignment.png') });

  // 4. TEST SOCIAL STORY READER ALIGNMENT
  console.log('=== TEST 4: Social Story Reader Alignment ===');
  await page.evaluate(() => {
    // Click on "Stories" subtab or find a story to open
    const storiesTab = Array.from(document.querySelectorAll('button')).find(b => b.textContent?.includes('Stories'));
    if (storiesTab) storiesTab.click();
  });
  await sleep(600);

  await page.evaluate(() => {
    const storyCard = Array.from(document.querySelectorAll('button')).find(b => 
      b.textContent?.includes('When Plans Change') || b.textContent?.includes('Birthday') || b.textContent?.includes('Story')
    );
    if (storyCard) storyCard.click();
  });
  await sleep(800);
  await page.screenshot({ path: path.join(ARTIFACT_DIR, 'verify_fix_story_reader_alignment.png') });

  await browser.close();
  console.log('All verification steps completed successfully!');
})();
