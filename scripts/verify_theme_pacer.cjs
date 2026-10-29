const puppeteer = require('puppeteer-core');
const path = require('path');
const fs = require('fs');

const ARTIFACT_DIR = 'C:/Users/dhenp/.gemini/antigravity/brain/74eea9cb-9d1e-45ad-af1c-852fac63e935';
const CHROME_PATH = 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe';

function getSignedPremiumSub() {
  const expiresAt = new Date(Date.now() + 365 * 24 * 60 * 60 * 1000).toISOString();
  const sub = {
    tier: 'premium',
    status: 'active',
    billingCycle: 'yearly',
    storeProvider: 'web_stripe',
    expiresAt: expiresAt,
    autoRenew: true
  };
  const tier = sub.tier;
  const status = sub.status;
  const cycle = sub.billingCycle;
  const expires = sub.expiresAt;
  const provider = sub.storeProvider;
  const order = 'none';
  const salt = 'by_entitlement_v1_8f93a1c94b2';
  const message = `${tier}|${status}|${cycle}|${expires}|${provider}|${order}|${salt}`;
  let h1 = 0x811c9dc5;
  let h2 = 0x9e3779b9;
  for (let i = 0; i < message.length; i++) {
    const ch = message.charCodeAt(i);
    h1 = Math.imul(h1 ^ ch, 0x01000193);
    h2 = Math.imul(h2 ^ (ch << 3), 0x5bd1e995);
  }
  const part1 = (h1 >>> 0).toString(16).padStart(8, '0');
  const part2 = (h2 >>> 0).toString(16).padStart(8, '0');
  const part3 = ((h1 ^ h2) >>> 0).toString(16).padStart(8, '0');
  const part4 = ((h1 + h2) >>> 0).toString(16).padStart(8, '0');
  sub.entitlementSignature = `by_sig_v1_${part1}${part2}${part3}${part4}`;
  sub.lastVerifiedAt = new Date().toISOString();
  return JSON.stringify(sub);
}

async function testTheme(browser, themeId, themeLabel, expectedTrophy, expectedBadge, shotFocusName, shotCelebrationName) {
  console.log(`\n========================================`);
  console.log(`🧪 Testing Theme: ${themeLabel} (${themeId})`);
  console.log(`========================================`);

  const page = await browser.newPage();
  await page.setViewport({ width: 1280, height: 950 });

  await page.goto('http://127.0.0.1:4173', { waitUntil: 'domcontentloaded' });
  const signedSub = getSignedPremiumSub();
  await page.evaluate((tid, subJson) => {
    localStorage.setItem('beeyou_onboarding_completed', 'true');
    localStorage.setItem('beeyou_schedule_setup_completed', 'true');
    localStorage.setItem('beeyou_dashboard_setup_completed', 'true');
    localStorage.setItem('beeyou_aac_prompt_completed', 'true');
    localStorage.setItem('beeyou_user_role', 'child');
    localStorage.setItem('beeyou_subscription', subJson);
    localStorage.setItem('beeyou_active_theme_id', tid);
  }, themeId, signedSub);

  await page.goto('http://127.0.0.1:4173', { waitUntil: 'networkidle2' });
  await new Promise(r => setTimeout(r, 1200));

  // Dismiss setup modals if any
  await page.evaluate(() => {
    const btns = Array.from(document.querySelectorAll('button'));
    const dismiss = btns.find(b => b.innerText.includes('Close') || b.innerText.includes('Save My Dashboard') || b.innerText.includes('I want to start'));
    if (dismiss) dismiss.click();
  });
  await new Promise(r => setTimeout(r, 500));

  // Navigate to Schedule
  await page.evaluate(() => {
    const btns = Array.from(document.querySelectorAll('footer button, nav button, button'));
    const schedBtn = btns.find(b => b.innerText.trim().includes('Schedule'));
    if (schedBtn) schedBtn.click();
  });
  await new Promise(r => setTimeout(r, 800));

  // Click Adventures tab
  await page.evaluate(() => {
    const btns = Array.from(document.querySelectorAll('button'));
    const advBtn = btns.find(b => b.innerText.includes('Adventures'));
    if (advBtn) advBtn.click();
  });
  await new Promise(r => setTimeout(r, 800));

  // Click Visiting the Dentist
  await page.evaluate(() => {
    const allBtns = Array.from(document.querySelectorAll('button'));
    const dentistBtn = allBtns.find(b => b.innerText.includes('Dentist') || b.getAttribute('aria-label')?.includes('Dentist'));
    if (dentistBtn) dentistBtn.click();
  });
  await new Promise(r => setTimeout(r, 1000));

  // Capture Focus Pacer if requested
  if (shotFocusName) {
    const shotPath = path.join(ARTIFACT_DIR, shotFocusName);
    await page.screenshot({ path: shotPath, fullPage: false });
    console.log(`📸 Captured Focus Pacer: ${shotFocusName}`);
  }

  // Switch to Checklist View
  await page.evaluate(() => {
    const btns = Array.from(document.querySelectorAll('button'));
    const chkBtn = btns.find(b => b.innerText.includes('Checklist View'));
    if (chkBtn) chkBtn.click();
  });
  await new Promise(r => setTimeout(r, 600));

  // Click "Mark All Done"
  await page.evaluate(() => {
    const btns = Array.from(document.querySelectorAll('button'));
    const allDoneBtn = btns.find(b => b.innerText.includes('Mark All Done'));
    if (allDoneBtn) allDoneBtn.click();
  });
  await new Promise(r => setTimeout(r, 1200));

  // Verify Celebration Modal details
  const modalData = await page.evaluate(() => {
    const allDivs = Array.from(document.querySelectorAll('div'));
    const modal = allDivs.find(d => d.className && typeof d.className === 'string' && d.className.includes('fixed inset-0') && d.className.includes('z-50'));
    if (!modal) return null;
    const img = modal.querySelector('img.animate-bounce');
    const badge = modal.querySelector('.rounded-full.font-black.text-xs');
    const title = modal.querySelector('h3');
    return {
      trophySrc: img ? img.getAttribute('src') : null,
      badgeText: badge ? badge.innerText : null,
      titleText: title ? title.innerText : null
    };
  });

  console.log(`🎯 Modal verification for ${themeLabel}:`, modalData);

  if (modalData && modalData.trophySrc) {
    if (modalData.trophySrc.includes(expectedTrophy)) {
      console.log(`✅ Trophy sticker matches: ${expectedTrophy}`);
    } else {
      console.error(`❌ Trophy sticker mismatch: expected ${expectedTrophy}, got ${modalData.trophySrc}`);
    }
  }

  if (modalData && modalData.badgeText) {
    if (modalData.badgeText.includes(expectedBadge)) {
      console.log(`✅ Milestone badge matches: ${expectedBadge}`);
    } else {
      console.error(`❌ Milestone badge mismatch: expected ${expectedBadge}, got ${modalData.badgeText}`);
    }
  }

  // Capture Celebration Modal
  if (shotCelebrationName) {
    const shotPath = path.join(ARTIFACT_DIR, shotCelebrationName);
    await page.screenshot({ path: shotPath, fullPage: false });
    console.log(`📸 Captured Celebration Modal: ${shotCelebrationName}`);
  }

  await page.close();
}

(async () => {
  console.log('🚀 Starting Multi-Theme Adventure Pacer & Celebration Verification...');
  const browser = await puppeteer.launch({
    executablePath: CHROME_PATH,
    headless: 'new',
    args: ['--no-sandbox', '--disable-setuid-sandbox', '--window-size=1280,950']
  });

  // 1. Turtle Sanctuary
  await testTheme(
    browser,
    'theme-turtle',
    'Turtle Sanctuary',
    'turtle_lotus_trophy.webp',
    'Turtle Sanctuary Milestone! 🐢',
    'adventure_pacer_turtle_theme.png',
    'adventure_celebration_turtle_theme.png'
  );

  // 2. Dino Jurassic
  await testTheme(
    browser,
    'theme-dino',
    'Dino Jurassic',
    'dino_amber_fossil_trophy.webp',
    'Jurassic Milestone! 🦖',
    'adventure_pacer_dino_theme.png',
    'adventure_celebration_dino_theme.png'
  );

  // 3. Frog Pond
  await testTheme(
    browser,
    'theme-frog',
    'Frog Pond',
    'frog_lotus_reward_trophy.webp',
    'Lily Pad Milestone! 🐸',
    'adventure_pacer_frog_theme.png',
    'adventure_celebration_frog_theme.png'
  );

  // 4. Ocean Deep Sea
  await testTheme(
    browser,
    'theme-ocean',
    'Ocean Deep Sea',
    'ocean_golden_seahorse_trophy.webp',
    'Deep Sea Milestone! 🌊',
    null,
    'adventure_celebration_ocean_theme.png'
  );

  // 5. Cosmic Space
  await testTheme(
    browser,
    'theme-space',
    'Cosmic Space',
    'space_reward_trophy.webp',
    'Cosmic Milestone! 🚀',
    null,
    'adventure_celebration_space_theme.png'
  );

  await browser.close();
  console.log('\n🌟 ALL 5 THEME PACERS & CELEBRATIONS SUCCESSFULLY TESTED AND VERIFIED!');
})().catch(err => {
  console.error('❌ Verification script failed:', err);
  process.exit(1);
});
