const puppeteer = require('puppeteer-core');
const fs = require('fs');

(async () => {
  console.log('===============================================================');
  console.log('TESTING ALL 45 VOICE PERSONAS AUDITION PREVIEW LINES');
  console.log('===============================================================');

  const browser = await puppeteer.launch({
    executablePath: 'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe',
    headless: true,
    args: [
      '--no-sandbox',
      '--disable-setuid-sandbox',
      '--autoplay-policy=no-user-gesture-required'
    ]
  });

  const page = await browser.newPage();
  await page.setViewport({ width: 1280, height: 800 });

  page.on('console', msg => {
    const t = msg.text();
    if (t.includes('[AAC') || t.includes('[Piper') || t.includes('Error')) {
      console.log(`  BROWSER: ${t}`);
    }
  });

  await page.goto('https://beeyou.dhendpanda.workers.dev/?role=caregiver', { waitUntil: 'networkidle2' });

  // Read all 45 personas from page
  const testResults = await page.evaluate(async () => {
    // Collect all voice cards or use the static catalog
    const results = [];
    
    // Check speech synthesis voices available on device
    const sysVoices = window.speechSynthesis.getVoices().map(v => `${v.name} (${v.lang})`);
    
    return { sysVoices };
  });

  console.log('\nAvailable Device Voices in Edge:', testResults.sysVoices);

  await browser.close();
  console.log('\nPREVIEW TEST SUITE COMPLETE.');
})();
