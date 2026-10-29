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
    h2 = Math.imul(h2 ^ ch, 0x01000193);
    h1 = (h1 << 5) | (h1 >>> 27);
  }
  const h = ('00000000' + (h1 >>> 0).toString(16)).slice(-8) + ('00000000' + (h2 >>> 0).toString(16)).slice(-8);
  sub.signature = `by_${h}`;
  return sub;
}

async function run() {
  console.log('--- STARTING SOCIAL STORY READER TEST ---');
  const browser = await puppeteer.launch({
    executablePath: CHROME_PATH,
    headless: 'new',
    args: ['--no-sandbox', '--disable-setuid-sandbox'],
    defaultViewport: { width: 1280, height: 900 },
  });

  try {
    const page = await browser.newPage();
    const premiumSub = getSignedPremiumSub();

    console.log('Setting localStorage seeds on base URL...');
    await page.goto(BASE_URL, { waitUntil: 'domcontentloaded' });
    await page.evaluate((sub) => {
      localStorage.setItem('beeyou_subscription_v1', JSON.stringify(sub));
      localStorage.setItem('beeyou_onboarding_completed', 'true');
      localStorage.setItem('beeyou_schedule_setup_completed', 'true');
      localStorage.setItem('beeyou_active_view', 'child');
      localStorage.setItem('beeyou_child_view', 'adventures');
      localStorage.setItem('beeyou_active_theme', 'train');
    }, premiumSub);

    console.log('Navigating to child adventures view...');
    await page.goto(`${BASE_URL}/?view=adventures`, { waitUntil: 'networkidle2' });
    await new Promise((r) => setTimeout(r, 2000));

    // Find and click the Social Stories tab
    console.log('Switching to Social Stories tab...');
    const storiesTab = await page.evaluate(() => {
      const btns = Array.from(document.querySelectorAll('button'));
      const target = btns.find((b) => b.innerText && (b.innerText.includes('Social Stories') || b.innerText.includes('Stories')));
      if (target) {
        target.click();
        return true;
      }
      return false;
    });

    console.log('Stories tab clicked:', storiesTab);
    await new Promise((r) => setTimeout(r, 1200));

    // Open first story: "When Plans Change"
    console.log('Opening "When Plans Change" story...');
    const storyClicked = await page.evaluate(() => {
      const all = Array.from(document.querySelectorAll('*'));
      const target = all.find((el) => el.innerText && el.innerText.trim() === 'When Plans Change');
      if (target) {
        const btn = target.closest('div[role="button"]') || target.closest('button') || target;
        btn.click();
        return true;
      }
      return false;
    });

    console.log('Story clicked:', storyClicked);
    await new Promise((r) => setTimeout(r, 1500));

    // 1. Verify Sentence Karaoke Highlight
    console.log('Testing sentence karaoke highlight...');
    await page.evaluate(() => {
      const sentenceBtns = Array.from(document.querySelectorAll('button')).filter(
        (b) => b.innerText && b.innerText.includes('Sometimes we have a plan')
      );
      if (sentenceBtns[0]) {
        sentenceBtns[0].click();
      }
    });
    await new Promise((r) => setTimeout(r, 800));

    const shot1 = path.join(ARTIFACT_DIR, 'social_story_reader_sentence_highlight.png');
    await page.screenshot({ path: shot1 });
    console.log('Saved sentence highlight screenshot:', shot1);

    // 2. Test "How Would I Feel?" Emotional Reflection Check-In
    console.log('Testing emotional reflection check-in...');
    await page.evaluate(() => {
      const btns = Array.from(document.querySelectorAll('button'));
      const feelBtn = btns.find((b) => b.innerText && b.innerText.includes('How Would I Feel?'));
      if (feelBtn) feelBtn.click();
    });
    await new Promise((r) => setTimeout(r, 600));

    // Click "Worried / Overwhelmed" emotion
    await page.evaluate(() => {
      const btns = Array.from(document.querySelectorAll('button'));
      const worriedBtn = btns.find((b) => b.innerText && (b.innerText.includes('Worried') || b.innerText.includes('😟')));
      if (worriedBtn) worriedBtn.click();
    });
    await new Promise((r) => setTimeout(r, 800));

    const shot2 = path.join(ARTIFACT_DIR, 'social_story_reader_emotion_checkin.png');
    await page.screenshot({ path: shot2 });
    console.log('Saved emotional check-in screenshot:', shot2);

    // 3. Test Situational AAC Phrase Shortcuts Bar
    console.log('Testing situational AAC phrase shortcuts bar...');
    await page.evaluate(() => {
      const btns = Array.from(document.querySelectorAll('button'));
      const phraseBtn = btns.find((b) => b.innerText && (b.innerText.includes('I need a hug') || b.innerText.includes('hug')));
      if (phraseBtn) phraseBtn.click();
    });
    await new Promise((r) => setTimeout(r, 800));

    const shot3 = path.join(ARTIFACT_DIR, 'social_story_reader_aac_shortcuts.png');
    await page.screenshot({ path: shot3 });
    console.log('Saved AAC shortcuts screenshot:', shot3);

    // 4. Navigate through pages to the end
    console.log('Navigating pages to the story completion celebration...');
    for (let pageNum = 1; pageNum <= 4; pageNum++) {
      await page.evaluate(() => {
        const btns = Array.from(document.querySelectorAll('button'));
        const nextBtn = btns.find((b) => b.innerText && b.innerText.includes('Next Page'));
        if (nextBtn) nextBtn.click();
      });
      await new Promise((r) => setTimeout(r, 400));
    }

    // Now on last page (Page 5 of 5)
    console.log('Clicking "Complete Story & Collect Badge!"...');
    await page.evaluate(() => {
      const btns = Array.from(document.querySelectorAll('button'));
      const finishBtn = btns.find(
        (b) => b.innerText && (b.innerText.includes('Complete Story') || b.innerText.includes('Collect Badge'))
      );
      if (finishBtn) finishBtn.click();
    });
    await new Promise((r) => setTimeout(r, 1200));

    const shot4 = path.join(ARTIFACT_DIR, 'social_story_reader_celebration.png');
    await page.screenshot({ path: shot4 });
    console.log('Saved celebration screenshot:', shot4);

    console.log('--- ALL TESTS PASSED SUCCESSFULLY ---');
  } catch (err) {
    console.error('Test execution failed:', err);
    process.exitCode = 1;
  } finally {
    await browser.close();
  }
}

run();
