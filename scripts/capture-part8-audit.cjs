const puppeteer = require('puppeteer-core');
const fs = require('fs');
const path = require('path');

const ARTIFACT_DIR = 'C:/Users/dhenp/.gemini/antigravity/brain/74eea9cb-9d1e-45ad-af1c-852fac63e935/part8_evidence';
const CHROME_PATH = 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe';
const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

if (!fs.existsSync(ARTIFACT_DIR)) {
  fs.mkdirSync(ARTIFACT_DIR, { recursive: true });
}

async function run() {
  console.log('=== STARTING COMPREHENSIVE PART 8 AUDIT CAPTURE ===');

  const browser = await puppeteer.launch({
    executablePath: CHROME_PATH,
    headless: 'new',
    args: ['--no-sandbox', '--disable-setuid-sandbox', '--use-gl=angle', '--use-angle=swiftshader']
  });

  const viewports = [
    { name: 'phone_compact', width: 360, height: 780, isMobile: true, hasTouch: true },
    { name: 'iphone_portrait', width: 393, height: 852, isMobile: true, hasTouch: true },
    { name: 'phone_landscape', width: 852, height: 393, isMobile: true, hasTouch: true },
    { name: 'ipad_portrait', width: 820, height: 1180, isMobile: false, hasTouch: true },
    { name: 'ipad_landscape', width: 1180, height: 820, isMobile: false, hasTouch: true },
  ];

  for (const vp of viewports) {
    console.log(`\n========================================`);
    console.log(` AUDITING VIEWPORT: ${vp.name} (${vp.width}x${vp.height})`);
    console.log(`========================================`);

    const page = await browser.newPage();
    await page.setViewport({
      width: vp.width,
      height: vp.height,
      deviceScaleFactor: 2,
      isMobile: vp.isMobile,
      hasTouch: vp.hasTouch
    });

    await page.evaluateOnNewDocument(() => {
      localStorage.setItem('beeyou_onboarding_completed', 'true');
      localStorage.setItem('beeyou_aac_prompt_completed', 'true');
      localStorage.setItem('beeyou_parental_pin_v1', '1234');
      localStorage.setItem('beeyou_app_mode', 'child');
      localStorage.setItem('beeyou_active_tab', 'me');
      localStorage.setItem('beeyou_user_persona', 'teen');
      localStorage.setItem('beeyou_me_customized', 'true');
      localStorage.setItem('beeyou_me_cards_config_v1', JSON.stringify([
        { id: 'about-me', enabled: true },
        { id: 'medications', enabled: true },
        { id: 'cycle-tracker', enabled: true },
        { id: 'evening-reflection', enabled: true },
        { id: 'spoon-budget', enabled: true }
      ]));
      localStorage.setItem('beeyou_medications_v1', JSON.stringify([
        {
          id: 'med-1',
          name: 'Methylphenidate ER',
          dosage: '18mg',
          unit: 'capsule',
          times: ['08:00'],
          frequency: 'daily',
          totalQuantity: 28,
          instructions: 'Take with breakfast and a glass of water',
          active: true
        },
        {
          id: 'med-2',
          name: 'Melatonin',
          dosage: '3mg',
          unit: 'tablet',
          times: ['20:30'],
          frequency: 'daily',
          totalQuantity: 4,
          instructions: 'Take 30 mins before sleep',
          active: true
        }
      ]));
      localStorage.setItem('beeyou_cycle_settings_v1', JSON.stringify({
        averageCycleLength: 28,
        averagePeriodLength: 5,
        lastPeriodStartDate: '2026-11-01',
        discreetMode: false,
        trackSensoryAmplification: true
      }));
      localStorage.setItem('beeyou_spoon_entries_v1', JSON.stringify([
        {
          id: 'spoon-today',
          date: new Date().toISOString().split('T')[0],
          totalSpoons: 12,
          usedSpoons: 5,
          activityLog: [
            { label: 'Morning routine & shower', cost: 2, emoji: '' },
            { label: 'School / work', cost: 3, emoji: '' }
          ]
        }
      ]));
      localStorage.setItem('beeyou_child_profile', JSON.stringify({
        name: 'Alex',
        aboutMe: {
          conditions: ['Autism Spectrum', 'Sensory Sensitivity'],
          communicationTips: ['I use AAC to communicate. Give me 10s to reply.'],
          sensorySensitivities: ['Loud sudden alarms', 'Bright fluorescent lights'],
          comfortsAndLikes: ['Noise-cancelling headphones', 'Drawing'],
          allergiesOrMedical: ['Peanut allergy (Carry EpiPen)'],
          bloodType: 'O+',
          emergencyContacts: [
            { id: 'ec-1', name: 'Sarah (Mom)', relationship: 'Primary Caregiver', phone: '(555) 234-5678', isPrimary: true }
          ],
          speechSummary: 'Hello! My name is Alex. I communicate using this tablet.'
        }
      }));
    });

    await page.goto('http://127.0.0.1:3000/?view=me', { waitUntil: 'networkidle2' });
    await sleep(900);

    // 1. Capture MeView hub
    await page.screenshot({ path: path.join(ARTIFACT_DIR, `${vp.name}_01_me_hub.png`) });
    console.log(`Saved ${vp.name}_01_me_hub.png`);

    // Helper to click card by substring
    const clickCard = async (pattern) => {
      return await page.evaluate((pat) => {
        const regex = new RegExp(pat, 'i');
        const cards = Array.from(document.querySelectorAll('button')).filter(b => b.querySelector('h3'));
        const target = cards.find(c => regex.test(c.innerText));
        if (target) {
          target.click();
          return true;
        }
        return false;
      }, pattern);
    };

    // Helper to click any button by text/aria
    const clickElement = async (selectorOrText) => {
      return await page.evaluate((txt) => {
        const all = Array.from(document.querySelectorAll('button, [role="button"], a, input[type="submit"]'));
        const found = all.find(el => (el.innerText || '').toLowerCase().includes(txt.toLowerCase()) || el.getAttribute('aria-label')?.toLowerCase()?.includes(txt.toLowerCase()));
        if (found) {
          found.click();
          return true;
        }
        return false;
      }, selectorOrText);
    };

    // 2. About Me ID Modal
    console.log('-> Opening About Me ID Modal...');
    if (await clickCard('Advocacy|About Me|Digital ID')) {
      await sleep(700);
      await page.screenshot({ path: path.join(ARTIFACT_DIR, `${vp.name}_02_about_me_modal.png`) });
      console.log(`Saved ${vp.name}_02_about_me_modal.png`);

      // Wallet View
      if (await clickElement('Wallet Card')) {
        await sleep(400);
        await page.screenshot({ path: path.join(ARTIFACT_DIR, `${vp.name}_03_about_me_wallet.png`) });
        console.log(`Saved ${vp.name}_03_about_me_wallet.png`);
        await clickElement('Detailed');
        await sleep(300);
      }

      // Close modal
      await page.evaluate(() => {
        const btn = document.querySelector('button[title*="Close"]');
        if (btn) btn.click();
      });
      await sleep(500);
    }

    // 3. Medication Reminders Modal
    console.log('-> Opening Medication Reminders Modal...');
    if (await clickCard('Medications')) {
      await sleep(700);
      await page.screenshot({ path: path.join(ARTIFACT_DIR, `${vp.name}_04_medication_schedule.png`) });
      console.log(`Saved ${vp.name}_04_medication_schedule.png`);

      // Inventory tab
      if (await clickElement('Inventory')) {
        await sleep(400);
        await page.screenshot({ path: path.join(ARTIFACT_DIR, `${vp.name}_05_medication_inventory.png`) });
        console.log(`Saved ${vp.name}_05_medication_inventory.png`);
      }

      // Close modal
      await page.evaluate(() => {
        const btn = document.querySelector('button[title="Close"]');
        if (btn) btn.click();
      });
      await sleep(500);
    }

    // 4. Cycle Tracker Modal
    console.log('-> Opening Cycle Tracker Modal...');
    if (await clickCard('Cycle & Hormonal')) {
      await sleep(700);
      await page.screenshot({ path: path.join(ARTIFACT_DIR, `${vp.name}_06_cycle_summary.png`) });
      console.log(`Saved ${vp.name}_06_cycle_summary.png`);

      // Log tab
      if (await clickElement('Log Today')) {
        await sleep(400);
        await page.screenshot({ path: path.join(ARTIFACT_DIR, `${vp.name}_07_cycle_log.png`) });
        console.log(`Saved ${vp.name}_07_cycle_log.png`);
      }

      // Close modal
      await page.evaluate(() => {
        const btn = document.querySelector('button[title="Close"]');
        if (btn) btn.click();
      });
      await sleep(500);
    }

    // 5. Spoon Theory Modal
    console.log('-> Opening Spoon Theory Modal...');
    if (await clickCard('Spoon Theory')) {
      await sleep(700);
      await page.screenshot({ path: path.join(ARTIFACT_DIR, `${vp.name}_08_spoon_budget.png`) });
      console.log(`Saved ${vp.name}_08_spoon_budget.png`);

      // Close modal
      await page.evaluate(() => {
        const btn = document.querySelector('button[aria-label*="Close daily energy budget"]');
        if (btn) btn.click();
      });
      await sleep(500);
    }

    // 6. Daily Recollection Modal
    console.log('-> Opening Evening Reflection Modal...');
    if (await clickCard('Evening Reflection')) {
      await sleep(700);
      await page.screenshot({ path: path.join(ARTIFACT_DIR, `${vp.name}_09_daily_recollection.png`) });
      console.log(`Saved ${vp.name}_09_daily_recollection.png`);

      // Close modal
      await page.evaluate(() => {
        const btn = document.querySelector('button[aria-label="Close"]');
        if (btn) btn.click();
      });
      await sleep(500);
    }

    await page.close();
  }

  await browser.close();
  console.log('=== PART 8 AUDIT CAPTURE COMPLETE ===');
}

run().catch(err => {
  console.error('Audit Capture Error:', err);
  process.exit(1);
});
