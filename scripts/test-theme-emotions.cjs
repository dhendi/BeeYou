const puppeteer = require('puppeteer-core');
const path = require('path');
const fs = require('fs');

const ARTIFACT_DIR = 'C:/Users/dhenp/.gemini/antigravity/brain/74eea9cb-9d1e-45ad-af1c-852fac63e935';
const CHROME_PATH = 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe';
const BASE_URL = 'http://127.0.0.1:4173';

function getSignedPremiumSub() {
  const expiresAt = new Date(Date.now() + 365 * 24 * 60 * 60 * 1000).toISOString();
  const sub = {
    tier: 'premium',
    status: 'active',
    billingCycle: 'yearly',
    storeProvider: 'web_stripe',
    expiresAt: expiresAt,
    autoRenew: true,
    orderId: 'sub_test_12345',
  };
  const tier = sub.tier;
  const status = sub.status;
  const cycle = sub.billingCycle;
  const expires = sub.expiresAt;
  const provider = sub.storeProvider;
  const order = sub.orderId;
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
  return sub;
}

async function testThemeEmotions(themeId, screenshotName) {
  console.log(`--- Testing Theme Emotions for: ${themeId} ---`);
  const browser = await puppeteer.launch({
    executablePath: CHROME_PATH,
    headless: 'new',
    args: ['--no-sandbox', '--disable-setuid-sandbox'],
    defaultViewport: { width: 1280, height: 900 },
  });

  try {
    const page = await browser.newPage();
    page.on('console', (msg) => console.log(`[Browser Console ${themeId}]`, msg.type(), msg.text()));
    const premiumSub = getSignedPremiumSub();

    await page.evaluateOnNewDocument((sub, th) => {
      localStorage.setItem('beeyou_subscription', JSON.stringify(sub));
      localStorage.setItem('by_sec_subscription_v1', JSON.stringify(sub));
      localStorage.setItem('beeyou_onboarding_completed', 'true');
      localStorage.setItem('beeyou_schedule_setup_completed', 'true');
      localStorage.setItem('beeyou_active_view', 'child');
      localStorage.setItem('beeyou_child_view', 'adventures');
      localStorage.setItem('beeyou_active_theme_id', th);
    }, premiumSub, themeId);

    await page.goto(`${BASE_URL}/?view=adventures`, { waitUntil: 'networkidle2' });
    await new Promise((r) => setTimeout(r, 2000));

    const checkState = await page.evaluate(() => {
      return {
        sub: localStorage.getItem('beeyou_subscription'),
        savedTheme: localStorage.getItem('beeyou_active_theme_id'),
        htmlThemeId: document.documentElement.dataset.themeId,
      };
    });
    console.log(`[${themeId}] Storage and HTML on load:`, checkState);

    // Click Stories Tab
    await page.evaluate(() => {
      const btns = Array.from(document.querySelectorAll('button'));
      const target = btns.find((b) => b.innerText && (b.innerText.includes('Social Stories') || b.innerText.includes('Stories')));
      if (target) target.click();
    });
    await new Promise((r) => setTimeout(r, 1200));

    // Open first story
    await page.evaluate(() => {
      const all = Array.from(document.querySelectorAll('*'));
      const target = all.find((el) => el.innerText && el.innerText.trim() === 'When Plans Change');
      if (target) {
        const btn = target.closest('div[role="button"]') || target.closest('button') || target;
        btn.click();
      }
    });
    await new Promise((r) => setTimeout(r, 1500));

    // Open "How Would I Feel?" drawer
    await page.evaluate(() => {
      const btns = Array.from(document.querySelectorAll('button'));
      const feelBtn = btns.find((b) => b.innerText && b.innerText.includes('How Would I Feel?'));
      if (feelBtn) feelBtn.click();
    });
    await new Promise((r) => setTimeout(r, 800));

    // Click "Worried / Overwhelmed" to show active card with reassurance
    const debugInfo = await page.evaluate(() => {
      const btns = Array.from(document.querySelectorAll('button'));
      const worriedBtn = btns.find((b) => b.innerText && b.innerText.includes('Worried'));
      if (worriedBtn) worriedBtn.click();

      const emotionImgs = Array.from(document.querySelectorAll('img')).map((i) => i.src);
      return {
        htmlThemeId: document.documentElement.dataset.themeId,
        htmlCategory: document.documentElement.dataset.themeCategory,
        imgs: emotionImgs.filter((s) => s.includes('mood_') || s.includes('scale_level_')),
      };
    });
    console.log(`[${themeId}] Debug info:`, JSON.stringify(debugInfo, null, 2));
    await new Promise((r) => setTimeout(r, 800));

    const shotPath = path.join(ARTIFACT_DIR, screenshotName);
    await page.screenshot({ path: shotPath });
    console.log(`Saved screenshot for ${themeId}: ${shotPath}`);
  } finally {
    await browser.close();
  }
}

async function runAll() {
  await testThemeEmotions('theme-turtle', 'story_emotions_turtle_theme.png');
  await testThemeEmotions('theme-trains', 'story_emotions_train_theme.png');
  await testThemeEmotions('theme-dino', 'story_emotions_dino_theme.png');
  console.log('--- ALL THEME EMOTION TESTS COMPLETE ---');
}

runAll();
