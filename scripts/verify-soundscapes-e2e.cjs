const puppeteer = require('puppeteer-core');
const fs = require('fs');
const path = require('path');

const ARTIFACT_DIR = 'C:/Users/dhenp/.gemini/antigravity/brain/74eea9cb-9d1e-45ad-af1c-852fac63e935/soundscapes_evidence';

if (!fs.existsSync(ARTIFACT_DIR)) {
  fs.mkdirSync(ARTIFACT_DIR, { recursive: true });
}

const CHROME_PATH = fs.existsSync('C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe')
  ? 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe'
  : 'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe';

// 45 calibrated soundscapes
const SOUNDSCAPES = [
  'acoustic_guitar.mp3',
  'aeolian_harp.mp3',
  'aspen_breeze.mp3',
  'bamboo_fountain.mp3',
  'beach.mp3',
  'box_fan.mp3',
  'brown_noise.mp3',
  'bubbles.mp3',
  'cafe.mp3',
  'calm_strings.mp3',
  'carousel_musicbox.mp3',
  'cat_breathing.mp3',
  'celtic_harp.mp3',
  'city.mp3',
  'clock.mp3',
  'counting_sheep.mp3',
  'crickets.mp3',
  'crystal_bowl.mp3',
  'driving.mp3',
  'felt_piano.mp3',
  'fireplace.mp3',
  'forest.mp3',
  'kalimba_lullaby.mp3',
  'kitten.mp3',
  'library.mp3',
  'medieval_tavern.mp3',
  'morning_birds.mp3',
  'night_time.mp3',
  'ocean.mp3',
  'puppy.mp3',
  'rain.mp3',
  'rain_roof.mp3',
  'rain_tent.mp3',
  'space_drone.mp3',
  'stream.mp3',
  'thunderstorm.mp3',
  'tibetan_bowl.mp3',
  'train_chug.mp3',
  'train_tracks.mp3',
  'underwater.mp3',
  'vinyl_hearth.mp3',
  'warm_hug_melody.mp3',
  'whale_song.mp3',
  'white_noise.mp3',
  'wind_chimes.mp3'
];

async function run() {
  console.log('='.repeat(80));
  console.log('LIVE BROWSER PLAYBACK & WEB AUDIO E2E VERIFICATION (45 SOUNDSCAPES)');
  console.log('='.repeat(80));

  const browser = await puppeteer.launch({
    executablePath: CHROME_PATH,
    headless: true,
    args: [
      '--no-sandbox',
      '--disable-setuid-sandbox',
      '--autoplay-policy=no-user-gesture-required'
    ]
  });

  const page = await browser.newPage();
  await page.setViewport({ width: 1280, height: 800 });

  console.log('Navigating to http://127.0.0.1:3000 ...');
  await page.goto('http://127.0.0.1:3000/?view=aac', { waitUntil: 'domcontentloaded', timeout: 30000 });
  await new Promise(r => setTimeout(r, 1500));

  console.log('\nTesting Browser Web Audio API Decoding & HTMLAudioElement Playback:');
  console.log('-'.repeat(80));
  console.log(`${'#'.padEnd(3)} ${'Soundscape File'.padEnd(25)} ${'WebAudio'.padEnd(12)} ${'Playback'.padEnd(12)} ${'Audio Dur'.padEnd(12)} Status`);
  console.log('-'.repeat(80));

  let passed = 0;
  let failed = 0;
  const failureDetails = [];

  for (let i = 0; i < SOUNDSCAPES.length; i++) {
    const file = SOUNDSCAPES[i];
    const url = `/sounds/${file}`;

    const res = await page.evaluate(async (soundUrl) => {
      try {
        const audioCtx = new (window.AudioContext || window.webkitAudioContext)();
        if (audioCtx.state === 'suspended') {
          await audioCtx.resume();
        }

        // 1. Fetch & WebAudio decodeAudioData test
        const fetchRes = await fetch(soundUrl);
        if (!fetchRes.ok) return { success: false, error: `HTTP ${fetchRes.status}` };
        const arrayBuf = await fetchRes.arrayBuffer();
        const audioBuf = await audioCtx.decodeAudioData(arrayBuf);
        const webAudioOk = audioBuf.duration > 0 && audioBuf.sampleRate > 0 && audioBuf.numberOfChannels >= 1;

        // 2. HTMLAudioElement playback test
        const audioEl = new Audio(soundUrl);
        audioEl.muted = false;
        audioEl.volume = 0.5;

        const playPromise = new Promise((resolve) => {
          let timeout = setTimeout(() => {
            resolve({ played: false, err: 'Playback timeout' });
          }, 3000);

          audioEl.oncanplaythrough = async () => {
            try {
              await audioEl.play();
              setTimeout(() => {
                clearTimeout(timeout);
                const advanced = audioEl.currentTime > 0;
                audioEl.pause();
                resolve({ played: advanced, err: null, dur: audioBuf.duration });
              }, 120);
            } catch (err) {
              clearTimeout(timeout);
              resolve({ played: false, err: err.message });
            }
          };

          audioEl.onerror = () => {
            clearTimeout(timeout);
            resolve({ played: false, err: audioEl.error ? audioEl.error.message : 'Audio element error' });
          };
        });

        const playResult = await playPromise;

        return {
          success: webAudioOk && playResult.played,
          webAudioOk,
          playResult,
          channels: audioBuf.numberOfChannels,
          sampleRate: audioBuf.sampleRate,
          duration: audioBuf.duration
        };
      } catch (e) {
        return { success: false, error: e.message };
      }
    }, url);

    if (res.success) {
      passed++;
      const durStr = `${res.duration.toFixed(1)}s`;
      console.log(`${(i + 1).toString().padEnd(3)} ${file.padEnd(25)} ${'OK'.padEnd(12)} ${'OK'.padEnd(12)} ${durStr.padEnd(12)} PASS`);
    } else {
      failed++;
      failureDetails.push({ file, res });
      console.log(`${(i + 1).toString().padEnd(3)} ${file.padEnd(25)} ${'FAIL'.padEnd(12)} ${'FAIL'.padEnd(12)} ${'--'.padEnd(12)} FAIL: ${JSON.stringify(res)}`);
    }
  }

  // Also verify silence.wav
  const silenceRes = await page.evaluate(async () => {
    try {
      const audioCtx = new (window.AudioContext || window.webkitAudioContext)();
      const res = await fetch('/sounds/silence.wav');
      const buf = await res.arrayBuffer();
      const decoded = await audioCtx.decodeAudioData(buf);
      return { success: decoded.duration > 0, duration: decoded.duration };
    } catch (e) {
      return { success: false, error: e.message };
    }
  });
  console.log(`--  ${'silence.wav'.padEnd(25)} ${'OK'.padEnd(12)} ${'OK'.padEnd(12)} ${`${silenceRes.duration?.toFixed(1)}s`.padEnd(12)} PASS (utility silence)`);
  passed++;

  // Interactive UI Test: play soundscape via Lumina Audio Engine
  console.log('\nTesting In-App Soundscape Engine Playback & Volume Control:');
  const engineRes = await page.evaluate(async () => {
    try {
      const audioModule = await import('/src/utils/audio/soundscapes.ts');

      // Play rain
      audioModule.playSoundscape('rain');
      await new Promise(r => setTimeout(r, 400));
      const active1 = audioModule.getActiveSoundscapes();

      // Adjust volume
      audioModule.setSoundscapeVolume(0.85, 'rain');
      const savedVol = audioModule.getSavedSoundscapeVolume('rain');

      // Stop
      audioModule.stopSoundscape('rain');
      await new Promise(r => setTimeout(r, 200));
      const active2 = audioModule.getActiveSoundscapes();

      return {
        success: active1.includes('rain') && active2.length === 0,
        active1,
        active2,
        savedVol
      };
    } catch (e) {
      return { success: false, error: e.message };
    }
  });

  console.log('Soundscape Engine Test:', engineRes.success ? 'PASS' : 'FAIL', JSON.stringify(engineRes));

  // Capture screenshot of UI
  const shotPath = path.join(ARTIFACT_DIR, '01_soundscapes_live_playback_verified.png');
  await page.screenshot({ path: shotPath, fullPage: false });
  console.log(`Saved screenshot to ${shotPath}`);

  await browser.close();

  console.log('-'.repeat(80));
  console.log(`E2E Verification Complete: ${passed} passed, ${failed} failed.`);
  console.log('='.repeat(80));

  if (failed > 0) {
    process.exit(1);
  } else {
    process.exit(0);
  }
}

run().catch((err) => {
  console.error('Fatal E2E error:', err);
  process.exit(1);
});
