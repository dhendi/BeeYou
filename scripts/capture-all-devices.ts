import puppeteer from 'puppeteer-core';
import path from 'path';

const ARTIFACT_DIR = 'C:/Users/dhenp/.gemini/antigravity/brain/74eea9cb-9d1e-45ad-af1c-852fac63e935';
const EDGE_PATH = 'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe';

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
  const message = `${sub.tier}|${sub.status}|${sub.billingCycle}|${sub.expiresAt}|${sub.storeProvider}|none|by_entitlement_v1_8f93a1c94b2`;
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
  (sub as any).entitlementSignature = `by_sig_v1_${part1}${part2}${part3}${part4}`;
  (sub as any).lastVerifiedAt = new Date().toISOString();
  return JSON.stringify(sub);
}

async function run() {
  const browser = await puppeteer.launch({
    executablePath: EDGE_PATH,
    headless: true,
    args: ['--no-sandbox', '--disable-setuid-sandbox']
  });

  const page = await browser.newPage();

  const initChildStorage = async () => {
    await page.evaluate(() => {
      localStorage.clear();
      sessionStorage.clear();
      localStorage.setItem('beeyou_onboarding_completed', 'true');
      localStorage.setItem('beeyou_schedule_setup_completed', 'true');
      localStorage.setItem('beeyou_schedule_setup_dismissed', 'true');
      localStorage.setItem('beeyou_app_state_v1', JSON.stringify({
        childProfile: { name: 'Dee', ageGroup: 'kid' },
        settings: {
          language: 'en',
          voicePersona: 'system',
          voiceRate: 1.0,
          voicePitch: 1.0,
          features: { aacCommunication: true, aac: true }
        }
      }));
      localStorage.setItem('beeyou_user_role', 'child_dependent');
      localStorage.setItem('beeyou_active_device_view', 'child');
      sessionStorage.setItem('beeyou_active_device_view', 'child');
      localStorage.setItem('beeyou_aac_prompt_completed', 'true');
      localStorage.setItem('beeyou_aac_enabled', 'true');
    });
  };

  const initCaregiverStorage = async () => {
    const sub = getSignedPremiumSub();
    await page.evaluate((subJson) => {
      localStorage.clear();
      sessionStorage.clear();
      localStorage.setItem('beeyou_onboarding_completed', 'true');
      localStorage.setItem('beeyou_schedule_setup_completed', 'true');
      localStorage.setItem('beeyou_schedule_setup_dismissed', 'true');
      localStorage.setItem('beeyou_subscription', subJson);
      localStorage.setItem('beeyou_user_role', 'caregiver');
      localStorage.setItem('beeyou_active_device_view', 'caregiver');
      sessionStorage.setItem('beeyou_active_device_view', 'caregiver');
      localStorage.setItem('beeyou_parent_pin_verified', 'true');
      localStorage.setItem('beeyou_voice_persona', 'system');
    }, sub);
  };

  // 1. Mobile AAC View (390x844)
  console.log('1. Capturing Mobile AAC View...');
  await page.setViewport({ width: 390, height: 844, deviceScaleFactor: 2 });
  await page.goto('http://localhost:4173', { waitUntil: 'domcontentloaded' });
  await initChildStorage();
  await page.goto('http://localhost:4173/?mode=child&view=aac', { waitUntil: 'networkidle2' });
  await new Promise((r) => setTimeout(r, 1200));

  // Add words to sentence strip to verify zero scrollbar
  await page.evaluate(() => {
    const buttons = Array.from(document.querySelectorAll('button'));
    const iTile = buttons.find(b => (b as HTMLElement).innerText && (b as HTMLElement).innerText.includes('I\nPERSON') || (b as HTMLElement).innerText.trim() === 'I');
    if (iTile) (iTile as HTMLElement).click();
  });
  await new Promise((r) => setTimeout(r, 500));

  await page.screenshot({
    path: path.join(ARTIFACT_DIR, 'live_mobile_aac_no_scroll.png'),
    fullPage: false
  });
  console.log('Saved live_mobile_aac_no_scroll.png');

  // 2. Open Intent Dropdown on Mobile
  console.log('2. Opening Intent Dropdown...');
  await page.evaluate(() => {
    const allBtns = Array.from(document.querySelectorAll('button'));
    const intentBtn = allBtns.find(b => b.title && b.title.includes('Intent'));
    if (intentBtn) (intentBtn as HTMLElement).click();
  });
  await new Promise((r) => setTimeout(r, 600));

  await page.screenshot({
    path: path.join(ARTIFACT_DIR, 'live_intent_dropdown_open.png'),
    fullPage: false
  });
  console.log('Saved live_intent_dropdown_open.png');

  // Close intent dropdown and collapse ribbon with ^
  console.log('3. Collapsing ribbon with ^...');
  await page.evaluate(() => {
    // Click outside to close menu
    document.body.click();
  });
  await new Promise((r) => setTimeout(r, 300));

  await page.evaluate(() => {
    const allBtns = Array.from(document.querySelectorAll('button'));
    const chevronBtn = allBtns.find(b => b.title && b.title.includes('Minimize predictions'));
    if (chevronBtn) (chevronBtn as HTMLElement).click();
  });
  await new Promise((r) => setTimeout(r, 600));

  await page.screenshot({
    path: path.join(ARTIFACT_DIR, 'live_aac_ribbon_collapsed.png'),
    fullPage: false
  });
  console.log('Saved live_aac_ribbon_collapsed.png');

  // 4. Mobile AAC Edit Mode (Zero ChildNavBar Overlap, Drag & Drop Active)
  console.log('4. Entering Edit Mode...');
  // Reload clean child AAC page
  await page.goto('http://localhost:4173/?mode=child&view=aac', { waitUntil: 'networkidle2' });
  await new Promise((r) => setTimeout(r, 600));

  // Open Tools -> Customize & Rearrange
  await page.evaluate(() => {
    const toolsBtn = Array.from(document.querySelectorAll('button')).find(b => (b as HTMLElement).innerText && (b as HTMLElement).innerText.includes('Tools'));
    if (toolsBtn) (toolsBtn as HTMLElement).click();
  });
  await new Promise((r) => setTimeout(r, 600));

  await page.evaluate(() => {
    const editBtn = Array.from(document.querySelectorAll('button')).find(b => (b as HTMLElement).innerText && (b as HTMLElement).innerText.includes('Customize & Rearrange'));
    if (editBtn) (editBtn as HTMLElement).click();
  });
  await new Promise((r) => setTimeout(r, 800));

  await page.screenshot({
    path: path.join(ARTIFACT_DIR, 'live_mobile_aac_edit_mode.png'),
    fullPage: false
  });
  console.log('Saved live_mobile_aac_edit_mode.png');

  // 5. Mobile AAC Voice Settings Modal
  console.log('5. Capturing Voice Settings Modal...');
  await page.evaluate(() => {
    const doneBtn = Array.from(document.querySelectorAll('button')).find(b => (b as HTMLElement).innerText && (b as HTMLElement).innerText.includes('Done Editing'));
    if (doneBtn) (doneBtn as HTMLElement).click();
  });
  await new Promise((r) => setTimeout(r, 500));

  await page.evaluate(() => {
    const toolsBtn = Array.from(document.querySelectorAll('button')).find(b => (b as HTMLElement).innerText && (b as HTMLElement).innerText.includes('Tools'));
    if (toolsBtn) (toolsBtn as HTMLElement).click();
  });
  await new Promise((r) => setTimeout(r, 600));

  await page.evaluate(() => {
    const voiceBtn = Array.from(document.querySelectorAll('button')).find(b => (b as HTMLElement).innerText && (b as HTMLElement).innerText.includes('Voice Settings'));
    if (voiceBtn) (voiceBtn as HTMLElement).click();
  });
  await new Promise((r) => setTimeout(r, 800));

  await page.screenshot({
    path: path.join(ARTIFACT_DIR, 'live_mobile_voice_settings_modal.png'),
    fullPage: false
  });
  console.log('Saved live_mobile_voice_settings_modal.png');

  // 6. Tablet AAC View (820x1180)
  console.log('6. Capturing Tablet AAC View (820x1180)...');
  await page.setViewport({ width: 820, height: 1180, deviceScaleFactor: 2 });
  await page.goto('http://localhost:4173', { waitUntil: 'domcontentloaded' });
  await initChildStorage();
  await page.goto('http://localhost:4173/?mode=child&view=aac', { waitUntil: 'networkidle2' });
  await new Promise((r) => setTimeout(r, 1200));

  await page.screenshot({
    path: path.join(ARTIFACT_DIR, 'live_tablet_aac_view.png'),
    fullPage: false
  });
  console.log('Saved live_tablet_aac_view.png');

  // 7. Desktop Caregiver Voice Studio (1280x850)
  console.log('7. Capturing Desktop Caregiver Voice Studio (1280x850)...');
  await page.setViewport({ width: 1280, height: 850, deviceScaleFactor: 1 });
  await page.goto('http://localhost:4173', { waitUntil: 'domcontentloaded' });
  await initCaregiverStorage();
  await page.goto('http://localhost:4173/?role=caregiver&tab=voice', { waitUntil: 'networkidle2' });
  await new Promise((r) => setTimeout(r, 1500));

  await page.evaluate(() => {
    const voiceTab = Array.from(document.querySelectorAll('button')).find(b => (b as HTMLElement).innerText && (b as HTMLElement).innerText.includes('Voice'));
    if (voiceTab) (voiceTab as HTMLElement).click();
  });
  await new Promise((r) => setTimeout(r, 800));

  await page.evaluate(() => {
    window.scrollBy(0, 480);
  });
  await new Promise((r) => setTimeout(r, 600));

  await page.screenshot({
    path: path.join(ARTIFACT_DIR, 'live_desktop_caregiver_voice_studio.png'),
    fullPage: false
  });
  console.log('Saved live_desktop_caregiver_voice_studio.png');

  await browser.close();
  console.log('All screenshots captured successfully!');
}

run().catch((err) => {
  console.error('Puppeteer execution error:', err);
  process.exit(1);
});
