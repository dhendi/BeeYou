const puppeteer = require('puppeteer-core');
const path = require('path');

const ARTIFACT_DIR = 'C:/Users/dhenp/.gemini/antigravity/brain/74eea9cb-9d1e-45ad-af1c-852fac63e935';
const CHROME_PATH = 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe';
const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

const mealtimeStory = {
  id: 'story-mealtime-custom',
  title: 'Mealtime',
  isCustom: true,
  emoji: 'star',
  pages: [
    {
      pageNumber: 1,
      text: 'Mealtime is a chance to give our body energy.\n\nSometimes there is a food on my plate that looks new.',
      image: 'star',
      sensoryHint: 'Take your time.'
    }
  ],
  suggestedPhrases: [
    'What does this taste like?',
    'Can I try a tiny bite?',
    'No thank you, maybe later.',
    'I need a sip of water.'
  ]
};

(async () => {
  const browser = await puppeteer.launch({
    executablePath: CHROME_PATH,
    headless: true,
    args: ['--no-sandbox', '--disable-setuid-sandbox']
  });

  const page = await browser.newPage();
  await page.setViewport({ width: 390, height: 844, isMobile: true, hasTouch: true, deviceScaleFactor: 2 });

  await page.goto('http://localhost:3000/', { waitUntil: 'networkidle2' });

  await page.evaluate((story) => {
    localStorage.clear();
    localStorage.setItem('beeyou_onboarding_completed', 'true');
    localStorage.setItem('beeyou_adaptive_onboarding_completed', 'true');
    localStorage.setItem('beeyou_onboarding_welcomed', 'true');
    localStorage.setItem('beeyou_welcome_dismissed', 'true');
    localStorage.setItem('beeyou_dashboard_setup_completed', 'true');
    localStorage.setItem('beeyou_guide_seen_home', 'true');
    localStorage.setItem('beeyou_guide_seen_home_default', 'true');
    localStorage.setItem('beeyou_guide_seen_schedule', 'true');
    localStorage.setItem('beeyou_guide_seen_schedule_default', 'true');
    localStorage.setItem('beeyou_guide_seen_tools', 'true');
    localStorage.setItem('beeyou_guide_seen_tools_default', 'true');
    localStorage.setItem('beeyou_guide_seen_me', 'true');
    localStorage.setItem('beeyou_guide_seen_me_default', 'true');
    localStorage.setItem('beeyou_guide_seen_aac', 'true');
    localStorage.setItem('beeyou_guide_seen_aac_default', 'true');
    localStorage.setItem('beeyou_user_persona', 'child');
    localStorage.setItem('beeyou_theme', 'theme-bee');
    localStorage.setItem('beeyou_child_name', 'Dee');
    localStorage.setItem('beeyou_social_stories', JSON.stringify([story]));
  }, mealtimeStory);

  await page.reload({ waitUntil: 'networkidle2' });
  await sleep(1000);

  // Navigate to Schedule
  await page.evaluate(() => {
    const navButtons = Array.from(document.querySelectorAll('nav button, [role="navigation"] button'));
    const schedBtn = navButtons.find(b => b.textContent.includes('Schedule'));
    if (schedBtn) schedBtn.click();
  });
  await sleep(800);

  // Adventures subtab
  await page.evaluate(() => {
    const subtabs = Array.from(document.querySelectorAll('button'));
    const advTab = subtabs.find(b => b.textContent.trim().includes('Adventures'));
    if (advTab) advTab.click();
  });
  await sleep(800);

  // Social stories subtab
  await page.evaluate(() => {
    const buttons = Array.from(document.querySelectorAll('button'));
    const storyTab = buttons.find(b => b.textContent.includes('Social Stories'));
    if (storyTab) storyTab.click();
  });
  await sleep(600);

  // Click "Read story" button
  console.log('Clicking Read story button...');
  await page.evaluate(() => {
    const readBtn = Array.from(document.querySelectorAll('button')).find(b => b.textContent.includes('Read story'));
    if (readBtn) readBtn.click();
  });
  await sleep(1500);

  await page.screenshot({ path: path.join(ARTIFACT_DIR, 'verify_alignment_screen3_social_story.png') });

  await browser.close();
  console.log('Captured opened Social Story Reader!');
})();
