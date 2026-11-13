import type { CapacitorConfig } from '@capacitor/cli';

const config: CapacitorConfig = {
  appId: 'com.beeyou.app',
  appName: 'BeeYou',
  webDir: 'dist/client',
  backgroundColor: '#FAF7EE',
  server: {
    androidScheme: 'https',
    cleartext: false,
    hostname: 'localhost',
  },
  android: {
    backgroundColor: '#FAF7EE',
    allowMixedContent: false,
    captureInput: true,
  },
  ios: {
    backgroundColor: '#FAF7EE',
    scrollEnabled: false,
    contentInset: 'never',
    limitsNavigationsToAppBoundDomains: false,
    preferredContentMode: 'mobile',
    allowsLinkPreview: false,
  },
};

export default config;
