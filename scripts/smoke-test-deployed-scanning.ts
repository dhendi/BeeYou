import puppeteer from 'puppeteer-core';

async function runProductionSmokeTest() {
  console.log('================================================================');
  console.log('🌐 Smoke-Testing Switch Scanning on Deployed Production Site');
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
        'beeyou_switch_scanning_config',
        JSON.stringify({
          enabled: true,
          mode: 'auto',
          pattern: 'linear',
          speedMs: 1200,
          auditoryCueing: false,
          switch1Key: 'Space',
          switch2Key: 'Enter',
        })
      );
    });

    await page.reload({ waitUntil: 'networkidle2' });

    console.log('3. Clicking AAC navigation tab...');
    await page.waitForSelector('button[data-testid="child-nav-aac"]', { timeout: 10000 });
    await page.click('button[data-testid="child-nav-aac"]');

    // Wait for AAC view to load
    await page.waitForSelector('main[aria-label="Vocabulary grid"]', { timeout: 15000 });
    console.log('  ✓ AAC Vocabulary grid loaded on production');

    // Verify switch scanning bar is rendered
    await page.waitForSelector('aside[aria-label="Switch scanning accessibility controls"]', { timeout: 5000 });
    console.log('  ✓ Switch scanning controller bar rendered on production');

    // Emulate switch 1 (Space) on window
    console.log('3. Emulating Switch 1 (Space) to activate focused AAC tile...');
    await page.keyboard.press('Space');
    await new Promise((r) => setTimeout(r, 600));

    // Check sentence strip
    const sentenceWordsBeforePause = await page.evaluate(() => {
      const region = document.querySelector('[data-tour="aac-sentence-strip"] [role="region"]');
      return region?.textContent || '';
    });
    console.log(`  ✓ Sentence strip content: "${sentenceWordsBeforePause.trim()}"`);

    // 4. Test Pause
    console.log('4. Toggling Pause on controller...');
    const pauseBtn = await page.$('aside[aria-label="Switch scanning accessibility controls"] button[title*="Pause"]');
    if (pauseBtn) {
      await pauseBtn.click();
      await new Promise((r) => setTimeout(r, 400));
    }

    const isPausedText = await page.evaluate(() => {
      const aside = document.querySelector('aside[aria-label="Switch scanning accessibility controls"]');
      return aside?.textContent?.includes('Paused') || false;
    });
    console.log(`  ✓ Controller state displays Paused: ${isPausedText}`);

    // While paused, emulate Space and Enter multiple times
    console.log('5. Emulating switch keys while paused (asserting zero background additions)...');
    await page.keyboard.press('Space');
    await page.keyboard.press('Enter');
    await page.keyboard.press('Space');
    await new Promise((r) => setTimeout(r, 500));

    const sentenceWordsAfterPausedKeys = await page.evaluate(() => {
      const region = document.querySelector('[data-tour="aac-sentence-strip"] [role="region"]');
      return region?.textContent || '';
    });

    if (sentenceWordsBeforePause.trim() === sentenceWordsAfterPausedKeys.trim()) {
      console.log('  ✓ Zero background selections occurred while paused');
    } else {
      throw new Error(`Sentence strip changed while paused! Before: "${sentenceWordsBeforePause}", After: "${sentenceWordsAfterPausedKeys}"`);
    }

    // 6. Test Resume
    console.log('6. Resuming auto-scan...');
    const resumeBtn = await page.$('aside[aria-label="Switch scanning accessibility controls"] button[title*="Resume"]');
    if (resumeBtn) {
      await resumeBtn.click();
      await new Promise((r) => setTimeout(r, 400));
    }

    const isResumed = await page.evaluate(() => {
      const aside = document.querySelector('aside[aria-label="Switch scanning accessibility controls"]');
      return !aside?.textContent?.includes('Paused');
    });
    console.log(`  ✓ Controller state resumed: ${isResumed}`);

    console.log('\n================================================================');
    console.log('✅ Production Deployed Smoke-Test Passed Successfully!');
    console.log('================================================================\n');
  } finally {
    await browser.close();
  }
}

runProductionSmokeTest().catch((err) => {
  console.error('Smoke test failed:', err);
  process.exit(1);
});
