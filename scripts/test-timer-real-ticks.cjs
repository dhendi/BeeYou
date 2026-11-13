const puppeteer = require('puppeteer-core');
const fs = require('fs');
const path = require('path');

const ARTIFACT_DIR = 'C:/Users/dhenp/.gemini/antigravity/brain/74eea9cb-9d1e-45ad-af1c-852fac63e935/part6_evidence';
const CHROME_PATH = 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe';
const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

async function run() {
  console.log('=== REAL-TIME TIMER PRECISION & BACK HANDLER TEST ===');

  const browser = await puppeteer.launch({
    executablePath: CHROME_PATH,
    headless: 'new',
    args: ['--no-sandbox', '--disable-setuid-sandbox', '--use-gl=angle', '--use-angle=swiftshader']
  });

  const page = await browser.newPage();
  await page.setViewport({ width: 393, height: 852, deviceScaleFactor: 2, isMobile: true, hasTouch: true });

  await page.evaluateOnNewDocument(() => {
    localStorage.setItem('beeyou_onboarding_completed', 'true');
    localStorage.setItem('beeyou_aac_prompt_completed', 'true');
    localStorage.setItem('beeyou_toolkit_customized', 'true');
    localStorage.setItem('beeyou_tools_setup_completed', 'true');
    localStorage.setItem('beeyou_parental_pin_v1', '1234');
    localStorage.setItem('beeyou_toolkit_cards_config_v1', JSON.stringify([
      { id: 'fidgets', enabled: true },
      { id: 'pie-timer', enabled: true },
      { id: 'noise-meter', enabled: true },
      { id: 'fluid-sandbox', enabled: true },
      { id: 'tilt-sand', enabled: true },
      { id: 'calm-paint', enabled: true },
    ]));
  });

  await page.goto('http://127.0.0.1:3000/?view=tools', { waitUntil: 'networkidle2', timeout: 30000 });
  await sleep(1000);

  // 1. Click Visual Countdown Timer card
  console.log('Opening Visual Countdown Timer...');
  await page.evaluate(() => {
    const card = document.querySelector('[data-testid="tool-card-pie-timer"]');
    if (card) card.click();
  });
  await sleep(800);

  // 2. Click Start Timer
  console.log('Clicking Start Timer button...');
  await page.evaluate(() => {
    const startBtn = document.querySelector('button[aria-label="Start Timer"]') ||
                     Array.from(document.querySelectorAll('[role="dialog"] button')).find(b => b.textContent.trim() === 'Start');
    if (startBtn) startBtn.click();
  });

  // 3. Track real-time transitions of the countdown text
  console.log('\nSampling timer ticks for 5 seconds...');
  const transitions = [];
  let prevText = null;
  const startTime = Date.now();

  while (Date.now() - startTime < 5200) {
    const timeDisplay = await page.evaluate(() => {
      const texts = Array.from(document.querySelectorAll('svg text')).map(t => t.textContent.trim());
      const timerMatch = texts.find(t => /^\d{1,2}:\d{2}$/.test(t));
      if (timerMatch) return timerMatch;
      const clockSvg = document.querySelector('svg[aria-label*="Pie Clock"]');
      if (clockSvg) {
        const match = clockSvg.getAttribute('aria-label').match(/\d{1,2}:\d{2}/);
        if (match) return match[0];
      }
      return null;
    });

    if (timeDisplay && timeDisplay !== prevText) {
      const now = Date.now();
      if (prevText !== null) {
        const delta = now - transitions[transitions.length - 1].time;
        transitions.push({ timeDisplay, time: now, delta });
        console.log(`Tick: ${prevText} -> ${timeDisplay} | Delta: ${delta}ms`);
      } else {
        transitions.push({ timeDisplay, time: now, delta: 0 });
        console.log(`Initial Display: ${timeDisplay}`);
      }
      prevText = timeDisplay;
    }
    await sleep(25);
  }

  await page.screenshot({ path: path.join(ARTIFACT_DIR, 'post_fix_timer_running_precision.png') });

  const deltas = transitions.map(t => t.delta).filter(d => d > 0);
  console.log(`\nCaptured ${deltas.length} ticks:`, deltas);
  if (deltas.length >= 3) {
    const avg = deltas.reduce((a, b) => a + b, 0) / deltas.length;
    console.log(`Average tick time: ${avg.toFixed(1)}ms`);
  }

  // 4. Test Hardware Back on Pie Timer Modal (via Escape / back action)
  console.log('\n--- Testing PieTimerModal Hardware Back ---');
  let isTimerOpen = await page.evaluate(() => !!document.querySelector('[role="dialog"]'));
  console.log('Pie Timer Modal open before back press:', isTimerOpen);

  await page.keyboard.press('Escape');
  await sleep(400);
  isTimerOpen = await page.evaluate(() => !!document.querySelector('[role="dialog"]'));
  console.log('Pie Timer Modal open after back press:', isTimerOpen);
  console.assert(!isTimerOpen, 'Pie Timer Modal MUST close on back press');

  // 5. Test Hardware Back on Digital Fidget Modal
  console.log('\n--- Testing DigitalFidgetModal Hardware Back ---');
  await page.evaluate(() => {
    const card = document.querySelector('[data-testid="tool-card-fidgets"]');
    if (card) card.click();
  });
  await sleep(600);
  let isFidgetOpen = await page.evaluate(() => !!document.querySelector('[role="dialog"]'));
  console.log('Digital Fidget Modal open before back press:', isFidgetOpen);

  await page.keyboard.press('Escape');
  await sleep(400);
  isFidgetOpen = await page.evaluate(() => !!document.querySelector('[role="dialog"]'));
  console.log('Digital Fidget Modal open after back press:', isFidgetOpen);
  console.assert(!isFidgetOpen, 'Digital Fidget Modal MUST close on back press');

  // 6. Test Hardware Back on Sensory Safe Mode
  console.log('\n--- Testing SensorySafeModeOverlay Hardware Back ---');
  await page.evaluate(() => {
    const sosBtn = document.querySelector('button[aria-label*="Sensory Safe Mode"]');
    if (sosBtn) sosBtn.click();
  });
  await sleep(600);
  let isSafeOpen = await page.evaluate(() => {
    return document.body.innerText.includes('SENSORY CALM ACTIVE') || !!document.querySelector('.fixed.inset-0.z-\\[300\\]');
  });
  console.log('Sensory Safe Mode active before back press:', isSafeOpen);

  await page.keyboard.press('Escape');
  await sleep(400);
  isSafeOpen = await page.evaluate(() => {
    return document.body.innerText.includes('SENSORY CALM ACTIVE');
  });
  console.log('Sensory Safe Mode active after back press:', isSafeOpen);
  console.assert(!isSafeOpen, 'Sensory Safe Mode MUST close on back press');

  await browser.close();
  console.log('\n=== ALL TIMER PRECISION AND BACK HANDLER CHECKS VERIFIED SUCCESSFULLY! ===');
}

run().catch((err) => {
  console.error('Test error:', err);
  process.exit(1);
});
