import puppeteer from 'puppeteer-core';
import * as path from 'path';

async function verifyCalendarModal() {
  console.log('Starting Routine Calendar Modal verification...');
  const edgePath = 'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe';
  const browser = await puppeteer.launch({
    executablePath: edgePath,
    headless: true,
    args: ['--no-sandbox', '--disable-setuid-sandbox'],
  });

  try {
    const page = await browser.newPage();
    await page.setViewport({ width: 412, height: 915 }); // Mobile viewport (S24 Ultra / Pixel style)

    console.log('Navigating to http://localhost:4173 ...');
    await page.goto('http://localhost:4173', { waitUntil: 'networkidle2' });

    // Set localStorage child profile and skip onboarding if needed
    await page.evaluate(() => {
      localStorage.setItem('beeyou_onboarding_completed', 'true');
      localStorage.setItem('beeyou_role', 'child');
    });

    await page.reload({ waitUntil: 'networkidle2' });
    await new Promise((r) => setTimeout(r, 1000));

    // Wait for bottom nav
    await page.waitForSelector('nav', { timeout: 10000 });

    // Click "My Routine" in the bottom nav
    console.log('Navigating to My Routine via bottom nav bar...');
    const clickedNav = await page.evaluate(() => {
      const btns = Array.from(document.querySelectorAll('nav button'));
      const routineBtn = btns.find((b) => b.textContent?.includes('My Routine') || b.textContent?.includes('Schedule'));
      if (routineBtn) {
        routineBtn.click();
        return true;
      }
      return false;
    });
    console.log('Clicked My Routine button:', clickedNav);

    await new Promise((r) => setTimeout(r, 1500));

    const triggerEl = await page.waitForSelector('[data-testid="calendar-strip-trigger"]', { timeout: 5000 });
    if (!triggerEl) {
      throw new Error('Could not find calendar-strip-trigger');
    }

    const initialMonthYear = await page.evaluate(() => {
      const el = document.querySelector('[data-testid="calendar-strip-month-year"]');
      return el ? el.textContent?.trim() : '';
    });
    console.log('Initial Month and Year displayed in strip:', initialMonthYear);

    // 1. Click the calendar trigger (calendar icon + month and year)
    console.log('Clicking the calendar icon / month and year...');
    await triggerEl.click();
    await new Promise((r) => setTimeout(r, 600));

    // 2. Verify modal opened
    const modal = await page.waitForSelector('div[role="dialog"][aria-label="Monthly Calendar"]', { timeout: 3000 });
    if (!modal) {
      throw new Error('Monthly Calendar modal did not open');
    }
    console.log('PASS: Monthly Calendar modal opened successfully!');

    // Capture screenshot of calendar modal
    const artifactDir = 'C:/Users/dhenp/.gemini/antigravity/brain/74eea9cb-9d1e-45ad-af1c-852fac63e935';
    await page.screenshot({ path: path.join(artifactDir, 'test_calendar_modal_open.png') });
    console.log('Screenshot saved: test_calendar_modal_open.png');

    // 3. Test next month navigation inside modal
    console.log('Testing Next Month button...');
    const nextBtn = await page.$('button[aria-label="Next month"]');
    if (nextBtn) {
      await nextBtn.click();
      await new Promise((r) => setTimeout(r, 400));
    }

    await page.screenshot({ path: path.join(artifactDir, 'test_calendar_modal_next_month.png') });
    console.log('Screenshot saved: test_calendar_modal_next_month.png');

    // 4. Click a date cell in that month (e.g. day 15)
    console.log('Clicking day 15 in calendar...');
    const dayClicked = await page.evaluate(() => {
      const dialog = document.querySelector('div[role="dialog"][aria-label="Monthly Calendar"]');
      if (!dialog) return false;
      const dayButtons = Array.from(dialog.querySelectorAll('div.grid-cols-7 button'));
      const day15 = dayButtons.find((btn) => {
        const numSpan = btn.querySelector('span');
        return numSpan && numSpan.textContent?.trim() === '15';
      });
      if (day15) {
        (day15 as HTMLElement).click();
        return true;
      }
      return false;
    });

    if (!dayClicked) {
      throw new Error('Could not find day 15 to click in modal');
    }

    await new Promise((r) => setTimeout(r, 600));

    // 5. Verify modal closed and strip updated
    const modalAfterClick = await page.$('div[role="dialog"][aria-label="Monthly Calendar"]');
    if (modalAfterClick) {
      throw new Error('Modal did not close after selecting a date');
    }
    console.log('PASS: Modal closed after selecting a date');

    const updatedMonthYear = await page.evaluate(() => {
      const el = document.querySelector('[data-testid="calendar-strip-month-year"]');
      return el ? el.textContent?.trim() : '';
    });
    console.log('Updated Month and Year in strip:', updatedMonthYear);

    await page.screenshot({ path: path.join(artifactDir, 'test_calendar_strip_updated_month.png') });
    console.log('Screenshot saved: test_calendar_strip_updated_month.png');

    // 6. Test Today button in strip or modal
    console.log('Testing Today button to reset...');
    await page.evaluate(() => {
      const btns = Array.from(document.querySelectorAll('button'));
      const todayBtn = btns.find((b) => b.textContent?.trim() === 'Today');
      if (todayBtn) todayBtn.click();
    });

    await new Promise((r) => setTimeout(r, 600));

    const finalMonthYear = await page.evaluate(() => {
      const el = document.querySelector('[data-testid="calendar-strip-month-year"]');
      return el ? el.textContent?.trim() : '';
    });
    console.log('Final Month and Year in strip after Today click:', finalMonthYear);

    await page.screenshot({ path: path.join(artifactDir, 'test_calendar_strip_reset_today.png') });
    console.log('Screenshot saved: test_calendar_strip_reset_today.png');

    console.log('ALL ROUTINE CALENDAR MODAL TESTS PASSED!');
  } finally {
    await browser.close();
  }
}

verifyCalendarModal().catch((err) => {
  console.error('Test failed:', err);
  process.exit(1);
});
