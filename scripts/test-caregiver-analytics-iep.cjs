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

// Generate realistic 14-day sample recollections
function getSampleRecollections() {
  const recs = [];
  const now = new Date();
  const ratings = ['great', 'great', 'good', 'great', 'okay', 'great', 'good', 'difficult', 'great', 'good', 'great', 'great', 'good', 'great'];
  const energies = ['calm', 'calm', 'calm', 'high', 'calm', 'calm', 'calm', 'overstimulated', 'calm', 'calm', 'calm', 'calm', 'calm', 'calm'];
  const challenges = ['none', 'none', 'waiting_transitions', 'none', 'routine_change', 'none', 'none', 'sensory_overload', 'none', 'none', 'none', 'none', 'none', 'none'];
  const wins = ['routine_success', 'calmed_down', 'communication_aac', 'routine_success', 'calmed_down', 'tried_new', 'routine_success', 'calmed_down', 'routine_success', 'communication_aac', 'routine_success', 'tried_new', 'routine_success', 'routine_success'];

  for (let i = 0; i < 14; i++) {
    const d = new Date(now);
    d.setDate(d.getDate() - i);
    const dateStr = d.toISOString().split('T')[0];
    recs.push({
      id: `rec-sample-${i}`,
      date: dateStr,
      timestamp: d.getTime(),
      submittedBy: 'together',
      overallDay: ratings[i % ratings.length],
      energyLevel: energies[i % energies.length],
      primaryFeeling: 'happy',
      mainChallenge: challenges[i % challenges.length],
      bestWin: wins[i % wins.length],
      sleepQuality: i % 4 === 0 ? 'restless' : 'slept_well',
      notes: `Smooth visual schedule pacer and calm breathing used nicely on day ${i + 1}.`,
      starsAwarded: 3
    });
  }
  return JSON.stringify(recs);
}

(async () => {
  console.log('🚀 Starting Caregiver Analytics Heatmap & IEP / Therapy Print Report Verification...');
  const browser = await puppeteer.launch({
    executablePath: CHROME_PATH,
    headless: 'new',
    args: ['--no-sandbox', '--disable-setuid-sandbox', '--window-size=1280,1050']
  });

  const page = await browser.newPage();
  await page.setViewport({ width: 1280, height: 1050 });

  page.on('console', msg => {
    if (msg.type() === 'error') console.log('BROWSER ERROR:', msg.text());
  });

  await page.goto('http://127.0.0.1:4173', { waitUntil: 'domcontentloaded' });
  const signedSub = getSignedPremiumSub();
  const sampleRecs = getSampleRecollections();

  await page.evaluate((subJson, recsJson) => {
    localStorage.setItem('beeyou_onboarding_completed', 'true');
    localStorage.setItem('beeyou_schedule_setup_completed', 'true');
    localStorage.setItem('beeyou_dashboard_setup_completed', 'true');
    localStorage.setItem('beeyou_aac_prompt_completed', 'true');
    localStorage.setItem('beeyou_user_role', 'caregiver');
    localStorage.setItem('beeyou_active_device_view', 'caregiver');
    sessionStorage.setItem('beeyou_active_device_view', 'caregiver');
    localStorage.setItem('beeyou_subscription', subJson);
    localStorage.setItem('beeyou_daily_recollections', recsJson);
  }, signedSub, sampleRecs);

  // Navigate to Caregiver portal with role=caregiver and tab=day-summary
  console.log('Navigating to Caregiver Portal on Day Summary tab...');
  await page.goto('http://127.0.0.1:4173/?role=caregiver&tab=day-summary', { waitUntil: 'networkidle2' });
  await new Promise(r => setTimeout(r, 1800));

  // Dismiss any lingering modal
  await page.evaluate(() => {
    const btns = Array.from(document.querySelectorAll('button'));
    const dismiss = btns.find(b => b.innerText.includes('Close') || b.innerText.includes('Save My Dashboard') || b.innerText.includes('I want to start'));
    if (dismiss) dismiss.click();
  });
  await new Promise(r => setTimeout(r, 500));

  // Verify Day Summary tab is active
  await page.evaluate(() => {
    const btns = Array.from(document.querySelectorAll('button'));
    const dayBtn = btns.find(b => b.innerText.includes('Day Summary') || b.innerText.includes('Daily Summary'));
    if (dayBtn) dayBtn.click();
  });
  await new Promise(r => setTimeout(r, 1000));

  console.log('Verifying Heatmap Presence in Caregiver Dashboard...');
  const heatmapData = await page.evaluate(() => {
    const text = document.body.innerText;
    return {
      hasHeatmapTitle: text.includes('Daily Consistency & Regulation Heatmap'),
      hasStreakMetrics: text.includes('Active Streak') || text.includes('best record') || text.includes('days'),
      hasRegulatedDays: text.includes('Regulated Days'),
      hasAdherence: text.includes('Active Adherence') || text.includes('active'),
      hasOutings: text.includes('Community Outings') || text.includes('life adventures')
    };
  });
  console.log('🎯 Caregiver Analytics Heatmap Verification:', JSON.stringify(heatmapData, null, 2));

  // Switch to 30 Days view
  console.log('Switching to 30 Days view...');
  await page.evaluate(() => {
    const btns = Array.from(document.querySelectorAll('button'));
    const btn30 = btns.find(b => b.innerText.trim() === '30 Days' || b.innerText.includes('30 Days'));
    if (btn30) btn30.click();
  });
  await new Promise(r => setTimeout(r, 800));

  // Click a day cell to inspect
  console.log('Clicking day cell to open Day Inspector...');
  await page.evaluate(() => {
    const cells = Array.from(document.querySelectorAll('button[title*="2026"]'));
    if (cells.length > 2) cells[cells.length - 2].click();
  });
  await new Promise(r => setTimeout(r, 800));

  const hasInspector = await page.evaluate(() => {
    const text = document.body.innerText;
    return text.includes('Energy State') && text.includes('Routine Adherence');
  });
  console.log('✅ Day Inspector opened successfully:', hasInspector);

  // Screenshot 1: 30-Day Heatmap with Day Inspector
  const shotHeatmap = path.join(ARTIFACT_DIR, 'caregiver_analytics_heatmap_30d.png');
  await page.screenshot({ path: shotHeatmap, fullPage: false });
  console.log('📸 Captured 30-Day Analytics Heatmap:', shotHeatmap);

  // Click "Print / PDF Report"
  console.log('Opening Print / PDF Report modal...');
  await page.evaluate(() => {
    const btns = Array.from(document.querySelectorAll('button'));
    const printBtn = btns.find(b => b.innerText.includes('Print / PDF Report') || b.innerText.includes('Print IEP Report'));
    if (printBtn) printBtn.click();
  });
  await new Promise(r => setTimeout(r, 1800));

  // Verify Sections 1 through 8 in the IEP Report inside #beeyou-print-modal-backdrop
  const reportSections = await page.evaluate(() => {
    const modal = document.getElementById('beeyou-print-modal-backdrop') || document.querySelector('.print-schedule-root');
    if (!modal) return { error: 'Modal not found in DOM' };
    const text = modal.innerText;
    return {
      hasHeader: text.includes('School IEP') || text.includes('Clinical Progress Report'),
      hasSection1: text.includes('Sensory & Emotional State Distribution'),
      hasSection2: text.includes('Identified Sensory Triggers'),
      hasSection3: text.includes('Effective Calming & Coping Strategies'),
      hasSection4: text.includes('Recommended School IEP & Clinical Accommodations'),
      hasSection5: text.includes('Communicative Autonomy & AAC Language Growth'),
      hasSection6: text.includes('Community Independence & Life Adventures'),
      hasSection7: text.includes('Sensory Coping Toolkit & De-Escalation Utilization'),
      hasSection8: text.includes('Clinician, Therapist & Evaluation Team Notes & Attestations')
    };
  });
  console.log('🎯 IEP Report Sections Verification:', JSON.stringify(reportSections, null, 2));

  // Screenshot 2: Printable Clinical & IEP Report
  const shotReport = path.join(ARTIFACT_DIR, 'iep_clinical_therapy_report.png');
  await page.screenshot({ path: shotReport, fullPage: false });
  console.log('📸 Captured IEP & Clinical Therapy Print Report:', shotReport);

  await browser.close();
  console.log('\n🌟 Caregiver Analytics Heatmap & IEP Therapy Report Verification COMPLETE!');
})().catch(err => {
  console.error('❌ Test failed:', err);
  process.exit(1);
});
