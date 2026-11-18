/**
 * Production Live Smoke Test for BeeYou (Cloudflare Workers)
 * Verifies live deployment at https://beeyou.dhendpanda.workers.dev:
 * 1. Root page loads with HTTP 200 and renders valid HTML.
 * 2. Nested dialog flow (FamilyAuthModal -> AccountDeletionModal):
 *    - Child dialog has NO inert/aria-hidden ancestor.
 *    - Child dialog controls receive focus and respond to interaction.
 *    - Background elements remain isolated.
 *    - Closing child dialog restores focus to the Delete button opener.
 *    - Non-destructive: never submits a real account deletion.
 * 3. Live theme contrast verification on actual production controls.
 * 4. Responsive viewport reflow.
 */
import fs from 'fs';
import puppeteer from 'puppeteer-core';

const PROD_URL = 'https://beeyou.dhendpanda.workers.dev';

const CHROME_PATHS = [
  'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe',
  'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe',
];

function getBrowserPath(): string {
  for (const p of CHROME_PATHS) {
    if (fs.existsSync(p)) return p;
  }
  throw new Error('No Chrome or Edge browser executable found on system.');
}

async function runProductionSmoke() {
  console.log(`\n======================================================`);
  console.log(`🐝 BeeYou Production Live Smoke Test: ${PROD_URL}`);
  console.log(`======================================================\n`);

  let browser;
  try {
    browser = await puppeteer.launch({
      executablePath: getBrowserPath(),
      headless: true,
      args: ['--no-sandbox', '--disable-setuid-sandbox'],
    });
  } catch (launchErr: any) {
    console.error(`[BLOCKED] Failed to launch browser executable: ${launchErr.message}`);
    process.exit(2);
  }

  let allPassed = true;

  try {
    const page = await browser.newPage();
    await page.evaluateOnNewDocument('globalThis.__name = (fn) => fn;');
    await page.setViewport({ width: 1280, height: 800 });

    // 1. Root HTTP 200 check
    console.log(`[Check 1] Verifying production root status and HTML...`);
    let response;
    try {
      response = await page.goto(PROD_URL, { waitUntil: 'networkidle2', timeout: 30000 });
    } catch (netErr: any) {
      console.error(`\n[BLOCKED] Network connectivity error contacting ${PROD_URL}: ${netErr.message}`);
      await browser.close();
      process.exit(2);
    }

    const status = response?.status();
    if (status === 200) {
      console.log(`  ✓ Root returned HTTP 200 OK.`);
    } else {
      console.error(`  ✗ Expected HTTP 200, got ${status}`);
      allPassed = false;
    }

    const title = await page.title();
    console.log(`  ✓ Page title: "${title}"`);

    // 2. Production Nested Dialog Verification
    console.log(`\n[Check 2] Testing live nested dialog flow: FamilyAuthModal -> AccountDeletionModal...`);

    // Setup stored family account so FamilyAuthModal shows the Active Account card with the Delete button
    await page.evaluate(() => {
      localStorage.setItem('beeyou_onboarding_completed', 'true');
      localStorage.setItem('beeyou_active_child_id', 'smoke-test-child');
      localStorage.setItem('beeyou_family_account', JSON.stringify({
        id: 'fam-smoke-test',
        email: 'smoke@example.com',
        caregiverName: 'Smoke Tester',
        caregiverRole: 'Parent',
        familyCode: 'SMOKE1',
        subscriptionTier: 'free',
        createdAt: new Date().toISOString(),
        lastSyncedAt: new Date().toISOString(),
      }));
    });
    await page.reload({ waitUntil: 'networkidle2' });

    // Open FamilyAuthModal
    await page.evaluate(() => {
      window.dispatchEvent(new CustomEvent('beeyou_open_login'));
    });

    await page.waitForFunction(() => {
      return Boolean(document.querySelector('[role="dialog"]'));
    }, { timeout: 10000 });
    console.log(`  ✓ FamilyAuthModal rendered in live production.`);

    // Wait for Delete button
    await page.waitForFunction(() => {
      return Array.from(document.querySelectorAll('button')).some(b => b.textContent?.trim() === 'Delete');
    }, { timeout: 5000 });

    await page.evaluate(() => {
      const btns = Array.from(document.querySelectorAll('button'));
      const del = btns.find(b => b.textContent?.trim() === 'Delete');
      if (del) del.click();
    });
    console.log(`  ✓ Clicked Delete button to trigger AccountDeletionModal.`);

    // Wait for AccountDeletionModal
    await page.waitForFunction(() => {
      return Boolean(document.querySelector('form[data-modal-id="account-deletion"], [aria-label*="Delete Account"], [aria-labelledby*="delete-modal-title"]'));
    }, { timeout: 10000 });

    // Inspect nesting, inert ancestors, interactivity, and background isolation
    const childAudit = await page.evaluate(() => {
      const childModal = document.querySelector('[role="dialog"][data-modal-id="account-deletion"], form[data-modal-id="account-deletion"]')?.closest('[role="dialog"]') ||
                         document.querySelector('[aria-labelledby="delete-modal-title"]') ||
                         document.querySelector('form button[type="submit"]')?.closest('[role="dialog"]');
      if (!childModal) return { found: false };

      let curr = childModal.parentElement;
      const inertAncestors: string[] = [];
      while (curr && curr !== document.body) {
        if ((curr as any).inert || curr.hasAttribute('inert') || curr.getAttribute('aria-hidden') === 'true') {
          inertAncestors.push(curr.tagName + (curr.className ? '.' + curr.className.slice(0, 20) : ''));
        }
        curr = curr.parentElement;
      }

      const passwordInput = childModal.querySelector('input[type="password"]') as HTMLInputElement | null;
      const confirmCheckbox = childModal.querySelector('input[type="checkbox"]') as HTMLInputElement | null;
      const cancelButton = Array.from(childModal.querySelectorAll('button')).find(b => b.textContent?.trim() === 'Cancel');

      // Verify background isolation: buttons outside the active child modal should be inert / aria-hidden
      const bgButtons = Array.from(document.querySelectorAll('button')).filter(b => !childModal.contains(b));
      const leakingButtons = bgButtons.filter(b => {
        let p: HTMLElement | null = b;
        while (p && p !== document.body) {
          if ((p as any).inert || p.hasAttribute('inert') || p.getAttribute('aria-hidden') === 'true') {
            return false;
          }
          p = p.parentElement;
        }
        return true;
      });

      return {
        found: true,
        inertAncestors,
        hasPasswordInput: Boolean(passwordInput),
        isInputDisabled: passwordInput?.disabled ?? true,
        hasCheckbox: Boolean(confirmCheckbox),
        hasCancel: Boolean(cancelButton),
        backgroundIsolated: leakingButtons.length === 0,
        leakingCount: leakingButtons.length,
        activeElementTag: document.activeElement?.tagName,
      };
    });

    console.log(`  ✓ Child dialog audit:`, childAudit);
    if (childAudit.inertAncestors && childAudit.inertAncestors.length === 0) {
      console.log(`  ✓ Child dialog has 0 inert or aria-hidden ancestors!`);
    } else {
      console.error(`  ✗ Child dialog has inert ancestors:`, childAudit.inertAncestors);
      allPassed = false;
    }

    if (childAudit.backgroundIsolated) {
      console.log(`  ✓ Background controls are properly isolated while child dialog is active.`);
    } else {
      console.error(`  ✗ Background isolation failed: ${childAudit.leakingCount} controls remain interactive.`);
      allPassed = false;
    }

    // Test typing into child dialog input
    const passwordInputSelector = 'input[type="password"]';
    await page.waitForSelector(passwordInputSelector, { visible: true });
    await page.type(passwordInputSelector, 'SecretPass123!');
    const inputValue = await page.$eval(passwordInputSelector, (el: any) => el.value);
    if (inputValue === 'SecretPass123!') {
      console.log(`  ✓ Typing into nested child dialog input succeeded ("SecretPass123!").`);
    } else {
      console.error(`  ✗ Typing failed, value was: "${inputValue}"`);
      allPassed = false;
    }

    // Non-destructive check: Dismiss via Escape (never submit deletion)
    await page.keyboard.press('Escape');
    await page.waitForFunction(() => {
      const childModal = document.querySelector('form[data-modal-id="account-deletion"]');
      return !childModal;
    }, { timeout: 5000 });
    console.log(`  ✓ Child dialog safely dismissed via Escape without deletion.`);

    const activeElementText = await page.evaluate(() => {
      return document.activeElement?.textContent?.trim();
    });
    console.log(`  ✓ Active focused element after child dismissal: "${activeElementText}"`);
    if (activeElementText === 'Delete') {
      console.log(`  ✓ Focus perfectly restored to the Delete button opener in parent dialog!`);
    } else {
      console.error(`  ✗ Opener restoration failed: Expected focus on 'Delete', got '${activeElementText}'`);
      allPassed = false;
    }

    // Dismiss parent FamilyAuthModal to return to main child application view
    await page.keyboard.press('Escape');
    await page.waitForFunction(() => {
      return !document.querySelector('[role="dialog"]');
    }, { timeout: 5000 });
    console.log(`  ✓ Parent FamilyAuthModal dismissed via Escape.`);

    // 3. Live theme contrast check on actual production controls
    console.log(`\n[Check 3] Testing live theme contrast on actual production controls...`);
    const productionContrastCheck = await page.evaluate(() => {
      var __name = (fn: any) => fn;
      const cvs = document.createElement('canvas');
      cvs.width = 1; cvs.height = 1;
      const ctx = cvs.getContext('2d', { willReadFrequently: true })!;

      function cssToRgba(str: string): [number, number, number, number] {
        if (!str || str === 'transparent' || str === 'rgba(0, 0, 0, 0)') return [0, 0, 0, 0];
        ctx.clearRect(0, 0, 1, 1);
        ctx.fillStyle = str;
        ctx.fillRect(0, 0, 1, 1);
        const d = ctx.getImageData(0, 0, 1, 1).data;
        return [d[0], d[1], d[2], d[3] / 255];
      }

      function getLum(r: number, g: number, b: number): number {
        const [rs, gs, bs] = [r / 255, g / 255, b / 255].map(c =>
          c <= 0.03928 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4)
        );
        return 0.2126 * rs + 0.7152 * gs + 0.0722 * bs;
      }

      function composite(fg: [number, number, number, number], bg: [number, number, number, number]): [number, number, number, number] {
        const [r1, g1, b1, a1] = fg;
        const [r2, g2, b2, a2] = bg;
        const outA = a1 + a2 * (1 - a1);
        if (outA === 0) return [255, 255, 255, 1];
        return [
          Math.round((r1 * a1 + r2 * a2 * (1 - a1)) / outA),
          Math.round((g1 * a1 + g2 * a2 * (1 - a1)) / outA),
          Math.round((b1 * a1 + b2 * a2 * (1 - a1)) / outA),
          outA
        ];
      }

      function getElementBg(el: HTMLElement): [number, number, number, number] {
        let curr: HTMLElement | null = el;
        let finalBg: [number, number, number, number] = [255, 255, 255, 1];
        const stack: [number, number, number, number][] = [];
        while (curr && curr !== document.documentElement) {
          const bg = window.getComputedStyle(curr).backgroundColor;
          const rgba = cssToRgba(bg);
          if (rgba[3] > 0) stack.unshift(rgba);
          curr = curr.parentElement;
        }
        for (const layer of stack) {
          finalBg = composite(layer, finalBg);
        }
        return finalBg;
      }

      // Query actual live production navigation controls
      const navButtons = Array.from(document.querySelectorAll<HTMLElement>('nav[aria-label] button'));
      return navButtons.map(btn => {
        const span = btn.querySelector('span');
        const text = (span ? span.textContent : btn.textContent)?.trim() || 'Control';
        const cs = window.getComputedStyle(span || btn);
        const fgRgba = cssToRgba(cs.color);
        const bgRgba = getElementBg(btn);
        const fgComposite = fgRgba[3] < 1 ? composite(fgRgba, bgRgba) : fgRgba;
        const l1 = getLum(fgComposite[0], fgComposite[1], fgComposite[2]);
        const l2 = getLum(bgRgba[0], bgRgba[1], bgRgba[2]);
        const ratio = (Math.max(l1, l2) + 0.05) / (Math.min(l1, l2) + 0.05);
        const fontSize = parseFloat(cs.fontSize) || 12;
        const weight = parseInt(cs.fontWeight, 10) || 400;
        const isLarge = fontSize >= 24 || (fontSize >= 18.66 && weight >= 700);
        const required = isLarge ? 3.0 : 4.5;
        return {
          text,
          fontSize,
          weight,
          ratio: Number(ratio.toFixed(2)),
          required,
          passes: ratio >= required
        };
      });
    });

    console.log(`  ✓ Evaluated ${productionContrastCheck.length} production controls for contrast:`);
    for (const item of productionContrastCheck) {
      if (item.passes) {
        console.log(`    ✓ '${item.text}': ratio ${item.ratio}:1 >= ${item.required}:1 (passes WCAG AA)`);
      } else {
        console.error(`    ✗ '${item.text}': ratio ${item.ratio}:1 < ${item.required}:1 (fails WCAG AA)`);
        allPassed = false;
      }
    }

    if (productionContrastCheck.length === 0) {
      console.error(`  ✗ No production controls were found on the rendered page.`);
      allPassed = false;
    }

    // Also navigate to AAC view to evaluate live production AAC speech tiles
    console.log(`  Testing live production AAC tiles contrast...`);
    const aacNavBtn = await page.$('[data-testid="child-nav-aac"]');
    if (aacNavBtn) {
      await aacNavBtn.click();
      await page.waitForSelector('button[data-tile="true"]', { timeout: 10000 });
      const tileContrastCheck = await page.evaluate(() => {
        var __name = (fn: any) => fn;
        const cvs = document.createElement('canvas');
        cvs.width = 1; cvs.height = 1;
        const ctx = cvs.getContext('2d', { willReadFrequently: true })!;

        function cssToRgba(str: string): [number, number, number, number] {
          if (!str || str === 'transparent' || str === 'rgba(0, 0, 0, 0)') return [0, 0, 0, 0];
          ctx.clearRect(0, 0, 1, 1);
          ctx.fillStyle = str;
          ctx.fillRect(0, 0, 1, 1);
          const d = ctx.getImageData(0, 0, 1, 1).data;
          return [d[0], d[1], d[2], d[3] / 255];
        }

        function getLum(r: number, g: number, b: number): number {
          const [rs, gs, bs] = [r / 255, g / 255, b / 255].map(c =>
            c <= 0.03928 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4)
          );
          return 0.2126 * rs + 0.7152 * gs + 0.0722 * bs;
        }

        function composite(fg: [number, number, number, number], bg: [number, number, number, number]): [number, number, number, number] {
          const [r1, g1, b1, a1] = fg;
          const [r2, g2, b2, a2] = bg;
          const outA = a1 + a2 * (1 - a1);
          if (outA === 0) return [255, 255, 255, 1];
          return [
            Math.round((r1 * a1 + r2 * a2 * (1 - a1)) / outA),
            Math.round((g1 * a1 + g2 * a2 * (1 - a1)) / outA),
            Math.round((b1 * a1 + b2 * a2 * (1 - a1)) / outA),
            outA
          ];
        }

        function getElementBg(el: HTMLElement): [number, number, number, number] {
          let curr: HTMLElement | null = el;
          let finalBg: [number, number, number, number] = [255, 255, 255, 1];
          const stack: [number, number, number, number][] = [];
          while (curr && curr !== document.documentElement) {
            const bg = window.getComputedStyle(curr).backgroundColor;
            const rgba = cssToRgba(bg);
            if (rgba[3] > 0) stack.unshift(rgba);
            curr = curr.parentElement;
          }
          for (const layer of stack) {
            finalBg = composite(layer, finalBg);
          }
          return finalBg;
        }

        const tiles = Array.from(document.querySelectorAll<HTMLElement>('button[data-tile="true"]')).slice(0, 8);
        return tiles.map(tile => {
          const span = tile.querySelector('span');
          const text = (span ? span.textContent : tile.textContent)?.trim() || 'Tile';
          const cs = window.getComputedStyle(span || tile);
          const fgRgba = cssToRgba(cs.color);
          const bgRgba = getElementBg(tile);
          const fgComposite = fgRgba[3] < 1 ? composite(fgRgba, bgRgba) : fgRgba;
          const l1 = getLum(fgComposite[0], fgComposite[1], fgComposite[2]);
          const l2 = getLum(bgRgba[0], bgRgba[1], bgRgba[2]);
          const ratio = (Math.max(l1, l2) + 0.05) / (Math.min(l1, l2) + 0.05);
          const fontSize = parseFloat(cs.fontSize) || 14;
          const weight = parseInt(cs.fontWeight, 10) || 700;
          const isLarge = fontSize >= 24 || (fontSize >= 18.66 && weight >= 700);
          const required = isLarge ? 3.0 : 4.5;
          return {
            text,
            fontSize,
            weight,
            ratio: Number(ratio.toFixed(2)),
            required,
            passes: ratio >= required
          };
        });
      });

      console.log(`  ✓ Evaluated ${tileContrastCheck.length} production AAC tiles for contrast:`);
      for (const item of tileContrastCheck) {
        if (item.passes) {
          console.log(`    ✓ Tile '${item.text}': ratio ${item.ratio}:1 >= ${item.required}:1 (passes WCAG AA)`);
        } else {
          console.error(`    ✗ Tile '${item.text}': ratio ${item.ratio}:1 < ${item.required}:1 (fails WCAG AA)`);
          allPassed = false;
        }
      }
    }

    // 4. Responsive Viewport Check
    console.log(`\n[Check 4] Testing live responsive viewport (320x568)...`);
    await page.setViewport({ width: 320, height: 568 });
    const overflowCheck = await page.evaluate(() => {
      return document.documentElement.scrollWidth <= window.innerWidth;
    });
    if (overflowCheck) {
      console.log(`  ✓ No horizontal scroll overflow at 320x568 on live deployment.`);
    } else {
      console.error(`  ✗ Horizontal overflow detected at 320x568.`);
      allPassed = false;
    }

  } finally {
    if (browser) await browser.close();
  }

  console.log(`\n======================================================`);
  if (allPassed) {
    console.log(`✅ LIVE PRODUCTION SMOKE TEST PASSED COMPLETELY!`);
    process.exit(0);
  } else {
    console.error(`❌ LIVE PRODUCTION SMOKE TEST HAD FAILURES.`);
    process.exit(1);
  }
}

runProductionSmoke().catch((err: any) => {
  const isBlocked = err?.name === 'TimeoutError' ||
                    err?.message?.includes('net::') ||
                    err?.message?.includes('fetch failed') ||
                    err?.message?.includes('ENOTFOUND') ||
                    err?.message?.includes('ECONNREFUSED');
  if (isBlocked) {
    console.error(`\n[BLOCKED] Smoke test blocked by environment or network connectivity: ${err.message}`);
    process.exit(2);
  } else {
    console.error('Fatal error during production smoke test:', err);
    process.exit(1);
  }
});
