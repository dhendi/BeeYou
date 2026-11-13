const puppeteer = require('puppeteer-core');
const CHROME_PATH = 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe';

(async () => {
  const browser = await puppeteer.launch({
    executablePath: CHROME_PATH,
    headless: 'new',
    args: ['--no-sandbox', '--disable-setuid-sandbox']
  });
  const page = await browser.newPage();
  
  await page.evaluateOnNewDocument(() => {
    localStorage.setItem('beeyou_onboarding_completed', 'true');
    localStorage.setItem('beeyou_aac_prompt_completed', 'true');
    localStorage.setItem('beeyou_toolkit_customized', 'true');
    localStorage.setItem('beeyou_tools_setup_completed', 'true');
    localStorage.setItem('beeyou_toolkit_cards_config_v1', JSON.stringify([
      { id: 'fidgets', enabled: true },
      { id: 'tilt-sand', enabled: true },
      { id: 'fluid-sandbox', enabled: true },
      { id: 'noise-meter', enabled: true },
      { id: 'decision-wheel', enabled: true },
    ]));
  });

  await page.goto('http://127.0.0.1:3000/?view=tools', { waitUntil: 'networkidle2' });
  await new Promise(r => setTimeout(r, 600));

  const cardIds = await page.evaluate(() => {
    return Array.from(document.querySelectorAll('[data-testid^="tool-card-"]')).map(el => el.getAttribute('data-testid'));
  });
  console.log('Available cards:', cardIds);

  // Click tilt sand
  console.log('Clicking tool-card-tilt-sand...');
  await page.evaluate(() => {
    document.querySelector('[data-testid="tool-card-tilt-sand"]').click();
  });
  await new Promise(r => setTimeout(r, 800));

  const state = await page.evaluate(() => {
    return {
      hasCanvas: !!document.querySelector('canvas'),
      hasDecisionWheel: document.body.innerText.includes('Decision Wheel'),
      hasTiltSand: !!document.querySelector('button[aria-label="Sand Menu"]') || document.body.innerText.includes('Sand'),
    };
  });
  console.log('State after clicking tilt-sand:', state);

  await browser.close();
})();
