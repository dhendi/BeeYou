const puppeteer = require('puppeteer-core');
const CHROME_PATH = 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe';

(async () => {
  const browser = await puppeteer.launch({ executablePath: CHROME_PATH, headless: 'new', args: ['--no-sandbox'] });
  const page = await browser.newPage();
  await page.setViewport({ width: 700, height: 400, deviceScaleFactor: 3 });

  const numList = [2, 3, 4, 5, 6, 7, 8, 9, 10];

  const html = `
    <!DOCTYPE html>
    <html>
    <head>
      <script src="https://cdn.tailwindcss.com"></script>
      <style>
        body { font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif; }
      </style>
    </head>
    <body class="p-8 bg-slate-50 space-y-8">
      <div>
        <p class="text-xs font-bold text-slate-700 mb-2">1. Current / Original (Notice "1" offset):</p>
        <div class="flex items-center gap-1.5">
          <button class="flex items-center justify-center min-w-[28px] h-7 px-1.5 rounded-xl text-xs font-black bg-amber-500 text-white border-2 border-amber-300 ring-2 ring-amber-400/40 shadow-xs">
            <span class="leading-none flex items-center justify-center tabular-nums select-none">1</span>
          </button>
          ${numList.map(n => `<button class="flex items-center justify-center min-w-[28px] h-7 px-1.5 rounded-xl text-xs font-black bg-slate-100 text-slate-600 border-2 border-transparent"><span class="leading-none flex items-center justify-center tabular-nums select-none">${n}</span></button>`).join('')}
        </div>
      </div>

      <div>
        <p class="text-xs font-bold text-slate-700 mb-2">2. Perfect Grid Centered (w-7.5 h-7.5 p-0 inline-grid place-items-center text-center):</p>
        <div class="flex items-center gap-1.5">
          <button class="inline-grid place-items-center w-7.5 h-7.5 sm:w-8 sm:h-8 p-0 rounded-xl text-xs font-black bg-amber-500 text-white border-2 border-amber-300 ring-2 ring-amber-400/40 shadow-xs">
            <span class="leading-none select-none">1</span>
          </button>
          ${numList.map(n => `<button class="inline-grid place-items-center w-7.5 h-7.5 sm:w-8 sm:h-8 p-0 rounded-xl text-xs font-black bg-slate-100 text-slate-600 border-2 border-transparent"><span class="leading-none select-none">${n}</span></button>`).join('')}
        </div>
      </div>

      <div>
        <p class="text-xs font-bold text-slate-700 mb-2">3. Perfect Flex Centered with explicit w-8 h-8 rounded-xl:</p>
        <div class="flex items-center gap-1.5">
          <button class="w-8 h-8 rounded-xl text-xs font-black bg-amber-500 text-white border-2 border-amber-300 ring-2 ring-amber-400/40 shadow-xs flex items-center justify-center p-0">
            <span class="block leading-none text-center select-none">1</span>
          </button>
          ${numList.map(n => `<button class="w-8 h-8 rounded-xl text-xs font-black bg-slate-100 text-slate-600 border-2 border-transparent flex items-center justify-center p-0"><span class="block leading-none text-center select-none">${n}</span></button>`).join('')}
        </div>
      </div>
    </body>
    </html>
  `;

  await page.setContent(html);
  await page.screenshot({ path: 'C:/Users/dhenp/.gemini/antigravity/brain/74eea9cb-9d1e-45ad-af1c-852fac63e935/verify_step_centered_comparison.png' });
  await browser.close();
  console.log('Saved comparison to verify_step_centered_comparison.png');
})();
