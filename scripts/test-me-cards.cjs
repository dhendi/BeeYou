const puppeteer = require('puppeteer-core');
const fs = require('fs');
const path = require('path');

const ARTIFACT_DIR = 'C:/Users/dhenp/.gemini/antigravity/brain/74eea9cb-9d1e-45ad-af1c-852fac63e935/part8_evidence';
const CHROME_PATH = 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe';
const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

async function run() {
  const browser = await puppeteer.launch({
    executablePath: CHROME_PATH,
    headless: 'new',
    args: ['--no-sandbox', '--disable-setuid-sandbox', '--use-gl=angle', '--use-angle=swiftshader']
  });

  const page = await browser.newPage();
  await page.setViewport({ width: 393, height: 852, deviceScaleFactor: 2, isMobile: true, hasTouch: true });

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
        totalQuantity: 6,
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
        usedSpoons: 4,
        activityLog: [
          { label: 'Morning routine & shower', cost: 2, emoji: '' },
          { label: 'Class presentation', cost: 2, emoji: '' }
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
  await sleep(1000);

  const cardsCount = await page.evaluate(() => {
    return Array.from(document.querySelectorAll('button')).filter(b => b.querySelector('h3')).length;
  });
  console.log('Cards count on MeView:', cardsCount);

  // Let's click the first card
  const clicked = await page.evaluate(() => {
    const card = Array.from(document.querySelectorAll('button')).find(b => b.innerText.includes('Advocacy') || b.innerText.includes('Medical ID'));
    if (card) {
      card.click();
      return true;
    }
    return false;
  });
  console.log('About Me card clicked:', clicked);
  await sleep(800);

  const modalOpen = await page.evaluate(() => {
    return !!document.querySelector('.fixed.inset-0');
  });
  console.log('Modal opened:', modalOpen);

  await browser.close();
}

run().catch(console.error);
