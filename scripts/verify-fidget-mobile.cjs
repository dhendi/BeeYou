const puppeteer = require('puppeteer-core');
const path = require('path');

const ARTIFACT_DIR = 'C:/Users/dhenp/.gemini/antigravity/brain/74eea9cb-9d1e-45ad-af1c-852fac63e935';
const CHROME_PATH = 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe';
const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

(async () => {
  const browser = await puppeteer.launch({
    executablePath: CHROME_PATH,
    headless: true,
    args: ['--no-sandbox', '--disable-setuid-sandbox']
  });

  const page = await browser.newPage();
  await page.setViewport({ width: 390, height: 844, isMobile: true, hasTouch: true, deviceScaleFactor: 2 });

  await page.goto('http://localhost:3000/', { waitUntil: 'networkidle2' });

  await page.evaluate(() => {
    localStorage.clear();
    localStorage.setItem('beeyou_onboarding_completed', 'true');
    localStorage.setItem('beeyou_adaptive_onboarding_completed', 'true');
    localStorage.setItem('beeyou_onboarding_welcomed', 'true');
    localStorage.setItem('beeyou_welcome_dismissed', 'true');
    localStorage.setItem('beeyou_dashboard_setup_completed', 'true');
    localStorage.setItem('beeyou_guide_seen_home', 'true');
    localStorage.setItem('beeyou_guide_seen_home_default', 'true');
    localStorage.setItem('beeyou_user_persona', 'child');
    localStorage.setItem('beeyou_theme', 'theme-bee');
  });

  await page.reload({ waitUntil: 'networkidle2' });
  await sleep(1000);
  await page.keyboard.press('Escape');
  await sleep(300);

  // Open Fidget modal via custom event
  console.log('Dispatching beeyou_open_fidget_modal...');
  await page.evaluate(() => {
    window.dispatchEvent(new CustomEvent('beeyou_open_fidget_modal'));
  });
  await sleep(1200);

  // 1. Verify PopIt
  const bubblesCount = await page.evaluate(() => {
    return document.querySelectorAll('[data-pop-key]').length;
  });
  console.log('Bubbles in PopIt:', bubblesCount);

  // Capture PopIt initial
  await page.screenshot({ path: path.join(ARTIFACT_DIR, 'verify_fidget_mobile_popit_initial.png') });

  // Tap 5 bubbles on mobile touch emulation
  console.log('Tapping 5 bubbles on phone touch screen...');
  const tapResults = await page.evaluate(() => {
    const bubbles = Array.from(document.querySelectorAll('[data-pop-key]'));
    if (bubbles.length >= 5) {
      const keys = [];
      for (let i = 0; i < 5; i++) {
        const b = bubbles[i];
        b.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true, cancelable: true }));
        b.dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true }));
        keys.push(b.getAttribute('data-pop-key'));
      }
      return { tapped: 5, keys };
    }
    return null;
  });
  console.log('Tap results:', tapResults);
  await sleep(600);
  await page.screenshot({ path: path.join(ARTIFACT_DIR, 'verify_fidget_mobile_popit_tapped.png') });

  // 2. Test 3D Flip
  console.log('Testing Flip Over 3D...');
  await page.evaluate(() => {
    const flipBtn = Array.from(document.querySelectorAll('button')).find(b => b.textContent.includes('Flip'));
    if (flipBtn) flipBtn.click();
  });
  await sleep(700);
  await page.screenshot({ path: path.join(ARTIFACT_DIR, 'verify_fidget_mobile_popit_flipped.png') });

  // 3. Switch to Physics Spinner
  console.log('Switching to Spinner toy...');
  await page.evaluate(() => {
    const spinnerBtn = Array.from(document.querySelectorAll('button')).find(b => 
      b.textContent.includes('Spinner') || b.getAttribute('aria-label')?.includes('Spinner') || b.getAttribute('title')?.includes('Spinner')
    );
    if (spinnerBtn) spinnerBtn.click();
  });
  await sleep(1000);
  await page.screenshot({ path: path.join(ARTIFACT_DIR, 'verify_fidget_mobile_spinner.png') });

  // 4. Switch to Squishy Slime
  console.log('Switching to Slime toy...');
  await page.evaluate(() => {
    const slimeBtn = Array.from(document.querySelectorAll('button')).find(b => 
      b.textContent.includes('Slime') || b.getAttribute('aria-label')?.includes('Slime') || b.getAttribute('title')?.includes('Slime')
    );
    if (slimeBtn) slimeBtn.click();
  });
  await sleep(1000);
  await page.screenshot({ path: path.join(ARTIFACT_DIR, 'verify_fidget_mobile_slime.png') });

  // 5. Switch to Bubble Wrap
  console.log('Switching to Bubble Wrap toy...');
  await page.evaluate(() => {
    const bubbleBtn = Array.from(document.querySelectorAll('button')).find(b => 
      b.textContent.includes('Bubble') || b.getAttribute('aria-label')?.includes('Bubble') || b.getAttribute('title')?.includes('Bubble')
    );
    if (bubbleBtn) bubbleBtn.click();
  });
  await sleep(1000);
  await page.screenshot({ path: path.join(ARTIFACT_DIR, 'verify_fidget_mobile_bubblewrap.png') });

  await browser.close();
  console.log('All Fidget mobile tests completed and captured!');
})();
