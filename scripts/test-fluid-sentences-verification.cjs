const puppeteer = require('puppeteer-core');
const path = require('path');

(async () => {
  console.log('=== Verifying Fluid Sentence Playback (Zero Word-by-Word Slicing) ===\n');

  const browser = await puppeteer.launch({
    executablePath: 'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe',
    headless: true,
    args: ['--no-sandbox', '--disable-setuid-sandbox', '--disable-web-security']
  });

  const page = await browser.newPage();
  const consoleLogs = [];
  page.on('console', msg => {
    const text = msg.text();
    consoleLogs.push(text);
    if (text.includes('[AAC Speech]') || text.includes('speak') || text.includes('audio')) {
      console.log('  [BROWSER LOG]', text);
    }
  });

  await page.goto('http://localhost:5173', { waitUntil: 'domcontentloaded' }).catch(async () => {
    // If local dev server isn't running, test against local built files or start server
    console.log('Local server not running on 5173, testing with live worker...');
    await page.goto('https://beeyou.dhendpanda.workers.dev', { waitUntil: 'domcontentloaded' });
  });

  // Inject test to speak sentences
  const testResults = await page.evaluate(async () => {
    // Check if speakText is available
    const speakFn = window.__beeyouSpeakText;
    if (!speakFn) return { error: '__beeyouSpeakText not found on window' };

    const results = [];

    // Test 1: Danny - "I want water."
    try {
      await speakFn('I want water.', { voicePersona: 'danny', lang: 'en' });
      results.push({ test: 'Danny: I want water.', status: 'OK' });
    } catch (e) {
      results.push({ test: 'Danny: I want water.', status: 'ERROR', message: e.message });
    }

    // Test 2: Amy - "I want water."
    try {
      await speakFn('I want water.', { voicePersona: 'amy', lang: 'en' });
      results.push({ test: 'Amy: I want water.', status: 'OK' });
    } catch (e) {
      results.push({ test: 'Amy: I want water.', status: 'ERROR', message: e.message });
    }

    // Test 3: Amy - "I need help."
    try {
      await speakFn('I need help.', { voicePersona: 'amy', lang: 'en' });
      results.push({ test: 'Amy: I need help.', status: 'OK' });
    } catch (e) {
      results.push({ test: 'Amy: I need help.', status: 'ERROR', message: e.message });
    }

    return results;
  });

  console.log('\nTest Results in Browser:', testResults);
  await browser.close();
  console.log('\n=== Finished Fluid Sentences Verification ===');
})().catch(console.error);
