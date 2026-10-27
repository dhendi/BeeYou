import puppeteer from 'puppeteer-core';
import fs from 'fs';
import path from 'path';

const DENSITIES = [
  { name: 'mipmap-mdpi', size: 48, foregroundSize: 108 },
  { name: 'mipmap-hdpi', size: 72, foregroundSize: 162 },
  { name: 'mipmap-xhdpi', size: 96, foregroundSize: 216 },
  { name: 'mipmap-xxhdpi', size: 144, foregroundSize: 324 },
  { name: 'mipmap-xxxhdpi', size: 192, foregroundSize: 432 },
];

async function generateIcons() {
  console.log('Launching headless Chrome to generate Android launcher icons...');
  const browser = await puppeteer.launch({
    executablePath: 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe',
    args: ['--no-sandbox', '--disable-setuid-sandbox']
  });
  const page = await browser.newPage();

  const icon1024Base64 = fs.readFileSync('public/icon-1024.png').toString('base64');
  const mascotBase64 = fs.readFileSync('public/mascot-transparent.png').toString('base64');

  await page.setContent(`
    <html>
      <body style="margin: 0; background: transparent;">
        <img id="iconFull" src="data:image/png;base64,${icon1024Base64}" />
        <img id="mascot" src="data:image/png;base64,${mascotBase64}" />
      </body>
    </html>
  `);

  await page.waitForSelector('#iconFull');
  await page.waitForSelector('#mascot');

  const resBaseDir = path.resolve('android/app/src/main/res');

  for (const d of DENSITIES) {
    const targetDir = path.join(resBaseDir, d.name);
    if (!fs.existsSync(targetDir)) {
      fs.mkdirSync(targetDir, { recursive: true });
    }

    // 1. Generate ic_launcher.png (square legacy icon)
    const launcherDataUrl = await page.evaluate((size) => {
      const img = document.getElementById('iconFull');
      const cvs = document.createElement('canvas');
      cvs.width = size;
      cvs.height = size;
      const ctx = cvs.getContext('2d');
      ctx.imageSmoothingEnabled = true;
      ctx.imageSmoothingQuality = 'high';
      ctx.drawImage(img, 0, 0, size, size);
      return cvs.toDataURL('image/png');
    }, d.size);

    fs.writeFileSync(path.join(targetDir, 'ic_launcher.png'), Buffer.from(launcherDataUrl.split(',')[1], 'base64'));

    // 2. Generate ic_launcher_round.png (round legacy icon)
    const roundDataUrl = await page.evaluate((size) => {
      const img = document.getElementById('iconFull');
      const cvs = document.createElement('canvas');
      cvs.width = size;
      cvs.height = size;
      const ctx = cvs.getContext('2d');
      ctx.imageSmoothingEnabled = true;
      ctx.imageSmoothingQuality = 'high';

      ctx.beginPath();
      ctx.arc(size / 2, size / 2, size / 2, 0, Math.PI * 2);
      ctx.closePath();
      ctx.clip();

      ctx.drawImage(img, 0, 0, size, size);
      return cvs.toDataURL('image/png');
    }, d.size);

    fs.writeFileSync(path.join(targetDir, 'ic_launcher_round.png'), Buffer.from(roundDataUrl.split(',')[1], 'base64'));

    // 3. Generate ic_launcher_foreground.png (adaptive foreground layer)
    // Size is 108dp (e.g., 432px for xxxhdpi). Safe zone is inner 66% (72dp/108dp).
    const foregroundDataUrl = await page.evaluate((fgSize) => {
      const mascot = document.getElementById('mascot');
      const cvs = document.createElement('canvas');
      cvs.width = fgSize;
      cvs.height = fgSize;
      const ctx = cvs.getContext('2d');
      ctx.imageSmoothingEnabled = true;
      ctx.imageSmoothingQuality = 'high';

      // Draw mascot scaled to fit within the safe zone (center ~72% to ensure visibility and prevent clipping)
      const scale = 0.72;
      const drawSize = fgSize * scale;
      const offset = (fgSize - drawSize) / 2;

      ctx.drawImage(mascot, offset, offset, drawSize, drawSize);
      return cvs.toDataURL('image/png');
    }, d.foregroundSize);

    fs.writeFileSync(path.join(targetDir, 'ic_launcher_foreground.png'), Buffer.from(foregroundDataUrl.split(',')[1], 'base64'));
    console.log(`Generated icons for ${d.name} (launcher: ${d.size}x${d.size}, foreground: ${d.foregroundSize}x${d.foregroundSize})`);
  }

  await browser.close();
  console.log('All Android launcher icons generated successfully!');
}

generateIcons().catch((err) => {
  console.error('Error generating Android icons:', err);
  process.exit(1);
});
