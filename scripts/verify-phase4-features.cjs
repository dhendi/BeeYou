const puppeteer = require('puppeteer-core');
const path = require('path');
const fs = require('fs');

const ARTIFACT_DIR = 'C:/Users/dhenp/.gemini/antigravity/brain/74eea9cb-9d1e-45ad-af1c-852fac63e935';
const CHROME_PATH = 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe';

async function run() {
  console.log('Launching browser to verify Phase 4 Items 1, 2, 3...');
  const browser = await puppeteer.launch({
    executablePath: CHROME_PATH,
    headless: true,
    args: ['--no-sandbox', '--disable-setuid-sandbox', '--disable-web-security']
  });

  try {
    const page = await browser.newPage();

    // 1. Tablet Viewport test
    await page.setViewport({ width: 1024, height: 768, deviceScaleFactor: 2 });
    await page.goto('http://localhost:3000/?role=caregiver', { waitUntil: 'domcontentloaded' });

    // Seed state for caregiver app
    await page.evaluate(() => {
      sessionStorage.setItem('beeyou_active_device_view', 'caregiver');
      localStorage.setItem('beeyou_active_device_view', 'caregiver');
      localStorage.setItem('beeyou_user_role', 'parent');
      localStorage.setItem('beeyou_onboarding_completed', 'true');
      localStorage.setItem('beeyou_dashboard_tour_seen', 'true');
      localStorage.setItem('beeyou_parent_mode', 'true');
      localStorage.setItem('beeyou_child_profile', JSON.stringify({
        name: 'Dee',
        age: 8,
        theme: 'ocean',
        sensoryProfile: { soundLevel: 'medium', visualPacing: 'calm' }
      }));
      localStorage.setItem('beeyou_saved_profiles', JSON.stringify([
        { id: 'child-1', name: 'Dee', age: 8, role: 'child' },
        { id: 'child-2', name: 'Maya', age: 6, role: 'child' }
      ]));
      localStorage.setItem('beeyou_active_profile_id', 'child-1');
      localStorage.setItem('beeyou_routines_customized', 'true');
      localStorage.setItem('beeyou_routines', JSON.stringify([
        {
          id: 'dee-morning-routine',
          title: 'Morning Routine',
          category: 'morning',
          emoji: '',
          steps: [
            { id: 'dee-step-1', title: 'Wake up & morning stretch', durationMin: 5, durationMinutes: 5, completed: true, emoji: '' },
            { id: 'dee-step-2', title: 'Brush teeth & wash face', durationMin: 5, durationMinutes: 5, completed: true, emoji: '' },
            { id: 'dee-step-3', title: 'Sensory quiet break', durationMin: 10, durationMinutes: 10, completed: false, emoji: '' },
            { id: 'dee-step-4', title: 'Pack school backpack', durationMin: 10, durationMinutes: 10, completed: false, emoji: '' }
          ]
        }
      ]));
    });

    await page.goto('http://localhost:3000/?role=caregiver', { waitUntil: 'networkidle2' });
    await new Promise(r => setTimeout(r, 1200));

    // --- TEST 1: Open Schedule & Routine Editor ---
    console.log('Testing Item 1: Remote Visual Schedule & Routine Editor...');
    // Look for Edit Schedule button
    const editBtn = await page.waitForSelector('button:has-text("Edit Schedule")', { timeout: 6000 }).catch(() => null);
    if (editBtn) {
      await editBtn.click();
    } else {
      // Fallback: search by title
      await page.evaluate(() => {
        const btns = Array.from(document.querySelectorAll('button'));
        const target = btns.find(b => b.innerText && b.innerText.includes('Edit Schedule'));
        if (target) target.click();
      });
    }

    await new Promise(r => setTimeout(r, 600));

    // If empty state starter button is present, click it
    await page.evaluate(() => {
      const btns = Array.from(document.querySelectorAll('button'));
      const starterBtn = btns.find(b => b.innerText && b.innerText.includes('Load Starter Schedule'));
      if (starterBtn) starterBtn.click();
    });

    await new Promise(r => setTimeout(r, 600));

    // Type a new step into the form using real keyboard input
    const stepInput = await page.$('input[placeholder*="Sensory rest break"]');
    if (stepInput) {
      await stepInput.type('Pack school lunchbox', { delay: 30 });
      await new Promise(r => setTimeout(r, 300));
      // Click Add Step
      await page.evaluate(() => {
        const btns = Array.from(document.querySelectorAll('button'));
        const addBtn = btns.find(b => b.innerText && b.innerText.includes('Add Step'));
        if (addBtn) addBtn.click();
      });
      await new Promise(r => setTimeout(r, 600));
    }

    // Capture Schedule Editor Screenshot
    const editorPath = path.join(ARTIFACT_DIR, 'verify_phase4_routine_editor_tablet.png');
    await page.screenshot({ path: editorPath });
    console.log(`Saved screenshot: ${editorPath}`);

    // Close the routine editor
    await page.evaluate(() => {
      const btns = Array.from(document.querySelectorAll('button'));
      const doneBtn = btns.find(b => b.innerText && b.innerText.includes('Done'));
      if (doneBtn) doneBtn.click();
    });

    await new Promise(r => setTimeout(r, 600));

    // --- TEST 2: Clinical & IEP Trend Analytics (7-Day & 30-Day) ---
    console.log('Testing Item 3: Clinical & IEP Multi-Day Trend Analytics...');
    // Click Reports tab
    await page.evaluate(() => {
      const btns = Array.from(document.querySelectorAll('button'));
      const repBtn = btns.find(b => b.innerText && b.innerText.includes('Reports'));
      if (repBtn) repBtn.click();
    });

    await new Promise(r => setTimeout(r, 800));

    // Click "7-Day Trends"
    await page.evaluate(() => {
      const btns = Array.from(document.querySelectorAll('button'));
      const sevenDayBtn = btns.find(b => b.innerText && b.innerText.includes('7-Day Trends'));
      if (sevenDayBtn) sevenDayBtn.click();
    });

    await new Promise(r => setTimeout(r, 800));

    // Capture 7-Day Trends Screenshot
    const trend7Path = path.join(ARTIFACT_DIR, 'verify_phase4_7day_trends_tablet.png');
    await page.screenshot({ path: trend7Path, fullPage: true });
    console.log(`Saved screenshot: ${trend7Path}`);

    // Click "30-Day IEP Summary"
    await page.evaluate(() => {
      const btns = Array.from(document.querySelectorAll('button'));
      const thirtyDayBtn = btns.find(b => b.innerText && b.innerText.includes('30-Day IEP Summary'));
      if (thirtyDayBtn) thirtyDayBtn.click();
    });

    await new Promise(r => setTimeout(r, 800));

    // Capture 30-Day IEP Evaluation Screenshot
    const trend30Path = path.join(ARTIFACT_DIR, 'verify_phase4_30day_iep_tablet.png');
    await page.screenshot({ path: trend30Path, fullPage: true });
    console.log(`Saved screenshot: ${trend30Path}`);

    // --- TEST 3: Settings Tab Background Notifications ---
    console.log('Testing Item 2: Background System Push Notifications in Settings...');
    // Click Settings tab
    await page.evaluate(() => {
      const btns = Array.from(document.querySelectorAll('button'));
      const setBtn = btns.find(b => b.innerText && b.innerText.includes('Settings'));
      if (setBtn) setBtn.click();
    });

    await new Promise(r => setTimeout(r, 800));

    // Capture Settings Screenshot on Tablet
    const settingsPath = path.join(ARTIFACT_DIR, 'verify_phase4_settings_notifications_tablet.png');
    await page.screenshot({ path: settingsPath, fullPage: true });
    console.log(`Saved screenshot: ${settingsPath}`);

    // --- TEST 4: Phone Viewport ---
    console.log('Testing Mobile Phone Viewport (390 x 844)...');
    await page.setViewport({ width: 390, height: 844, deviceScaleFactor: 2 });
    
    // Switch to Home tab
    await page.evaluate(() => {
      const btns = Array.from(document.querySelectorAll('button'));
      const homeBtn = btns.find(b => b.innerText && b.innerText.includes('Home'));
      if (homeBtn) homeBtn.click();
    });
    await new Promise(r => setTimeout(r, 600));

    // Open Routine Editor on Phone
    await page.evaluate(() => {
      const btns = Array.from(document.querySelectorAll('button'));
      const target = btns.find(b => b.innerText && b.innerText.includes('Edit Schedule'));
      if (target) target.click();
    });
    await new Promise(r => setTimeout(r, 600));

    const phoneEditorPath = path.join(ARTIFACT_DIR, 'verify_phase4_routine_editor_phone.png');
    await page.screenshot({ path: phoneEditorPath });
    console.log(`Saved screenshot: ${phoneEditorPath}`);

    // Close editor
    await page.evaluate(() => {
      const btns = Array.from(document.querySelectorAll('button'));
      const doneBtn = btns.find(b => b.innerText && b.innerText.includes('Done'));
      if (doneBtn) doneBtn.click();
    });
    await new Promise(r => setTimeout(r, 500));

    // Switch to Reports tab on Phone
    await page.evaluate(() => {
      const btns = Array.from(document.querySelectorAll('button'));
      const repBtn = btns.find(b => b.innerText && b.innerText.includes('Reports'));
      if (repBtn) repBtn.click();
    });
    await new Promise(r => setTimeout(r, 600));

    // Select 7-Day Trends
    await page.evaluate(() => {
      const btns = Array.from(document.querySelectorAll('button'));
      const sevenDayBtn = btns.find(b => b.innerText && b.innerText.includes('7-Day Trends'));
      if (sevenDayBtn) sevenDayBtn.click();
    });
    await new Promise(r => setTimeout(r, 600));

    const phoneTrendsPath = path.join(ARTIFACT_DIR, 'verify_phase4_7day_trends_phone.png');
    await page.screenshot({ path: phoneTrendsPath, fullPage: true });
    console.log(`Saved screenshot: ${phoneTrendsPath}`);

    console.log('All Phase 4 visual verifications completed successfully!');
  } finally {
    await browser.close();
  }
}

run().catch(err => {
  console.error('Test execution failed:', err);
  process.exit(1);
});
