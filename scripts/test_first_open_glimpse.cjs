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

  const viewports = [
    { name: 'desktop', width: 1280, height: 850 },
    { name: 'iphone14', width: 390, height: 844, isMobile: true, hasTouch: true },
    { name: 'iphonese', width: 320, height: 568, isMobile: true, hasTouch: true }
  ];

  for (const vp of viewports) {
    const page = await browser.newPage();
    await page.setViewport({
      width: vp.width,
      height: vp.height,
      isMobile: !!vp.isMobile,
      hasTouch: !!vp.hasTouch
    });

    // Clear all storage before page loads to simulate 100% brand-new first-time user
    await page.evaluateOnNewDocument(() => {
      localStorage.clear();
      sessionStorage.clear();
    });

    console.log(`Navigating to ${vp.name}...`);
    await page.goto('http://localhost:4173', { waitUntil: 'domcontentloaded' });

    // Wait a brief moment for initial render
    await new Promise(r => setTimeout(r, 600));

    // Verify whether dashboard elements exist in DOM
    const dashboardCheck = await page.evaluate(() => {
      const homeHeader = document.querySelector('header');
      const navBar = document.querySelector('nav');
      const aacGrid = document.querySelector('[data-testid="aac-grid"]');
      const childRoom = document.body.innerText.includes("Child's Room") || document.body.innerText.includes("Good morning");
      const onboardingWelcome = document.body.innerText.includes("Welcome to BeeYou");
      return {
        hasHomeHeader: !!homeHeader,
        hasNavBar: !!navBar,
        hasAacGrid: !!aacGrid,
        hasChildRoomText: childRoom,
        hasOnboardingWelcome: onboardingWelcome
      };
    });

    console.log(`${vp.name} DOM check:`, dashboardCheck);

    const screenshotPath = path.join(ARTIFACT_DIR, `live_first_open_${vp.name}.png`);
    await page.screenshot({ path: screenshotPath, fullPage: false });
    console.log(`Saved screenshot: ${screenshotPath}`);

    await page.close();
  }

  await browser.close();
  console.log('All tests completed successfully.');
}

run().catch(err => {
  console.error(err);
  process.exit(1);
});
