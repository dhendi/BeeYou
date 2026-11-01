const fs = require('fs');
const path = require('path');
const sharp = require('sharp');

const LOGO_PATH = path.resolve(__dirname, '../public/logo.png');

const targets = [
  // iOS Universal Splash
  {
    path: 'ios/App/App/Assets.xcassets/Splash.imageset/splash-2732x2732.png',
    width: 2732,
    height: 2732,
    logoWidth: 1050,
  },
  {
    path: 'ios/App/App/Assets.xcassets/Splash.imageset/splash-2732x2732-1.png',
    width: 2732,
    height: 2732,
    logoWidth: 1050,
  },
  {
    path: 'ios/App/App/Assets.xcassets/Splash.imageset/splash-2732x2732-2.png',
    width: 2732,
    height: 2732,
    logoWidth: 1050,
  },

  // Android Default
  {
    path: 'android/app/src/main/res/drawable/splash.png',
    width: 480,
    height: 320,
    logoWidth: 200,
  },

  // Android Landscape
  {
    path: 'android/app/src/main/res/drawable-land-mdpi/splash.png',
    width: 480,
    height: 320,
    logoWidth: 200,
  },
  {
    path: 'android/app/src/main/res/drawable-land-hdpi/splash.png',
    width: 800,
    height: 480,
    logoWidth: 320,
  },
  {
    path: 'android/app/src/main/res/drawable-land-xhdpi/splash.png',
    width: 1280,
    height: 720,
    logoWidth: 480,
  },
  {
    path: 'android/app/src/main/res/drawable-land-xxhdpi/splash.png',
    width: 1600,
    height: 960,
    logoWidth: 620,
  },
  {
    path: 'android/app/src/main/res/drawable-land-xxxhdpi/splash.png',
    width: 1920,
    height: 1280,
    logoWidth: 750,
  },

  // Android Portrait
  {
    path: 'android/app/src/main/res/drawable-port-mdpi/splash.png',
    width: 320,
    height: 480,
    logoWidth: 210,
  },
  {
    path: 'android/app/src/main/res/drawable-port-hdpi/splash.png',
    width: 480,
    height: 800,
    logoWidth: 310,
  },
  {
    path: 'android/app/src/main/res/drawable-port-xhdpi/splash.png',
    width: 720,
    height: 1280,
    logoWidth: 460,
  },
  {
    path: 'android/app/src/main/res/drawable-port-xxhdpi/splash.png',
    width: 960,
    height: 1600,
    logoWidth: 620,
  },
  {
    path: 'android/app/src/main/res/drawable-port-xxxhdpi/splash.png',
    width: 1280,
    height: 1920,
    logoWidth: 800,
  },
];

async function generateSplashScreens() {
  console.log('Generating BeeYou branded splash screens...');

  for (const target of targets) {
    const fullPath = path.resolve(__dirname, '..', target.path);
    const dir = path.dirname(fullPath);
    if (!fs.existsSync(dir)) {
      fs.mkdirSync(dir, { recursive: true });
    }

    const resizedLogo = await sharp(LOGO_PATH)
      .resize({
        width: target.logoWidth,
        fit: 'contain',
        background: { r: 255, g: 255, b: 255, alpha: 0 },
      })
      .toBuffer();

    await sharp({
      create: {
        width: target.width,
        height: target.height,
        channels: 4,
        background: { r: 255, g: 255, b: 255, alpha: 1 },
      },
    })
      .composite([
        {
          input: resizedLogo,
          gravity: 'center',
        },
      ])
      .png({ quality: 95 })
      .toFile(fullPath);

    console.log(`Generated: ${target.path} (${target.width}x${target.height})`);
  }

  console.log('All splash screens successfully generated!');
}

generateSplashScreens().catch((err) => {
  console.error('Error generating splash screens:', err);
  process.exit(1);
});
