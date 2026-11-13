const puppeteer = require('puppeteer-core');
const fs = require('fs');
const path = require('path');

const ARTIFACT_DIR = 'C:/Users/dhenp/.gemini/antigravity/brain/74eea9cb-9d1e-45ad-af1c-852fac63e935/part10_evidence';
const CHROME_PATH = 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe';
const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

async function run() {
  console.log('=== CAPTURING ONBOARDING & FAMILY AUTH AUDIT ===');

  const browser = await puppeteer.launch({
    executablePath: CHROME_PATH,
    headless: 'new',
    args: ['--no-sandbox', '--disable-setuid-sandbox', '--use-gl=angle', '--use-angle=swiftshader']
  });

  const viewports = [
    { name: 'phone_compact', width: 360, height: 780, isMobile: true, hasTouch: true },
    { name: 'iphone_portrait', width: 393, height: 852, isMobile: true, hasTouch: true },
    { name: 'phone_landscape', width: 852, height: 393, isMobile: true, hasTouch: true },
    { name: 'ipad_portrait', width: 820, height: 1180, isMobile: false, hasTouch: true },
    { name: 'ipad_landscape', width: 1180, height: 820, isMobile: false, hasTouch: true },
  ];

  for (const vp of viewports) {
    // 09. Adaptive Onboarding Flow (Initial app launch)
    const pageOnboarding = await browser.newPage();
    await pageOnboarding.setViewport({
      width: vp.width,
      height: vp.height,
      deviceScaleFactor: 2,
      isMobile: vp.isMobile,
      hasTouch: vp.hasTouch
    });
    await pageOnboarding.evaluateOnNewDocument(() => {
      localStorage.clear();
      sessionStorage.clear();
      localStorage.setItem('beeyou_onboarding_completed', 'false');
    });
    await pageOnboarding.goto('http://127.0.0.1:3000/?view=home', { waitUntil: 'networkidle2' });
    await sleep(800);
    await pageOnboarding.screenshot({ path: path.join(ARTIFACT_DIR, `${vp.name}_09_adaptive_onboarding_flow.png`) });
    console.log(`Saved ${vp.name}_09_adaptive_onboarding_flow.png`);
    await pageOnboarding.close();

    // 10. Family Auth Modal (Login & Register)
    const pageAuth = await browser.newPage();
    await pageAuth.setViewport({
      width: vp.width,
      height: vp.height,
      deviceScaleFactor: 2,
      isMobile: vp.isMobile,
      hasTouch: vp.hasTouch
    });
    await pageAuth.evaluateOnNewDocument(() => {
      localStorage.setItem('beeyou_onboarding_completed', 'true');
      localStorage.setItem('beeyou_aac_prompt_completed', 'true');
    });
    await pageAuth.goto('http://127.0.0.1:3000/?view=home', { waitUntil: 'networkidle2' });
    await sleep(800);
    await pageAuth.evaluate(() => {
      window.dispatchEvent(new CustomEvent('beeyou_open_login'));
    });
    await sleep(600);
    await pageAuth.screenshot({ path: path.join(ARTIFACT_DIR, `${vp.name}_10_family_auth_login.png`) });
    console.log(`Saved ${vp.name}_10_family_auth_login.png`);

    // Switch to Register tab
    await pageAuth.evaluate(() => {
      const regTab = Array.from(document.querySelectorAll('button')).find(b => (b.innerText || '').toLowerCase().includes('register') || (b.innerText || '').toLowerCase().includes('create'));
      if (regTab) regTab.click();
    });
    await sleep(500);
    await pageAuth.screenshot({ path: path.join(ARTIFACT_DIR, `${vp.name}_11_family_auth_register.png`) });
    console.log(`Saved ${vp.name}_11_family_auth_register.png`);
    await pageAuth.close();

    // 12. AAC 6-Step Interactive Tour Modal
    const pageTour = await browser.newPage();
    await pageTour.setViewport({
      width: vp.width,
      height: vp.height,
      deviceScaleFactor: 2,
      isMobile: vp.isMobile,
      hasTouch: vp.hasTouch
    });
    await pageTour.evaluateOnNewDocument(() => {
      localStorage.setItem('beeyou_onboarding_completed', 'true');
      localStorage.setItem('beeyou_aac_prompt_completed', 'true');
    });
    await pageTour.goto('http://127.0.0.1:3000/?view=home', { waitUntil: 'networkidle2' });
    await sleep(800);
    await pageTour.evaluate(() => {
      window.dispatchEvent(new CustomEvent('beeyou_start_onboarding_tour'));
    });
    await sleep(600);
    await pageTour.screenshot({ path: path.join(ARTIFACT_DIR, `${vp.name}_12_aac_onboarding_tour.png`) });
    console.log(`Saved ${vp.name}_12_aac_onboarding_tour.png`);
    await pageTour.close();
  }

  await browser.close();
  console.log('=== ONBOARDING & AUTH AUDIT COMPLETED ===');
}

run().catch((err) => {
  console.error(err);
  process.exit(1);
});
