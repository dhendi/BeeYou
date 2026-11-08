const puppeteer = require('puppeteer-core');
const path = require('path');

const ARTIFACT_DIR = 'C:/Users/dhenp/.gemini/antigravity/brain/74eea9cb-9d1e-45ad-af1c-852fac63e935';
const CHROME_PATH = 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe';

async function runSmartwatchVerification() {
  console.log('Testing Universal Smartwatch Companion View (Wear OS & Apple Watch)...');
  const browser = await puppeteer.launch({
    executablePath: CHROME_PATH,
    headless: true,
    args: ['--no-sandbox', '--disable-setuid-sandbox', '--disable-web-security']
  });

  try {
    const page = await browser.newPage();
    // 1200x900 viewport to cleanly fit watch hardware simulator
    await page.setViewport({ width: 1200, height: 900, deviceScaleFactor: 2 });

    await page.goto('http://localhost:3000/?role=watch', { waitUntil: 'networkidle2' });

    // Wait until the watch view finishes lazy loading
    await page.waitForFunction(() => {
      return document.body.innerText.includes('SMARTWATCH COMPANION');
    }, { timeout: 10000 });

    await new Promise(r => setTimeout(r, 1200));

    // Screen 1: Circular Communicator Tab (Tab 0)
    const commPath = path.join(ARTIFACT_DIR, 'watch_01_circular_communicator.png');
    await page.screenshot({ path: commPath });
    console.log('1. Saved Circular Communicator View:', commPath);

    // Screen 2: Routine Ring Tab (Tab 1)
    console.log('2. Navigating to Wrist Routine Tab...');
    await page.evaluate(() => {
      const tabBtns = Array.from(document.querySelectorAll('button'));
      const routineBtn = tabBtns.find(b => b.innerText && b.innerText.includes('ROUTINE & FOCUS'));
      if (routineBtn) routineBtn.click();
    });
    await new Promise(r => setTimeout(r, 1000));

    const routinePath = path.join(ARTIFACT_DIR, 'watch_02_circular_routine.png');
    await page.screenshot({ path: routinePath });
    console.log('2. Saved Circular Routine Ring View:', routinePath);

    // Screen 3: Sensory Pebble & Mood (Tab 2)
    console.log('3. Navigating to Wrist Sensory Tab...');
    await page.evaluate(() => {
      const tabBtns = Array.from(document.querySelectorAll('button'));
      const sensoryBtn = tabBtns.find(b => b.innerText && b.innerText.includes('SENSORY SOS'));
      if (sensoryBtn) sensoryBtn.click();
    });
    await new Promise(r => setTimeout(r, 1000));

    const sensoryPath = path.join(ARTIFACT_DIR, 'watch_03_circular_sensory.png');
    await page.screenshot({ path: sensoryPath });
    console.log('3. Saved Circular Sensory View:', sensoryPath);

    // Screen 4: Switch Frame to Apple Watch Squircle
    console.log('4. Switching to Apple Watch Squircle Frame...');
    await page.evaluate(() => {
      const frameBtns = Array.from(document.querySelectorAll('button'));
      const appleWatchBtn = frameBtns.find(b => b.innerText && b.innerText.includes('Apple Watch (Square UI)'));
      if (appleWatchBtn) appleWatchBtn.click();
    });
    await new Promise(r => setTimeout(r, 1000));

    const squarePath = path.join(ARTIFACT_DIR, 'watch_04_square_applewatch.png');
    await page.screenshot({ path: squarePath });
    console.log('4. Saved Apple Watch Squircle View:', squarePath);

    console.log('Smartwatch Companion verification completed successfully!');
  } finally {
    await browser.close();
  }
}

runSmartwatchVerification().catch(err => {
  console.error('Error during smartwatch verification:', err);
  process.exit(1);
});
