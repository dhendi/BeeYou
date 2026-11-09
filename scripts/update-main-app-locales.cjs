const fs = require('fs');
const path = require('path');

const locales = {
  de: {
    'Main App': 'Haupt-App',
    'Return to Main App': 'Zurück zur Haupt-App',
    'Return to main app': 'Zurück zur Haupt-App'
  },
  el: {
    'Main App': 'Κύρια Εφαρμογή',
    'Return to Main App': 'Επιστροφή στην Κύρια Εφαρμογή',
    'Return to main app': 'Επιστροφή στην κύρια εφαρμογή'
  },
  es: {
    'Main App': 'App Principal',
    'Return to Main App': 'Volver a la App Principal',
    'Return to main app': 'Volver a la app principal'
  },
  fr: {
    'Main App': 'App Principale',
    'Return to Main App': "Retour à l'application principale",
    'Return to main app': "Retour à l'application principale"
  },
  fr_ca: {
    'Main App': 'App Principale',
    'Return to Main App': "Retour à l'application principale",
    'Return to main app': "Retour à l'application principale"
  },
  ja: {
    'Main App': 'メインアプリ',
    'Return to Main App': 'メインアプリに戻る',
    'Return to main app': 'メインアプリに戻る'
  },
  ko: {
    'Main App': '기본 앱',
    'Return to Main App': '기본 앱으로 돌아가기',
    'Return to main app': '기본 앱으로 돌아가기'
  },
  ru: {
    'Main App': 'Основное приложение',
    'Return to Main App': 'Вернуться в приложение',
    'Return to main app': 'Вернуться в приложение'
  },
  vi: {
    'Main App': 'Ứng dụng chính',
    'Return to Main App': 'Quay lại ứng dụng chính',
    'Return to main app': 'Quay lại ứng dụng chính'
  },
  zh: {
    'Main App': '主应用',
    'Return to Main App': '返回主应用',
    'Return to main app': '返回主应用'
  }
};

for (const [lang, translations] of Object.entries(locales)) {
  const filePath = path.join(__dirname, '..', 'public', 'locales', `${lang}.json`);
  if (!fs.existsSync(filePath)) {
    console.warn(`File not found: ${filePath}`);
    continue;
  }
  const data = JSON.parse(fs.readFileSync(filePath, 'utf8'));
  for (const [k, v] of Object.entries(translations)) {
    data[k] = v;
  }
  fs.writeFileSync(filePath, JSON.stringify(data, null, 2), 'utf8');
  console.log(`Updated ${lang}.json with Main App keys.`);
}
