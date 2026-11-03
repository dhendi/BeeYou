const puppeteer = require('puppeteer-core');
const path = require('path');

const ARTIFACT_DIR = 'C:/Users/dhenp/.gemini/antigravity/brain/74eea9cb-9d1e-45ad-af1c-852fac63e935';
const EDGE_PATH = 'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe';

async function testTransition() {
  const browser = await puppeteer.launch({
    executablePath: EDGE_PATH,
    headless: 'new',
    args: ['--no-sandbox', '--disable-setuid-sandbox']
  });

  const page = await browser.newPage();
  await page.setViewport({ width: 1280, height: 850 });

  await page.evaluateOnNewDocument(() => {
    localStorage.clear();
    sessionStorage.clear();
  });

  await page.goto('http://localhost:4173', { waitUntil: 'networkidle0' });

  // Verify we are on Step 1
  let step1Text = await page.evaluate(() => document.body.innerText.includes('Welcome to BeeYou'));
  console.log('Step 1 visible:', step1Text);

  // Click "Get Started"
  const getStartedBtn = await page.$('button[type="button"]');
  // Find button with "Get Started" or "Next"
  await page.evaluate(() => {
    const btns = Array.from(document.querySelectorAll('button'));
    const nextBtn = btns.find(b => b.innerText.includes('Get Started') || b.innerText.includes('Next') || b.innerText.includes('Continuar'));
    if (nextBtn) nextBtn.click();
  });
  await new Promise(r => setTimeout(r, 400));

  // Verify Step 2
  let step2Text = await page.evaluate(() => document.body.innerText.includes('Who will be using BeeYou'));
  console.log('Step 2 visible:', step2Text);

  // Click Next to step 3
  await page.evaluate(() => {
    const btns = Array.from(document.querySelectorAll('button'));
    const nextBtn = btns.find(b => b.innerText.includes('Continue') || b.innerText.includes('Next') || b.innerText.includes('Continuar'));
    if (nextBtn) nextBtn.click();
  });
  await new Promise(r => setTimeout(r, 400));

  // Step 3
  let step3Text = await page.evaluate(() => document.body.innerText.includes('Personalize'));
  console.log('Step 3 visible:', step3Text);

  // Click Next to step 4 or finish
  await page.evaluate(() => {
    const btns = Array.from(document.querySelectorAll('button'));
    const nextBtn = btns.find(b => b.innerText.includes('Continue') || b.innerText.includes('Next') || b.innerText.includes('Explore') || b.innerText.includes('Continuar'));
    if (nextBtn) nextBtn.click();
  });
  await new Promise(r => setTimeout(r, 500));

  // If there's another step (pairing/explore)
  await page.evaluate(() => {
    const btns = Array.from(document.querySelectorAll('button'));
    const finishBtn = btns.find(b => b.innerText.includes('Start Exploring') || b.innerText.includes('Finish') || b.innerText.includes('Continue'));
    if (finishBtn) finishBtn.click();
  });
  await new Promise(r => setTimeout(r, 800));

  // Now verify dashboard is displayed
  const dashboardShown = await page.evaluate(() => {
    const nav = document.querySelector('nav');
    const header = document.querySelector('header');
    return {
      hasNav: !!nav,
      hasHeader: !!header,
      onboardingOpen: document.body.innerText.includes('Welcome to BeeYou')
    };
  });
  console.log('Post-onboarding dashboard check:', dashboardShown);

  const screenshotPath = path.join(ARTIFACT_DIR, 'live_post_onboarding_dashboard.png');
  await page.screenshot({ path: screenshotPath, fullPage: false });
  console.log('Post-onboarding screenshot saved:', screenshotPath);

  await browser.close();
}

testTransition().catch(console.error);
