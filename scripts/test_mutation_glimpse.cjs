const puppeteer = require('puppeteer-core');
const path = require('path');

const ARTIFACT_DIR = 'C:/Users/dhenp/.gemini/antigravity/brain/74eea9cb-9d1e-45ad-af1c-852fac63e935';
const EDGE_PATH = 'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe';

async function testImmediateMount() {
  const browser = await puppeteer.launch({
    executablePath: EDGE_PATH,
    headless: 'new',
    args: ['--no-sandbox', '--disable-setuid-sandbox']
  });

  const page = await browser.newPage();
  await page.setViewport({ width: 1280, height: 850 });

  await page.evaluateOnNewDocument(() => {
    localStorage.clear();
    sessionStorage.clear();
  });

  // Track any frame where dashboard elements exist
  let glimpseDetected = false;
  await page.exposeFunction('onMutationRecord', (hasDashboard) => {
    if (hasDashboard) glimpseDetected = true;
  });

  await page.evaluateOnNewDocument(() => {
    const observer = new MutationObserver(() => {
      const header = document.querySelector('header');
      const nav = document.querySelector('nav');
      const text = document.body ? document.body.innerText : '';
      if (header || nav || text.includes("Child's Room") || text.includes("Good morning")) {
        window.onMutationRecord(true);
      }
    });
    observer.observe(document.documentElement, { childList: true, subtree: true });
  });

  await page.goto('http://localhost:4173', { waitUntil: 'networkidle0' });

  console.log('Any dashboard glimpse detected across mutations?', glimpseDetected);

  const initialCheck = await page.evaluate(() => {
    return {
      hasHeader: !!document.querySelector('header'),
      hasNav: !!document.querySelector('nav'),
      welcomeShown: document.body.innerText.includes('Welcome to BeeYou')
    };
  });
  console.log('Final state check:', initialCheck);

  await browser.close();
}

testImmediateMount().catch(console.error);
