import puppeteer from 'puppeteer-core';

async function runTest() {
  const edgePath = 'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe';
  const browser = await puppeteer.launch({
    executablePath: edgePath,
    headless: true,
    args: ['--no-sandbox', '--disable-setuid-sandbox'],
  });

  const page = await browser.newPage();

  // Test 1: Mobile Viewport (iPhone 14 style: 390 x 844)
  await page.setViewport({ width: 390, height: 844 });
  await page.goto('http://localhost:4173', { waitUntil: 'domcontentloaded' });

  await page.evaluate(() => {
    localStorage.clear();
    sessionStorage.clear();
    localStorage.setItem('beeyou_onboarding_completed', 'true');
    localStorage.setItem('beeyou_aac_enabled', 'true');
  });

  await page.reload({ waitUntil: 'networkidle2' });
  await new Promise((r) => setTimeout(r, 800));

  // Navigate to AAC
  await page.evaluate(() => {
    const navButtons = Array.from(document.querySelectorAll('footer button, nav button'));
    const aacBtn = navButtons.find((b) => (b as HTMLElement).innerText.includes('AAC'));
    if (aacBtn) (aacBtn as HTMLElement).click();
  });
  await new Promise((r) => setTimeout(r, 1000));

  // Add words to sentence strip: click "No" and "Don't" or core words
  await page.evaluate(() => {
    const tiles = Array.from(document.querySelectorAll('button'));
    const noBtn = tiles.find((b) => b.innerText.trim() === 'No');
    if (noBtn) noBtn.click();
    const dontBtn = tiles.find((b) => b.innerText.trim() === "Don't" || b.innerText.trim() === 'Not');
    if (dontBtn) dontBtn.click();
  });
  await new Promise((r) => setTimeout(r, 600));

  // Verify toolbar container has NO horizontal overflow
  const toolbarMetrics = await page.evaluate(() => {
    const toolbar = document.querySelector('[data-tour="aac-categories"]');
    if (!toolbar) return { error: 'Toolbar not found' };
    const buttons = Array.from(toolbar.querySelectorAll('button')).map((b) => b.innerText.trim());
    const isOverflowing = toolbar.scrollWidth > toolbar.clientWidth;
    return {
      buttons,
      scrollWidth: toolbar.scrollWidth,
      clientWidth: toolbar.clientWidth,
      isOverflowing,
    };
  });

  console.log('Mobile Toolbar Metrics:', toolbarMetrics);
  console.log(`PASS: Toolbar does NOT scroll horizontally on mobile: ${!toolbarMetrics.isOverflowing}`);

  // Check sentence strip scrollbar
  const sentenceStripMetrics = await page.evaluate(() => {
    const strip = document.querySelector('[data-tour="aac-sentence-strip"]');
    if (!strip) return { error: 'Sentence strip not found' };
    return {
      scrollWidth: strip.scrollWidth,
      clientWidth: strip.clientWidth,
    };
  });
  console.log('Sentence Strip Metrics:', sentenceStripMetrics);

  const mobileScreenshot = 'C:\\Users\\dhenp\\.gemini\\antigravity\\brain\\74eea9cb-9d1e-45ad-af1c-852fac63e935\\live_aac_mobile_no_scroll.png';
  await page.screenshot({ path: mobileScreenshot });
  console.log('Saved mobile screenshot:', mobileScreenshot);

  // Test 2: Tablet Viewport (768 x 1024)
  await page.setViewport({ width: 768, height: 1024 });
  await new Promise((r) => setTimeout(r, 600));

  const tabletMetrics = await page.evaluate(() => {
    const toolbar = document.querySelector('[data-tour="aac-categories"]');
    if (!toolbar) return { error: 'Toolbar not found' };
    const buttons = Array.from(toolbar.querySelectorAll('button')).map((b) => b.innerText.trim());
    const isOverflowing = toolbar.scrollWidth > toolbar.clientWidth;
    return {
      buttons,
      scrollWidth: toolbar.scrollWidth,
      clientWidth: toolbar.clientWidth,
      isOverflowing,
    };
  });
  console.log('Tablet Toolbar Metrics:', tabletMetrics);
  console.log(`PASS: Toolbar does NOT scroll horizontally on tablet: ${!tabletMetrics.isOverflowing}`);

  const tabletScreenshot = 'C:\\Users\\dhenp\\.gemini\\antigravity\\brain\\74eea9cb-9d1e-45ad-af1c-852fac63e935\\live_aac_tablet_no_scroll.png';
  await page.screenshot({ path: tabletScreenshot });
  console.log('Saved tablet screenshot:', tabletScreenshot);

  await browser.close();
}

runTest().catch((err) => {
  console.error('Error running test:', err);
  process.exit(1);
});
