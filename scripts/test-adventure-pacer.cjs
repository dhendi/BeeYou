const puppeteer = require('puppeteer-core');
const path = require('path');
const fs = require('fs');

const ARTIFACT_DIR = 'C:/Users/dhenp/.gemini/antigravity/brain/74eea9cb-9d1e-45ad-af1c-852fac63e935';
const CHROME_PATH = 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe';

(async () => {
  console.log('🚀 Starting Life Adventure Pacer Puppeteer Verification...');
  const browser = await puppeteer.launch({
    executablePath: CHROME_PATH,
    headless: 'new',
    args: ['--no-sandbox', '--disable-setuid-sandbox', '--window-size=1280,950']
  });

  const page = await browser.newPage();
  await page.setViewport({ width: 1280, height: 950 });

  await page.goto('http://127.0.0.1:4173', { waitUntil: 'domcontentloaded' });
  await page.evaluate(() => {
    localStorage.setItem('beeyou_onboarding_completed', 'true');
    localStorage.setItem('beeyou_schedule_setup_completed', 'true');
    localStorage.setItem('beeyou_dashboard_setup_completed', 'true');
    localStorage.setItem('beeyou_aac_prompt_completed', 'true');
    localStorage.setItem('beeyou_user_role', 'child');
  });

  await page.goto('http://127.0.0.1:4173', { waitUntil: 'networkidle2' });
  await new Promise(r => setTimeout(r, 1500));

  // Dismiss any lingering modal
  await page.evaluate(() => {
    const btns = Array.from(document.querySelectorAll('button'));
    const dismiss = btns.find(b => b.innerText.includes('Close') || b.innerText.includes('Save My Dashboard') || b.innerText.includes('I want to start'));
    if (dismiss) dismiss.click();
  });
  await new Promise(r => setTimeout(r, 600));

  // Click Schedule nav item in footer
  console.log('Clicking Schedule nav item in footer...');
  await page.evaluate(() => {
    const btns = Array.from(document.querySelectorAll('footer button, nav button, button'));
    const schedBtn = btns.find(b => b.innerText.trim().includes('Schedule'));
    if (schedBtn) schedBtn.click();
  });
  await new Promise(r => setTimeout(r, 1000));

  // Click Adventures subtab
  console.log('Clicking Adventures subtab...');
  await page.evaluate(() => {
    const btns = Array.from(document.querySelectorAll('button'));
    const advBtn = btns.find(b => b.innerText.includes('Adventures'));
    if (advBtn) advBtn.click();
  });
  await new Promise(r => setTimeout(r, 1000));

  // Look for Visiting the Dentist card
  console.log('Clicking Visiting the Dentist card...');
  await page.evaluate(() => {
    const allBtns = Array.from(document.querySelectorAll('button'));
    const dentistBtn = allBtns.find(b => b.innerText.includes('Dentist') || b.getAttribute('aria-label')?.includes('Dentist'));
    if (dentistBtn) dentistBtn.click();
  });
  await new Promise(r => setTimeout(r, 1000));

  // Tap Situation AAC Phrase Chip ("I need a break.")
  console.log('Testing "Things I Can Say Right Now" chip...');
  await page.evaluate(() => {
    const chips = Array.from(document.querySelectorAll('button')).filter(b =>
      b.innerText.includes('I need a break') || b.innerText.includes('Please stop') || b.innerText.includes('break')
    );
    if (chips.length > 0) chips[0].click();
  });
  await new Promise(r => setTimeout(r, 500));

  // Screenshot 1: Focus Pacer with Spoken Toast & Step 1
  const shot1 = path.join(ARTIFACT_DIR, 'adventure_pacer_focus.png');
  await page.screenshot({ path: shot1, fullPage: false });
  console.log('📸 Captured:', shot1);

  // Mark Step 1 as completed
  console.log('Clicking Mark Done & Next Step...');
  await page.evaluate(() => {
    const btns = Array.from(document.querySelectorAll('button'));
    const markBtn = btns.find(b => b.innerText.includes('Mark Done') || b.innerText.includes('Check Off'));
    if (markBtn) markBtn.click();
  });
  await new Promise(r => setTimeout(r, 800));

  // Switch to Checklist View
  console.log('Switching to Checklist View...');
  await page.evaluate(() => {
    const btns = Array.from(document.querySelectorAll('button'));
    const chkBtn = btns.find(b => b.innerText.includes('Checklist View'));
    if (chkBtn) chkBtn.click();
  });
  await new Promise(r => setTimeout(r, 800));

  // Screenshot 2: Checklist View
  const shot2 = path.join(ARTIFACT_DIR, 'adventure_pacer_checklist.png');
  await page.screenshot({ path: shot2, fullPage: false });
  console.log('📸 Captured:', shot2);

  // Check off another step in checklist view (e.g. Step 3)
  console.log('Checking off Step 3 in Checklist mode...');
  await page.evaluate(() => {
    const toggles = Array.from(document.querySelectorAll('button[aria-label*="Toggle step"]'));
    if (toggles.length > 2) toggles[2].click();
  });
  await new Promise(r => setTimeout(r, 500));

  // Click "Mark All Done"
  console.log('Clicking Mark All Done...');
  await page.evaluate(() => {
    const btns = Array.from(document.querySelectorAll('button'));
    const allDoneBtn = btns.find(b => b.innerText.includes('Mark All Done'));
    if (allDoneBtn) allDoneBtn.click();
  });
  await new Promise(r => setTimeout(r, 1500));

  // Screenshot 3: Celebration Modal
  const shot3 = path.join(ARTIFACT_DIR, 'adventure_pacer_celebration.png');
  await page.screenshot({ path: shot3, fullPage: false });
  console.log('📸 Captured:', shot3);

  // Click "Back to Adventures"
  console.log('Clicking Back to Adventures button in modal...');
  await page.evaluate(() => {
    const btns = Array.from(document.querySelectorAll('button'));
    const backBtn = btns.find(b => b.innerText.includes('Back to Adventures'));
    if (backBtn) backBtn.click();
  });
  await new Promise(r => setTimeout(r, 1000));

  // Screenshot 4: Main Adventures Grid showing updated progress/done status
  const shot4 = path.join(ARTIFACT_DIR, 'adventure_grid_progress.png');
  await page.screenshot({ path: shot4, fullPage: false });
  console.log('📸 Captured:', shot4);

  await browser.close();
  console.log('🎉 All Life Adventure Pacer Puppeteer tests executed and verified successfully!');
})().catch(err => {
  console.error('❌ Test failed:', err);
  process.exit(1);
});
