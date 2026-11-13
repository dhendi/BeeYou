const puppeteer = require('puppeteer-core');
const CHROME_PATH = 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe';

(async () => {
  const browser = await puppeteer.launch({
    executablePath: CHROME_PATH,
    headless: 'new',
    args: ['--no-sandbox', '--disable-setuid-sandbox']
  });
  const page = await browser.newPage();
  await page.setViewport({ width: 360, height: 780, deviceScaleFactor: 2 });

  await page.evaluateOnNewDocument(() => {
    localStorage.setItem('beeyou_onboarding_completed', 'true');
    localStorage.setItem('beeyou_user_role', 'child');
    localStorage.setItem('beeyou_toolkit_customized', 'true');
    localStorage.setItem('beeyou_tools_setup_completed', 'true');
  });

  await page.goto('http://127.0.0.1:3000/?view=tools', { waitUntil: 'networkidle2' });
  await new Promise(r => setTimeout(r, 600));

  // Click Customize button
  await page.evaluate(() => {
    const btn = Array.from(document.querySelectorAll('button')).find(b => b.textContent && b.textContent.includes('Customize'));
    if (btn) btn.click();
  });
  await new Promise(r => setTimeout(r, 400));

  // Step 1: Enter PIN: '1', '2', '3', '4'
  for (const digit of ['1', '2', '3', '4']) {
    await page.evaluate((d) => {
      const b = Array.from(document.querySelectorAll('button')).find(el => el.textContent?.trim() === d);
      if (b) b.click();
    }, digit);
    await new Promise(r => setTimeout(r, 150));
  }
  await new Promise(r => setTimeout(r, 400));

  // Step 2: Confirm PIN: '1', '2', '3', '4'
  for (const digit of ['1', '2', '3', '4']) {
    await page.evaluate((d) => {
      const b = Array.from(document.querySelectorAll('button')).find(el => el.textContent?.trim() === d);
      if (b) b.click();
    }, digit);
    await new Promise(r => setTimeout(r, 150));
  }

  await new Promise(r => setTimeout(r, 800));
  await page.screenshot({ path: 'C:/Users/dhenp/.gemini/antigravity/brain/74eea9cb-9d1e-45ad-af1c-852fac63e935/part6_evidence/03_phone_compact_toolkit_customizer.png' });
  console.log('Successfully captured open 03_phone_compact_toolkit_customizer.png');
  await browser.close();
})();
