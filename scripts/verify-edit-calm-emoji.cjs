const puppeteer = require('puppeteer-core');

(async () => {
  const browser = await puppeteer.launch({
    executablePath: 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe',
    headless: 'new',
    args: ['--no-sandbox', '--disable-setuid-sandbox']
  });

  const page = await browser.newPage();
  await page.setViewport({ width: 1280, height: 1100 });

  console.log('Navigating to http://localhost:3000...');
  await page.goto('http://localhost:3000', { waitUntil: 'domcontentloaded' });
  await new Promise(r => setTimeout(r, 1000));

  await page.evaluate(() => {
    localStorage.setItem('beeyou_onboarding_completed', 'true');
    localStorage.setItem('beeyou_dashboard_guide_dismissed', 'true');
    localStorage.setItem('beeyou_widgets_guide_seen', 'true');
    localStorage.setItem('beeyou_guide_seen', 'true');
    localStorage.setItem('beeyou_family_account', JSON.stringify({
      id: 'fam-demo-2026',
      email: 'demo@beeyou.app',
      familyCode: 'BEE-DEMO',
      subscriptionTier: 'premium',
      childProfile: { name: 'Lucas', ageGroup: 'kid', interests: [], pronouns: '', pin: '' }
    }));
  });

  await page.reload({ waitUntil: 'domcontentloaded' });
  await new Promise(r => setTimeout(r, 2000));

  // Dismiss any guide if button is present
  await page.evaluate(() => {
    const btns = Array.from(document.querySelectorAll('button'));
    const gotIt = btns.find(b => (b.textContent || '').includes('Got It') || (b.textContent || '').includes('Explore First'));
    if (gotIt) gotIt.click();
  });
  await new Promise(r => setTimeout(r, 1000));

  // Trigger open Edit Calm Modal
  console.log('Dispatching beeyou_open_edit_calm event...');
  await page.evaluate(() => {
    window.dispatchEvent(new CustomEvent('beeyou_open_edit_calm'));
  });
  await new Promise(r => setTimeout(r, 1500));

  // Switch to "Coping Strategies Catalog" tab in EditCalmModal
  console.log('Switching to Coping Strategies Catalog tab...');
  await page.evaluate(() => {
    const btns = Array.from(document.querySelectorAll('button'));
    const stratTab = btns.find(b => (b.textContent || '').includes('Coping Strategies'));
    if (stratTab) stratTab.click();
  });
  await new Promise(r => setTimeout(r, 1000));

  // Click "+ Add Strategy"
  console.log('Clicking + Add Strategy...');
  await page.evaluate(() => {
    const btns = Array.from(document.querySelectorAll('button'));
    const addBtn = btns.find(b => (b.textContent || '').includes('Add Strategy'));
    if (addBtn) addBtn.click();
  });
  await new Promise(r => setTimeout(r, 1000));

  await page.screenshot({ path: 'verify_edit_calm_modal_emoji_choices.png' });
  console.log('Saved verify_edit_calm_modal_emoji_choices.png');

  await browser.close();
  console.log('Done test!');
})();
