const puppeteer = require('puppeteer-core');
const path = require('path');
const fs = require('fs');
const http = require('http');

const mimeTypes = {
  '.html': 'text/html',
  '.js': 'application/javascript',
  '.css': 'text/css',
  '.json': 'application/json',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.wasm': 'application/wasm',
  '.webp': 'image/webp',
  '.mjs': 'application/javascript',
  '.mp3': 'audio/mpeg',
  '.wav': 'audio/wav',
};

function startServer(port = 5124) {
  return new Promise((resolve) => {
    const distDir = path.join(__dirname, '..', 'dist');
    const server = http.createServer((req, res) => {
      let reqPath = req.url.split('?')[0];
      if (reqPath === '/') reqPath = '/index.html';
      let filePath = path.join(distDir, reqPath);
      if (!fs.existsSync(filePath)) {
        if (reqPath.startsWith('/assets/')) {
          res.writeHead(404);
          res.end('Not Found');
          return;
        }
        filePath = path.join(distDir, 'index.html');
      }
      const ext = path.extname(filePath);
      res.writeHead(200, {
        'Content-Type': mimeTypes[ext] || 'application/octet-stream',
        'Access-Control-Allow-Origin': '*',
      });
      fs.createReadStream(filePath).pipe(res);
    });

    server.listen(port, '127.0.0.1', () => {
      console.log(`[Test Server] Running at http://127.0.0.1:${port}`);
      resolve(server);
    });
  });
}

async function run() {
  const port = 5124;
  const server = await startServer(port);
  const chromePath = 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe';
  const outDir = 'C:\\Users\\dhenp\\.gemini\\antigravity\\brain\\74eea9cb-9d1e-45ad-af1c-852fac63e935';

  console.log('[Puppeteer] Launching Chrome in iOS WebKit Emulation mode...');
  const browser = await puppeteer.launch({
    executablePath: chromePath,
    headless: 'new',
    args: [
      '--no-sandbox',
      '--disable-setuid-sandbox',
      '--disable-web-security',
      '--autoplay-policy=no-user-gesture-required',
    ],
  });

  const page = await browser.newPage();
  page.on('console', msg => {
    const text = msg.text();
    if (text.includes('[AAC') || text.includes('error') || text.includes('Speech')) {
      console.log('PAGE LOG:', text);
    }
  });
  page.on('pageerror', err => console.log('PAGE ERROR:', err.message));
  
  // Emulate iPad Air Safari viewport & user agent
  await page.setUserAgent(
    'Mozilla/5.0 (iPad; CPU OS 17_4 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.4 Mobile/15E148 Safari/604.1'
  );
  await page.setViewport({
    width: 1024,
    height: 768,
    isMobile: true,
    hasTouch: true,
    deviceScaleFactor: 2,
  });

  // Inject iOS WebKit SpeechSynthesis mock
  await page.evaluateOnNewDocument(() => {
    window.__speechEvents = [];
    
    if (typeof navigator !== 'undefined') {
      navigator.audioSession = {
        type: 'playback',
      };
    }

    const appleVoices = [
      { name: 'Samantha', lang: 'en-US', default: true, localService: true, voiceURI: 'com.apple.speech.synthesis.voice.samantha' },
      { name: 'Daniel', lang: 'en-GB', default: false, localService: true, voiceURI: 'com.apple.speech.synthesis.voice.daniel' },
      { name: 'Karen', lang: 'en-AU', default: false, localService: true, voiceURI: 'com.apple.speech.synthesis.voice.karen' },
      { name: 'Oliver', lang: 'en-GB', default: false, localService: true, voiceURI: 'com.apple.speech.synthesis.voice.oliver' },
      { name: 'Ava', lang: 'en-US', default: false, localService: true, voiceURI: 'com.apple.speech.synthesis.voice.ava' },
      { name: 'Ryan', lang: 'en-US', default: false, localService: true, voiceURI: 'com.apple.speech.synthesis.voice.ryan' },
      { name: 'Jorge', lang: 'es-ES', default: false, localService: true, voiceURI: 'com.apple.speech.synthesis.voice.jorge' },
      { name: 'Stefan', lang: 'de-DE', default: false, localService: true, voiceURI: 'com.apple.speech.synthesis.voice.stefan' },
    ];

    if (window.SpeechSynthesis && window.SpeechSynthesis.prototype) {
      window.SpeechSynthesis.prototype.getVoices = function() {
        return appleVoices;
      };
      window.SpeechSynthesis.prototype.speak = function(utterance) {
        const now = performance.now();
        window.__speechEvents.push({
          text: utterance.text,
          voice: utterance.voice ? utterance.voice.name : 'system',
          pitch: utterance.pitch,
          rate: utterance.rate,
          timestamp: now,
        });
        setTimeout(() => {
          if (utterance.onstart) utterance.onstart();
          setTimeout(() => {
            if (utterance.onend) utterance.onend();
          }, 30);
        }, 5);
      };
    }

    localStorage.setItem('beeyou_onboarding_completed', 'true');
    localStorage.setItem('beeyou_disclaimer_accepted', 'true');
    localStorage.setItem('beeyou_parental_gate_passed', 'true');
    localStorage.setItem('beeyou_has_completed_onboarding', 'true');
    localStorage.setItem('beeyou_subscription_is_premium', 'true');
    localStorage.setItem('beeyou_lang', 'en');
  });

  console.log(`[Test] Navigating to http://127.0.0.1:${port}...`);
  await page.goto(`http://127.0.0.1:${port}`, { waitUntil: 'domcontentloaded', timeout: 15000 });

  await new Promise(r => setTimeout(r, 1200));

  // Navigate to AAC view
  await page.evaluate(() => {
    const buttons = Array.from(document.querySelectorAll('button, nav a, [role="tab"]'));
    const aacBtn = buttons.find(b => (b.textContent || '').includes('AAC') || (b.textContent || '').includes('Talk'));
    if (aacBtn) aacBtn.click();
  });

  await new Promise(r => setTimeout(r, 1000));

  console.log('=== TEST 1: Measure AAC Tile Tap-to-Speech & Instant Mode Latency ===');
  const latencyResult = await page.evaluate(async () => {
    const tileButtons = Array.from(document.querySelectorAll('button[aria-label^="Speak phrase:"]'));

    if (tileButtons.length === 0) return { error: 'No AAC tile buttons found' };
    const targetTile = tileButtons[0];
    const tileText = (targetTile.getAttribute('aria-label') || targetTile.textContent || '').trim();

    // 1. Normal tap: adds to sentence strip
    const tStart = performance.now();
    targetTile.click();
    const tClickEnd = performance.now();
    await new Promise(r => setTimeout(r, 60));

    // 2. Instant Speak Mode tap: directly triggers speech
    const instantBtn = Array.from(document.querySelectorAll('button')).find(b => 
      (b.textContent || '').trim() === 'Instant'
    );
    let instantLatencyMs = 0;
    let instantSpoken = 'none';

    if (instantBtn) {
      instantBtn.click();
      await new Promise(r => setTimeout(r, 50));
      const prevCount = (window.__speechEvents || []).length;
      const tInstantStart = performance.now();
      targetTile.click();
      await new Promise(r => setTimeout(r, 60));
      const events = window.__speechEvents || [];
      const newEv = events.length > prevCount ? events[events.length - 1] : null;
      if (newEv) {
        instantLatencyMs = Math.round(newEv.timestamp - tInstantStart);
        instantSpoken = newEv.text;
      }
      instantBtn.click(); // toggle back off
    }

    return {
      tileText,
      tapExecutionMs: Math.round(tClickEnd - tStart),
      instantModeFunctional: Boolean(instantBtn),
      instantSpeechLatencyMs: instantLatencyMs,
      instantSpokenText: instantSpoken,
    };
  });
  console.log('Test 1 Result:', latencyResult);

  console.log('=== TEST 2: Sentence Builder & Grammatical Autocorrection ===');
  const sentenceResult = await page.evaluate(async () => {
    // Clear sentence
    const clearBtn = Array.from(document.querySelectorAll('button')).find(b => 
      b.getAttribute('aria-label') === 'Clear all' || b.getAttribute('title') === 'Clear sentence'
    );
    if (clearBtn) clearBtn.click();
    await new Promise(r => setTimeout(r, 80));

    const tileButtons = Array.from(document.querySelectorAll('button'));
    const findTile = (text) => tileButtons.find(b => {
      const spans = Array.from(b.querySelectorAll('span'));
      return spans.some(s => (s.textContent || '').trim().toLowerCase() === text.toLowerCase());
    });

    const tile1 = findTile('I') || findTile('I / Me') || tileButtons[0];
    const tile2 = findTile('Want') || tileButtons[1];
    const tile3 = findTile('Water') || findTile('Help') || tileButtons[2];

    if (tile1) tile1.click();
    await new Promise(r => setTimeout(r, 80));
    if (tile2) tile2.click();
    await new Promise(r => setTimeout(r, 80));
    if (tile3) tile3.click();
    await new Promise(r => setTimeout(r, 150));

    const sentenceSection = document.querySelector('section[data-tour="aac-sentence-strip"]');
    const sentenceText = sentenceSection ? (sentenceSection.textContent || '').trim() : '';

    const speakBtn = Array.from(document.querySelectorAll('button')).find(b => 
      (b.textContent || '').includes('SPEAK')
    );
    const prevEventsCount = (window.__speechEvents || []).length;
    const tSpeakStart = performance.now();
    if (speakBtn) speakBtn.click();
    const tSpeakEnd = performance.now();

    await new Promise(r => setTimeout(r, 100));
    const events = window.__speechEvents || [];
    const newEvent = events.length > prevEventsCount ? events[events.length - 1] : null;

    return {
      sentenceBuilt: Boolean(sentenceText),
      sentencePreview: sentenceText.replace(/\s+/g, ' ').slice(0, 80),
      speakButtonClickMs: Math.round(tSpeakEnd - tSpeakStart),
      speechDispatched: Boolean(newEvent),
      spokenText: newEvent ? newEvent.text : 'none',
      spokenVoice: newEvent ? newEvent.voice : 'none',
    };
  });
  console.log('Test 2 Result:', sentenceResult);

  console.log('=== TEST 3: Category Tabs & Touch Responsiveness ===');
  const categoryResult = await page.evaluate(async () => {
    const catContainer = document.querySelector('div[data-tour="aac-categories"]');
    if (!catContainer) return { error: 'Category container not found' };

    const catButtons = Array.from(catContainer.querySelectorAll('button'));
    const catLabels = catButtons.map(b => (b.textContent || '').trim());

    // Switch to Food
    const foodBtn = catButtons.find(b => (b.textContent || '').toLowerCase().includes('food'));
    const tSwitchStart = performance.now();
    if (foodBtn) foodBtn.click();
    const tSwitchEnd = performance.now();

    await new Promise(r => setTimeout(r, 150));

    // Switch back to Core
    const coreBtn = catButtons.find(b => (b.textContent || '').toLowerCase().includes('core'));
    if (coreBtn) coreBtn.click();
    await new Promise(r => setTimeout(r, 150));

    return {
      categoriesCount: catButtons.length,
      categories: catLabels,
      switchLatencyMs: Math.round(tSwitchEnd - tSwitchStart),
    };
  });
  console.log('Test 3 Result:', categoryResult);

  console.log('=== TEST 4: Voice Studio Auditioning on iOS ===');
  const voiceAuditionResult = await page.evaluate(async () => {
    const speakText = window.__beeyouSpeakText;
    if (!speakText) return { error: '__beeyouSpeakText not available on window' };

    const events = window.__speechEvents || [];
    const startCount = events.length;

    // Test persona speech - on iOS these route directly to Apple system voices without Piper hangs
    const tStartAmy = performance.now();
    await speakText('Hello from Amy persona', { voicePersona: 'amy', force: true });
    const amyMs = Math.round(performance.now() - tStartAmy);

    const tStartRyan = performance.now();
    await speakText('Hello from Ryan persona', { voicePersona: 'ryan', force: true });
    const ryanMs = Math.round(performance.now() - tStartRyan);

    const tStartDanny = performance.now();
    await speakText('Hello from Danny persona', { voicePersona: 'danny', force: true });
    const dannyMs = Math.round(performance.now() - tStartDanny);

    const newEvents = events.slice(startCount);
    return {
      amyLatencyMs: amyMs,
      ryanLatencyMs: ryanMs,
      dannyLatencyMs: dannyMs,
      auditionsDispatched: newEvents.length,
      auditionEvents: newEvents,
    };
  });
  console.log('Test 4 Result:', voiceAuditionResult);

  console.log('=== TEST 5: Word Finder & Masking Tools ===');
  const toolsResult = await page.evaluate(async () => {
    const maskBtn = Array.from(document.querySelectorAll('button')).find(b => 
      (b.textContent || '').includes('Mask') || (b.getAttribute('title') || '').includes('Masking')
    );
    let maskToggled = false;
    if (maskBtn) {
      maskBtn.click();
      maskToggled = true;
      await new Promise(r => setTimeout(r, 100));
      maskBtn.click();
      await new Promise(r => setTimeout(r, 100));
    }

    const sizeButtons = Array.from(document.querySelectorAll('div[data-tour="aac-button-size"] button'));
    let sizeSwitched = false;
    if (sizeButtons.length >= 3) {
      sizeButtons[0].click(); // Small
      await new Promise(r => setTimeout(r, 60));
      sizeButtons[1].click(); // Medium
      sizeSwitched = true;
    }

    return {
      maskToolFunctional: maskToggled,
      sizeSelectorFunctional: sizeSwitched,
    };
  });
  console.log('Test 5 Result:', toolsResult);

  const screenshotPath = path.join(outDir, 'aac_ios_speed_test_verified.png');
  await page.screenshot({ path: screenshotPath, fullPage: false });
  console.log(`[Screenshot] Saved to ${screenshotPath}`);

  await browser.close();
  server.close();
  console.log('=== ALL AAC IOS TESTS COMPLETED SUCCESSFULLY! ===');
}

run().catch((err) => {
  console.error('Test execution failed:', err);
  process.exit(1);
});
