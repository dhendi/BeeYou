const puppeteer = require('puppeteer-core');
const fs = require('fs');

(async () => {
  const browser = await puppeteer.launch({
    executablePath: 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe',
    headless: 'new',
    args: ['--no-sandbox']
  });
  const page = await browser.newPage();
  const base64 = fs.readFileSync('C:/Users/dhenp/.gemini/antigravity/brain/74eea9cb-9d1e-45ad-af1c-852fac63e935/.user_uploaded/media_1794188897686_67fe2842.jpg').toString('base64');
  await page.setContent(`<body style="margin:0"><img id="pic" src="data:image/jpeg;base64,${base64}" /></body>`);
  await new Promise(r => setTimeout(r, 500));
  const dims = await page.evaluate(() => {
    const img = document.getElementById('pic');
    return { w: img.naturalWidth, h: img.naturalHeight };
  });
  console.log('Image dimensions:', dims);
  await page.setViewport({ width: dims.w, height: dims.h });
  // In the image, the step numbers 1, 2, 3... are around y = 440-520
  await page.screenshot({
    path: 'C:/Users/dhenp/.gemini/antigravity/brain/74eea9cb-9d1e-45ad-af1c-852fac63e935/crop_numbers.png',
    clip: { x: 20, y: Math.round(dims.h * 0.72), width: 300, height: 60 }
  });
  console.log('Saved crop_numbers.png');
  await browser.close();
})();
