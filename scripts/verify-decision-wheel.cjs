const puppeteer = require('puppeteer-core');
const path = require('path');

const ARTIFACT_DIR = 'C:/Users/dhenp/.gemini/antigravity/brain/74eea9cb-9d1e-45ad-af1c-852fac63e935';
const CHROME_PATH = 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe';
const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

(async () => {
  console.log('Launching browser to verify Decision Wheel...');
  const browser = await puppeteer.launch({
    executablePath: CHROME_PATH,
    headless: 'new',
    args: ['--no-sandbox', '--disable-setuid-sandbox']
  });

  const page = await browser.newPage();
  await page.setViewport({ width: 440, height: 880, deviceScaleFactor: 2 }); // Crisp high-res mobile view

  await page.evaluateOnNewDocument(() => {
    localStorage.setItem('beeyou_onboarding_completed', 'true');
    localStorage.setItem('beeyou_onboarding_welcomed', 'true');
    localStorage.setItem('beeyou_welcome_dismissed', 'true');
    localStorage.setItem('beeyou_guide_seen_home', 'true');
    localStorage.setItem('beeyou_theme', 'theme-bee');
    localStorage.setItem('beeyou_family_account', JSON.stringify({
      email: 'demo@beeyou.app',
      familyCode: 'BEE-DEMO',
      plan: 'lifetime',
      status: 'active'
    }));
  });

  try {
    await page.goto('http://localhost:3000/', { waitUntil: 'domcontentloaded', timeout: 15000 });
    await sleep(2000);

    // Open Decision Wheel
    console.log('Dispatching beeyou_open_decision_wheel event...');
    await page.evaluate(() => {
      window.dispatchEvent(new CustomEvent('beeyou_open_decision_wheel'));
    });
    
    await page.waitForSelector('div[role="dialog"][aria-label="Decision Wheel"]', { timeout: 5000 });
    await sleep(500);

    // 1. Capture Idle State
    const idlePath = path.join(ARTIFACT_DIR, 'verify_decision_wheel_idle.png');
    await page.screenshot({ path: idlePath });
    console.log('Captured idle state to:', idlePath);

    // 2. Click "What to Eat?" preset
    console.log('Selecting "What to Eat?" preset...');
    await page.evaluate(() => {
      const presets = Array.from(document.querySelectorAll('button'));
      const foodPreset = presets.find(b => b.textContent && b.textContent.includes('What to Eat'));
      if (foodPreset) foodPreset.click();
    });
    await sleep(600);

    const foodPresetPath = path.join(ARTIFACT_DIR, 'verify_decision_wheel_food_preset.png');
    await page.screenshot({ path: foodPresetPath });
    console.log('Captured food preset to:', foodPresetPath);

    // 3. Click "Spin the Wheel!"
    console.log('Triggering spin...');
    await page.evaluate(() => {
      const buttons = Array.from(document.querySelectorAll('button'));
      const spinBtn = buttons.find(b => b.textContent && b.textContent.includes('Spin the Wheel'));
      if (spinBtn) spinBtn.click();
    });

    // Capture mid-spin state
    await sleep(1200);
    const spinningPath = path.join(ARTIFACT_DIR, 'verify_decision_wheel_spinning.png');
    await page.screenshot({ path: spinningPath });
    console.log('Captured spinning state to:', spinningPath);

    // Wait for spin to complete and winner to be announced (duration ~4000ms)
    await sleep(4000);
    const winnerPath = path.join(ARTIFACT_DIR, 'verify_decision_wheel_winner.png');
    await page.screenshot({ path: winnerPath });
    console.log('Captured winner state to:', winnerPath);

    // 4. Toggle Edit Mode
    console.log('Opening Edit mode...');
    await page.evaluate(() => {
      const buttons = Array.from(document.querySelectorAll('button'));
      const editBtn = buttons.find(b => b.textContent && b.textContent.trim() === 'Edit');
      if (editBtn) editBtn.click();
    });
    await sleep(600);
    const editPath = path.join(ARTIFACT_DIR, 'verify_decision_wheel_edit.png');
    await page.screenshot({ path: editPath });
    console.log('Captured edit mode to:', editPath);

    console.log('ALL VERIFICATIONS COMPLETED SUCCESSFULLY!');
  } catch (err) {
    console.error('Error in verification:', err);
  } finally {
    await browser.close();
  }
})();
