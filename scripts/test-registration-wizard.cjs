const puppeteer = require('puppeteer-core');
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

  await page.evaluateOnNewDocument(() => {
    localStorage.setItem('beeyou_onboarding_completed', 'true');
    localStorage.setItem('beeyou_user_role', 'child');
    localStorage.setItem('beeyou_settings', JSON.stringify({ pin: '1234' }));
    localStorage.setItem('beeyou_premium_entitlement', JSON.stringify({
      isLifetime: true,
      tier: 'lifetime',
      expiry: null
    }));
  });

  console.log('2. Navigating to preview daemon...');
  await page.goto('http://127.0.0.1:4173/', { waitUntil: 'networkidle2', timeout: 30000 });
  await new Promise(r => setTimeout(r, 2000));

  console.log('3. Opening Family Auth Modal...');
  await page.evaluate(() => {
    document.querySelector('button[aria-label="Caregiver Hub"]').click();
  });
  await new Promise(r => setTimeout(r, 1000));

  await page.evaluate(() => {
    const buttons = Array.from(document.querySelectorAll('button'));
    const btn = buttons.find(b => b.textContent && b.textContent.includes('Family Account'));
    if (btn) btn.click();
  });
  await new Promise(r => setTimeout(r, 1200));

  console.log('4. Switching to Register tab...');
  await page.evaluate(() => {
    const buttons = Array.from(document.querySelectorAll('button'));
    const regTab = buttons.find(b => b.textContent && (b.textContent.includes('Create New Family') || b.textContent.includes('Create Account')));
    if (regTab) regTab.click();
  });
  await new Promise(r => setTimeout(r, 1200));

  // STEP 1 VERIFICATION
  console.log('5. Verifying Step 1 (Account Credentials)...');
  const step1State = await page.evaluate(() => {
    const text = document.body.innerText;
    const hasStep1Badge = text.includes('Step 1 of 2');
    const hasEmailInput = !!document.querySelector('#reg-email');
    const hasPasswordInput = !!document.querySelector('#reg-password');
    const hasConfirmPasswordInput = !!document.querySelector('#reg-confirm-password');
    const hasNextBtn = !!document.querySelector('#btn-step1-next');
    // Crucial: PIN, Age Group, Names must NOT be in Step 1
    const hasPinInput = !!document.querySelector('#reg-pin-numeric');
    const hasAgeGroup = !!document.querySelector('#reg-age-group');
    const hasAdultName = !!document.querySelector('#reg-adult-name');
    const hasCaregiverName = !!document.querySelector('#reg-caregiver-name');

    return {
      hasStep1Badge,
      hasEmailInput,
      hasPasswordInput,
      hasConfirmPasswordInput,
      hasNextBtn,
      hasPinInput,
      hasAgeGroup,
      hasAdultName,
      hasCaregiverName
    };
  });

  console.log('Step 1 state check:', step1State);
  if (!step1State.hasStep1Badge) throw new Error('Step 1 badge not found!');
  if (!step1State.hasEmailInput || !step1State.hasPasswordInput || !step1State.hasConfirmPasswordInput) {
    throw new Error('Step 1 missing credential inputs!');
  }
  if (step1State.hasPinInput) throw new Error('PIN input must NOT exist on Step 1!');
  if (step1State.hasAgeGroup || step1State.hasAdultName || step1State.hasCaregiverName) {
    throw new Error('Profile fields must NOT exist on Step 1!');
  }

  const screenshotStep1 = 'C:\\Users\\dhenp\\.gemini\\antigravity\\brain\\74eea9cb-9d1e-45ad-af1c-852fac63e935\\reg_step1_account_verified.png';
  await page.screenshot({ path: screenshotStep1 });
  console.log('Saved Step 1 screenshot:', screenshotStep1);

  // Test Step 1 validation: invalid password match
  console.log('6. Testing Step 1 password mismatch validation...');
  await page.type('#reg-email', 'tester@beeyou.app');
  await page.type('#reg-password', 'SecretPassword123');
  await page.type('#reg-confirm-password', 'WrongPassword123');
  await page.evaluate(() => {
    document.querySelector('#btn-step1-next').click();
  });
  await new Promise(r => setTimeout(r, 800));

  const debugStep1 = await page.evaluate(() => {
    const errorEl = Array.from(document.querySelectorAll('div')).find(d => d.innerText && d.innerText.includes('Passwords do not match'));
    const allText = document.body.innerText;
    const emailVal = document.querySelector('#reg-email')?.value;
    const passVal = document.querySelector('#reg-password')?.value;
    const confVal = document.querySelector('#reg-confirm-password')?.value;
    return {
      hasError: !!errorEl || allText.includes('Passwords do not match'),
      emailVal,
      passVal,
      confVal,
      slice: allText.slice(0, 300)
    };
  });
  console.log('Debug step 1 validation:', debugStep1);
  if (!debugStep1.hasError) throw new Error('Password mismatch validation failed!');

  // Fix confirm password and proceed to Step 2
  console.log('7. Fixing password and advancing to Step 2...');
  await page.focus('#reg-confirm-password');
  await page.keyboard.down('Control');
  await page.keyboard.press('KeyA');
  await page.keyboard.up('Control');
  await page.keyboard.press('Backspace');
  await page.type('#reg-confirm-password', 'SecretPassword123');

  const beforeClick = await page.evaluate(() => {
    return {
      email: document.querySelector('#reg-email')?.value,
      pass: document.querySelector('#reg-password')?.value,
      conf: document.querySelector('#reg-confirm-password')?.value,
    };
  });
  console.log('Before click values:', beforeClick);

  await page.evaluate(() => {
    document.querySelector('#btn-step1-next').click();
  });
  await new Promise(r => setTimeout(r, 1200));

  const afterClick = await page.evaluate(() => {
    const errorEl = document.querySelector('.bg-rose-50');
    return {
      errorText: errorEl?.innerText || 'No error banner',
      bodyTextSnippet: document.body.innerText.slice(0, 400)
    };
  });
  console.log('After click status:', afterClick);

  // STEP 2 VERIFICATION
  console.log('8. Verifying Step 2 (Profile & Setup)...');
  const step2State = await page.evaluate(() => {
    const text = document.body.innerText;
    const hasStep2Badge = text.includes('Step 2 of 2');
    const hasAgeGroup = !!document.querySelector('#reg-age-group');
    const hasPinInput = !!document.querySelector('#reg-pin-numeric');
    const hasConsent = !!document.querySelector('#reg-consent-checkbox');
    const hasBackBtn = text.includes('Back to Account Details');
    const hasSubmitBtn = !!document.querySelector('button[type="submit"]');

    return {
      hasStep2Badge,
      hasAgeGroup,
      hasPinInput,
      hasConsent,
      hasBackBtn,
      hasSubmitBtn
    };
  });

  console.log('Step 2 state check:', step2State);
  if (!step2State.hasStep2Badge) throw new Error('Step 2 badge not found!');
  if (!step2State.hasAgeGroup) throw new Error('Age group selector missing on Step 2!');
  if (!step2State.hasPinInput) throw new Error('PIN input missing on Step 2!');
  if (!step2State.hasConsent) throw new Error('Consent checkbox missing on Step 2!');
  if (!step2State.hasBackBtn) throw new Error('Back to Account Details button missing on Step 2!');

  // Test Adult (18+) selection on Step 2
  console.log('9. Testing Adult (18+) selection on Step 2...');
  await page.select('#reg-age-group', 'adult');
  await new Promise(r => setTimeout(r, 800));

  const adultStep2 = await page.evaluate(() => {
    const text = document.body.innerText;
    const hasAdultName = !!document.querySelector('#reg-adult-name');
    const hasCaregiverName = !!document.querySelector('#reg-caregiver-name');
    const hasAdultConsent = text.includes('Verified Age & Safety Compliance (18+)');
    const submitBtnText = document.querySelector('button[type="submit"]').innerText.trim();

    return {
      hasAdultName,
      hasCaregiverName,
      hasAdultConsent,
      submitBtnText
    };
  });

  console.log('Adult on Step 2 check:', adultStep2);
  if (!adultStep2.hasAdultName) throw new Error('Adult name input missing for Adult (18+)!');
  if (adultStep2.hasCaregiverName) throw new Error('Caregiver name must NOT exist for Adult (18+)!');
  if (!adultStep2.hasAdultConsent) throw new Error('Adult consent text missing!');
  if (adultStep2.submitBtnText !== 'Complete & Create Account') {
    throw new Error(`Unexpected submit text: "${adultStep2.submitBtnText}"`);
  }

  const screenshotStep2 = 'C:\\Users\\dhenp\\.gemini\\antigravity\\brain\\74eea9cb-9d1e-45ad-af1c-852fac63e935\\reg_step2_profile_verified.png';
  await page.screenshot({ path: screenshotStep2 });
  console.log('Saved Step 2 screenshot:', screenshotStep2);

  // Test Back Button navigation
  console.log('10. Testing Back button returns to Step 1 with preserved values...');
  await page.evaluate(() => {
    const buttons = Array.from(document.querySelectorAll('button'));
    const backBtn = buttons.find(b => b.textContent && b.textContent.includes('Back to Account Details'));
    if (backBtn) backBtn.click();
  });
  await new Promise(r => setTimeout(r, 1000));

  const backCheck = await page.evaluate(() => {
    const text = document.body.innerText;
    const emailVal = document.querySelector('#reg-email')?.value;
    const passVal = document.querySelector('#reg-password')?.value;
    return {
      isBackOnStep1: text.includes('Step 1 of 2'),
      emailVal,
      hasPass: !!passVal
    };
  });

  console.log('Back button check:', backCheck);
  if (!backCheck.isBackOnStep1) throw new Error('Did not return to Step 1!');
  if (backCheck.emailVal !== 'tester@beeyou.app') throw new Error('Email value was lost upon back!');
  if (!backCheck.hasPass) throw new Error('Password value was lost upon back!');

  await browser.close();
  console.log('ALL PHASE 1 TWO-STEP REGISTRATION TESTS PASSED PERFECTLY!');
}

test().catch(err => {
  console.error('Test error:', err);
  process.exit(1);
});
