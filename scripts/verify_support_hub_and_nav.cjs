const puppeteer = require('puppeteer-core');
const path = require('path');

const CHROME_PATH = 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe';
const ARTIFACT_DIR = path.resolve('C:\\Users\\dhenp\\.gemini\\antigravity\\brain\\74eea9cb-9d1e-45ad-af1c-852fac63e935');

(async () => {
  const browser = await puppeteer.launch({
    executablePath: CHROME_PATH,
    headless: 'new',
    args: ['--no-sandbox', '--disable-setuid-sandbox', '--window-size=1280,900']
  });

  const page = await browser.newPage();
  await page.setViewport({ width: 1280, height: 900 });

  // 1. Visit Support Hub directly with Dhen and poop profiles
  console.log('Navigating to Support Hub...');
  await page.goto('http://localhost:3000/?role=caregiver', { waitUntil: 'networkidle2', timeout: 30000 });
  await new Promise(r => setTimeout(r, 1500));

  // Seed sample messages for Dhen
  await page.evaluate(() => {
    try {
      const activeProfile = localStorage.getItem('beeyou_active_profile_id') || 'default';
      const key = `beeyou_support_chat_feed_${activeProfile}`;
      const existing = [
        {
          id: 'alert-1',
          type: 'alert',
          senderRole: 'child',
          senderName: 'Dhen',
          text: 'Sensory Overload — Took a break with noise-canceling headphones',
          alertStatus: 'resolved',
          timestamp: new Date(Date.now() - 25 * 60000).toISOString()
        },
        {
          id: 'msg-1',
          type: 'message',
          senderRole: 'child',
          senderName: 'Dhen',
          text: 'Feeling much better now! Starting reading time.',
          timestamp: new Date(Date.now() - 15 * 60000).toISOString()
        },
        {
          id: 'msg-2',
          type: 'message',
          senderRole: 'caregiver',
          senderName: 'Support Hub',
          text: 'Proud of you for taking a break when you needed it!',
          timestamp: new Date(Date.now() - 5 * 60000).toISOString()
        }
      ];
      localStorage.setItem(key, JSON.stringify(existing));
    } catch (e) {
      console.error(e);
    }
  });

  await page.reload({ waitUntil: 'networkidle2' });
  await new Promise(r => setTimeout(r, 1500));

  const hubScreenshot = path.join(ARTIFACT_DIR, 'support_hub_messaging_inbox_live.png');
  await page.screenshot({ path: hubScreenshot, fullPage: false });
  console.log('Saved:', hubScreenshot);

  // 2. Open Profile Switcher Modal from Support Hub
  console.log('Opening Switcher modal in Support Hub...');
  await page.evaluate(() => {
    const btns = Array.from(document.querySelectorAll('button'));
    const sw = btns.find(b => b.textContent && b.textContent.includes('Switch'));
    if (sw) sw.click();
  });
  await new Promise(r => setTimeout(r, 1000));
  const switchModalScreenshot = path.join(ARTIFACT_DIR, 'support_hub_switcher_supporting_mode.png');
  await page.screenshot({ path: switchModalScreenshot, fullPage: false });
  console.log('Saved:', switchModalScreenshot);

  // Close modal
  await page.keyboard.press('Escape');
  await new Promise(r => setTimeout(r, 500));

  // 3. Switch to Main App to verify Greek Routine Pills
  console.log('Switching to main app in Greek to test routine pills...');
  await page.goto('http://localhost:3000/?lang=el&view=my-routine', { waitUntil: 'networkidle2' });
  await new Promise(r => setTimeout(r, 1500));

  // Also trigger navigation to routine view if not already there
  await page.evaluate(() => {
    window.dispatchEvent(new CustomEvent('beeyou_navigate', { detail: { view: 'my-routine' } }));
    // If navigation state is handled via localStorage:
    try {
      localStorage.setItem('beeyou_child_view', 'my-routine');
    } catch {}
  });
  await page.reload({ waitUntil: 'networkidle2' });
  await new Promise(r => setTimeout(r, 1500));

  // Set mobile viewport 420x800
  await page.setViewport({ width: 420, height: 800 });
  await new Promise(r => setTimeout(r, 1000));
  const greekRoutineScreenshot = path.join(ARTIFACT_DIR, 'greek_routine_pills_fixed.png');
  await page.screenshot({ path: greekRoutineScreenshot, fullPage: false });
  console.log('Saved:', greekRoutineScreenshot);

  // Set tablet viewport 768x900
  await page.setViewport({ width: 768, height: 900 });
  await new Promise(r => setTimeout(r, 1000));
  const greekRoutineTabletScreenshot = path.join(ARTIFACT_DIR, 'greek_routine_pills_tablet_fixed.png');
  await page.screenshot({ path: greekRoutineTabletScreenshot, fullPage: false });
  console.log('Saved:', greekRoutineTabletScreenshot);

  // 4. Open WhosUsingModal in Main App to verify "Support Hub" tile and text
  console.log('Opening WhosUsingModal from main app...');
  await page.evaluate(() => {
    // Make sure we are not in caregiver mode
    sessionStorage.removeItem('beeyou_active_device_view');
    localStorage.removeItem('beeyou_active_device_view');
    window.dispatchEvent(new CustomEvent('beeyou_open_whos_using'));
  });
  await new Promise(r => setTimeout(r, 1000));
  const mainAppSwitcherScreenshot = path.join(ARTIFACT_DIR, 'main_app_support_hub_tile.png');
  await page.screenshot({ path: mainAppSwitcherScreenshot, fullPage: false });
  console.log('Saved:', mainAppSwitcherScreenshot);

  await browser.close();
  console.log('All screenshots captured successfully!');
})();
