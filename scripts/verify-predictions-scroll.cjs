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
  await page.setViewport({ width: 1000, height: 800, deviceScaleFactor: 1.5 });

  await page.evaluateOnNewDocument(() => {
    localStorage.setItem('beeyou_onboarding_completed', 'true');
    localStorage.setItem('beeyou_onboarding_welcomed', 'true');
    localStorage.setItem('beeyou_welcome_dismissed', 'true');
    localStorage.setItem('beeyou_guide_seen_home', 'true');
    localStorage.setItem('beeyou_aac_prompt_completed', 'true');
    localStorage.setItem('beeyou_aac_experience_known', 'yes');
    localStorage.setItem('beeyou_grid_stage', '3');
    localStorage.setItem('beeyou_theme', 'theme-bee');
  });

  console.log('Navigating to app...');
  await page.goto('http://localhost:3000/', { waitUntil: 'networkidle2' });
  await sleep(1000);

  // Navigate to AAC Tab
  console.log('Switching to AAC tab...');
  await page.evaluate(() => {
    const aacNav = Array.from(document.querySelectorAll('button')).find(
      (b) => b.textContent.trim() === 'AAC' || b.getAttribute('aria-label') === 'AAC'
    );
    if (aacNav) aacNav.click();
  });
  await sleep(1000);

  // Select "I" tile on core board so we have sentence context with rich predictions
  console.log('Adding "I" to sentence strip...');
  await page.evaluate(() => {
    const tiles = Array.from(document.querySelectorAll('button'));
    const iTile = tiles.find((b) => {
      const text = b.textContent?.trim();
      return text === 'I' || text === 'I / Me' || text?.startsWith('I\n');
    });
    if (iTile) iTile.click();
  });
  await sleep(800);

  // Locate the track element
  const trackInfo = await page.evaluate(() => {
    // Look for track containing predictive chips
    const track = document.querySelector('div[class*="overflow-x-auto"][class*="touch-pan-x"]') ||
      (() => {
        const buttons = Array.from(document.querySelectorAll('button'));
        const predButton = buttons.find((b) => b.getAttribute('title')?.includes('(verb)') || b.getAttribute('title')?.includes('(action)'));
        return predButton ? predButton.parentElement : null;
      })();

    if (!track) return null;
    const rect = track.getBoundingClientRect();
    return {
      x: rect.x + rect.width / 2,
      y: rect.y + rect.height / 2,
      scrollWidth: track.scrollWidth,
      clientWidth: track.clientWidth,
      scrollLeft: track.scrollLeft,
      itemCount: track.children.length,
    };
  });

  console.log('Track info initial:', trackInfo);

  // Screenshot initial predictions ribbon
  await page.screenshot({ path: path.join(ARTIFACT_DIR, 'verify_predictions_initial.png') });
  console.log('Saved verify_predictions_initial.png');

  // Test 1: Mouse Wheel Scrolling
  if (trackInfo) {
    console.log('Testing Mouse Wheel scroll on predictions track...');
    await page.mouse.move(trackInfo.x, trackInfo.y);
    await page.mouse.wheel({ deltaY: 300 });
    await sleep(600);

    const wheelScrollLeft = await page.evaluate(() => {
      const track = document.querySelector('div[class*="overflow-x-auto"][class*="touch-pan-x"]');
      return track ? track.scrollLeft : 0;
    });

    console.log('After wheel scroll, scrollLeft is:', wheelScrollLeft);
    await page.screenshot({ path: path.join(ARTIFACT_DIR, 'verify_predictions_wheel_scrolled.png') });
    console.log('Saved verify_predictions_wheel_scrolled.png');

    // Test 2: Click Right Chevron button
    console.log('Testing Right Chevron button click...');
    const chevronClicked = await page.evaluate(() => {
      const rightChevron = document.querySelector('button[aria-label="Scroll right"]');
      if (rightChevron) {
        rightChevron.click();
        return true;
      }
      return false;
    });
    console.log('Right chevron clicked:', chevronClicked);
    await sleep(600);

    const chevronScrollLeft = await page.evaluate(() => {
      const track = document.querySelector('div[class*="overflow-x-auto"][class*="touch-pan-x"]');
      return track ? track.scrollLeft : 0;
    });
    console.log('After chevron scroll, scrollLeft is:', chevronScrollLeft);
    await page.screenshot({ path: path.join(ARTIFACT_DIR, 'verify_predictions_chevron_scrolled.png') });
    console.log('Saved verify_predictions_chevron_scrolled.png');

    // Test 3: Click Left Chevron button to scroll back
    console.log('Testing Left Chevron button click...');
    const leftChevronClicked = await page.evaluate(() => {
      const leftChevron = document.querySelector('button[aria-label="Scroll left"]');
      if (leftChevron) {
        leftChevron.click();
        return true;
      }
      return false;
    });
    console.log('Left chevron clicked:', leftChevronClicked);
    await sleep(600);

    // Test 4: Mouse Drag-to-Scroll
    console.log('Testing Mouse Drag-to-Scroll...');
    await page.mouse.move(trackInfo.x + 100, trackInfo.y);
    await page.mouse.down();
    await page.mouse.move(trackInfo.x - 150, trackInfo.y, { steps: 10 });
    await page.mouse.up();
    await sleep(400);

    const dragScrollLeft = await page.evaluate(() => {
      const track = document.querySelector('div[class*="overflow-x-auto"][class*="touch-pan-x"]');
      return track ? track.scrollLeft : 0;
    });
    console.log('After mouse drag scroll, scrollLeft is:', dragScrollLeft);
    await page.screenshot({ path: path.join(ARTIFACT_DIR, 'verify_predictions_drag_scrolled.png') });
    console.log('Saved verify_predictions_drag_scrolled.png');
  }

  await browser.close();
  console.log('Verification finished successfully!');
})();
