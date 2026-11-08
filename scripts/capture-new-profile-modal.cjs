const puppeteer = require('puppeteer-core');
const path = require('path');

const ARTIFACT_DIR = 'C:/Users/dhenp/.gemini/antigravity/brain/74eea9cb-9d1e-45ad-af1c-852fac63e935';
const CHROME_PATH = 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe';

(async () => {
  const browser = await puppeteer.launch({
    executablePath: CHROME_PATH,
    headless: true,
    args: ['--no-sandbox', '--disable-setuid-sandbox']
  });

  try {
    const page = await browser.newPage();
    await page.setViewport({ width: 480, height: 920, deviceScaleFactor: 2 });
    await page.goto('http://localhost:3000/?role=child', { waitUntil: 'domcontentloaded' });

    await page.evaluate(() => {
      localStorage.setItem('beeyou_onboarding_completed', 'true');
      localStorage.setItem('beeyou_adaptive_onboarding_completed', 'true');
      localStorage.setItem('beeyou_dashboard_tour_seen', 'true');
      localStorage.setItem('beeyou_guide_seen_home', 'true');
    });

    await page.reload({ waitUntil: 'domcontentloaded' });
    await new Promise(r => setTimeout(r, 1200));

    // Open Profile Switcher Modal
    console.log('Opening Profiles modal...');
    await page.evaluate(() => {
      const topBtns = Array.from(document.querySelectorAll('button'));
      const profBtn = topBtns.find(b => b.innerText && (b.innerText.includes('Profiles') || b.innerText.includes('Profile')));
      if (profBtn) profBtn.click();
    });
    await new Promise(r => setTimeout(r, 800));

    // Screenshot 1: View 1 Profiles Grid
    const profilesPath = path.join(ARTIFACT_DIR, 'new_profiles_view1_grid.png');
    await page.screenshot({ path: profilesPath });
    console.log('Saved profiles grid:', profilesPath);

    // Click "+ Add Profile"
    console.log('Clicking + Add Profile...');
    await page.evaluate(() => {
      const btns = Array.from(document.querySelectorAll('button'));
      const addBtn = btns.find(b => b.innerText && b.innerText.includes('Add Profile'));
      if (addBtn) addBtn.click();
    });
    await new Promise(r => setTimeout(r, 800));

    // Type a name to see the live preview in action
    await page.evaluate(() => {
      const input = document.querySelector('input[type="text"]');
      if (input) {
        input.value = 'Alex';
        input.dispatchEvent(new Event('input', { bubbles: true }));
      }
    });
    await new Promise(r => setTimeout(r, 500));

    // Screenshot 2: View 3 Add Profile Studio
    const addProfilePath = path.join(ARTIFACT_DIR, 'new_add_profile_view3_studio.png');
    await page.screenshot({ path: addProfilePath });
    console.log('Saved new Add Profile Studio:', addProfilePath);

  } finally {
    await browser.close();
  }
})();
