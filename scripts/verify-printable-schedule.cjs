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

  // Set demo forever premium account
  await page.evaluate(() => {
    localStorage.setItem('beeyou_family_account', JSON.stringify({
      id: 'fam-demo-2026',
      email: 'demo@beeyou.app',
      familyCode: 'BEE-DEMO',
      subscriptionTier: 'premium',
      childProfile: { name: 'Lucas', ageGroup: 'kid', interests: [], pronouns: '', pin: '' }
    }));
  });

  // Reload page so subscription state loads forever premium demo
  await page.reload({ waitUntil: 'domcontentloaded' });
  await new Promise(r => setTimeout(r, 2000));

  // Navigate to Schedule
  console.log('Navigating to Schedule tab...');
  await page.evaluate(() => {
    const navs = Array.from(document.querySelectorAll('nav button'));
    const target = navs.find(b => (b.textContent || '').toLowerCase().includes('schedule'));
    if (target) target.click();
  });
  await new Promise(r => setTimeout(r, 1500));

  // Click on Print button
  console.log('Clicking on Print button...');
  const clickedPrint = await page.evaluate(() => {
    const all = Array.from(document.querySelectorAll('button'));
    const printBtn = all.find(b => {
      const t = (b.textContent || '').trim();
      return t === 'Print' || t.startsWith('Print');
    });
    if (printBtn) {
      printBtn.click();
      return true;
    }
    return false;
  });
  console.log('Clicked Print button:', clickedPrint);

  await new Promise(r => setTimeout(r, 1500));

  const modalFound = await page.evaluate(() => {
    return !!document.getElementById('beeyou-printable-document');
  });
  console.log('Modal found:', modalFound);

  if (modalFound) {
    // 1. Initial view screenshot
    await page.screenshot({ path: 'verify_printable_schedule_editor.png' });
    console.log('Saved verify_printable_schedule_editor.png');

    // 2. Select Bedtime Calm Flow template
    console.log('Selecting Bedtime template...');
    await page.evaluate(() => {
      const select = document.querySelector('select[aria-label="Select routine template"]');
      if (select) {
        select.value = 'tpl-bedtime';
        select.dispatchEvent(new Event('change', { bubbles: true }));
      }
    });
    await new Promise(r => setTimeout(r, 1000));

    // 3. Select Forest Emerald color
    console.log('Selecting Forest Emerald color theme...');
    await page.evaluate(() => {
      const emeraldBtn = document.querySelector('button[aria-label="Forest Emerald"]');
      if (emeraldBtn) emeraldBtn.click();
    });
    await new Promise(r => setTimeout(r, 1000));

    // 4. Select Star box style
    console.log('Selecting Star box style...');
    await page.evaluate(() => {
      const starBtn = Array.from(document.querySelectorAll('button')).find(b => (b.textContent || '').includes('Star'));
      if (starBtn) starBtn.click();
    });
    await new Promise(r => setTimeout(r, 1000));

    await page.screenshot({ path: 'verify_printable_schedule_bedtime_emerald_stars.png' });
    console.log('Saved verify_printable_schedule_bedtime_emerald_stars.png');

    // 5. Open icon picker for step 1
    console.log('Opening icon picker for step 1...');
    await page.evaluate(() => {
      const iconBtns = document.querySelectorAll('button[aria-label="Click to change step icon"]');
      if (iconBtns.length > 0) iconBtns[0].click();
    });
    await new Promise(r => setTimeout(r, 1000));

    await page.screenshot({ path: 'verify_printable_schedule_icon_picker.png' });
    console.log('Saved verify_printable_schedule_icon_picker.png');
  }

  await browser.close();
  console.log('Done test!');
})();
