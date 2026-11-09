const puppeteer = require('puppeteer-core');
const path = require('path');

const ARTIFACT_DIR = 'C:/Users/dhenp/.gemini/antigravity/brain/74eea9cb-9d1e-45ad-af1c-852fac63e935';
const CHROME_PATH = 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe';

(async () => {
  const browser = await puppeteer.launch({
    executablePath: CHROME_PATH,
    headless: 'new',
    args: ['--no-sandbox']
  });
  const page = await browser.newPage();
  await page.setViewport({ width: 900, height: 750, deviceScaleFactor: 2 });

  const html = `
    <!DOCTYPE html>
    <html>
    <head>
      <script src="https://cdn.tailwindcss.com"></script>
      <style>
        body { font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif; background: #FFFDF7; }
      </style>
    </head>
    <body class="p-8 space-y-6">
      <div class="bg-white rounded-2xl border border-slate-200 p-4 max-w-xl shadow-sm">
        <h4 class="text-xs font-bold text-slate-500 mb-2">Step 1 done, Step 2 active, Steps 3-10 pending:</h4>
        <div class="flex items-center gap-1.5 overflow-x-auto py-1 px-0.5">
          <!-- Step 1 Done -->
          <button class="flex items-center justify-center min-w-[28px] h-7 sm:min-w-[32px] sm:h-8 px-1.5 rounded-xl text-xs font-black transition-all bg-emerald-100 text-emerald-800 border-2 border-emerald-300">
            <span class="leading-none flex items-center justify-center">
              <svg class="w-3.5 h-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"><polyline points="20 6 9 17 4 12"></polyline></svg>
            </span>
          </button>

          <!-- Step 2 Active -->
          <button class="flex items-center justify-center min-w-[28px] h-7 sm:min-w-[32px] sm:h-8 px-1.5 rounded-xl text-xs font-black transition-all bg-amber-500 text-white border-2 border-amber-300 ring-2 ring-amber-400/40 shadow-xs">
            <span class="leading-none flex items-center justify-center tabular-nums">2</span>
          </button>

          <!-- Steps 3-10 Pending -->
          ${[3,4,5,6,7,8,9,10].map(n => `
            <button class="flex items-center justify-center min-w-[28px] h-7 sm:min-w-[32px] sm:h-8 px-1.5 rounded-xl text-xs font-black transition-all bg-slate-100 text-slate-600 border-2 border-transparent hover:bg-slate-200">
              <span class="leading-none flex items-center justify-center tabular-nums">${n}</span>
            </button>
          `).join('')}
        </div>
      </div>
    </body>
    </html>
  `;
  await page.setContent(html);
  await new Promise(r => setTimeout(r, 1000));
  await page.screenshot({ path: path.join(ARTIFACT_DIR, 'verify_done_and_active.png') });
  console.log('Saved verify_done_and_active.png');
  await browser.close();
})();
