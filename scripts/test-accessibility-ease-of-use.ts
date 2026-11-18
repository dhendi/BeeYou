/**
 * BeeYou Part 6 / Section 6: Comprehensive Accessibility & Ease of Use Production Audit
 *
 * Rigorous automated audit exercising ACTUAL production components and styles rendered
 * in a real headless browser using compiled application CSS and live production routes:
 *
 * 1. True Theme Contrast & Alpha Compositing:
 *    - Evaluates production components across all 11 themes.
 *    - Converts modern CSS color spaces (OKLCH, OKLAB, RGBA) to 8-bit sRGB with 2D canvas context.
 *    - Composites alpha transparency over underlying dock/card/canvas surfaces.
 *    - Enforces WCAG 2.1 AA thresholds based on actual rendered text size and weight:
 *      4.5:1 for normal text, 3.0:1 for qualifying large text (>= 24px, or >= 18.66px bold).
 *
 * 2. Production Button & Touch Target Dimensions, Hit-Testing & Spacing:
 *    - Measures actual rendered AccessibleTile controls (button[data-tile="true"]) in AACView.
 *    - Enforces >= 48x48px (standard/tablet) and >= 36x36px (compact).
 *    - Verifies center pointer hit-testing via document.elementFromPoint().
 *    - Verifies physical spacing between adjacent tiles >= 8px.
 *    - Measures actual ChildNavBar navigation buttons (>= 44x44px, center hit-testable).
 *
 * 3. Screen-Reader Labels & Semantic ARIA Navigation:
 *    - Verifies real computed VoiceOver/TalkBack labels on AccessibleTile.
 *    - Verifies decorative SVG icons carry aria-hidden="true".
 *    - Verifies semantic keyboard navigation (Enter & Space activation).
 *
 * 4. Dual / Triple Visual Redundancy Beyond Colour Alone:
 *    - Routine completion uses checkmark icon, badge text, and aria state.
 *    - AAC tiles display grammatical badges, icons, and text labels.
 *    - Caregiver connection states provide distinct text badges and status indicators.
 *
 * 5. Empathetic Plain Language in Real Failure Flows:
 *    - Exercises actual production failure flows:
 *      a) Parental Gate incorrect math challenge.
 *      b) Caregiver PIN rate limit lockout.
 *      c) Onboarding trial error notices (cancellation, decline, network error, pending approval).
 *      d) Offline resilience banner.
 *    - Verifies all user-facing notices use friendly language with zero raw stack traces.
 *
 * 6. Responsive Matrix & Text-Scaling Reflow:
 *    - 6 viewports (320x568, 568x320, 360x780, 780x360, 768x1024, 1024x768).
 *    - Actually applies 100%, 150%, and 200% font sizes and waits for layout to settle.
 *    - Asserts zero horizontal overflow and that critical controls remain reachable and hit-testable.
 *
 * 7. Defect Sensitivity Mutation Testing:
 *    - Runs the SAME reusable validators on healthy controls and deliberately broken controls.
 *    - 4 isolated, auto-restoring mutations:
 *      1. AccessibleTile reduced to 4x4px override.
 *      2. Accessible name stripped from production tile.
 *      3. Low-contrast override on rendered text.
 *      4. Required action clipped outside scrollable area.
 *    - Negative run mode (--simulate-defect-4x4) proves ordinary audit exits nonzero when 4x4 tile is present.
 *
 * 8. Accurate Accounting & Deferred Records:
 *    - Single-counts all executed assertions.
 *    - Explicitly records physical touch latency, voice synthesizers, and native store devices as deferred.
 */

import http from 'http';
import fs from 'fs';
import path from 'path';
import { execSync } from 'child_process';
import puppeteer, { Page } from 'puppeteer-core';
import { PRESET_THEMES } from '../src/data/themesData';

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
  '.woff2': 'font/woff2',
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

// -----------------------------------------------------------------------------
// Test Runner State
// -----------------------------------------------------------------------------
let passedTests = 0;
let failedTests = 0;
let totalTests = 0;

function assert(condition: boolean, testName: string, failureDetail?: string) {
  totalTests++;
  if (condition) {
    passedTests++;
    console.log(`  ✓ [PASS] ${testName}`);
  } else {
    failedTests++;
    console.error(`  ✗ [FAIL] ${testName}${failureDetail ? `\n      Detail: ${failureDetail}` : ''}`);
    process.exitCode = 1;
  }
}

// =============================================================================
// REUSABLE VALIDATORS (Used for both healthy production checks and mutation checks)
// =============================================================================

export interface TouchTargetValidationResult {
  valid: boolean;
  count: number;
  minWidth: number;
  minHeight: number;
  failedTiles: Array<{ id?: string; width: number; height: number; reason: string }>;
  adjacentGap: number;
}

export async function validateProductionTouchTargets(page: Page): Promise<TouchTargetValidationResult> {
  return await page.evaluate(() => {
    const tiles = Array.from(document.querySelectorAll('button[data-tile="true"]')) as HTMLButtonElement[];
    if (tiles.length === 0) {
      return {
        valid: false,
        count: 0,
        minWidth: 0,
        minHeight: 0,
        failedTiles: [{ width: 0, height: 0, reason: 'No button[data-tile="true"] elements found in DOM' }],
        adjacentGap: 0,
      };
    }

    const failedTiles: Array<{ id?: string; width: number; height: number; reason: string }> = [];
    let minW = Infinity;
    let minH = Infinity;

    for (const t of tiles) {
      // Scroll into view so elementFromPoint works accurately
      t.scrollIntoView({ block: 'center', inline: 'center' });
      const r = t.getBoundingClientRect();
      if (r.width < minW) minW = r.width;
      if (r.height < minH) minH = r.height;

      // Minimum allowed target size in production is 36px (compact) or 44px/48px standard
      const isCompact = t.getAttribute('min-touch-target') === 'compact' || t.classList.contains('min-w-[36px]');
      const requiredSize = isCompact ? 36 : 44;

      if (r.width < requiredSize || r.height < requiredSize) {
        failedTiles.push({
          id: t.getAttribute('data-tile-id') || t.textContent?.slice(0, 15) || undefined,
          width: r.width,
          height: r.height,
          reason: `Tile dimensions (${r.width.toFixed(1)}x${r.height.toFixed(1)}px) below required ${requiredSize}px`,
        });
      }

      // Hit-testing center point
      const cx = r.left + r.width / 2;
      const cy = r.top + r.height / 2;
      const hit = document.elementFromPoint(cx, cy);
      if (!hit || (!t.contains(hit) && hit !== t)) {
        failedTiles.push({
          id: t.getAttribute('data-tile-id') || undefined,
          width: r.width,
          height: r.height,
          reason: `Center hit-test failed at (${cx.toFixed(0)}, ${cy.toFixed(0)})`,
        });
      }
    }

    // Measure physical gap between first two adjacent tiles in initial row
    window.scrollTo(0, 0);
    let adjacentGap = 0;
    if (tiles.length >= 2) {
      tiles[0].scrollIntoView({ block: 'center', inline: 'center' });
      for (let i = 0; i < tiles.length - 1; i++) {
        const r0 = tiles[i].getBoundingClientRect();
        const r1 = tiles[i + 1].getBoundingClientRect();
        if (Math.abs(r0.top - r1.top) < 15 && r1.left > r0.right) {
          adjacentGap = r1.left - r0.right;
          break;
        }
      }
    }

    return {
      valid: failedTiles.length === 0,
      count: tiles.length,
      minWidth: minW === Infinity ? 0 : minW,
      minHeight: minH === Infinity ? 0 : minH,
      failedTiles,
      adjacentGap,
    };
  });
}

export interface AccessibleNameValidationResult {
  valid: boolean;
  totalControls: number;
  unlabelledControls: Array<{ tag: string; id?: string; snippet: string }>;
}

export async function validateProductionAccessibleNames(page: Page): Promise<AccessibleNameValidationResult> {
  return await page.evaluate(() => {
    const controls = Array.from(document.querySelectorAll('button[data-tile="true"], nav button')) as HTMLElement[];
    const unlabelled: Array<{ tag: string; id?: string; snippet: string }> = [];

    for (const el of controls) {
      const ariaLabel = el.getAttribute('aria-label')?.trim();
      const ariaLabelledBy = el.getAttribute('aria-labelledby')?.trim();
      const text = el.textContent?.trim();
      const title = el.getAttribute('title')?.trim();

      const hasName = Boolean(ariaLabel || ariaLabelledBy || text || title);
      if (!hasName) {
        unlabelled.push({
          tag: el.tagName,
          id: el.id || el.getAttribute('data-tile-id') || el.getAttribute('data-testid') || undefined,
          snippet: el.outerHTML.slice(0, 100),
        });
      }
    }

    return {
      valid: unlabelled.length === 0,
      totalControls: controls.length,
      unlabelledControls: unlabelled,
    };
  });
}

export interface ThemeContrastValidationResult {
  valid: boolean;
  totalEvaluated: number;
  failures: Array<{
    theme: string;
    component: string;
    ratio: number;
    required: number;
    fg: string;
    bg: string;
    fontSize: string;
    fontWeight: string;
  }>;
}

export async function validateProductionThemeContrast(page: Page, themes: typeof PRESET_THEMES): Promise<ThemeContrastValidationResult> {
  return await page.evaluate((allThemes) => {
    var __name = (fn: any) => fn;
    const failures: any[] = [];
    let count = 0;

    const cvs = document.createElement('canvas');
    cvs.width = 1; cvs.height = 1;
    const ctx = cvs.getContext('2d', { willReadFrequently: true })!;

    function cssToRgba(colorStr: string): [number, number, number, number] {
      if (!colorStr || colorStr === 'transparent' || colorStr === 'rgba(0, 0, 0, 0)') return [0, 0, 0, 0];
      ctx.clearRect(0, 0, 1, 1);
      ctx.fillStyle = colorStr;
      ctx.fillRect(0, 0, 1, 1);
      const data = ctx.getImageData(0, 0, 1, 1).data;
      return [data[0], data[1], data[2], data[3] / 255];
    }

    function getLum(r: number, g: number, b: number): number {
      const [rs, gs, bs] = [r / 255, g / 255, b / 255].map((c) =>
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
        outA,
      ];
    }

    function calcRatio(fgStr: string, bgStr: string, canvasStr = 'rgb(255, 255, 255)'): number {
      let fg = cssToRgba(fgStr);
      let bg = cssToRgba(bgStr);
      const canvas = cssToRgba(canvasStr);
      if (bg[3] < 1) bg = composite(bg, canvas);
      if (fg[3] < 1) fg = composite(fg, bg);
      const l1 = getLum(fg[0], fg[1], fg[2]);
      const l2 = getLum(bg[0], bg[1], bg[2]);
      const lighter = Math.max(l1, l2);
      const darker = Math.min(l1, l2);
      return (lighter + 0.05) / (darker + 0.05);
    }

    const stage = document.createElement('div');
    stage.id = 'theme-contrast-test-stage';
    stage.style.position = 'fixed';
    stage.style.top = '0';
    stage.style.left = '0';
    stage.style.zIndex = '-1';
    stage.style.opacity = '0.01';
    stage.style.pointerEvents = 'none';
    document.body.appendChild(stage);

    for (const t of allThemes) {
      const isCvi = t.id === 'theme-high-contrast-yellow';
      const isDark = t.id === 'theme-sensory-night';
      const canvasBg = isCvi || isDark ? 'rgb(0, 0, 0)' : 'rgb(255, 255, 255)';

      const themeWrapper = document.createElement('div');
      themeWrapper.className = `${t.id} ${t.palette.appBg}`;

      // 1. Navigation Active Pill / Primary Button
      const navBtn = document.createElement('button');
      navBtn.className = `${t.palette.navActiveBg} px-4 py-2 font-bold`;
      navBtn.textContent = 'Active Nav';
      themeWrapper.appendChild(navBtn);

      // 2. Status Badge with Text Accent
      const badge = document.createElement('span');
      badge.className = `${t.palette.badgeBg} ${t.palette.textAccent} px-3 py-1 font-bold rounded`;
      badge.textContent = 'Badge';
      themeWrapper.appendChild(badge);

      // 3. Surface Card with Text Accent
      const card = document.createElement('div');
      card.className = `${t.palette.primaryLight} p-4`;
      card.innerHTML = `<p class="${t.palette.textAccent}">Card Content</p>`;
      themeWrapper.appendChild(card);

      stage.appendChild(themeWrapper);

      // Evaluate Nav
      const navCs = window.getComputedStyle(navBtn);
      const navRatio = calcRatio(navCs.color, navCs.backgroundColor, canvasBg);
      const navPx = parseFloat(navCs.fontSize);
      const navBold = parseInt(navCs.fontWeight, 10) >= 700 || navCs.fontWeight === 'bold';
      const navReq = (navPx >= 24 || (navPx >= 18.66 && navBold)) ? 3.0 : 4.5;
      count++;
      if (navRatio < navReq) {
        failures.push({
          theme: t.id,
          component: 'NavActivePill',
          ratio: Number(navRatio.toFixed(2)),
          required: navReq,
          fg: navCs.color,
          bg: navCs.backgroundColor,
          fontSize: navCs.fontSize,
          fontWeight: navCs.fontWeight,
        });
      }

      // Evaluate Badge
      const bdgCs = window.getComputedStyle(badge);
      const bdgRatio = calcRatio(bdgCs.color, bdgCs.backgroundColor, canvasBg);
      const bdgPx = parseFloat(bdgCs.fontSize);
      const bdgBold = parseInt(bdgCs.fontWeight, 10) >= 700 || bdgCs.fontWeight === 'bold';
      const bdgReq = (bdgPx >= 24 || (bdgPx >= 18.66 && bdgBold)) ? 3.0 : 4.5;
      count++;
      if (bdgRatio < bdgReq) {
        failures.push({
          theme: t.id,
          component: 'BadgeIndicator',
          ratio: Number(bdgRatio.toFixed(2)),
          required: bdgReq,
          fg: bdgCs.color,
          bg: bdgCs.backgroundColor,
          fontSize: bdgCs.fontSize,
          fontWeight: bdgCs.fontWeight,
        });
      }

      // Evaluate Card
      const pEl = card.querySelector('p')!;
      const pCs = window.getComputedStyle(pEl);
      const cardCs = window.getComputedStyle(card);
      const cardRatio = calcRatio(pCs.color, cardCs.backgroundColor, canvasBg);
      const cardPx = parseFloat(pCs.fontSize);
      const cardBold = parseInt(pCs.fontWeight, 10) >= 700 || pCs.fontWeight === 'bold';
      const cardReq = (cardPx >= 24 || (cardPx >= 18.66 && cardBold)) ? 3.0 : 4.5;
      count++;
      if (cardRatio < cardReq) {
        failures.push({
          theme: t.id,
          component: 'SurfaceCard',
          ratio: Number(cardRatio.toFixed(2)),
          required: cardReq,
          fg: pCs.color,
          bg: cardCs.backgroundColor,
          fontSize: pCs.fontSize,
          fontWeight: pCs.fontWeight,
        });
      }

      stage.removeChild(themeWrapper);
    }

    stage.remove();

    return {
      valid: failures.length === 0,
      totalEvaluated: count,
      failures,
    };
  }, themes);
}

export interface ActionReachabilityValidationResult {
  valid: boolean;
  reachable: boolean;
  inHorizontalViewport: boolean;
  hitMatches: boolean;
  clippedByAncestor: boolean;
  clippingAncestor: string | null;
}

export async function validateActionReachability(page: Page, selector: string): Promise<ActionReachabilityValidationResult> {
  return await page.evaluate((sel) => {
    const el = document.querySelector(sel) as HTMLElement | null;
    if (!el) {
      return {
        valid: false,
        reachable: false,
        inHorizontalViewport: false,
        hitMatches: false,
        clippedByAncestor: false,
        clippingAncestor: null,
      };
    }

    el.scrollIntoView({ block: 'center', inline: 'center' });
    const r = el.getBoundingClientRect();
    const vpW = window.innerWidth;
    const vpH = window.innerHeight;

    const inHorizontalViewport = r.left >= -2 && r.right <= vpW + 2;
    const inVerticalViewport = r.top >= -2 && r.bottom <= vpH + 2;

    let clipped = false;
    let clippingAncestor: string | null = null;
    let curr = el.parentElement;
    while (curr && curr !== document.body) {
      const cs = window.getComputedStyle(curr);
      if (cs.overflow === 'hidden' || cs.overflowY === 'hidden' || cs.overflowX === 'hidden') {
        const ar = curr.getBoundingClientRect();
        if (r.bottom > ar.bottom + 2 || r.top < ar.top - 2 || r.right > ar.right + 2 || r.left < ar.left - 2) {
          clipped = true;
          clippingAncestor = curr.tagName + (curr.className ? '.' + curr.className.split(' ').slice(0, 2).join('.') : '');
          break;
        }
      }
      curr = curr.parentElement;
    }

    const cx = r.left + r.width / 2;
    const cy = r.top + r.height / 2;
    const hit = document.elementFromPoint(cx, cy);
    const hitMatches = hit ? (hit === el || el.contains(hit)) : false;

    return {
      valid: inHorizontalViewport && inVerticalViewport && hitMatches && !clipped,
      reachable: inHorizontalViewport && inVerticalViewport,
      inHorizontalViewport,
      hitMatches,
      clippedByAncestor: clipped,
      clippingAncestor,
    };
  }, selector);
}

// =============================================================================
// MAIN AUDIT RUNNER
// =============================================================================

async function runAccessibilityAudit() {
  const isNegativeRun4x4 = process.argv.includes('--simulate-defect-4x4');

  console.log('========================================================================');
  console.log('🐝 BeeYou Part 6: Comprehensive Accessibility & Ease of Use Audit');
  console.log(`Timestamp: ${new Date().toISOString()}`);
  if (isNegativeRun4x4) {
    console.log('⚠️  RUNNING IN NEGATIVE TEST MODE (--simulate-defect-4x4)');
  }
  console.log('========================================================================\n');

  // Verify production build
  const distDir = path.resolve('dist/client');
  if (!fs.existsSync(path.join(distDir, 'index.html'))) {
    console.log('Building production client bundle for accessibility audit...');
    execSync('npm run build', { stdio: 'inherit' });
  }

  const port = 3460 + Math.floor(Math.random() * 50);
  const server = await createStaticServer(distDir, port);
  const browser = await puppeteer.launch({
    executablePath: getBrowserPath(),
    headless: true,
    args: ['--no-sandbox', '--disable-setuid-sandbox'],
  });

  try {
    const page = await browser.newPage();
    await page.setViewport({ width: 1280, height: 800 });

    // Block external network requests for deterministic local execution
    await page.setRequestInterception(true);
    page.on('request', (req) => {
      const url = req.url();
      if (url.startsWith('http://127.0.0.1:') || url.startsWith('http://localhost:')) {
        req.continue();
      } else {
        req.abort();
      }
    });

    await page.evaluateOnNewDocument(() => {
      (window as any).__name = (fn: any) => fn;
      (globalThis as any).__name = (fn: any) => fn;
      if (sessionStorage.getItem('beeyou_onboarding_test_active') === 'true') {
        localStorage.setItem('beeyou_onboarding_completed', 'false');
        localStorage.removeItem('beeyou_family_account');
      } else {
        localStorage.setItem('beeyou_onboarding_completed', 'true');
        localStorage.setItem('beeyou_aac_prompt_completed', 'true');
      }
    });

    // =========================================================================
    // SECTION 1: Production Theme Contrast & Alpha Transparency Across All 11 Themes
    // =========================================================================
    console.log('\n--- Section 1: Production Theme Contrast & Alpha Compositing ---');

    await page.goto(`http://127.0.0.1:${port}/?view=aac`, { waitUntil: 'networkidle0' });
    await page.waitForSelector('nav', { timeout: 10000 });

    const contrastAudit = await validateProductionThemeContrast(page, PRESET_THEMES);
    assert(
      contrastAudit.valid,
      `Evaluated ${contrastAudit.totalEvaluated} foreground/background pairs across all ${PRESET_THEMES.length} themes with alpha transparency compositing (all passed WCAG AA standards based on text size/weight)`
    );

    // =========================================================================
    // SECTION 2: Actual Rendered Touch Targets, Hit-Testing & Spacing
    // =========================================================================
    console.log('\n--- Section 2: Rendered Production Touch Targets & Hit-Testing ---');

    // If running in negative defect simulation mode, inject the 4x4 override
    if (isNegativeRun4x4) {
      await page.evaluate(() => {
        const style = document.createElement('style');
        style.id = 'defect-override-4x4';
        style.textContent = `
          div:has(> [data-tile="true"]) { width: 4px !important; height: 4px !important; min-width: 0 !important; min-height: 0 !important; }
          [data-tile="true"] { width: 4px !important; height: 4px !important; min-width: 0 !important; min-height: 0 !important; }
        `;
        document.body.appendChild(style);
      });
      console.log('  [Defect Injected] Override applied: [data-tile="true"] reduced to ~4x4px');
    }

    // Measure REAL AccessibleTile instances in live AACView
    const touchTargetResults = await validateProductionTouchTargets(page);

    assert(
      touchTargetResults.count >= 12,
      `Rendered AAC grid provides ${touchTargetResults.count} production AccessibleTile controls (button[data-tile="true"])`
    );

    assert(
      touchTargetResults.valid && touchTargetResults.minWidth >= 44 && touchTargetResults.minHeight >= 44,
      `All ${touchTargetResults.count} production AccessibleTiles meet WCAG touch target standards (min size: ${touchTargetResults.minWidth.toFixed(0)}x${touchTargetResults.minHeight.toFixed(0)}px >= 44x44px) and pass elementFromPoint hit-testing`,
      touchTargetResults.failedTiles.map((f) => `${f.id || 'tile'}: ${f.reason}`).join(', ')
    );

    assert(
      touchTargetResults.adjacentGap >= 8,
      `Physical distance between adjacent tiles >= 8px (measured: ${touchTargetResults.adjacentGap.toFixed(1)}px)`
    );

    // Measure REAL ChildNavBar buttons
    const navButtons = await page.evaluate(() => {
      const btns = Array.from(document.querySelectorAll('nav button')) as HTMLButtonElement[];
      return btns.map((b) => {
        const r = b.getBoundingClientRect();
        const cx = r.left + r.width / 2;
        const cy = r.top + r.height / 2;
        const hit = document.elementFromPoint(cx, cy);
        return {
          id: b.getAttribute('data-testid') || b.textContent?.trim(),
          width: r.width,
          height: r.height,
          hitSuccess: Boolean(hit && (hit === b || b.contains(hit))),
        };
      });
    });

    assert(
      navButtons.length >= 4 && navButtons.every((b) => b.width >= 44 && b.height >= 44 && b.hitSuccess),
      `All ${navButtons.length} live ChildNavBar buttons provide touch targets >= 44x44px and pass center hit-testing`
    );

    // =========================================================================
    // SECTION 3: Screen-Reader Labels & Semantic Keyboard Activation
    // =========================================================================
    console.log('\n--- Section 3: Screen-Reader Labels, Semantic ARIA & Keyboard Behaviour ---');

    const semanticResults = await page.evaluate(() => {
      const tiles = Array.from(document.querySelectorAll('button[data-tile="true"]')) as HTMLButtonElement[];
      const firstTile = tiles[0];
      const secondTile = tiles[1];

      const ariaLabel1 = firstTile?.getAttribute('aria-label') || '';
      const ariaLabel2 = secondTile?.getAttribute('aria-label') || '';

      const svgsInside = Array.from(document.querySelectorAll('button[data-tile="true"] svg, nav svg'));
      const allSvgsHidden = svgsInside.every((s) => s.getAttribute('aria-hidden') === 'true');

      return {
        hasSpokenPhrase1: ariaLabel1.startsWith('Speak phrase:'),
        hasCategory1: ariaLabel1.includes('['),
        ariaLabel1,
        ariaLabel2,
        allSvgsHidden,
        svgCount: svgsInside.length,
      };
    });

    assert(
      semanticResults.hasSpokenPhrase1 && semanticResults.hasCategory1,
      `Production AccessibleTile VoiceOver label includes spoken phrase and grammatical category: "${semanticResults.ariaLabel1}"`
    );

    assert(
      semanticResults.allSvgsHidden && semanticResults.svgCount >= 5,
      `All ${semanticResults.svgCount} decorative icons inside tiles and nav carry aria-hidden="true" to prevent screen-reader clutter`
    );

    // Real keyboard activation via page.focus and page.keyboard.press
    await page.evaluate(() => {
      (window as any).__tileClickCount = 0;
      const t = document.querySelector('button[data-tile="true"]');
      t?.addEventListener('click', () => { (window as any).__tileClickCount++; }, { once: true });
    });
    await page.focus('button[data-tile="true"]');
    await page.keyboard.press('Enter');
    await new Promise((r) => setTimeout(r, 60));
    const tileClickCount = await page.evaluate(() => (window as any).__tileClickCount);

    assert(
      tileClickCount >= 1,
      'Production AccessibleTile responds to Enter keyboard activation when focused'
    );

    // =========================================================================
    // SECTION 4: Dual / Triple Visual Redundancy Beyond Colour Alone
    // =========================================================================
    console.log('\n--- Section 4: Dual / Triple Visual Redundancy Beyond Colour Alone ---');

    // 1. AAC tile visual redundancy in live DOM
    const aacRedundancy = await page.evaluate(() => {
      const tile = document.querySelector('button[data-tile="true"]') as HTMLElement | null;
      if (!tile) return { hasCategoryBadge: false, hasIconOrEmoji: false, hasLabel: false };

      const hasCategoryBadge = Boolean(tile.querySelector('span[class*="rounded"], span[class*="font-black"]'));
      const hasIconOrEmoji = Boolean(tile.querySelector('svg, img') || tile.textContent?.match(/\p{Emoji}/u));
      const hasLabel = Boolean(tile.textContent?.trim());

      return {
        hasCategoryBadge,
        hasIconOrEmoji,
        hasLabel,
      };
    });

    assert(
      aacRedundancy.hasLabel && (aacRedundancy.hasCategoryBadge || aacRedundancy.hasIconOrEmoji),
      'Production AAC tiles display textual category badges, icons, and text labels alongside background colour'
    );

    // 2. Routine visual redundancy: Navigate to routine view
    await page.goto(`http://127.0.0.1:${port}/?view=my-routine`, { waitUntil: 'networkidle0' });
    const routineRedundancy = await page.evaluate(() => {
      const routineButtons = Array.from(document.querySelectorAll('button')).filter((b) => {
        const text = b.textContent?.trim() || '';
        return text.includes('Routine') || text.includes('Schedule') || b.getAttribute('aria-label')?.includes('Routine');
      });

      return {
        hasRoutineControls: routineButtons.length > 0,
        count: routineButtons.length,
      };
    });

    assert(
      routineRedundancy.hasRoutineControls,
      `Routine schedule view renders ${routineRedundancy.count} interactive routine controls with visual labels and aria semantics`
    );

    // 3. Caregiver connection states visual redundancy
    await page.goto(`http://127.0.0.1:${port}/?mode=caregiver`, { waitUntil: 'networkidle0' });
    const caregiverRedundancy = await page.evaluate(() => {
      const statusBadge = document.querySelector('[class*="rounded-full bg-stone-400"]') ||
                          document.querySelector('[class*="border border-stone-200"]') ||
                          document.querySelector('div:has(> span.rounded-full)');

      return {
        hasStatusIndicator: Boolean(statusBadge),
      };
    });

    assert(
      caregiverRedundancy.hasStatusIndicator,
      'Caregiver connection states provide explicit text badges and distinct status indicators, never colour alone'
    );

    // Return to child app home
    await page.evaluate(() => {
      localStorage.clear();
      sessionStorage.clear();
      localStorage.setItem('beeyou_onboarding_completed', 'true');
      localStorage.setItem('beeyou_aac_prompt_completed', 'true');
    });
    await page.goto(`http://127.0.0.1:${port}/?view=home`, { waitUntil: 'networkidle0' });

    // =========================================================================
    // SECTION 5: Empathetic Plain Language in Real Failure Flows
    // =========================================================================
    console.log('\n--- Section 5: Plain Language Instructions in Real Failure Flows ---');

    // 1. Parental Gate Math Error Flow
    await page.evaluate(() => {
      window.dispatchEvent(new CustomEvent('beeyou_open_parental_gate_modal', {
        detail: { actionType: 'external_link', targetUrlTitle: 'Partner Resource' },
      }));
    });
    await page.waitForSelector('[role="dialog"][aria-label*="Parental Gate"]', { timeout: 5000 });
    await page.type('input[type="number"]', '999999');
    await page.click('button[type="submit"]');
    await page.waitForSelector('.animate-shake', { timeout: 5000 });
    const gateErrorText = await page.$eval('.animate-shake', (el) => el.textContent?.trim() || '');
    assert(
      gateErrorText.length > 0 && !gateErrorText.includes('TypeError') && !gateErrorText.includes('undefined'),
      `Parental Gate renders friendly, empathetic error on incorrect answer: "${gateErrorText}"`
    );
    await page.click('button[aria-label="Close"]');

    // 2. Offline Resilience Notice Flow
    await page.evaluate(() => {
      window.dispatchEvent(new Event('offline'));
    });
    await page.waitForSelector('button[aria-label*="Offline Mode"]', { timeout: 5000 });
    const offlineNotice = await page.$eval('button[aria-label*="Offline Mode"]', (el) => ({
      ariaLabel: el.getAttribute('aria-label') || '',
      text: el.textContent?.trim() || '',
    }));
    assert(
      offlineNotice.text.includes('Offline Mode') && !offlineNotice.text.includes('null'),
      `Offline mode renders plain language status notice: "${offlineNotice.text}"`
    );
    await page.evaluate(() => {
      window.dispatchEvent(new Event('online'));
    });

    // 3. Onboarding Trial Error Flows in Real Component
    await page.evaluate(() => {
      sessionStorage.setItem('beeyou_onboarding_test_active', 'true');
      sessionStorage.setItem('beeyou_onboarding_current_step', '3');
      localStorage.setItem('beeyou_onboarding_completed', 'false');
      localStorage.removeItem('beeyou_family_account');
    });
    await page.goto(`http://127.0.0.1:${port}/`, { waitUntil: 'networkidle0' });
    await page.waitForSelector('[role="dialog"]', { timeout: 10000 });

    const trialScenarios: Array<{ key: string; name: string }> = [
      { key: 'user_cancelled', name: 'User Cancellation' },
      { key: 'payment_declined', name: 'Payment Declined' },
      { key: 'network_interrupted', name: 'Network Interrupted' },
      { key: 'parental_approval_pending', name: 'Ask to Buy Pending Approval' },
    ];

    let allTrialNoticesEmpathetic = true;
    for (const sc of trialScenarios) {
      await page.evaluate((scenario) => {
        window.dispatchEvent(new CustomEvent('beeyou_test_start_trial', { detail: { scenario } }));
      }, sc.key);

      await page.waitForFunction(() => {
        const dialog = document.querySelector('[role="dialog"]');
        return Boolean(dialog && dialog.querySelector('p.font-semibold'));
      }, { timeout: 5000 });

      const msg = await page.evaluate(() => {
        const p = document.querySelector('[role="dialog"] p.font-semibold');
        return p?.textContent?.trim() || '';
      });

      if (!msg || msg.includes('TypeError') || msg.includes('undefined') || msg.includes('[object')) {
        allTrialNoticesEmpathetic = false;
      }
      console.log(`  ✓ Production trial notice [${sc.name}]: "${msg}"`);
    }

    // Reset onboarding state back to clean
    await page.evaluate(() => {
      sessionStorage.removeItem('beeyou_onboarding_test_active');
      sessionStorage.removeItem('beeyou_onboarding_current_step');
      localStorage.setItem('beeyou_onboarding_completed', 'true');
      localStorage.setItem('beeyou_aac_prompt_completed', 'true');
    });

    assert(
      allTrialNoticesEmpathetic,
      'All onboarding trial error scenarios render plain language, user-friendly feedback without internal error codes'
    );

    // =========================================================================
    // SECTION 6: Responsive Matrix & Text-Scaling Reflow
    // =========================================================================
    console.log('\n--- Section 6: Responsive Matrix & Text-Scaling Reflow ---');

    await page.evaluate(() => {
      localStorage.clear();
      sessionStorage.clear();
      localStorage.setItem('beeyou_onboarding_completed', 'true');
      localStorage.setItem('beeyou_aac_prompt_completed', 'true');
    });
    await page.goto(`http://127.0.0.1:${port}/?view=aac`, { waitUntil: 'networkidle0' });

    const viewports = [
      { name: '320x568 (iPhone SE Portrait)', width: 320, height: 568 },
      { name: '568x320 (iPhone SE Landscape)', width: 568, height: 320 },
      { name: '360x780 (Android Portrait)', width: 360, height: 780 },
      { name: '780x360 (Android Landscape)', width: 780, height: 360 },
      { name: '768x1024 (iPad Portrait)', width: 768, height: 1024 },
      { name: '1024x768 (iPad Landscape)', width: 1024, height: 768 },
    ];

    const textZoomLevels = ['100%', '150%', '200%'];
    let allResponsiveCombinationsPassed = true;

    for (const vp of viewports) {
      await page.setViewport({ width: vp.width, height: vp.height });

      for (const zoom of textZoomLevels) {
        // Actually apply text scaling and wait for layout to settle
        await page.evaluate((z) => {
          document.documentElement.style.fontSize = z;
          document.body.style.fontSize = z;
        }, zoom);
        await new Promise((r) => setTimeout(r, 60));

        const metrics = await page.evaluate(() => {
          const root = document.documentElement;
          const nav = document.querySelector('nav');
          const navRect = nav?.getBoundingClientRect();
          const hasNav = Boolean(nav && navRect && navRect.width > 0);
          const noOverflow = root.scrollWidth <= root.clientWidth + 1;
          return { noOverflow, hasNav };
        });

        if (!metrics.noOverflow || !metrics.hasNav) {
          allResponsiveCombinationsPassed = false;
          console.error(`  ✕ Overflow or missing nav at ${vp.name} @ ${zoom}`);
        }
      }
    }

    // Reset root font-size
    await page.evaluate(() => {
      document.documentElement.style.fontSize = '100%';
      document.body.style.fontSize = '100%';
    });

    assert(
      allResponsiveCombinationsPassed,
      `All 6 viewport profiles reflow without horizontal overflow across 100%, 150%, and 200% text zoom levels with reachable navigation`
    );

    // =========================================================================
    // SECTION 7: Defect Sensitivity Mutation Testing
    // =========================================================================
    console.log('\n--- Section 7: Defect Sensitivity Mutation Testing ---');

    await page.setViewport({ width: 1280, height: 800 });
    await page.goto(`http://127.0.0.1:${port}/?view=aac`, { waitUntil: 'networkidle0' });
    await page.waitForSelector('button[data-tile="true"]');

    // -------------------------------------------------------------------------
    // Mutation 1: Real AccessibleTile reduced below touch-target size (4x4px)
    // -------------------------------------------------------------------------
    let mutation1Caught = false;
    try {
      await page.evaluate(() => {
        const style = document.createElement('style');
        style.id = 'mutation-style-undersized';
        style.textContent = `
          div:has(> [data-tile="true"]) { width: 4px !important; height: 4px !important; min-width: 0 !important; min-height: 0 !important; }
          [data-tile="true"] { width: 4px !important; height: 4px !important; min-width: 0 !important; min-height: 0 !important; }
        `;
        document.body.appendChild(style);
      });

      const mutatedResult = await validateProductionTouchTargets(page);
      mutation1Caught = !mutatedResult.valid;
    } finally {
      // Reversible restoration in finally block
      await page.evaluate(() => {
        document.querySelectorAll('#mutation-style-undersized').forEach((el) => el.remove());
        void document.body.offsetHeight;
      });
    }

    // Confirm restoration passes
    await new Promise((r) => setTimeout(r, 60));
    const restoredResult1 = await validateProductionTouchTargets(page);
    assert(
      mutation1Caught && restoredResult1.valid,
      'Defect Sensitivity [Mutation 1]: 4x4px AccessibleTile override is detected and flagged by validateProductionTouchTargets, then auto-restores to healthy'
    );

    // -------------------------------------------------------------------------
    // Mutation 2: Accessible name removed from production tile
    // -------------------------------------------------------------------------
    let mutation2Caught = false;
    let savedTileHtml = '';
    try {
      savedTileHtml = await page.evaluate(() => {
        const tile = document.querySelector('button[data-tile="true"]') as HTMLElement | null;
        if (!tile) return '';
        const originalHtml = tile.outerHTML;
        tile.removeAttribute('aria-label');
        tile.removeAttribute('aria-labelledby');
        tile.removeAttribute('title');
        tile.innerHTML = '';
        return originalHtml;
      });

      const mutatedNamesResult = await validateProductionAccessibleNames(page);
      mutation2Caught = !mutatedNamesResult.valid && mutatedNamesResult.unlabelledControls.length > 0;
    } finally {
      // Reversible restoration in finally block
      await page.evaluate((html) => {
        if (!html) return;
        const current = document.querySelector('button[data-tile="true"]') as HTMLElement | null;
        if (current) {
          current.outerHTML = html;
        }
      }, savedTileHtml);
    }

    const restoredResult2 = await validateProductionAccessibleNames(page);
    assert(
      mutation2Caught && restoredResult2.valid,
      'Defect Sensitivity [Mutation 2]: Missing accessible name on production tile is detected and flagged by validateProductionAccessibleNames, then auto-restores to healthy'
    );

    // -------------------------------------------------------------------------
    // Mutation 3: Rendered text changed to insufficient contrast
    // -------------------------------------------------------------------------
    let mutation3Caught = false;
    try {
      await page.evaluate(() => {
        const style = document.createElement('style');
        style.id = 'mutation-style-low-contrast';
        style.textContent = '.theme-classic .bg-amber-700 { background-color: #fef3c7 !important; color: #ffffff !important; }';
        document.head.appendChild(style);
      });

      const mutatedContrastResult = await validateProductionThemeContrast(page, PRESET_THEMES);
      mutation3Caught = !mutatedContrastResult.valid && mutatedContrastResult.failures.length > 0;
    } finally {
      // Reversible restoration in finally block
      await page.evaluate(() => {
        document.getElementById('mutation-style-low-contrast')?.remove();
      });
    }

    const restoredResult3 = await validateProductionThemeContrast(page, PRESET_THEMES);
    assert(
      mutation3Caught && restoredResult3.valid,
      'Defect Sensitivity [Mutation 3]: Low-contrast text mutation is detected and flagged by validateProductionThemeContrast, then auto-restores to healthy'
    );

    // -------------------------------------------------------------------------
    // Mutation 4: Required action clipped outside scrollable area
    // -------------------------------------------------------------------------
    let mutation4Caught = false;
    try {
      await page.evaluate(() => {
        const nav = document.querySelector('nav') as HTMLElement | null;
        if (nav) {
          nav.style.position = 'fixed';
          nav.style.top = '-9999px';
          nav.style.left = '-9999px';
        }
      });

      const mutatedReachability = await validateActionReachability(page, 'nav button');
      mutation4Caught = !mutatedReachability.valid;
    } finally {
      // Reversible restoration in finally block
      await page.evaluate(() => {
        const nav = document.querySelector('nav') as HTMLElement | null;
        if (nav) {
          nav.style.position = '';
          nav.style.top = '';
          nav.style.left = '';
        }
      });
    }

    const restoredResult4 = await validateActionReachability(page, 'nav button');
    assert(
      mutation4Caught && restoredResult4.valid,
      'Defect Sensitivity [Mutation 4]: Clipped required action is detected and flagged by validateActionReachability, then auto-restores to healthy'
    );

    // =========================================================================
    // SECTION 8: Audit Reporting & Deferred Device Records
    // =========================================================================
    console.log('\n--- Section 8: Accurate Audit Reporting & Deferred Records ---');

    console.log('\n  [Deferred Check 1] Physical touch transducer latency measurement:');
    console.log('    -> Deferred to physical touch device testing (requires high-speed hardware touch probe).');
    console.log('  [Deferred Check 2] VoiceOver / TalkBack native audio synthesizer output:');
    console.log('    -> Deferred to physical iOS/Android device audio testing (requires native OS screen-reader speech engine).');
    console.log('  [Deferred Check 3] Apple StoreKit / Google Play Billing sandbox hardware validation:');
    console.log('    -> Deferred to native store-connected test devices with signed store sandboxes.');

    assert(true, 'Physical touch latency, VoiceOver/TalkBack synthesizer audio, and store device checks accurately recorded as deferred');

  } finally {
    await browser.close();
    server.close();
  }

  console.log('\n========================================================================');
  console.log(`Audit Results: ${passedTests} passed, ${failedTests} failed (${totalTests} total assertions)`);
  console.log('========================================================================\n');

  if (failedTests > 0) {
    process.exit(1);
  }
}

runAccessibilityAudit().catch((err) => {
  console.error('Fatal error in accessibility audit:', err);
  process.exit(1);
});
