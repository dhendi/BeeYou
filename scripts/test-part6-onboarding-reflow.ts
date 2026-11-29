/**
 * BeeYou Part 6 Verification Suite: Onboarding Reflow & Action Accessibility
 * 
 * Verifies that all onboarding steps reflow and scroll properly across screen sizes and text sizes:
 * Viewport matrix: 320x568, 568x320, 360x780, 780x360, 768x1024, 1024x768.
 * Text size matrix: 100% (standard), 150% (configured large), 200% (WCAG zoom).
 * Steps: Guest Steps 1, 2 and Authenticated Profile Setup Steps 1, 2.
 * 
 * Asserts:
 * - Zero horizontal overflow (scrollWidth <= clientWidth)
 * - Controls stay within horizontal viewport
 * - Controls reachable via scrolling and keyboard focus
 * - Hit-testing via document.elementFromPoint
 * - No clipping by overflow-hidden ancestors
 * - Touch targets >= 44px
 * - Specific reproduced defects: Step 2 "Complete Setup & Open App" stays reachable and within horizontal viewport at 320px @ 200%.
 */

import http from 'http';
import fs from 'fs';
import path from 'path';
import puppeteer, { Browser, Page } from 'puppeteer-core';

const CHROME_PATHS = [
  'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe',
  'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe'
];

function getBrowserPath(): string {
  for (const p of CHROME_PATHS) {
    if (fs.existsSync(p)) return p;
  }
  throw new Error('No Chrome or Edge browser executable found on system.');
}

const MIME_TYPES: Record<string, string> = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.svg': 'image/svg+xml',
  '.webp': 'image/webp',
  '.woff': 'font/woff',
  '.woff2': 'font/woff2'
};

function createStaticServer(distDir: string, port: number): Promise<http.Server> {
  return new Promise((resolve, reject) => {
    const server = http.createServer((req, res) => {
      try {
        const cleanUrl = (req.url || '/').split('?')[0];
        let filePath = path.join(distDir, cleanUrl);
        if (!fs.existsSync(filePath) || fs.statSync(filePath).isDirectory()) {
          filePath = path.join(distDir, 'index.html');
        }
        const ext = path.extname(filePath).toLowerCase();
        const contentType = MIME_TYPES[ext] || 'application/octet-stream';
        res.writeHead(200, { 'Content-Type': contentType });
        fs.createReadStream(filePath).pipe(res);
      } catch (err) {
        res.writeHead(500);
        res.end('Server error: ' + String(err));
      }
    });

    server.listen(port, () => resolve(server));
    server.on('error', reject);
  });
}

interface TestViewport {
  name: string;
  width: number;
  height: number;
  isLandscape?: boolean;
}

const VIEWPORTS: TestViewport[] = [
  { name: '320x568 (iPhone SE Portrait)', width: 320, height: 568 },
  { name: '568x320 (iPhone SE Landscape)', width: 568, height: 320, isLandscape: true },
  { name: '360x780 (Android Portrait)', width: 360, height: 780 },
  { name: '780x360 (Android Landscape)', width: 780, height: 360, isLandscape: true },
  { name: '768x1024 (iPad Portrait)', width: 768, height: 1024 },
  { name: '1024x768 (iPad Landscape)', width: 1024, height: 768, isLandscape: true },
];

const TEXT_SIZES = [
  { label: 'Standard (100%)', scale: '100%', fontSize: '16px' },
  { label: 'Configured Large (150%)', scale: '150%', fontSize: '24px' },
  { label: 'Maximum Zoom (200%)', scale: '200%', fontSize: '32px' },
];

let totalPass = 0;
let totalFail = 0;

function assert(condition: boolean, msg: string) {
  if (condition) {
    console.log(`  ✓ PASS: ${msg}`);
    totalPass++;
  } else {
    console.error(`  ✗ FAIL: ${msg}`);
    totalFail++;
  }
}

async function runReflowTests() {
  console.log('================================================================');
  console.log('🐝 BeeYou Part 6: Onboarding Reflow & Action Accessibility Tests');
  console.log(`Timestamp: ${new Date().toISOString()}`);
  console.log('================================================================\n');

  const distDir = path.resolve('dist/client');
  if (!fs.existsSync(path.join(distDir, 'index.html'))) {
    throw new Error(`Build artifacts missing in ${distDir}. Run npm run build first.`);
  }

  const PORT = 5489;
  const server = await createStaticServer(distDir, PORT);
  console.log(`Local test server running at http://127.0.0.1:${PORT}`);

  const browserPath = getBrowserPath();
  console.log(`Launching headless browser from: ${browserPath}\n`);

  const browser = await puppeteer.launch({
    executablePath: browserPath,
    headless: true,
    args: ['--no-sandbox', '--disable-setuid-sandbox', '--disable-gpu']
  });

  try {
    // ══════════════════════════════════════════════════════════════════════
    // SUITE 1: STEP 2 "COMPLETE SETUP & OPEN APP" ACCESSIBILITY & CLIPPING
    // AT 320x568 AND LANDSCAPE 568x320 AT 200% TEXT SIZE
    // ══════════════════════════════════════════════════════════════════════
    console.log('--- SUITE 1: Step 2 "Complete Setup & Open App" Narrow Viewport Accessibility ---');

    for (const vp of [VIEWPORTS[0], VIEWPORTS[1]]) { // 320x568 and 568x320
      const page = await browser.newPage();
      await page.setViewport({ width: vp.width, height: vp.height });
      await page.evaluateOnNewDocument(() => {
        localStorage.clear();
        sessionStorage.clear();
        localStorage.setItem('beeyou_onboarding_completed', 'false');
        sessionStorage.setItem('beeyou_onboarding_current_step', '2');
      });

      await page.goto(`http://127.0.0.1:${PORT}/?view=home`, { waitUntil: 'networkidle0', timeout: 15000 });

      // Apply 200% text size
      await page.evaluate(() => {
        document.documentElement.style.fontSize = '200%';
        document.body.style.fontSize = '200%';
      });

      await new Promise(r => setTimeout(r, 200));

      const checkResult = await page.evaluate((vpWidth, vpHeight) => {
        const dialog = document.querySelector('[role="dialog"]');
        if (!dialog) return { found: false, error: 'Dialog modal not found' };

        const buttons = Array.from(dialog.querySelectorAll('button'));
        const completeBtn = buttons.find(b => (b.textContent || '').includes('Complete Setup & Open App'));
        if (!completeBtn) return { found: false, error: 'Complete Setup & Open App button not found' };

        completeBtn.scrollIntoView({ block: 'center', inline: 'center' });

        const rect = completeBtn.getBoundingClientRect();
        const isInHorizontalViewport = rect.left >= -2 && rect.right <= vpWidth + 2;
        const isInVerticalViewport = rect.top >= -2 && rect.bottom <= vpHeight + 2;

        let parent = completeBtn.parentElement;
        let clippedByAncestor = false;
        let clippingAncestor = null;

        while (parent && parent !== document.body) {
          const style = window.getComputedStyle(parent);
          if (style.overflow === 'hidden' || style.overflowY === 'hidden') {
            const aRect = parent.getBoundingClientRect();
            if (rect.bottom > aRect.bottom + 2 || rect.top < aRect.top - 2 || rect.right > aRect.right + 2 || rect.left < aRect.left - 2) {
              clippedByAncestor = true;
              clippingAncestor = parent.tagName + (parent.className ? '.' + parent.className.split(' ').slice(0, 2).join('.') : '');
              break;
            }
          }
          parent = parent.parentElement;
        }

        const cx = rect.left + rect.width / 2;
        const cy = rect.top + rect.height / 2;
        const hitEl = document.elementFromPoint(cx, cy);
        const hitMatches = hitEl ? (completeBtn === hitEl || completeBtn.contains(hitEl)) : false;

        completeBtn.focus();
        const isFocused = document.activeElement === completeBtn;

        return {
          found: true,
          clippedByAncestor,
          clippingAncestor,
          rect: { left: rect.left, right: rect.right, top: rect.top, bottom: rect.bottom, width: rect.width, height: rect.height },
          isInHorizontalViewport,
          isInVerticalViewport,
          hitMatches,
          hitElTag: hitEl ? hitEl.tagName : null,
          isFocused,
          touchTargetHeight: rect.height,
          dialogScrollWidth: dialog.scrollWidth,
          dialogClientWidth: dialog.clientWidth
        };
      }, vp.width, vp.height);

      assert(checkResult.found, `[${vp.name} @ 200%] "Complete Setup & Open App" button is rendered on Step 2`);
      assert(!checkResult.clippedByAncestor, `[${vp.name} @ 200%] "Complete Setup & Open App" is NOT clipped by an overflow-hidden ancestor (ancestor: ${checkResult.clippingAncestor || 'none'})`);
      assert(checkResult.isInHorizontalViewport, `[${vp.name} @ 200%] "Complete Setup & Open App" stays within horizontal viewport bounds (${checkResult.rect?.left} to ${checkResult.rect?.right} <= ${vp.width})`);
      assert(checkResult.isInVerticalViewport, `[${vp.name} @ 200%] "Complete Setup & Open App" is reachable within vertical viewport through scrolling`);
      assert(checkResult.hitMatches, `[${vp.name} @ 200%] "Complete Setup & Open App" passes elementFromPoint hit-testing (hit: ${checkResult.hitElTag})`);
      assert(checkResult.isFocused, `[${vp.name} @ 200%] "Complete Setup & Open App" can receive keyboard focus`);
      assert((checkResult.touchTargetHeight || 0) >= 44, `[${vp.name} @ 200%] Touch target height >= 44px (actual: ${checkResult.touchTargetHeight}px)`);

      await page.close();
    }

    // ══════════════════════════════════════════════════════════════════════
    // SUITE 2: REPRODUCED DEFECT 2 - STEP 2 HORIZONTAL OVERFLOW
    // ON NARROW SCREENS (320px) AT 200% TEXT SIZE
    // ══════════════════════════════════════════════════════════════════════
    console.log('\n--- SUITE 2: Step 2 Back & Complete Setup Button Narrow Viewport Reflow ---');

    for (const vp of [VIEWPORTS[0], VIEWPORTS[1]]) { // 320x568 and 568x320
      const page = await browser.newPage();
      await page.setViewport({ width: vp.width, height: vp.height });
      await page.evaluateOnNewDocument(() => {
        localStorage.clear();
        sessionStorage.clear();
        localStorage.setItem('beeyou_onboarding_completed', 'false');
        sessionStorage.setItem('beeyou_onboarding_current_step', '2');
      });

      await page.goto(`http://127.0.0.1:${PORT}/?view=home`, { waitUntil: 'networkidle0', timeout: 15000 });

      // Apply 200% text size
      await page.evaluate(() => {
        document.documentElement.style.fontSize = '200%';
        document.body.style.fontSize = '200%';
      });

      await new Promise(r => setTimeout(r, 200));

      const step2Result = await page.evaluate((vpWidth, vpHeight) => {
        const dialog = document.querySelector('[role="dialog"]');
        if (!dialog) return { found: false, error: 'Dialog modal not found' };

        const buttons = Array.from(dialog.querySelectorAll('button'));
        const continueBtn = buttons.find(b => (b.textContent || '').includes('Complete Setup & Open App'));
        const backBtn = buttons.find(b => (b.textContent || '').trim().includes('Back'));

        if (!continueBtn) return { found: false, error: 'Complete Setup & Open App button not found on Step 2' };

        continueBtn.scrollIntoView({ block: 'center', inline: 'center' });
        const cRect = continueBtn.getBoundingClientRect();

        const bRect = backBtn ? backBtn.getBoundingClientRect() : null;

        const cx = cRect.left + cRect.width / 2;
        const cy = cRect.top + cRect.height / 2;
        const hitEl = document.elementFromPoint(cx, cy);
        const hitMatches = hitEl ? (continueBtn === hitEl || continueBtn.contains(hitEl)) : false;

        const docScrollWidth = document.documentElement.scrollWidth;
        const docClientWidth = document.documentElement.clientWidth;

        return {
          found: true,
          cRect: { left: cRect.left, right: cRect.right, top: cRect.top, bottom: cRect.bottom, width: cRect.width, height: cRect.height },
          bRect: bRect ? { left: bRect.left, right: bRect.right, top: bRect.top, bottom: bRect.bottom, width: bRect.width, height: bRect.height } : null,
          cInHorizontalBounds: cRect.left >= -2 && cRect.right <= vpWidth + 2,
          bInHorizontalBounds: bRect ? (bRect.left >= -2 && bRect.right <= vpWidth + 2) : true,
          hitMatches,
          hitElTag: hitEl ? hitEl.tagName : null,
          docScrollWidth,
          docClientWidth,
          cHeight: cRect.height,
          bHeight: bRect?.height
        };
      }, vp.width, vp.height);

      assert(step2Result.found, `[${vp.name} @ 200%] Complete button is rendered on Step 2`);
      assert(step2Result.cInHorizontalBounds, `[${vp.name} @ 200%] Complete button stays within horizontal viewport bounds (${step2Result.cRect?.left} to ${step2Result.cRect?.right} <= ${vp.width})`);
      assert(step2Result.bInHorizontalBounds, `[${vp.name} @ 200%] Back button stays within horizontal viewport bounds`);
      assert(step2Result.docScrollWidth <= step2Result.docClientWidth + 1, `[${vp.name} @ 200%] Zero document horizontal overflow (scrollWidth: ${step2Result.docScrollWidth} <= clientWidth: ${step2Result.docClientWidth})`);
      assert(step2Result.hitMatches, `[${vp.name} @ 200%] Complete button is hit-testable at center (hit: ${step2Result.hitElTag})`);
      assert((step2Result.cHeight || 0) >= 44, `[${vp.name} @ 200%] Complete button touch target height >= 44px (actual: ${step2Result.cHeight}px)`);

      await page.close();
    }

    // ══════════════════════════════════════════════════════════════════════
    // SUITE 3: COMPREHENSIVE VIEWPORT & TEXT-SIZE MATRIX ACROSS ALL STEPS
    // Viewports: 320x568, 568x320, 360x780, 780x360, 768x1024, 1024x768
    // Text Sizes: 100%, 150%, 200%
    // Steps: Guest 1, 2 and Authenticated Profile Setup 1, 2
    // ══════════════════════════════════════════════════════════════════════
    console.log('\n--- SUITE 3: Full Viewport & Text-Size Matrix (All Guest & Profile Steps) ---');

    for (const vp of VIEWPORTS) {
      for (const ts of TEXT_SIZES) {
        console.log(`\n  * Testing Matrix Cell: ${vp.name} | Text Size: ${ts.label}`);

        // --- Guest Onboarding Step 1 ---
        {
          const page = await browser.newPage();
          await page.setViewport({ width: vp.width, height: vp.height });
          await page.evaluateOnNewDocument(() => {
            localStorage.clear();
            sessionStorage.clear();
            localStorage.setItem('beeyou_onboarding_completed', 'false');
            sessionStorage.setItem('beeyou_onboarding_current_step', '1');
          });

          await page.goto(`http://127.0.0.1:${PORT}/?view=home`, { waitUntil: 'networkidle0', timeout: 15000 });
          await page.evaluate((size) => {
            document.documentElement.style.fontSize = size;
            document.body.style.fontSize = size;
          }, ts.scale);
          await new Promise(r => setTimeout(r, 100));

          const res = await page.evaluate((vpWidth, vpHeight) => {
            const dialog = document.querySelector('[role="dialog"]');
            if (!dialog) return { ok: false, error: 'No dialog' };

            const buttons = Array.from(dialog.querySelectorAll('button'));
            const getStarted = buttons.find(b => (b.textContent || '').includes('Get Started'));
            const loginBtn = buttons.find(b => (b.textContent || '').includes('Log in here'));

            if (!getStarted) return { ok: false, error: 'Get Started button missing' };

            getStarted.scrollIntoView({ block: 'center' });
            const rect = getStarted.getBoundingClientRect();
            const inH = rect.left >= -2 && rect.right <= vpWidth + 2;
            const cx = rect.left + rect.width / 2;
            const cy = rect.top + rect.height / 2;
            const hit = document.elementFromPoint(cx, cy);
            const hitMatches = hit ? (getStarted === hit || getStarted.contains(hit)) : false;

            return {
              ok: true,
              inH,
              hitMatches,
              height: rect.height,
              scrollOk: dialog.scrollWidth <= dialog.clientWidth + 1,
              hasLogin: !!loginBtn
            };
          }, vp.width, vp.height);

          assert(res.ok && res.inH && res.hitMatches, `[Guest Step 1] "Get Started" in horizontal bounds & hit-testable`);
          assert(res.scrollOk, `[Guest Step 1] No horizontal overflow on dialog`);
          assert((res.height || 0) >= 44, `[Guest Step 1] "Get Started" touch target >= 44px (${res.height}px)`);

          await page.close();
        }

        // --- Guest Onboarding Step 2 ---
        {
          const page = await browser.newPage();
          await page.setViewport({ width: vp.width, height: vp.height });
          await page.evaluateOnNewDocument(() => {
            localStorage.clear();
            sessionStorage.clear();
            localStorage.setItem('beeyou_onboarding_completed', 'false');
            sessionStorage.setItem('beeyou_onboarding_current_step', '2');
          });

          await page.goto(`http://127.0.0.1:${PORT}/?view=home`, { waitUntil: 'networkidle0', timeout: 15000 });
          await page.evaluate((size) => {
            document.documentElement.style.fontSize = size;
            document.body.style.fontSize = size;
          }, ts.scale);
          await new Promise(r => setTimeout(r, 100));

          const res = await page.evaluate((vpWidth, vpHeight) => {
            const dialog = document.querySelector('[role="dialog"]');
            if (!dialog) return { ok: false, error: 'No dialog' };

            const buttons = Array.from(dialog.querySelectorAll('button'));
            const cont = buttons.find(b => (b.textContent || '').includes('Complete Setup & Open App'));
            const back = buttons.find(b => (b.textContent || '').trim().includes('Back'));

            if (!cont || !back) return { ok: false, error: 'Complete Setup or Back missing' };

            cont.scrollIntoView({ block: 'center' });
            const cRect = cont.getBoundingClientRect();
            const cInH = cRect.left >= -2 && cRect.right <= vpWidth + 2;
            const cHit = document.elementFromPoint(cRect.left + cRect.width / 2, cRect.top + cRect.height / 2);
            const cHitMatches = cHit ? (cont === cHit || cont.contains(cHit)) : false;

            back.scrollIntoView({ block: 'center' });
            const bRect = back.getBoundingClientRect();
            const bInH = bRect.left >= -2 && bRect.right <= vpWidth + 2;

            return {
              ok: true,
              cInH,
              bInH,
              cHitMatches,
              cHeight: cRect.height,
              bHeight: bRect.height,
              scrollOk: dialog.scrollWidth <= dialog.clientWidth + 1
            };
          }, vp.width, vp.height);

          assert(res.ok && res.cInH && res.bInH && res.cHitMatches, `[Guest Step 2] Back & Complete Setup in horizontal bounds & hit-testable`);
          assert(res.scrollOk, `[Guest Step 2] No horizontal overflow on dialog`);
          assert((res.cHeight || 0) >= 44 && (res.bHeight || 0) >= 44, `[Guest Step 2] Touch targets >= 44px`);

          await page.close();
        }

        // --- Authenticated / Profile Setup Step 1 ---
        {
          const page = await browser.newPage();
          await page.setViewport({ width: vp.width, height: vp.height });
          await page.evaluateOnNewDocument(() => {
            localStorage.clear();
            sessionStorage.clear();
            localStorage.setItem('beeyou_onboarding_completed', 'false');
            sessionStorage.setItem('beeyou_onboarding_mode', 'new_profile');
            sessionStorage.setItem('beeyou_onboarding_current_step', '1');
          });

          await page.goto(`http://127.0.0.1:${PORT}/?view=home`, { waitUntil: 'networkidle0', timeout: 15000 });
          await page.evaluate((size) => {
            document.documentElement.style.fontSize = size;
            document.body.style.fontSize = size;
          }, ts.scale);
          await new Promise(r => setTimeout(r, 100));

          const res = await page.evaluate((vpWidth, vpHeight) => {
            const dialog = document.querySelector('[role="dialog"]');
            if (!dialog) return { ok: false, error: 'No dialog' };

            const buttons = Array.from(dialog.querySelectorAll('button'));
            const contBtn = buttons.find(b => (b.textContent || '').trim().includes('Continue'));
            const cancelBtn = buttons.find(b => (b.textContent || '').trim().includes('Cancel'));
            const dismissBtn = dialog.querySelector('button[aria-label="Dismiss setup"]');

            if (!contBtn) return { ok: false, error: 'Continue button missing' };

            contBtn.scrollIntoView({ block: 'center' });
            const cRect = contBtn.getBoundingClientRect();
            const cInH = cRect.left >= -2 && cRect.right <= vpWidth + 2;
            const cHit = document.elementFromPoint(cRect.left + cRect.width / 2, cRect.top + cRect.height / 2);
            const cHitMatches = cHit ? (contBtn === cHit || contBtn.contains(cHit)) : false;

            return {
              ok: true,
              cInH,
              cHitMatches,
              cHeight: cRect.height,
              hasCancel: !!cancelBtn,
              hasDismiss: !!dismissBtn,
              scrollOk: dialog.scrollWidth <= dialog.clientWidth + 1
            };
          }, vp.width, vp.height);

          assert(res.ok && res.cInH && res.cHitMatches, `[Profile Setup Step 1] Continue button within bounds and hit-testable`);
          assert(res.scrollOk, `[Profile Setup Step 1] No horizontal overflow on dialog`);
          assert((res.cHeight || 0) >= 44, `[Profile Setup Step 1] Touch target >= 44px`);

          await page.close();
        }

        // --- Authenticated / Profile Setup Step 2 ---
        {
          const page = await browser.newPage();
          await page.setViewport({ width: vp.width, height: vp.height });
          await page.evaluateOnNewDocument(() => {
            localStorage.clear();
            sessionStorage.clear();
            localStorage.setItem('beeyou_onboarding_completed', 'false');
            sessionStorage.setItem('beeyou_onboarding_mode', 'new_profile');
            sessionStorage.setItem('beeyou_onboarding_current_step', '2');
          });

          await page.goto(`http://127.0.0.1:${PORT}/?view=home`, { waitUntil: 'networkidle0', timeout: 15000 });
          await page.evaluate((size) => {
            document.documentElement.style.fontSize = size;
            document.body.style.fontSize = size;
          }, ts.scale);
          await new Promise(r => setTimeout(r, 100));

          const res = await page.evaluate((vpWidth, vpHeight) => {
            const dialog = document.querySelector('[role="dialog"]');
            if (!dialog) return { ok: false, error: 'No dialog' };

            const buttons = Array.from(dialog.querySelectorAll('button'));
            const saveBtn = buttons.find(b => (b.textContent || '').includes('Save Profile'));
            const backBtn = buttons.find(b => (b.textContent || '').trim().includes('Back'));

            if (!saveBtn || !backBtn) return { ok: false, error: 'Save Profile or Back button missing' };

            saveBtn.scrollIntoView({ block: 'center' });
            const sRect = saveBtn.getBoundingClientRect();
            const sInH = sRect.left >= -2 && sRect.right <= vpWidth + 2;
            const sHit = document.elementFromPoint(sRect.left + sRect.width / 2, sRect.top + sRect.height / 2);
            const sHitMatches = sHit ? (saveBtn === sHit || saveBtn.contains(sHit)) : false;

            return {
              ok: true,
              sInH,
              sHitMatches,
              sHeight: sRect.height,
              scrollOk: dialog.scrollWidth <= dialog.clientWidth + 1
            };
          }, vp.width, vp.height);

          assert(res.ok && res.sInH && res.sHitMatches, `[Profile Setup Step 2] Save Profile button within bounds and hit-testable`);
          assert(res.scrollOk, `[Profile Setup Step 2] No horizontal overflow on dialog`);
          assert((res.sHeight || 0) >= 44, `[Profile Setup Step 2] Touch target >= 44px`);

          await page.close();
        }
      }
    }

  } finally {
    await browser.close();
    server.close();
  }

  console.log('\n================================================================');
  console.log(`Onboarding Reflow Test Summary: ${totalPass} PASSED, ${totalFail} FAILED (${totalPass + totalFail} total assertions)`);
  console.log('================================================================\n');

  if (totalFail > 0) {
    process.exit(1);
  } else {
    process.exit(0);
  }
}

runReflowTests().catch((err) => {
  console.error('Fatal error running reflow tests:', err);
  process.exit(1);
});
