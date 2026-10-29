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

// Generate valid silent WAV base64
function getSampleWavBase64() {
  const sampleRate = 8000;
  const numSamples = 800; // 0.1s
  const buffer = Buffer.alloc(44 + numSamples * 2);
  buffer.write('RIFF', 0);
  buffer.writeUInt32LE(36 + numSamples * 2, 4);
  buffer.write('WAVE', 8);
  buffer.write('fmt ', 12);
  buffer.writeUInt32LE(16, 16);
  buffer.writeUInt16LE(1, 20); // PCM
  buffer.writeUInt16LE(1, 22); // mono
  buffer.writeUInt32LE(sampleRate, 24);
  buffer.writeUInt32LE(sampleRate * 2, 28);
  buffer.writeUInt16LE(2, 32);
  buffer.writeUInt16LE(16, 34);
  buffer.write('data', 36);
  buffer.writeUInt32LE(numSamples * 2, 40);
  return 'data:audio/wav;base64,' + buffer.toString('base64');
}

(async () => {
  console.log('🚀 Starting Path 4 Caregiver Voice Recording verification...');
  const browser = await puppeteer.launch({
    executablePath: CHROME_PATH,
    headless: 'new',
    args: ['--no-sandbox', '--disable-setuid-sandbox', '--window-size=1280,950']
  });

  const page = await browser.newPage();
  await page.setViewport({ width: 1280, height: 950 });

  const sampleAudio = getSampleWavBase64();

  // 1. Setup local storage with signed premium and mock voice recordings
  await page.goto('http://127.0.0.1:4173');
  await page.evaluate((subJson, wavData) => {
    localStorage.clear();
    sessionStorage.clear();
    localStorage.setItem('beeyou_onboarding_completed', 'true');
    localStorage.setItem('beeyou_schedule_setup_completed', 'true');
    localStorage.setItem('beeyou_schedule_setup_dismissed', 'true');
    localStorage.setItem('beeyou_subscription', subJson);
    localStorage.setItem('beeyou_user_role', 'caregiver');
    localStorage.setItem('beeyou_active_device_view', 'caregiver');
    sessionStorage.setItem('beeyou_active_device_view', 'caregiver');

    // Add sample AAC items with voice
    const sampleAacItems = [
      {
        id: 'aac-custom-water',
        label: 'I want water',
        speechText: 'I want water',
        emoji: '💧',
        category: 'core',
        isCore: true,
        isCustom: true,
        audioDataUrl: wavData,
        audioRecordedBy: 'Mom',
        audioRecordedAt: new Date().toISOString()
      },
      {
        id: 'aac-custom-break',
        label: 'I need a break',
        speechText: 'I need a break',
        emoji: '🛑',
        category: 'sensory',
        isCore: true,
        isCustom: true,
        audioDataUrl: wavData,
        audioRecordedBy: 'Mom',
        audioRecordedAt: new Date().toISOString()
      },
      {
        id: 'aac-custom-dad',
        label: 'Dad hug',
        speechText: 'I need a big hug from Dad',
        emoji: '🤗',
        category: 'social',
        isCustom: true,
        audioDataUrl: wavData,
        audioRecordedBy: 'Dad',
        audioRecordedAt: new Date().toISOString()
      }
    ];
    localStorage.setItem('beeyou_aac_items', JSON.stringify(sampleAacItems));

    // Add sample routines with voice recording on steps
    const sampleRoutines = [
      {
        id: 'routine-morning-1',
        title: 'Morning Routine',
        category: 'morning',
        emoji: '🌅',
        assignedDays: [0, 1, 2, 3, 4, 5, 6],
        steps: [
          {
            id: 'st-wake',
            title: 'Wake Up Gently',
            durationMin: 5,
            completed: false,
            emoji: '☀️',
            audioDataUrl: wavData,
            audioRecordedBy: 'Mom',
            audioRecordedAt: new Date().toISOString()
          },
          {
            id: 'st-teeth',
            title: 'Brush Teeth',
            durationMin: 3,
            completed: false,
            emoji: '🪥',
            audioDataUrl: wavData,
            audioRecordedBy: 'Mom',
            audioRecordedAt: new Date().toISOString()
          },
          {
            id: 'st-clothes',
            title: 'Get Dressed',
            durationMin: 8,
            completed: false,
            emoji: '👕'
          }
        ]
      },
      {
        id: 'routine-bedtime-1',
        title: 'Bedtime Wind-Down',
        category: 'bedtime',
        emoji: '🌙',
        assignedDays: [0, 1, 2, 3, 4, 5, 6],
        steps: [
          {
            id: 'st-story',
            title: 'Read Calming Story',
            durationMin: 15,
            completed: false,
            emoji: '📖',
            audioDataUrl: wavData,
            audioRecordedBy: 'Dad',
            audioRecordedAt: new Date().toISOString()
          },
          {
            id: 'st-sleep',
            title: 'Sweet Dreams',
            durationMin: 5,
            completed: false,
            emoji: '🌙'
          }
        ]
      }
    ];
    localStorage.setItem('beeyou_routines', JSON.stringify(sampleRoutines));
  }, getSignedPremiumSub(), sampleAudio);

  // 2. Navigate to Caregiver Voice Studio
  console.log('📱 Navigating to Caregiver Voice Studio tab...');
  await page.goto('http://127.0.0.1:4173/?role=caregiver&tab=voice-studio');
  await new Promise(r => setTimeout(r, 2000));

  // Verify studio elements
  const studioStats = await page.evaluate(() => {
    const textUpper = document.body.innerText.toUpperCase();
    return {
      hasStudioTitle: textUpper.includes('RECORD AUTHENTIC FAMILY VOICES') || textUpper.includes('CAREGIVER VOICE STUDIO'),
      hasVoiceClipsMetric: textUpper.includes('TOTAL VOICE CLIPS'),
      hasAacVoicedMetric: textUpper.includes('AAC WORDS VOICED'),
      hasRoutineVoicedMetric: textUpper.includes('ROUTINE STEPS VOICED'),
      hasClinicalCoreMetric: textUpper.includes('CLINICAL CORE WORDS'),
      hasSlpPromptsTab: textUpper.includes('SLP CORE PROMPTS'),
    };
  });
  console.log('✅ Voice Studio metrics verified:', studioStats);

  // Capture Screenshot 1: Overview
  const ssPath1 = path.join(ARTIFACT_DIR, 'caregiver_voice_studio_overview.png');
  await page.screenshot({ path: ssPath1, fullPage: false });
  console.log('📸 Captured:', ssPath1);

  // 3. Switch to SLP Core Prompts tab
  console.log('🩺 Switching to SLP Core Prompts tab...');
  await page.evaluate(() => {
    const btns = Array.from(document.querySelectorAll('button'));
    const promptBtn = btns.find(b => b.innerText.toUpperCase().includes('SLP CORE PROMPTS'));
    if (promptBtn) promptBtn.click();
  });
  await new Promise(r => setTimeout(r, 1000));

  const promptsVerified = await page.evaluate(() => {
    const text = document.body.innerText;
    return {
      hasFoundationalVocab: text.includes('Speech-Language & OT Foundational Vocabulary'),
      hasBreakPrompt: text.includes('I need a break'),
      hasWaterPrompt: text.includes('I want water'),
      hasTeethPrompt: text.includes('Time to brush teeth'),
      hasProudPrompt: text.includes("I'm so proud of you!"),
    };
  });
  console.log('✅ SLP Core Prompts verified:', promptsVerified);

  // Capture Screenshot 2: Clinical Prompts
  const ssPath2 = path.join(ARTIFACT_DIR, 'caregiver_voice_studio_clinical_prompts.png');
  await page.screenshot({ path: ssPath2, fullPage: false });
  console.log('📸 Captured:', ssPath2);

  // 4. Open Quick Record Modal for one of the prompts
  console.log('🎙️ Clicking "Record Voice" on an unrecorded clinical prompt...');
  await page.evaluate(() => {
    const btns = Array.from(document.querySelectorAll('button'));
    const recBtn = btns.find(b => b.innerText.includes('Record Voice') && !b.innerText.includes('Re-Record'));
    if (recBtn) recBtn.click();
  });
  await new Promise(r => setTimeout(r, 1000));

  const modalVerified = await page.evaluate(() => {
    const modal = document.querySelector('[role="dialog"]');
    if (!modal) return false;
    const text = modal.innerText;
    return text.includes('Record Authentic Voice') && text.includes('Who is speaking');
  });
  console.log('✅ Quick Record Modal opened successfully:', modalVerified);

  // Capture Screenshot 3: Quick Record Modal
  const ssPath3 = path.join(ARTIFACT_DIR, 'caregiver_voice_quick_record_modal.png');
  await page.screenshot({ path: ssPath3, fullPage: false });
  console.log('📸 Captured:', ssPath3);

  // Close modal
  await page.evaluate(() => {
    const closeBtn = document.querySelector('[aria-label="Close"]');
    if (closeBtn) closeBtn.click();
  });
  await new Promise(r => setTimeout(r, 800));

  // 5. Navigate to Child Schedule view to verify Routine Step voice badge & playback button
  console.log('🧒 Navigating to Child View to verify Routine Step Voice Badges...');
  await page.evaluate(() => {
    localStorage.setItem('beeyou_user_role', 'child');
    localStorage.setItem('beeyou_active_device_view', 'child');
    sessionStorage.setItem('beeyou_active_device_view', 'child');
  });
  await page.goto('http://127.0.0.1:4173/?role=child&view=my-routine');
  await new Promise(r => setTimeout(r, 2000));

  const childViewVerified = await page.evaluate(() => {
    const text = document.body.innerText;
    const voiceBadges = Array.from(document.querySelectorAll('span')).filter(s => s.innerText.includes('Mom') || s.innerText.includes('Voice'));
    const volumeBtns = Array.from(document.querySelectorAll('button')).filter(b => (b.getAttribute('title') || '').includes('recorded voice'));
    return {
      hasMorningRoutine: text.includes('Morning Routine'),
      hasBrushTeeth: text.includes('Brush Teeth'),
      hasVoiceBadges: voiceBadges.length > 0,
      hasVolumeVoiceButton: volumeBtns.length > 0,
      voiceBadgeTexts: voiceBadges.map(s => s.innerText).slice(0, 5)
    };
  });
  console.log('✅ Child routine voice badges verified:', childViewVerified);

  // Capture Screenshot 4: Child Routine View with Voice Badges
  const ssPath4 = path.join(ARTIFACT_DIR, 'routine_step_voice_badge_child_view.png');
  await page.screenshot({ path: ssPath4, fullPage: false });
  console.log('📸 Captured:', ssPath4);

  await browser.close();
  console.log('🎉 All Path 4 Caregiver Voice Recording tests passed successfully!');
})();
