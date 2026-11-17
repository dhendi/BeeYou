import puppeteer from 'puppeteer-core';

async function runProductionInputSmokeTest() {
  console.log('================================================================');
  console.log('🌐 Smoke-Testing AAC Input Events on Deployed Production Site');
  console.log('Target: https://beeyou.dhendpanda.workers.dev');
  console.log('================================================================\n');

  const edgePath = 'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe';
  const browser = await puppeteer.launch({
    executablePath: edgePath,
    headless: true,
    args: ['--no-sandbox', '--disable-setuid-sandbox'],
  });

  try {
    const page = await browser.newPage();
    await page.setViewport({ width: 1280, height: 800 });

    console.log('1. Loading production deployment...');
    await page.goto('https://beeyou.dhendpanda.workers.dev', { waitUntil: 'networkidle2' });

    console.log('2. Configuring localStorage & navigating to AAC...');
    await page.evaluate(() => {
      localStorage.setItem('beeyou_onboarding_completed', 'true');
      localStorage.setItem('beeyou_aac_prompt_completed', 'true');
      localStorage.setItem(
        'beeyou_aac_settings',
        JSON.stringify({
          dwellMode: 'direct',
          dwellDurationMs: 1500,
          dwellRestPauseMs: 400,
        })
      );
    });

    await page.reload({ waitUntil: 'networkidle2' });

    console.log('3. Navigating to AAC view...');
    await page.waitForSelector('button[data-testid="child-nav-aac"]', { timeout: 10000 });
    await page.click('button[data-testid="child-nav-aac"]');

    await page.waitForSelector('main[aria-label="Vocabulary grid"]', { timeout: 15000 });
    console.log('  ✓ AAC Vocabulary grid loaded on production');

    // 4. Test adding a word to sentence strip
    console.log('4. Adding word to sentence strip via direct tap...');
    const firstTile = await page.waitForSelector('[data-tile-id] button', { timeout: 5000 });
    if (!firstTile) throw new Error('Vocabulary tile not found');
    await firstTile.click();
    await new Promise((r) => setTimeout(r, 600));

    // Verify word added to sentence strip
    await page.waitForSelector('[data-action="remove-word"]', { timeout: 5000 });
    console.log('  ✓ Word chip rendered in sentence strip with remove button');

    // 5. Test Remove Button via Keyboard (Enter key)
    console.log('5. Testing Remove button keyboard activation (Enter key)...');
    await page.focus('[data-action="remove-word"]');
    await page.keyboard.press('Enter');
    await new Promise((r) => setTimeout(r, 600));

    // Verify word chip was removed
    const removeBtnCountAfter = await page.evaluate(() => {
      return document.querySelectorAll('[data-action="remove-word"]').length;
    });
    if (removeBtnCountAfter !== 0) {
      throw new Error(`Expected word to be removed, but found ${removeBtnCountAfter} word(s)`);
    }
    console.log('  ✓ Word successfully removed via Enter on remove button with zero errors');

    // 6. Test Dwell Mode configuration on deployed site
    console.log('6. Configuring Dwell mode (1,500 ms threshold)...');
    await page.evaluate(() => {
      localStorage.setItem(
        'beeyou_aac_settings',
        JSON.stringify({
          dwellMode: 'dwell',
          dwellDurationMs: 1500,
          dwellRestPauseMs: 400,
        })
      );
    });
    await page.reload({ waitUntil: 'networkidle2' });
    await page.waitForSelector('button[data-testid="child-nav-aac"]', { timeout: 10000 });
    await page.click('button[data-testid="child-nav-aac"]');
    await page.waitForSelector('main[aria-label="Vocabulary grid"]', { timeout: 15000 });

    // Ordinary click on tile in dwell mode
    console.log('7. Testing that ordinary click does not bypass 1,500 ms dwell...');
    const dwellTile = await page.waitForSelector('[data-tile-id] button', { timeout: 5000 });
    if (!dwellTile) throw new Error('Vocabulary tile not found');
    await dwellTile.click();
    await new Promise((r) => setTimeout(r, 400));

    // Verify word was NOT added to sentence strip by an ordinary click
    const chipsAfterClick = await page.evaluate(() => {
      return document.querySelectorAll('[data-action="remove-word"]').length;
    });
    if (chipsAfterClick !== 0) {
      throw new Error(`Ordinary click bypassed 1,500 ms dwell! Found ${chipsAfterClick} word(s)`);
    }
    console.log('  ✓ Ordinary click did NOT bypass 1,500 ms dwell duration');

    // 8. Test Touch Release Mode on deployed site
    console.log('8. Configuring Touch Release mode...');
    await page.evaluate(() => {
      localStorage.setItem(
        'beeyou_aac_settings',
        JSON.stringify({
          dwellMode: 'release',
          dwellDurationMs: 1000,
          dwellRestPauseMs: 400,
        })
      );
    });
    await page.reload({ waitUntil: 'networkidle2' });
    await page.waitForSelector('button[data-testid="child-nav-aac"]', { timeout: 10000 });
    await page.click('button[data-testid="child-nav-aac"]');
    await page.waitForSelector('main[aria-label="Vocabulary grid"]', { timeout: 15000 });

    console.log('9. Testing semantic button activation in Touch Release mode...');
    const releaseTile = await page.waitForSelector('[data-tile-id] button', { timeout: 5000 });
    if (!releaseTile) throw new Error('Vocabulary tile not found');
    await releaseTile.focus();
    await page.keyboard.press('Enter');
    await new Promise((r) => setTimeout(r, 600));

    const chipsAfterKeyboard = await page.evaluate(() => {
      return document.querySelectorAll('[data-action="remove-word"]').length;
    });
    if (chipsAfterKeyboard !== 1) {
      throw new Error(`Expected keyboard Enter to activate tile in release mode, found ${chipsAfterKeyboard} word(s)`);
    }
    console.log('  ✓ Semantic keyboard activation successfully activated tile in Touch Release mode');

    console.log('\n================================================================');
    console.log('🎉 Production smoke-test verified successfully on live deployment!');
    console.log('================================================================\n');
  } finally {
    await browser.close();
  }
}

runProductionInputSmokeTest().catch((err) => {
  console.error('\n❌ Production smoke-test failed:', err);
  process.exit(1);
});
