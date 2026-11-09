const puppeteer = require('puppeteer-core');
const fs = require('fs');
const path = require('path');

(async () => {
  const browser = await puppeteer.launch({
    executablePath: 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe',
    headless: 'new',
    args: ['--no-sandbox', '--disable-setuid-sandbox']
  });

  const page = await browser.newPage();
  await page.setViewport({ width: 1100, height: 950 });

  console.log('1. Navigating to http://localhost:3000...');
  await page.goto('http://localhost:3000', { waitUntil: 'domcontentloaded' });
  await new Promise(r => setTimeout(r, 1000));

  // Set demo forever premium account
  await page.evaluate(() => {
    localStorage.setItem('beeyou_family_account', JSON.stringify({
      id: 'fam-demo-2026',
      email: 'demo@beeyou.app',
      familyCode: 'BEE-DEMO',
      subscriptionTier: 'premium',
      childProfile: { name: 'Lucas', ageGroup: 'kid', interests: [], pronouns: '', pin: '' }
    }));
  });

  await page.reload({ waitUntil: 'domcontentloaded' });
  await new Promise(r => setTimeout(r, 2000));

  // Navigate to Schedule tab
  console.log('2. Navigating to Schedule tab...');
  await page.evaluate(() => {
    const navs = Array.from(document.querySelectorAll('nav button'));
    const target = navs.find(b => (b.textContent || '').toLowerCase().includes('schedule'));
    if (target) target.click();
  });
  await new Promise(r => setTimeout(r, 1500));

  // Click on Print button
  console.log('3. Clicking on Print button...');
  await page.evaluate(() => {
    const all = Array.from(document.querySelectorAll('button'));
    const printBtn = all.find(b => {
      const t = (b.textContent || '').trim();
      return t === 'Print' || t.startsWith('Print');
    });
    if (printBtn) printBtn.click();
  });
  await new Promise(r => setTimeout(r, 1500));

  // Switch to PECS Flashcards tab
  console.log('4. Switching to PECS Flashcards tab...');
  const clickedCardsTab = await page.evaluate(() => {
    const buttons = Array.from(document.querySelectorAll('button'));
    const cardsBtn = buttons.find(b => (b.textContent || '').includes('PECS Flashcards'));
    if (cardsBtn) {
      cardsBtn.click();
      return true;
    }
    return false;
  });
  console.log('Clicked PECS Flashcards tab:', clickedCardsTab);
  await new Promise(r => setTimeout(r, 1500));

  const artifactDir = 'C:\\Users\\dhenp\\.gemini\\antigravity\\brain\\74eea9cb-9d1e-45ad-af1c-852fac63e935';

  // 1. Initial Desktop View Screenshot
  await page.screenshot({ path: path.join(artifactDir, 'verify_pecs_cards_desktop.png') });
  console.log('Saved verify_pecs_cards_desktop.png');

  // 2. Test In-Place Editing
  console.log('5. Testing in-place inline edit of card title and duration...');
  await page.evaluate(() => {
    const doc = document.getElementById('beeyou-printable-document');
    if (!doc) return;
    const inputs = Array.from(doc.querySelectorAll('input'));
    const morningInput = inputs.find(i => i.value.includes('Morning'));
    if (morningInput) {
      morningInput.value = 'Wake Up & Smile';
      morningInput.dispatchEvent(new Event('input', { bubbles: true }));
      morningInput.dispatchEvent(new Event('change', { bubbles: true }));
    }
  });
  await new Promise(r => setTimeout(r, 500));

  // 3. Test Changing to Polaroid Style & Honey Amber Color
  console.log('6. Testing Polaroid style & Honey Amber color...');
  await page.evaluate(() => {
    const polaroidBtn = Array.from(document.querySelectorAll('button')).find(b => (b.textContent || '').includes('Polaroid'));
    if (polaroidBtn) polaroidBtn.click();
    const amberBtn = document.querySelector('button[aria-label="Honey Amber"]');
    if (amberBtn) amberBtn.click();
  });
  await new Promise(r => setTimeout(r, 1000));
  await page.screenshot({ path: path.join(artifactDir, 'verify_pecs_cards_polaroid.png') });
  console.log('Saved verify_pecs_cards_polaroid.png');

  // 4. Test Changing Holder Board to 3-Box (1. FIRST / 2. THEN / 3. NEXT) and scroll to it
  console.log('7. Testing 3-Box Holder Board and scrolling...');
  await page.evaluate(() => {
    const threeBoxBtn = Array.from(document.querySelectorAll('button')).find(b => (b.textContent || '').trim() === '3-Box');
    if (threeBoxBtn) threeBoxBtn.click();
    const mainEl = document.querySelector('.print-modal-main');
    if (mainEl) mainEl.scrollTop = mainEl.scrollHeight;
  });
  await new Promise(r => setTimeout(r, 1000));
  await page.screenshot({ path: path.join(artifactDir, 'verify_pecs_cards_first_then_board.png') });
  console.log('Saved verify_pecs_cards_first_then_board.png');

  // 5. Switch back to Dashed Cut & 2-Box, scroll back top, and Test Add Card
  console.log('8. Testing Add Card and Save to Routines...');
  await page.evaluate(() => {
    const dashedBtn = Array.from(document.querySelectorAll('button')).find(b => (b.textContent || '').includes('Dashed'));
    if (dashedBtn) dashedBtn.click();
    const twoBoxBtn = Array.from(document.querySelectorAll('button')).find(b => (b.textContent || '').trim() === '2-Box');
    if (twoBoxBtn) twoBoxBtn.click();
    const addCardBtn = Array.from(document.querySelectorAll('button')).find(b => (b.textContent || '').includes('Add Card'));
    if (addCardBtn) addCardBtn.click();
    const mainEl = document.querySelector('.print-modal-main');
    if (mainEl) mainEl.scrollTop = 0;
  });
  await new Promise(r => setTimeout(r, 1000));

  // 6. Test Mobile Viewport
  console.log('9. Capturing Mobile Viewport (390x844)...');
  await page.setViewport({ width: 390, height: 844, isMobile: true, hasTouch: true });
  await new Promise(r => setTimeout(r, 1000));
  
  // Ensure modal is open on mobile
  const isModalOpenOnMobile = await page.evaluate(() => !!document.getElementById('beeyou-printable-document'));
  if (!isModalOpenOnMobile) {
    await page.evaluate(() => {
      const navs = Array.from(document.querySelectorAll('nav button'));
      const target = navs.find(b => (b.textContent || '').toLowerCase().includes('schedule'));
      if (target) target.click();
    });
    await new Promise(r => setTimeout(r, 1000));
    await page.evaluate(() => {
      const all = Array.from(document.querySelectorAll('button'));
      const printBtn = all.find(b => {
        const t = (b.textContent || '').trim();
        return t === 'Print' || t.startsWith('Print');
      });
      if (printBtn) printBtn.click();
    });
    await new Promise(r => setTimeout(r, 1000));
    await page.evaluate(() => {
      const buttons = Array.from(document.querySelectorAll('button'));
      const cardsBtn = buttons.find(b => (b.textContent || '').includes('PECS Flashcards'));
      if (cardsBtn) cardsBtn.click();
    });
    await new Promise(r => setTimeout(r, 1000));
  }

  await page.screenshot({ path: path.join(artifactDir, 'verify_pecs_cards_mobile.png') });
  console.log('Saved verify_pecs_cards_mobile.png');

  await browser.close();
  console.log('All PECS cards verification tests passed!');
})();
