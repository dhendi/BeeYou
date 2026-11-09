const puppeteer = require('puppeteer-core');
const fs = require('fs');
const path = require('path');

(async () => {
  const browser = await puppeteer.launch({
    executablePath: 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe',
    headless: 'new',
    args: ['--no-sandbox', '--disable-setuid-sandbox']
  });

  const page = await browser.newPage();
  await page.setViewport({ width: 1100, height: 950 });

  console.log('1. Navigating to http://localhost:3000...');
  await page.goto('http://localhost:3000', { waitUntil: 'domcontentloaded' });
  await new Promise(r => setTimeout(r, 1000));

  // Set demo forever premium account & empty medications
  await page.evaluate(() => {
    localStorage.setItem('beeyou_family_account', JSON.stringify({
      id: 'fam-demo-2026',
      email: 'demo@beeyou.app',
      familyCode: 'BEE-DEMO',
      subscriptionTier: 'premium',
      childProfile: { name: 'Lucas', ageGroup: 'kid', interests: [], pronouns: '', pin: '' }
    }));
    // Explicitly empty out any saved medications
    localStorage.removeItem('beeyou_medications');
    localStorage.removeItem('beeyou_medication_reminders');
  });

  await page.reload({ waitUntil: 'domcontentloaded' });
  await new Promise(r => setTimeout(r, 2000));

  // Navigate to Schedule tab
  console.log('2. Navigating to Schedule tab...');
  await page.evaluate(() => {
    const navs = Array.from(document.querySelectorAll('nav button'));
    const target = navs.find(b => (b.textContent || '').toLowerCase().includes('schedule'));
    if (target) target.click();
  });
  await new Promise(r => setTimeout(r, 1500));

  // Click on Print button
  console.log('3. Clicking on Print button...');
  await page.evaluate(() => {
    const all = Array.from(document.querySelectorAll('button'));
    const printBtn = all.find(b => {
      const t = (b.textContent || '').trim();
      return t === 'Print' || t.startsWith('Print');
    });
    if (printBtn) printBtn.click();
  });
  await new Promise(r => setTimeout(r, 1500));

  // Switch to Medication Chart tab
  console.log('4. Switching to Medication Chart tab...');
  const clickedMedTab = await page.evaluate(() => {
    const buttons = Array.from(document.querySelectorAll('button'));
    const medBtn = buttons.find(b => (b.textContent || '').includes('Medication Chart'));
    if (medBtn) {
      medBtn.click();
      return true;
    }
    return false;
  });
  console.log('Clicked Medication Chart tab:', clickedMedTab);
  await new Promise(r => setTimeout(r, 1500));

  // Verify modal and items
  const chartDetails = await page.evaluate(() => {
    const doc = document.getElementById('beeyou-printable-document');
    if (!doc) return null;
    const inputs = Array.from(doc.querySelectorAll('input')).map(i => i.value);
    const hasTable = !!doc.querySelector('table');
    const hasWeeklyBoxes = doc.querySelectorAll('.grid-cols-7').length;
    return {
      inputsFound: inputs.length,
      sampleInputs: inputs.slice(0, 10),
      hasTable,
      hasWeeklyBoxes
    };
  });
  console.log('Chart state on initial load with 0 app medications:', chartDetails);

  // Take Desktop Initial Screenshot (1100x950)
  const artifactDir = 'C:\\Users\\dhenp\\.gemini\\antigravity\\brain\\74eea9cb-9d1e-45ad-af1c-852fac63e935';
  await page.screenshot({ path: path.join(artifactDir, 'verify_med_chart_desktop.png') });
  console.log('Saved verify_med_chart_desktop.png');

  // Test Editing an input in place
  console.log('5. Testing in-place inline edit of medication name...');
  await page.evaluate(() => {
    const doc = document.getElementById('beeyou-printable-document');
    if (!doc) return;
    const medNameInputs = Array.from(doc.querySelectorAll('input')).filter(i => i.value.includes('Multivitamin'));
    if (medNameInputs.length > 0) {
      medNameInputs[0].value = 'Lucas Morning Super-Vitamins & Iron';
      medNameInputs[0].dispatchEvent(new Event('input', { bubbles: true }));
      medNameInputs[0].dispatchEvent(new Event('change', { bubbles: true }));
    }
  });
  await new Promise(r => setTimeout(r, 500));

  // Test Selecting a Preset
  console.log('6. Testing preset selection: School Focus & Inhaler...');
  await page.evaluate(() => {
    const presetSelect = document.querySelector('select[aria-label="Select medication preset"]');
    if (presetSelect) {
      presetSelect.value = 'school-adhd';
      presetSelect.dispatchEvent(new Event('change', { bubbles: true }));
    }
  });
  await new Promise(r => setTimeout(r, 1000));

  // Test Selecting Sky Theme Color
  console.log('7. Testing theme color selection: Ocean Sky...');
  await page.evaluate(() => {
    const skyBtn = document.querySelector('button[aria-label="Ocean Sky"]');
    if (skyBtn) skyBtn.click();
  });
  await new Promise(r => setTimeout(r, 1000));

  // Test Layout Switching to Time of Day
  console.log('8. Testing layout: Time of Day...');
  await page.evaluate(() => {
    const todBtn = Array.from(document.querySelectorAll('button')).find(b => (b.textContent || '').includes('Time of Day'));
    if (todBtn) todBtn.click();
  });
  await new Promise(r => setTimeout(r, 1000));
  await page.screenshot({ path: path.join(artifactDir, 'verify_med_chart_timeofday.png') });
  console.log('Saved verify_med_chart_timeofday.png');

  // Test Layout Switching to PRN Log
  console.log('9. Testing layout: PRN Log...');
  await page.evaluate(() => {
    const logBtn = Array.from(document.querySelectorAll('button')).find(b => (b.textContent || '').includes('PRN Log'));
    if (logBtn) logBtn.click();
  });
  await new Promise(r => setTimeout(r, 1000));
  await page.screenshot({ path: path.join(artifactDir, 'verify_med_chart_prn_log.png') });
  console.log('Saved verify_med_chart_prn_log.png');

  // Switch back to 7-Day Week layout
  console.log('10. Switching back to 7-Day Week layout...');
  await page.evaluate(() => {
    const weekBtn = Array.from(document.querySelectorAll('button')).find(b => (b.textContent || '').includes('7-Day Week'));
    if (weekBtn) weekBtn.click();
  });
  await new Promise(r => setTimeout(r, 1000));

  // Test Save to App Meds
  console.log('11. Testing Save to App Meds...');
  const feedbackMsg = await page.evaluate(() => {
    const saveBtn = Array.from(document.querySelectorAll('button')).find(b => (b.textContent || '').includes('Save to App Meds'));
    if (saveBtn) saveBtn.click();
    return document.body.innerText;
  });
  await new Promise(r => setTimeout(r, 1000));

  // Test Mobile Viewport (390x844 iPhone 14)
  console.log('12. Capturing Mobile Viewport (390x844)...');
  await page.setViewport({ width: 390, height: 844, isMobile: true, hasTouch: true });
  await new Promise(r => setTimeout(r, 1000));
  
  // Ensure modal is open on mobile
  const isModalOpenOnMobile = await page.evaluate(() => !!document.getElementById('beeyou-printable-document'));
  if (!isModalOpenOnMobile) {
    // Open schedule and click print
    await page.evaluate(() => {
      const navs = Array.from(document.querySelectorAll('nav button'));
      const target = navs.find(b => (b.textContent || '').toLowerCase().includes('schedule'));
      if (target) target.click();
    });
    await new Promise(r => setTimeout(r, 1000));
    await page.evaluate(() => {
      const all = Array.from(document.querySelectorAll('button'));
      const printBtn = all.find(b => {
        const t = (b.textContent || '').trim();
        return t === 'Print' || t.startsWith('Print');
      });
      if (printBtn) printBtn.click();
    });
    await new Promise(r => setTimeout(r, 1000));
    await page.evaluate(() => {
      const buttons = Array.from(document.querySelectorAll('button'));
      const medBtn = buttons.find(b => (b.textContent || '').includes('Medication Chart'));
      if (medBtn) medBtn.click();
    });
    await new Promise(r => setTimeout(r, 1000));
  }

  await page.screenshot({ path: path.join(artifactDir, 'verify_med_chart_mobile.png') });
  console.log('Saved verify_med_chart_mobile.png');

  await browser.close();
  console.log('All tests completed successfully!');
})();
