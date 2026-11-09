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

  const page = await browser.newPage();
  await page.setViewport({ width: 420, height: 844, deviceScaleFactor: 2 });

  await page.evaluateOnNewDocument(() => {
    localStorage.setItem('beeyou_onboarding_completed', 'true');
    localStorage.setItem('beeyou_onboarding_welcomed', 'true');
    localStorage.setItem('beeyou_welcome_dismissed', 'true');
    localStorage.setItem('beeyou_active_device_view', 'caregiver');
    sessionStorage.setItem('beeyou_active_device_view', 'caregiver');
    sessionStorage.setItem('beeyou_user_role', 'caregiver');
    localStorage.setItem('beeyou_user_role', 'caregiver');
    
    const profiles = [
      { id: 'prof-1', name: 'Dhen', avatarEmoji: 'bee', voicePersona: 'system' },
      { id: 'prof-2', name: 'poop', avatarEmoji: 'turtle', voicePersona: 'system' }
    ];
    localStorage.setItem('beeyou_saved_profiles_v1', JSON.stringify(profiles));
    localStorage.setItem('beeyou_active_profile_id_v1', 'prof-2');
  });

  await page.goto('http://localhost:3000/?role=caregiver', { waitUntil: 'networkidle2' });
  await new Promise(r => setTimeout(r, 1200));

  await page.keyboard.press('Escape');
  await new Promise(r => setTimeout(r, 300));

  // Open modal
  await page.evaluate(() => {
    const switchBtn = Array.from(document.querySelectorAll('button')).find(b => (b.textContent || '').trim().includes('Switch'));
    if (switchBtn) switchBtn.click();
  });
  await new Promise(r => setTimeout(r, 500));

  // Click "+ Add Profile"
  await page.evaluate(() => {
    const addBtn = Array.from(document.querySelectorAll('button')).find(b => (b.textContent || '').includes('Add Profile'));
    if (addBtn) addBtn.click();
  });
  await new Promise(r => setTimeout(r, 600));

  await page.screenshot({ path: path.join(ARTIFACT_DIR, 'caregiver_add_profile_studio.png') });
  console.log('Captured profile studio from caregiver switch');

  await browser.close();
})();
