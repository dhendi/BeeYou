const fs = require('fs');

const jaPath = 'public/locales/ja.json';
const ja = JSON.parse(fs.readFileSync(jaPath, 'utf8'));

const jaRefinements = {
  // Stray markers and cleanups
  "Communication Support Passport": "コミュニケーションサポートパスポート",
  "Fidgets • Calming • Timers • Coping": "フィジェット • 落ち着き • タイマー • クールダウン",
  "Fidgets": "フィジェット",
  "Fidget toys, calm breathing pacers, visual countdown timers, and decision tools.": "フィジェット、呼吸ペーサー、円形カウントダウンタイマー、意思決定ツール。",
  "Pack sunglasses & fidget": "サングラスとフィジェットを準備する",
  "Mood Reflection Journal": "気分と感情の振り返り日記",
  "Mood & Reflection Journal": "気分と感情の振り返り日記",
  "Deep feelings, sensory triggers, and bodily check-ins": "感情の深まり、感覚刺激のきっかけ、からだの調子の記録",

  // Me Space & Self-Advocacy
  "Me & Wellbeing": "わたしと健康",
  "Me & Wellbeing Guide": "「わたしと健康」の使い方",
  "How to Add & Organize Wellbeing Cards": "ウェルビーイングカードの追加と整理",
  "What do you want on your Me & Wellbeing tab?": "「わたしと健康」タブに何を表示しますか？",
  "Your Me & Wellbeing space is currently empty. Choose which self-advocacy, logs, and wellness cards you want to see, or turn them on and off anytime.": "「わたしと健康」エリアは現在空です。表示したい自己表現カード、記録ログ、ウェルネスカードを選択してください。いつでもON/OFFを切り替えられます。",
  "Self-Advocacy": "自己表現・配慮",
  "Self-advocacy": "自己表現・配慮",
  "Self-Advocacy & Health Safety": "自己表現と健康・安全",
  "Choose Cards": "カードを選択",
  "Turn All Cards ON": "すべてのカードをONにする",
  "Customize Me Space Now": "「わたしと健康」をカスタマイズ",

  // Schedule & Routines
  "What do you want on your schedule?": "スケジュールに何を表示しますか？",
  "Your visual schedule is currently empty. Choose which routines to enable or learn how to add custom schedules.": "視覚的スケジュールは現在空です。有効にしたいルーティンを選ぶか、新しくスケジュールを作成してください。",
  "Pick Routines": "ルーチンを選択",
  "Schedules & Calendar": "スケジュール＆カレンダー",
  "Schedules": "スケジュール",
  "Visual Schedule": "視覚的スケジュール",

  // Caregiver & Switcher
  "Who's Using BeeYou?": "だれがBeeYouを使いますか？",
  "Primary Profile": "メインプロフィール",
  "Family Profiles": "家族のプロフィール",
  "Select your profile for instant access, or tap Caregiver to unlock with your PIN.": "プロフィールを選択してすぐに使うか、保護者をタップしてPINで解除してください。",
  "Caregiver": "保護者・支援者",
  "Alerts & Reports": "通知とレポート",

  // Category Badges & Navigation
  "Core": "基本",
  "Sensory": "感覚サポート",
  "Health": "健康",
  "Support": "サポート",
  "NEXT": "次へ",
  "Next": "次へ",
  "Mon - Fri": "月〜金",
  "Weekends": "土・日",
  "Today": "今日"
};

for (const [k, v] of Object.entries(jaRefinements)) {
  ja[k] = v;
}

// Clean any accidental leading markers across all keys
for (const [k, v] of Object.entries(ja)) {
  if (typeof v === 'string') {
    let clean = v.replace(/^>\s*/, '').trim();
    clean = clean.replace(/ビジュアル\s+スケジュール/g, 'ビジュアルスケジュール');
    ja[k] = clean;
  }
}

fs.writeFileSync(jaPath, JSON.stringify(ja, null, 2), 'utf8');
console.log('Successfully polished Japanese ja.json with refined clinical and neurodivergent terms.');
