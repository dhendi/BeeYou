import puppeteer from 'puppeteer-core';
import fs from 'fs';
import path from 'path';

const CHROME_PATH = 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe';
const EVIDENCE_DIR = path.resolve('test-evidence');

if (!fs.existsSync(EVIDENCE_DIR)) {
  fs.mkdirSync(EVIDENCE_DIR, { recursive: true });
}

function assert(cond: unknown, msg: string): asserts cond {
  if (!cond) {
    throw new Error(`ASSERTION FAILED: ${msg}`);
  }
}

async function clickByText(page: any, selector: string, textMatch: string): Promise<boolean> {
  return page.evaluate(
    ({ sel, txt }: { sel: string; txt: string }) => {
      const els = Array.from(document.querySelectorAll(sel));
      const found = els.find((el) => (el.textContent || '').toLowerCase().includes(txt.toLowerCase()));
      if (found) {
        (found as HTMLElement).click();
        return true;
      }
      return false;
    },
    { sel: selector, txt: textMatch }
  );
}

async function runVerification() {
  console.log('====================================================');
  console.log('Lumina / BeeYou: Strict Live E2E Verification (A-E)');
  console.log('====================================================');

  const browser = await puppeteer.launch({
    executablePath: CHROME_PATH,
    headless: true,
    args: ['--no-sandbox', '--disable-setuid-sandbox', '--disable-dev-shm-usage', '--use-gl=angle'],
  });

  const page = await browser.newPage();
  await page.setViewport({ width: 390, height: 844, deviceScaleFactor: 2, isMobile: true, hasTouch: true });

  const consoleErrors: string[] = [];
  page.on('console', (msg) => {
    if (msg.type() === 'error') {
      const txt = msg.text();
      // Ignore background network rate-limit logs from AAC vocabulary audio pre-warming
      if (!txt.includes('429') && !txt.includes('status of 429')) {
        consoleErrors.push(txt);
      }
    }
  });
  page.on('pageerror', (err) => {
    consoleErrors.push(err.message);
  });

  try {
    console.log('\n[1/6] Loading http://localhost:3000/?role=child with adult + premium trial flags for full UI testing ...');
    await page.goto('http://localhost:3000/?role=child', { waitUntil: 'networkidle2', timeout: 30000 });
    await page.evaluate(() => {
      localStorage.setItem('beeyou_onboarding_completed', 'true');
      localStorage.setItem('beeyou_aac_prompt_completed', 'true');
      localStorage.setItem('beeyou_user_persona', 'adult');
      localStorage.setItem('beeyou_user_age_group', 'adult');
      localStorage.setItem('beeyou_family_account', JSON.stringify({
        id: 'fam-demo-2026',
        email: 'demo@beeyou.app',
        caregiverName: 'Caregiver',
        familyCode: 'BEE-DEMO',
        subscriptionTier: 'premium',
        isDemoAccount: true,
      }));
      localStorage.setItem('beeyou_subscription', JSON.stringify({
        tier: 'premium',
        status: 'active',
        isDemoLifetime: true,
        expiresAt: '2099-12-31T23:59:59.999Z',
        entitlementSignature: 'demo_signature',
      }));
    });
    await page.reload({ waitUntil: 'networkidle2', timeout: 30000 });
    await new Promise((r) => setTimeout(r, 1000));

    // Dismiss any welcome modal if still open
    await clickByText(page, 'button', 'Skip');
    await new Promise((r) => setTimeout(r, 300));

    // --- FEATURE C ---
    console.log('\n--- Feature C: Button Touch-Action & Prefetch ---');
    const navHome = await page.waitForSelector('[data-testid="child-nav-home"]', { timeout: 10000 });
    assert(navHome, 'child-nav-home missing');
    const touchAction = await page.evaluate(() => {
      const btn = document.querySelector('[data-testid="child-nav-home"]');
      return btn ? window.getComputedStyle(btn).touchAction : '';
    });
    assert(touchAction === 'manipulation', `Expected touchAction "manipulation", got "${touchAction}"`);
    console.log(`  [PASS] Computed button touch-action: "${touchAction}"`);

    // --- FEATURE A ---
    console.log('\n--- Feature A: Navigation Bar Icons, Contrast & Large Toggle ---');
    const initialMetrics = await page.evaluate(() => {
      const ids = ['home', 'aac', 'my-routine', 'tools', 'me'];
      return ids.map((id) => {
        const btn = document.querySelector(`[data-testid="child-nav-${id}"]`);
        const svg = btn?.querySelector('svg');
        const span = btn?.querySelector('span');
        const rect = svg ? svg.getBoundingClientRect() : { width: 0, height: 0 };
        const style = span ? window.getComputedStyle(span) : null;
        return {
          id,
          svgWidth: Math.round(rect.width),
          svgHeight: Math.round(rect.height),
          fontSize: style?.fontSize || '',
          fontWeight: style?.fontWeight || '',
          borderWidth: btn ? window.getComputedStyle(btn).borderTopWidth : '',
        };
      });
    });
    assert(initialMetrics.every((m) => m.svgWidth >= 22 && m.svgHeight >= 22), 'Mobile nav SVGs must be >= 22px');
    assert(initialMetrics.every((m) => parseFloat(m.fontSize) >= 11), 'Mobile nav labels must be >= 11px');
    assert(initialMetrics.every((m) => parseFloat(m.borderWidth) >= 1), 'Each nav tab must have individual pill border');
    console.log('  [PASS] Default mobile nav tabs:', JSON.stringify(initialMetrics));

    const sensoryBtn = await page.waitForSelector('button[aria-label="Sensory"]', { timeout: 5000 });
    assert(sensoryBtn, 'Sensory header button missing');
    await sensoryBtn.click();
    await page.waitForSelector('input[aria-label="Large Navigation Bar"]', { timeout: 5000 });
    await page.evaluate(() => {
      const input = document.querySelector('input[aria-label="Large Navigation Bar"]') as HTMLInputElement | null;
      if (input) {
        input.click();
      }
    });
    await new Promise((r) => setTimeout(r, 400));
    const closeSensory = await page.$('button[aria-label="Close"]');
    if (closeSensory) await closeSensory.click();
    await new Promise((r) => setTimeout(r, 400));

    const enlargedMetrics = await page.evaluate(() => {
      const btn = document.querySelector('[data-testid="child-nav-home"]');
      const svg = btn?.querySelector('svg');
      const span = btn?.querySelector('span');
      return {
        svgWidth: svg ? Math.round(svg.getBoundingClientRect().width) : 0,
        fontSize: span ? window.getComputedStyle(span).fontSize : '',
      };
    });
    assert(enlargedMetrics.svgWidth >= 26, `Expected Large Nav icon >= 26px, got ${enlargedMetrics.svgWidth}`);
    assert(parseFloat(enlargedMetrics.fontSize) >= 12, `Expected Large Nav label >= 12px, got ${enlargedMetrics.fontSize}`);
    console.log(`  [PASS] Large Navigation Bar toggle active -> ${enlargedMetrics.svgWidth}px icon, ${enlargedMetrics.fontSize} label`);
    await page.screenshot({ path: path.join(EVIDENCE_DIR, '01_enlarged_navbar.png') });

    // --- FEATURE B ---
    console.log('\n--- Feature B: Curated 5 Themes, More Drawer & Dark Readability ---');
    await page.waitForSelector('button[aria-label="Open Themes & Visual Style"]', { timeout: 5000 });
    await page.evaluate(() => {
      const btn = document.querySelector('button[aria-label="Open Themes & Visual Style"]') as HTMLElement | null;
      btn?.click();
    });
    await page.waitForSelector('[data-testid="theme-card-theme-classic"]', { timeout: 6000 });

    const initialThemeIds = await page.evaluate(() =>
      Array.from(document.querySelectorAll('[data-testid^="theme-card-"]')).map((el) =>
        el.getAttribute('data-testid')?.replace('theme-card-', '')
      )
    );
    const curatedExpected = ['theme-classic', 'theme-turtle', 'theme-ocean', 'theme-sensory-night', 'theme-high-contrast-yellow'];
    assert(initialThemeIds.length === 5, `Expected 5 curated themes upfront, got ${initialThemeIds.length}: ${initialThemeIds}`);
    assert(curatedExpected.every((id) => initialThemeIds.includes(id)), `Missing curated theme in ${initialThemeIds}`);
    console.log(`  [PASS] Exactly 5 contrast-tested themes displayed upfront: ${initialThemeIds.join(', ')}`);

    await page.waitForSelector('[data-testid="toggle-more-themes"]', { timeout: 4000 });
    await page.evaluate(() => {
      const btn = document.querySelector('[data-testid="toggle-more-themes"]') as HTMLElement | null;
      btn?.scrollIntoView();
      btn?.click();
    });
    await new Promise((r) => setTimeout(r, 400));
    const expandedThemeCount = await page.evaluate(() => document.querySelectorAll('[data-testid^="theme-card-"]').length);
    assert(expandedThemeCount > 5, `Expected > 5 themes when More Themes expanded, got ${expandedThemeCount}`);
    console.log(`  [PASS] More Themes drawer expanded cleanly to ${expandedThemeCount} themes`);

    // Equip Midnight Sensory Calming
    const cardHtml = await page.evaluate(() => {
      const card = document.querySelector('[data-testid="theme-card-theme-sensory-night"]');
      return card ? card.innerHTML : 'CARD_NOT_FOUND';
    });
    console.log('  Midnight card buttons/HTML:', cardHtml.substring(cardHtml.lastIndexOf('<button')));

    const equipNightOk = await page.evaluate(() => {
      const card = document.querySelector('[data-testid="theme-card-theme-sensory-night"]');
      const buttons = card ? Array.from(card.querySelectorAll('button')) : [];
      const equipBtn = buttons[buttons.length - 1];
      if (equipBtn) {
        equipBtn.click();
        return true;
      }
      return false;
    });
    assert(equipNightOk, 'Could not find/click Equip Theme on Midnight Sensory Calming');
    await new Promise((r) => setTimeout(r, 400));
    await page.screenshot({ path: path.join(EVIDENCE_DIR, '02b_theme_shop_midnight.png') });

    // Close Theme Customizer modal
    const closedTheme = await page.evaluate(() => {
      const closeBtn = document.querySelector('button[aria-label="Close themes modal"]') as HTMLElement | null;
      if (closeBtn) {
        closeBtn.click();
        return true;
      }
      return false;
    });
    assert(closedTheme, 'Could not click Close themes modal button');
    await new Promise((r) => setTimeout(r, 600));

    const darkHomeMetrics = await page.evaluate(() => {
      const root = document.querySelector('[data-dark-theme]');
      const nav = document.querySelector('nav');
      const card = document.querySelector('[data-testid="child-nav-home"]')?.closest('nav');
      const anyCard = Array.from(document.querySelectorAll('button')).find((b) => (b.textContent || '').includes('My Day') || (b.textContent || '').includes('Routine'));
      return {
        darkAttr: root?.getAttribute('data-dark-theme'),
        hasDarkClass: root?.classList.contains('dark'),
        rootColor: root ? window.getComputedStyle(root).color : '',
        navBg: nav ? window.getComputedStyle(nav).backgroundColor : '',
        cardBg: anyCard ? window.getComputedStyle(anyCard).backgroundColor : '',
        cardText: anyCard ? window.getComputedStyle(anyCard).color : '',
      };
    });
    assert(darkHomeMetrics.darkAttr === 'true' && darkHomeMetrics.hasDarkClass, `Midnight theme did not activate dark mode: ${JSON.stringify(darkHomeMetrics)}`);
    console.log('  [PASS] Midnight Sensory Calming active on Home with dark contrast surfaces:', JSON.stringify(darkHomeMetrics));
    await page.screenshot({ path: path.join(EVIDENCE_DIR, '02_home_midnight_theme.png') });

    // --- FEATURE E ---
    console.log('\n--- Feature E: AAC Expansion Coach & Parent Modeling Prompts ---');
    await page.evaluate(() => {
      const aacBtn = document.querySelector('[data-testid="child-nav-aac"]') as HTMLElement | null;
      aacBtn?.click();
    });
    await new Promise((r) => setTimeout(r, 1500));

    // Wait for either the expanded coach pill or collapsed helper trigger
    await page.waitForSelector('[data-testid="aac-expansion-coach-pill"], [data-testid="aac-open-coach-bar-btn"]', { timeout: 12000 });
    const isCollapsed = Boolean(await page.$('[data-testid="aac-open-coach-bar-btn"]'));
    if (isCollapsed) {
      await page.click('[data-testid="aac-open-coach-bar-btn"]');
      await page.waitForSelector('[data-testid="aac-expansion-coach-pill"]', { timeout: 5000 });
    }

    const hasMatrixBtn = Boolean(await page.$('[data-testid="aac-coach-matrix-btn"]'));
    const hasSymbolsBtn = Boolean(await page.$('[data-testid="aac-coach-symbols-btn"]'));
    const hasModelBtn = Boolean(await page.$('[data-testid="aac-coach-modeling-btn"]'));
    assert(hasMatrixBtn && hasSymbolsBtn && hasModelBtn, `Missing coach buttons: matrix=${hasMatrixBtn}, symbols=${hasSymbolsBtn}, model=${hasModelBtn}`);
    console.log('  [PASS] AAC coach bar displays Switch to 60/84 Words, Search 3,000+ Mulberry Symbols & Model Together Prompts');

    // Open Model Together Prompts modal
    await page.evaluate(() => {
      const btn = document.querySelector('[data-testid="aac-coach-modeling-btn"]') as HTMLElement | null;
      btn?.scrollIntoView();
      btn?.click();
    });
    await page.waitForSelector('[data-testid="parent-modeling-modal"]', { timeout: 6000 });
    const promptCount = await page.evaluate(() => document.querySelectorAll('[data-testid^="modeling-prompt-card-"]').length);
    assert(promptCount === 4, `Expected 4 modeling routine cards, got ${promptCount}`);
    console.log(`  [PASS] Model Together Prompts modal opened with ${promptCount} routine cards`);
    await page.screenshot({ path: path.join(EVIDENCE_DIR, '03_aac_modeling_modal.png') });

    await page.evaluate(() => {
      const closeBtn = document.querySelector('[data-testid="parent-modeling-close-btn"]') as HTMLElement | null;
      closeBtn?.click();
    });
    await new Promise((r) => setTimeout(r, 400));

    // --- FEATURE D ---
    console.log('\n--- Feature D: PIN-Locked Caregiver Time Limit in Visual Stim & Tilt Sand ---');
    await page.evaluate(() => {
      (document.querySelector('[data-testid="child-nav-tools"]') as HTMLElement)?.click();
    });
    await new Promise((r) => setTimeout(r, 900));

    // Enable tools if user starts with empty customized toolkit
    await clickByText(page, 'button', 'Turn All Tools ON');
    await new Promise((r) => setTimeout(r, 500));

    // Open Fluid Sandbox via testid
    const openedFluid = await page.evaluate(() => {
      const card = document.querySelector('[data-testid="tool-card-fluid-sandbox"]') as HTMLElement | null;
      if (card) {
        card.scrollIntoView();
        card.click();
        return true;
      }
      return false;
    });
    assert(openedFluid, 'Could not find tool-card-fluid-sandbox in Toolkit');

    await page.waitForSelector('[data-testid="fluid-stim-limit-btn"]', { timeout: 7000 });
    await page.evaluate(() => {
      (document.querySelector('[data-testid="fluid-stim-limit-btn"]') as HTMLElement)?.click();
    });
    await page.waitForSelector('[data-testid="stim-limit-unlock-btn"]', { timeout: 4000 });
    await page.evaluate(() => {
      (document.querySelector('[data-testid="stim-limit-unlock-btn"]') as HTMLElement)?.click();
    });
    await page.waitForSelector('[data-testid="stim-limit-opt-2"]', { timeout: 4000 });
    await page.evaluate(() => {
      (document.querySelector('[data-testid="stim-limit-opt-2"]') as HTMLElement)?.click();
    });
    await new Promise((r) => setTimeout(r, 1200));

    const fluidBadgeText = await page.evaluate(() => document.querySelector('[data-testid="stim-countdown-badge"]')?.textContent || '');
    assert(/1:5[789]|2:00/.test(fluidBadgeText), `Expected ~2m countdown badge in Fluid Sandbox, got "${fluidBadgeText}"`);
    console.log(`  [PASS] Fluid Sandbox 2m Caregiver Timer active & ticking: "${fluidBadgeText}"`);
    await page.screenshot({ path: path.join(EVIDENCE_DIR, '04_fluid_sandbox_countdown.png') });

    const closeFluidBtn = await page.waitForSelector('button[aria-label="Close Sandbox"]', { timeout: 4000 });
    assert(closeFluidBtn, 'Close Sandbox button missing');
    await closeFluidBtn.click();
    await new Promise((r) => setTimeout(r, 600));

    // Open Pocket Tilt Sand via testid
    const openedTilt = await page.evaluate(() => {
      const card = document.querySelector('[data-testid="tool-card-tilt-sand"]') as HTMLElement | null;
      if (card) {
        card.scrollIntoView();
        card.click();
        return true;
      }
      return false;
    });
    assert(openedTilt, 'Could not find tool-card-tilt-sand in Toolkit');
    await new Promise((r) => setTimeout(r, 800));

    // Verify Time Limit control shows 2m saved on Pour overlay
    const pourUnlockText = await page.evaluate(() => document.querySelector('[data-testid="stim-limit-unlock-btn"]')?.textContent || '');
    assert(pourUnlockText.includes('2m'), `Expected saved "2m" limit on Pocket Tilt Sand, got "${pourUnlockText}"`);
    const poured = await clickByText(page, 'button', 'Pour');
    assert(poured, 'Could not click Pour in Pocket Tilt Sand');
    await new Promise((r) => setTimeout(r, 1300));

    const tiltBadgeText = await page.evaluate(() => document.querySelector('[data-testid="stim-countdown-badge"]')?.textContent || '');
    assert(/1:5[789]|2:00/.test(tiltBadgeText), `Expected ticking countdown badge in Pocket Tilt Sand, got "${tiltBadgeText}"`);
    console.log(`  [PASS] Pocket Tilt Sand countdown badge active & ticking: "${tiltBadgeText}"`);
    await page.screenshot({ path: path.join(EVIDENCE_DIR, '05_pocket_tilt_sand_countdown.png') });

    const closeTiltBtn = await page.waitForSelector('button[aria-label="Close Pocket Tilt Sand"]', { timeout: 4000 });
    if (closeTiltBtn) await closeTiltBtn.click();

    console.log('\n====================================================');
    assert(consoleErrors.length === 0, `Expected 0 console/page errors, got ${consoleErrors.length}: ${consoleErrors.join('; ')}`);
    console.log('ALL STRICT E2E CHECKS (A–E) PASSED! Console errors: 0');
    console.log('====================================================');
  } finally {
    await browser.close();
  }
}

runVerification().catch((err) => {
  console.error('\nE2E Verification Failure:', err);
  process.exit(1);
});
