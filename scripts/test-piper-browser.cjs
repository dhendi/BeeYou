const puppeteer = require('puppeteer-core');

(async () => {
  console.log('--- Testing Piper TTS Synthesis in Edge Browser ---');

  const browser = await puppeteer.launch({
    executablePath: 'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe',
    headless: true,
    args: [
      '--no-sandbox',
      '--disable-setuid-sandbox',
      '--disable-web-security'
    ]
  });

  const page = await browser.newPage();
  page.on('console', msg => console.log('[BROWSER]', msg.text()));
  page.on('pageerror', err => console.log('[PAGE ERR]', err.message));

  await page.goto('https://beeyou.dhendpanda.workers.dev', { waitUntil: 'domcontentloaded' });

  const result = await page.evaluate(async () => {
    try {
      // Import piper module
      const piper = await import('https://cdn.jsdelivr.net/npm/@mintplex-labs/piper-tts-web@1.0.5/+esm');
      console.log('Imported piper from jsdelivr successfully');
      
      // Check OPFS
      const root = await navigator.storage.getDirectory();
      console.log('OPFS root ready:', Boolean(root));

      // Test prediction for Danny
      console.log('Calling piper.predict for danny...');
      const blob = await piper.predict({ text: 'Hello', voiceId: 'en_US-danny-low' });
      console.log('Prediction blob:', blob ? blob.size : 'null');
      return { success: true, size: blob ? blob.size : 0 };
    } catch (e) {
      console.error('Eval error:', e.message, e.stack);
      return { success: false, error: e.message, stack: e.stack };
    }
  });

  console.log('Result:', result);
  await browser.close();
})().catch(console.error);
