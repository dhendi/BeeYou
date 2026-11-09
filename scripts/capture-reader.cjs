const puppeteer = require('puppeteer-core');
const path = require('path');

const ARTIFACT_DIR = 'C:/Users/dhenp/.gemini/antigravity/brain/74eea9cb-9d1e-45ad-af1c-852fac63e935';
const CHROME_PATH = 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe';
const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

(async () => {
  const browser = await puppeteer.launch({
    executablePath: CHROME_PATH,
    headless: true,
    args: ['--no-sandbox', '--disable-setuid-sandbox']
  });

  const page = await browser.newPage();
  await page.setViewport({ width: 390, height: 844, isMobile: true, hasTouch: true, deviceScaleFactor: 2 });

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

    const testStory = {
      id: 'story-trying-food',
      title: 'Trying a New Food',
      category: 'Body & Health',
      emoji: 'salad',
      isCustom: true,
      pages: [
        {
          pageNumber: 1,
          text: 'Mealtime is a chance to give our body energy. Sometimes there is a food on my plate that looks new.',
          emoji: 'plate',
        },
        {
          pageNumber: 2,
          text: 'A new food might look, smell, or feel different. I do not have to eat a big bite right away.',
          emoji: 'eye',
        },
      ],
      suggestedPhrases: [
        'What does this taste like?',
        'Can I try a tiny bite?',
        'No thank you, maybe later.',
        'I need a sip of water.',
      ],
    };
    localStorage.setItem('beeyou_social_stories', JSON.stringify([testStory]));
  });

  await page.reload({ waitUntil: 'networkidle2' });
  await sleep(1000);
  await page.keyboard.press('Escape');

  // Go to schedule / adventures
  await page.evaluate(() => {
    const navItems = Array.from(document.querySelectorAll('button, a'));
    const scheduleNav = navItems.find(el => el.textContent?.includes('Schedule'));
    if (scheduleNav) scheduleNav.click();
  });
  await sleep(800);

  // Switch to Adventures subtab
  await page.evaluate(() => {
    const tab = Array.from(document.querySelectorAll('button')).find(b => b.textContent?.includes('Adventures'));
    if (tab) tab.click();
  });
  await sleep(600);

  // Switch to Social Stories subtab
  await page.evaluate(() => {
    const tab = Array.from(document.querySelectorAll('button')).find(b => b.textContent?.includes('Social Stories'));
    if (tab) tab.click();
  });
  await sleep(600);

  // Click on "Trying a New Food" card to open SocialStoryReaderModal
  await page.evaluate(() => {
    const storyCard = Array.from(document.querySelectorAll('button')).find(b => 
      b.textContent?.includes('Trying a New Food')
    );
    if (storyCard) storyCard.click();
  });
  await sleep(800);

  // Scroll to bottom navigation using scrollIntoView
  await page.evaluate(() => {
    const nextBtn = Array.from(document.querySelectorAll('button')).find(b => b.textContent?.includes('Next Page') || b.textContent?.includes('Complete Story'));
    if (nextBtn) {
      nextBtn.scrollIntoView({ behavior: 'instant', block: 'center' });
    } else {
      const fixedModal = document.querySelector('.fixed.overflow-y-auto');
      if (fixedModal) fixedModal.scrollTop = fixedModal.scrollHeight;
    }
  });
  await sleep(500);

  await page.screenshot({ path: path.join(ARTIFACT_DIR, 'verify_reader_modal_bottom_aligned.png') });
  await browser.close();
  console.log('Done capturing reader modal');
})();
