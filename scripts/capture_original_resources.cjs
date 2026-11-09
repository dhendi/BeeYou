const puppeteer = require('puppeteer-core');
const path = require('path');

const CHROME_PATH = 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe';
const ARTIFACT_DIR = path.resolve('C:\\Users\\dhenp\\.gemini\\antigravity\\brain\\74eea9cb-9d1e-45ad-af1c-852fac63e935');

(async () => {
  const browser = await puppeteer.launch({
    executablePath: CHROME_PATH,
    headless: 'new',
    args: ['--no-sandbox', '--disable-setuid-sandbox', '--window-size=1280,900']
  });

  const page = await browser.newPage();
  await page.setViewport({ width: 1280, height: 900 });

  console.log('Navigating to root...');
  await page.goto('http://localhost:3000/', { waitUntil: 'networkidle2' });

  // Activate Support Hub mode
  console.log('Setting caregiver/support hub mode in storage...');
  await page.evaluate(() => {
    sessionStorage.setItem('beeyou_active_device_view', 'caregiver');
    localStorage.setItem('beeyou_active_device_view', 'caregiver');
    localStorage.setItem('beeyou_parent_mode', 'true');
    localStorage.setItem('beeyou_lang', 'en');
  });

  await page.goto('http://localhost:3000/?role=caregiver', { waitUntil: 'networkidle2' });
  await new Promise(r => setTimeout(r, 1500));

  // Click on Resources tab in top nav
  console.log('Clicking Resources tab in Support Hub...');
  await page.evaluate(() => {
    const btns = Array.from(document.querySelectorAll('button'));
    const resBtn = btns.find(b => b.textContent && b.textContent.includes('Resources'));
    if (resBtn) resBtn.click();
  });
  await new Promise(r => setTimeout(r, 1500));

  const resourcesAllScreenshot = path.join(ARTIFACT_DIR, 'support_hub_resources_original_restored.png');
  await page.screenshot({ path: resourcesAllScreenshot, fullPage: false });
  console.log('Saved All Resources:', resourcesAllScreenshot);

  // Click on "Communities (FB & Reddit)" filter chip
  console.log('Clicking Communities (FB & Reddit) filter chip...');
  await page.evaluate(() => {
    const btns = Array.from(document.querySelectorAll('button'));
    const commBtn = btns.find(b => b.textContent && (b.textContent.includes('Reddit') || b.textContent.includes('Communities')));
    if (commBtn) commBtn.click();
  });
  await new Promise(r => setTimeout(r, 1000));

  const redditScreenshot = path.join(ARTIFACT_DIR, 'support_hub_resources_reddit_communities.png');
  await page.screenshot({ path: redditScreenshot, fullPage: false });
  console.log('Saved Reddit Communities:', redditScreenshot);

  // Click on "Blogs & Guides" filter chip
  console.log('Clicking Blogs filter chip...');
  await page.evaluate(() => {
    const btns = Array.from(document.querySelectorAll('button'));
    const blogBtn = btns.find(b => b.textContent && b.textContent.includes('Blogs'));
    if (blogBtn) blogBtn.click();
  });
  await new Promise(r => setTimeout(r, 1000));

  const blogsScreenshot = path.join(ARTIFACT_DIR, 'support_hub_resources_blogs.png');
  await page.screenshot({ path: blogsScreenshot, fullPage: false });
  console.log('Saved Blogs:', blogsScreenshot);

  await browser.close();
  console.log('Finished capturing all resources screenshots!');
})();
