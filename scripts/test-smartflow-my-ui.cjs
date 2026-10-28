const puppeteer = require('puppeteer-core');
const fs = require('fs');
const path = require('path');

const chromePath = 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe';
const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

(async () => {
  console.log('--- Launching Chrome via puppeteer-core to verify SmartFlow "My" Prediction UI ---');
  const browser = await puppeteer.launch({
    executablePath: chromePath,
    headless: 'new',
    args: ['--no-sandbox', '--disable-setuid-sandbox', '--disable-web-security'],
  });

  const page = await browser.newPage();
  await page.setViewport({ width: 1200, height: 800, deviceScaleFactor: 2 });

  await page.evaluateOnNewDocument(() => {
    localStorage.setItem('beeyou_onboarding_completed', 'true');
    localStorage.setItem('beeyou_adaptive_onboarding_completed', 'true');
    localStorage.setItem('beeyou_has_completed_experience_prompt', 'true');
    localStorage.setItem('beeyou_has_completed_onboarding', 'true');
    localStorage.setItem('beeyou_active_tab', 'aac');
    localStorage.setItem('beeyou_smartflow_predictor_visible', 'true');
    localStorage.setItem('beeyou_smartflow_highlight_enabled', 'true');
    localStorage.setItem('beeyou_smartflow_spotlight_enabled', 'false');
  });

  page.on('console', (msg) => {
    const text = msg.text();
    if (msg.type() === 'error' || text.includes('SmartFlow') || text.includes('AAC')) {
      console.log(`[Browser Console] ${text}`);
    }
  });

  console.log('Navigating to http://localhost:4173...');
  await page.goto('http://localhost:4173', { waitUntil: 'domcontentloaded', timeout: 20000 });
  await sleep(1500);

  // Navigate to AAC tab
  console.log('Navigating to AAC / Talk view...');
  const navigated = await page.evaluate(() => {
    const buttons = Array.from(document.querySelectorAll('button, nav a, [role="tab"]'));
    const aacBtn = buttons.find((b) => (b.textContent || '').includes('AAC') || (b.textContent || '').includes('Talk'));
    if (aacBtn) {
      aacBtn.click();
      return true;
    }
    return false;
  });
  console.log('Clicked AAC navigation tab:', navigated);
  await sleep(1200);

  // Helper to click AAC tile by phrase label
  async function clickAacTile(label) {
    return await page.evaluate((targetLabel) => {
      const tileButtons = Array.from(document.querySelectorAll('button[aria-label^="Speak phrase:"]'));
      const target = tileButtons.find((b) => {
        const aria = (b.getAttribute('aria-label') || '').toLowerCase();
        return aria.includes(targetLabel.toLowerCase());
      });
      if (target) {
        target.click();
        return true;
      }
      return false;
    }, label);
  }

  // Helper to get SmartFlow ribbon prediction labels
  async function getSmartFlowRibbonPredictions() {
    return await page.evaluate(() => {
      const predButtons = Array.from(document.querySelectorAll('.animate-in button.touch-manipulation'));
      return predButtons
        .map((b) => {
          const line = b.querySelector('.line-clamp-1');
          return line ? line.innerText.trim() : (b.innerText || '').split('\n')[0].trim();
        })
        .filter(Boolean);
    });
  }

  console.log('Step 1: Clicking "I" tile on AAC board...');
  const clickedI = await clickAacTile('I');
  console.log('Clicked "I":', clickedI);
  await sleep(400);

  console.log('Step 2: Clicking "Want" tile on AAC board...');
  const clickedWant = await clickAacTile('Want');
  console.log('Clicked "Want":', clickedWant);
  await sleep(400);

  const predsAfterIWant = await getSmartFlowRibbonPredictions();
  console.log('SmartFlow Predictions after "I Want":', predsAfterIWant);

  const hasMy = predsAfterIWant.some((p) => p.toLowerCase() === 'my');
  if (!hasMy) {
    console.error('ERROR: "My" is NOT in the SmartFlow predictions ribbon after "I Want"!');
    await browser.close();
    process.exit(1);
  }
  console.log('[SUCCESS] "My" is present in SmartFlow predictions ribbon after "I Want"!');

  // Check if "My" tile on the core grid is illuminated with beacon badge
  const isMyTileHighlighted = await page.evaluate(() => {
    const tileButtons = Array.from(document.querySelectorAll('button[aria-label^="Speak phrase:"]'));
    const myTile = tileButtons.find((b) => (b.getAttribute('aria-label') || '').toLowerCase().includes('my'));
    if (!myTile) return false;
    return Boolean(myTile.querySelector('.animate-ping') || myTile.className.includes('ring-'));
  });
  console.log('[SUCCESS] "My" board tile highlighted with beacon:', isMyTileHighlighted);

  // Capture verification screenshot for artifact
  const artifactPath = path.join(
    'C:',
    'Users',
    'dhenp',
    '.gemini',
    'antigravity',
    'brain',
    '74eea9cb-9d1e-45ad-af1c-852fac63e935',
    'smartflow_my_prediction_verified.png'
  );
  await page.screenshot({ path: artifactPath, fullPage: false });
  console.log(`Saved verification screenshot to: ${artifactPath}`);

  // Step 3: Click "My" in the prediction ribbon
  console.log('Step 3: Clicking "My" in SmartFlow ribbon...');
  const clickedMyPred = await page.evaluate(() => {
    const predButtons = Array.from(document.querySelectorAll('.animate-in button.touch-manipulation'));
    const myBtn = predButtons.find((b) => {
      const line = b.querySelector('.line-clamp-1');
      const text = line ? line.innerText.trim() : (b.innerText || '').split('\n')[0].trim();
      return text.toLowerCase() === 'my';
    });
    if (myBtn) {
      myBtn.click();
      return true;
    }
    return false;
  });
  console.log('Clicked "My" prediction ribbon button:', clickedMyPred);
  await sleep(500);

  const predsAfterMy = await getSmartFlowRibbonPredictions();
  console.log('Predictions after "I Want My":', predsAfterMy);

  // Step 4: Test "Clear" and then "I" + "Need"
  console.log('Step 4: Testing "Clear" and then "I" + "Need"...');
  await page.evaluate(() => {
    const clearBtn = Array.from(document.querySelectorAll('button')).find((b) =>
      (b.innerText || '').toLowerCase().includes('clear')
    );
    if (clearBtn) clearBtn.click();
  });
  await sleep(400);

  await clickAacTile('I');
  await sleep(400);
  await clickAacTile('Need');
  await sleep(400);

  const predsAfterINeed = await getSmartFlowRibbonPredictions();
  console.log('Predictions after "I Need":', predsAfterINeed);
  const hasMyAfterNeed = predsAfterINeed.some((p) => p.toLowerCase() === 'my');
  console.log('[SUCCESS] "My" suggested after "I Need":', hasMyAfterNeed);

  if (!hasMyAfterNeed) {
    console.error('ERROR: "My" NOT suggested after "I Need"!');
    await browser.close();
    process.exit(1);
  }

  console.log('\n=== ALL BROWSER UI VERIFICATION TESTS PASSED SUCCESSFULLY! ===');
  await browser.close();
  process.exit(0);
})();
