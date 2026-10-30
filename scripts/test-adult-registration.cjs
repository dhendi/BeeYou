const puppeteer = require('puppeteer-core');
const path = require('path');
const fs = require('fs');

async function test() {
  const edgePath = 'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe';
  const chromePath = 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe';
  const executablePath = fs.existsSync(chromePath) ? chromePath : edgePath;

  console.log('1. Launching browser...');
  const browser = await puppeteer.launch({
    executablePath,
    headless: true,
    args: ['--no-sandbox', '--disable-setuid-sandbox']
  });

  const page = await browser.newPage();
  await page.setViewport({ width: 1280, height: 900 });

  // Pre-seed localStorage so it's a kid profile with a pin set
  await page.evaluateOnNewDocument(() => {
    localStorage.setItem('beeyou_onboarding_completed', 'true');
    localStorage.setItem('beeyou_user_role', 'child');
    localStorage.setItem('beeyou_child_profile', JSON.stringify({
      name: 'Kiddo',
      ageGroup: 'kid'
    }));
    localStorage.setItem('beeyou_settings', JSON.stringify({
      pin: '1234'
    }));
    localStorage.setItem('beeyou_premium_entitlement', JSON.stringify({
      isLifetime: true,
      tier: 'lifetime',
      expiry: null
    }));
  });

  console.log('2. Navigating to preview daemon...');
  await page.goto('http://127.0.0.1:4173/', { waitUntil: 'networkidle2', timeout: 30000 });
  await new Promise(r => setTimeout(r, 2000));

  console.log('3. Clicking Hub button in header to open PIN modal...');
  const clickedHub = await page.evaluate(() => {
    const hubBtn = document.querySelector('button[aria-label="Caregiver Hub"]');
    if (hubBtn) {
      hubBtn.click();
      return true;
    }
    return false;
  });
  console.log('Hub button clicked:', clickedHub);
  await new Promise(r => setTimeout(r, 1500));

  console.log('4. Clicking Family Account Login & Sync button inside PIN modal...');
  const clickedFamilyAuth = await page.evaluate(() => {
    const buttons = Array.from(document.querySelectorAll('button'));
    const btn = buttons.find(b => b.textContent && b.textContent.includes('Family Account'));
    if (btn) {
      btn.click();
      return true;
    }
    return false;
  });
  console.log('Family Account button clicked:', clickedFamilyAuth);
  await new Promise(r => setTimeout(r, 1500));

  console.log('5. Clicking Create New Family tab in Family Auth Modal...');
  const clickedRegTab = await page.evaluate(() => {
    const buttons = Array.from(document.querySelectorAll('button'));
    const btn = buttons.find(b => b.textContent && b.textContent.includes('Create New Family'));
    if (btn) {
      btn.click();
      return true;
    }
    return false;
  });
  console.log('Create New Family tab clicked:', clickedRegTab);
  await new Promise(r => setTimeout(r, 1500));

  // Check default Kid state
  console.log('6. Checking default (Kid) state...');
  const kidState = await page.evaluate(() => {
    const rawLabels = Array.from(document.querySelectorAll('label')).map(l => l.innerText.trim());
    const lowerLabels = rawLabels.map(l => l.toLowerCase());
    return {
      rawLabels,
      hasCaregiver: lowerLabels.some(l => l.includes('caregiver name')),
      hasChildName: lowerLabels.some(l => l.includes("child's name") || l.includes("child’s name")),
      hasRole: lowerLabels.some(l => l.includes('caregiver role')),
      buttonText: Array.from(document.querySelectorAll('button[type="submit"]')).map(b => b.innerText.trim())[0] || ''
    };
  });
  console.log('Kid state check:', kidState);

  // Switch to Adult (18+)
  console.log('7. Selecting Adult (18+)...');
  await page.select('#reg-age-group', 'adult');
  await new Promise(r => setTimeout(r, 1000));

  const adultState = await page.evaluate(() => {
    const rawLabels = Array.from(document.querySelectorAll('label')).map(l => l.innerText.trim());
    const lowerLabels = rawLabels.map(l => l.toLowerCase());
    const hasCaregiver = lowerLabels.some(l => l.includes('caregiver name'));
    const hasCaregiverRole = lowerLabels.some(l => l.includes('caregiver role'));
    const hasYourName = lowerLabels.some(l => l.includes('your name'));
    const bodyText = document.body.innerText;
    const hasConsent18 = bodyText.includes('Verified Age & Safety Compliance (18+)');
    const buttonText = Array.from(document.querySelectorAll('button[type="submit"]')).map(b => b.innerText.trim())[0] || '';
    return {
      rawLabels,
      hasCaregiver,
      hasCaregiverRole,
      hasYourName,
      hasConsent18,
      buttonText
    };
  });

  console.log('Adult state check:', adultState);

  // Verify requirements
  if (adultState.hasCaregiver) throw new Error('Caregiver Name should NOT be displayed when Adult (18+) is selected!');
  if (adultState.hasCaregiverRole) throw new Error('Caregiver Role should NOT be displayed when Adult (18+) is selected!');
  if (!adultState.hasYourName) throw new Error('Your Name field must be displayed for Adult!');
  if (!adultState.hasConsent18) throw new Error('Adult consent text (18+) must be displayed!');
  if (adultState.buttonText !== 'Create Your Account') throw new Error(`Submit button text expected "Create Your Account", got "${adultState.buttonText}"`);

  const screenshotPath = 'C:\\Users\\dhenp\\.gemini\\antigravity\\brain\\74eea9cb-9d1e-45ad-af1c-852fac63e935\\adult_registration_verified.png';
  await page.screenshot({ path: screenshotPath });
  console.log('Saved adult registration screenshot to:', screenshotPath);

  // Switch back to Kid (Ages 4-11)
  console.log('8. Switching back to Kid (Ages 4-11)...');
  await page.select('#reg-age-group', 'kid');
  await new Promise(r => setTimeout(r, 1000));

  const kidRecheck = await page.evaluate(() => {
    const rawLabels = Array.from(document.querySelectorAll('label')).map(l => l.innerText.trim());
    const lowerLabels = rawLabels.map(l => l.toLowerCase());
    const hasCaregiver = lowerLabels.some(l => l.includes('caregiver name'));
    const hasChildName = lowerLabels.some(l => l.includes("child's name") || l.includes("child’s name"));
    const buttonText = Array.from(document.querySelectorAll('button[type="submit"]')).map(b => b.innerText.trim())[0] || '';
    return { hasCaregiver, hasChildName, buttonText };
  });
  console.log('Kid recheck state:', kidRecheck);

  if (!kidRecheck.hasCaregiver) throw new Error('Caregiver Name must reappear when Kid is selected!');
  if (!kidRecheck.hasChildName) throw new Error("Child's Name must reappear when Kid is selected!");
  if (kidRecheck.buttonText !== 'Create Shared Family Account') throw new Error('Button text should be "Create Shared Family Account" for Kid');

  await browser.close();
  console.log('ALL CHECKS PASSED PERFECTLY!');
}

test().catch(err => {
  console.error('Test error:', err);
  process.exit(1);
});
