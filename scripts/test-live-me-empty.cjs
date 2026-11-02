const puppeteer = require('puppeteer-core');
const path = require('path');

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

async function runLiveTest() {
  console.log('[LIVE TEST] Launching Chrome against production URL...');
  const executablePath = 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe';
  const browser = await puppeteer.launch({
    executablePath,
    headless: true,
    args: ['--no-sandbox', '--disable-setuid-sandbox', '--disable-gpu']
  });

  const page = await browser.newPage();
  await page.setViewport({ width: 1280, height: 800 });

  try {
    console.log('[LIVE TEST] Navigating to https://beeyou.dhendpanda.workers.dev ...');
    await page.goto('https://beeyou.dhendpanda.workers.dev', { waitUntil: 'networkidle0' });
    await sleep(1000);

    // Set onboarded in localStorage and reload
    await page.evaluate(() => {
      localStorage.setItem('beeyou_onboarding_completed', 'true');
      localStorage.setItem('beeyou_dashboard_setup_completed', 'true');
      localStorage.setItem('beeyou_schedule_setup_completed', 'true');
      localStorage.setItem('beeyou_tools_setup_completed', 'true');
    });
    await page.reload({ waitUntil: 'networkidle0' });
    await sleep(1500);

    // Simulate user visiting "Me"
    console.log('[LIVE TEST] Clicking "Me" tab on live production site...');
    await page.evaluate(() => {
      const buttons = Array.from(document.querySelectorAll('nav button, button'));
      const meBtn = buttons.find(b => b.textContent && b.textContent.trim().includes('Me'));
      if (meBtn) meBtn.click();
      else throw new Error('Me navigation button not found on live site');
    });

    await sleep(1500);

    const liveResult = await page.evaluate(() => {
      const heading = document.querySelector('h1');
      const badge = heading?.parentElement?.querySelector('span');
      const emptyTitle = Array.from(document.querySelectorAll('h2')).find(h => 
        h.textContent.includes('What do you want on your Me & Wellbeing tab?')
      );
      const actionCards = document.querySelectorAll('div.grid > button');
      return {
        heading: heading?.textContent?.trim(),
        badgeCount: badge?.textContent?.trim(),
        hasEmptyState: !!emptyTitle,
        actionCardCount: actionCards.length
      };
    });

    console.log('[LIVE PRODUCTION TEST RESULTS]', liveResult);
    if (liveResult.badgeCount !== '0') throw new Error(`Live site badge count is '${liveResult.badgeCount}', expected '0'`);
    if (!liveResult.hasEmptyState) throw new Error('Live site did not show empty state!');
    if (liveResult.actionCardCount !== 0) throw new Error(`Live site rendered ${liveResult.actionCardCount} cards instead of 0!`);

    const artifactDir = 'C:\\Users\\dhenp\\.gemini\\antigravity\\brain\\74eea9cb-9d1e-45ad-af1c-852fac63e935';
    const liveShot = path.join(artifactDir, 'live_me_empty_verified.png');
    await page.screenshot({ path: liveShot, fullPage: false });
    console.log('📸 Live production screenshot captured:', liveShot);

    console.log('🏆 LIVE PRODUCTION VERIFICATION COMPLETE: Me & Wellbeing is 100% empty by default!');
  } catch (e) {
    console.error('[LIVE TEST FAILED]', e);
    process.exit(1);
  } finally {
    await browser.close();
  }
}

runLiveTest();
