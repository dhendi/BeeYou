const puppeteer = require('puppeteer-core');
const path = require('path');

const ARTIFACT_DIR = 'C:/Users/dhenp/.gemini/antigravity/brain/74eea9cb-9d1e-45ad-af1c-852fac63e935';
const EDGE_PATH = 'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe';

async function run() {
  const browser = await puppeteer.launch({
    executablePath: EDGE_PATH,
    headless: 'new',
    args: ['--no-sandbox', '--disable-setuid-sandbox']
  });

  const tabs = [
    { id: 'home', navText: 'home' },
    { id: 'schedule', navText: 'schedule' },
    { id: 'tools', navText: 'toolkit' },
    { id: 'me', navText: 'me' }
  ];

  for (const tab of tabs) {
    const page = await browser.newPage();
    await page.setViewport({ width: 1280, height: 850 });

    await page.evaluateOnNewDocument((tabId) => {
      localStorage.clear();
      sessionStorage.clear();
      localStorage.setItem('beeyou_onboarding_completed', 'true');
      ['home', 'schedule', 'tools', 'me'].forEach(t => {
        if (t !== tabId) {
          localStorage.setItem(`beeyou_guide_seen_${t}`, 'true');
        }
      });
    }, tab.id);

    await page.goto('http://localhost:4173', { waitUntil: 'networkidle0' });

    if (tab.id !== 'home') {
      await page.evaluate((navText) => {
        const navButtons = Array.from(document.querySelectorAll('nav button'));
        const btn = navButtons.find(b => b.innerText.trim().toLowerCase() === navText);
        if (btn) btn.click();
      }, tab.navText);
      await new Promise(r => setTimeout(r, 600));
    } else {
      await new Promise(r => setTimeout(r, 600));
    }

    const check = await page.evaluate(() => {
      const modal = document.querySelector('[role="dialog"]');
      const title = document.querySelector('#guide-modal-title');
      return {
        hasModal: !!modal,
        title: title ? title.innerText : null
      };
    });
    console.log(`Tab ${tab.id} guide check:`, check);

    const screenshotPath = path.join(ARTIFACT_DIR, `live_guide_${tab.id}_desktop.png`);
    await page.screenshot({ path: screenshotPath, fullPage: false });
    console.log(`Saved screenshot: ${screenshotPath}`);

    await page.close();
  }

  // Mobile screenshots for all 4 tabs on iPhone 14
  for (const tab of tabs) {
    const page = await browser.newPage();
    await page.setViewport({ width: 390, height: 844, isMobile: true, hasTouch: true });

    await page.evaluateOnNewDocument((tabId) => {
      localStorage.clear();
      sessionStorage.clear();
      localStorage.setItem('beeyou_onboarding_completed', 'true');
      ['home', 'schedule', 'tools', 'me'].forEach(t => {
        if (t !== tabId) {
          localStorage.setItem(`beeyou_guide_seen_${t}`, 'true');
        }
      });
    }, tab.id);

    await page.goto('http://localhost:4173', { waitUntil: 'networkidle0' });

    if (tab.id !== 'home') {
      await page.evaluate((navText) => {
        const navButtons = Array.from(document.querySelectorAll('nav button'));
        const btn = navButtons.find(b => b.innerText.trim().toLowerCase() === navText);
        if (btn) btn.click();
      }, tab.navText);
      await new Promise(r => setTimeout(r, 600));
    } else {
      await new Promise(r => setTimeout(r, 600));
    }

    const screenshotPath = path.join(ARTIFACT_DIR, `live_guide_${tab.id}_iphone14.png`);
    await page.screenshot({ path: screenshotPath, fullPage: false });
    console.log(`Saved mobile screenshot: ${screenshotPath}`);

    await page.close();
  }

  // Also iPhone SE for home
  const sePage = await browser.newPage();
  await sePage.setViewport({ width: 320, height: 568, isMobile: true, hasTouch: true });
  await sePage.evaluateOnNewDocument(() => {
    localStorage.clear();
    sessionStorage.clear();
    localStorage.setItem('beeyou_onboarding_completed', 'true');
    ['schedule', 'tools', 'me'].forEach(t => {
      localStorage.setItem(`beeyou_guide_seen_${t}`, 'true');
    });
  });
  await sePage.goto('http://localhost:4173', { waitUntil: 'networkidle0' });
  await new Promise(r => setTimeout(r, 600));
  const sePath = path.join(ARTIFACT_DIR, 'live_guide_home_iphonese.png');
  await sePage.screenshot({ path: sePath, fullPage: false });
  console.log(`Saved iPhone SE screenshot: ${sePath}`);
  await sePage.close();

  await browser.close();
  console.log('All guide tests finished successfully.');
}

run().catch(err => {
  console.error(err);
  process.exit(1);
});
