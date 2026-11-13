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
  await page.setViewport({ width: 360, height: 780, isMobile: true, hasTouch: true });

  await page.evaluateOnNewDocument(() => {
    localStorage.setItem('beeyou_onboarding_completed', 'true');
    localStorage.setItem('beeyou_active_tab', 'me');
    localStorage.setItem('beeyou_user_persona', 'teen');
    localStorage.setItem('beeyou_me_customized', 'true');
    localStorage.setItem('beeyou_me_cards_config_v1', JSON.stringify([
      { id: 'about-me', enabled: true },
      { id: 'medications', enabled: true },
      { id: 'cycle-tracker', enabled: true }
    ]));
    localStorage.setItem('beeyou_medications_v1', JSON.stringify([
      {
        id: 'med-1',
        name: 'Methylphenidate ER',
        dosage: '18mg',
        unit: 'capsule',
        times: ['08:00'],
        frequency: 'daily',
        totalQuantity: 28,
        instructions: 'Take with breakfast',
        active: true
      }
    ]));
  });

  await page.goto('http://127.0.0.1:3000/?view=me', { waitUntil: 'networkidle2' });
  await sleep(600);

  // Click cycle tracker
  await page.evaluate(() => {
    const card = Array.from(document.querySelectorAll('button')).find(b => b.innerText.includes('Cycle & Hormonal'));
    if (card) card.click();
  });
  await sleep(600);

  const cycleModalOpen = await page.evaluate(() => !!document.querySelector('[aria-label*="Cycle Tracker"]'));
  console.log('Cycle modal open:', cycleModalOpen);

  // Press escape
  await page.keyboard.press('Escape');
  await sleep(500);

  const cycleModalAfterEscape = await page.evaluate(() => !!document.querySelector('[aria-label*="Cycle Tracker"]'));
  console.log('Cycle modal open after Escape:', cycleModalAfterEscape);

  // Now click Medications
  await page.evaluate(() => {
    const card = Array.from(document.querySelectorAll('button')).find(b => b.innerText.includes('Medications'));
    if (card) card.click();
  });
  await sleep(600);

  const medModalOpen = await page.evaluate(() => !!document.querySelector('[aria-label="Medication Reminders"]'));
  console.log('Med modal open:', medModalOpen);

  const buttons = await page.evaluate(() => {
    return Array.from(document.querySelectorAll('button')).map(b => b.innerText);
  });
  console.log('All buttons on page:', buttons.filter(Boolean));

  await browser.close();
}

run().catch(console.error);
