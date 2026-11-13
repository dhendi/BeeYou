const puppeteer = require('puppeteer-core');
const CHROME_PATH = 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe';

(async () => {
  const browser = await puppeteer.launch({
    executablePath: CHROME_PATH,
    headless: 'new',
    args: ['--no-sandbox', '--disable-setuid-sandbox']
  });
  const page = await browser.newPage();
  page.on('console', msg => console.log('PAGE LOG:', msg.text()));
  page.on('pageerror', err => console.log('PAGE ERROR:', err.message));
  
  await page.evaluateOnNewDocument(() => {
    localStorage.setItem('beeyou_onboarding_completed', 'true');
    localStorage.setItem('beeyou_aac_prompt_completed', 'true');
    localStorage.setItem('beeyou_toolkit_customized', 'true');
    localStorage.setItem('beeyou_tools_setup_completed', 'true');
    localStorage.setItem('beeyou_toolkit_cards_config_v1', JSON.stringify([
      { id: 'fidgets', enabled: true },
      { id: 'calm-paint', enabled: true },
      { id: 'breathing', enabled: true },
      { id: 'pie-timer', enabled: true },
      { id: 'noise-meter', enabled: true },
      { id: 'fluid-sandbox', enabled: true },
      { id: 'tilt-sand', enabled: true }
    ]));
  });

  await page.goto('http://127.0.0.1:3000/?view=tools', { waitUntil: 'networkidle2' });
  await new Promise(r => setTimeout(r, 800));

  console.log('Clicking Digital Fidget Toys card...');
  await page.evaluate(() => {
    const card = document.querySelector('[data-testid="tool-card-fidgets"]');
    if (card) card.click();
    else console.log('Card not found!');
  });

  await new Promise(r => setTimeout(r, 2000));
  const html = await page.evaluate(() => {
    return {
      popItPresent: !!document.querySelector('[data-pop-key]'),
      loadingTextPresent: document.body.innerText.includes('Loading Sensory Toy'),
    };
  });
  console.log('Result:', html);

  await browser.close();
})();
