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
  await page.setViewport({ width: 440, height: 900, deviceScaleFactor: 2 });

  await page.evaluateOnNewDocument(() => {
    localStorage.clear();
    localStorage.setItem('beeyou_onboarding_completed', 'true');
    localStorage.setItem('beeyou_adaptive_onboarding_completed', 'true');
    localStorage.setItem('beeyou_onboarding_welcomed', 'true');
    localStorage.setItem('beeyou_welcome_dismissed', 'true');
    localStorage.setItem('beeyou_dashboard_setup_completed', 'true');
    localStorage.setItem('beeyou_guide_seen_home', 'true');
    localStorage.setItem('beeyou_guide_seen_home_default', 'true');
    localStorage.setItem('beeyou_guide_seen_schedule', 'true');
    localStorage.setItem('beeyou_guide_seen_toolkit', 'true');
    localStorage.setItem('beeyou_guide_seen_tools', 'true');
    localStorage.setItem('beeyou_guide_seen_aac', 'true');
    localStorage.setItem('beeyou_guide_seen_me', 'true');
    localStorage.setItem('beeyou_guide_seen_feelings', 'true');
    localStorage.setItem('beeyou_guide_seen_adventures', 'true');
    localStorage.setItem('beeyou_aac_prompt_dismissed', 'true');
    localStorage.setItem('beeyou_aac_prompt_completed', 'true');
    localStorage.setItem('beeyou_aac_experience_level', 'intermediate');
    localStorage.setItem('beeyou_user_persona', 'child');
    localStorage.setItem('beeyou_theme', 'theme-bee');
  });

  await page.goto('http://localhost:3000/', { waitUntil: 'networkidle2' });
  await sleep(1500);

  const navLabels = ['Schedule', 'Toolkit', 'AAC', 'Me'];
  for (const label of navLabels) {
    console.log(`Clicking ${label}...`);
    const clicked = await page.evaluate((targetLabel) => {
      const footer = document.querySelector('footer');
      if (!footer) return false;
      const btns = Array.from(footer.querySelectorAll('button'));
      const btn = btns.find((b) => b.innerText.includes(targetLabel));
      if (btn) {
        btn.click();
        return true;
      }
      return false;
    }, label);
    console.log(`Clicked ${label}:`, clicked);
    await sleep(1000);
    const p = path.join(ARTIFACT_DIR, `screen_${label.toLowerCase()}.png`);
    await page.screenshot({ path: p });
  }

  await browser.close();
})();
