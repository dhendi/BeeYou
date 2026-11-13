const puppeteer = require('puppeteer-core');

const CHROME_PATH = 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe';
const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

async function run() {
  const browser = await puppeteer.launch({
    executablePath: CHROME_PATH,
    headless: 'new',
    args: ['--no-sandbox', '--disable-setuid-sandbox']
  });

  const page = await browser.newPage();
  await page.setViewport({ width: 393, height: 852, deviceScaleFactor: 2 });

  await page.evaluateOnNewDocument(() => {
    localStorage.setItem('beeyou_onboarding_completed', 'true');
    localStorage.setItem('beeyou_toolkit_customized', 'true');
    localStorage.setItem('beeyou_parental_pin_v1', '1234');
    localStorage.setItem('beeyou_toolkit_cards_config_v1', JSON.stringify([
      { id: 'fidgets', enabled: true },
      { id: 'pie-timer', enabled: true },
      { id: 'noise-meter', enabled: true }
    ]));
  });

  await page.goto('http://127.0.0.1:3000/?view=tools', { waitUntil: 'networkidle2' });
  await sleep(600);

  // 1. Digital Fidget Modal
  console.log('Testing Digital Fidget Modal...');
  await page.evaluate(() => {
    const card = document.querySelector('[data-testid="tool-card-fidgets"]');
    if (card) card.click();
  });
  await sleep(600);
  const fidgetOpenBefore = await page.evaluate(() => !!document.querySelector('[role="dialog"]'));
  await page.keyboard.press('Escape');
  await sleep(400);
  const fidgetOpenAfter = await page.evaluate(() => !!document.querySelector('[role="dialog"]'));
  console.log('Fidget Modal Back Handler: before =', fidgetOpenBefore, ', after =', fidgetOpenAfter);

  // 2. Noise Meter Modal
  console.log('Testing Noise Meter Modal...');
  await page.evaluate(() => {
    const card = document.querySelector('[data-testid="tool-card-noise-meter"]');
    if (card) card.click();
  });
  await sleep(600);
  const noiseOpenBefore = await page.evaluate(() => !!document.querySelector('[role="dialog"]'));
  await page.keyboard.press('Escape');
  await sleep(400);
  const noiseOpenAfter = await page.evaluate(() => !!document.querySelector('[role="dialog"]'));
  console.log('Noise Meter Back Handler: before =', noiseOpenBefore, ', after =', noiseOpenAfter);

  // 3. Sensory Safe Mode
  console.log('Testing Sensory Safe Mode...');
  await page.evaluate(() => {
    const sosBtn = document.querySelector('button[aria-label*="Sensory Safe Mode"]');
    if (sosBtn) sosBtn.click();
  });
  await sleep(600);
  const safeOpenBefore = await page.evaluate(() => document.body.innerText.includes('SENSORY CALM ACTIVE'));
  await page.keyboard.press('Escape');
  await sleep(400);
  const safeOpenAfter = await page.evaluate(() => document.body.innerText.includes('SENSORY CALM ACTIVE'));
  console.log('Safe Mode Back Handler: before =', safeOpenBefore, ', after =', safeOpenAfter);

  await browser.close();
}

run().catch(console.error);
