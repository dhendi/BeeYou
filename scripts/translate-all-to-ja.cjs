const fs = require('fs');
const path = require('path');

const jaPath = path.join(__dirname, '../public/locales/ja.json');
const dePath = path.join(__dirname, '../public/locales/de.json');

const ja = JSON.parse(fs.readFileSync(jaPath, 'utf8'));
const de = JSON.parse(fs.readFileSync(dePath, 'utf8'));

// Identify missing keys in ja compared to de (de has full ~8,610 key universe)
const missingKeys = Object.keys(de).filter(k => ja[k] === undefined);
console.log(`Starting Japanese (ja) upgrade: ${missingKeys.length} missing keys to translate...`);

// Helper to strip emojis
function stripEmojis(str) {
  if (typeof str !== 'string') return str;
  return str.replace(/[\u{1F300}-\u{1FAFF}\u{2600}-\u{26FF}\u{2700}-\u{27BF}]/gu, '').replace(/\s{2,}/g, ' ').trim();
}

// 1. Explicit Clinical, AAC, and UI Japanese Dictionary
const EXACT_REPLACEMENTS = {
  // Navigation & Core UI
  "Home": "ホーム",
  "Schedule": "日課・予定",
  "Visual Schedule": "視覚的スケジュール",
  "Today's Schedule": "今日のスケジュール",
  "My Day": "今日の一日",
  "Toolkit": "ツール",
  "Tools": "ツール",
  "Sensory Toolkit": "感覚ツール",
  "Me": "わたし",
  "About Me": "わたしについて",
  "Caregiver Hub": "保護者ハブ",
  "Caregiver Shield": "保護者ロック",
  "Protected Setting": "保護者制限エリア",
  "Hold button for 3 seconds or enter your 4-digit PIN to access caregiver settings": "ボタンを3秒長押しするか、4桁のPINを入力して保護者設定を開きます",
  "Tip: 3s hold bypasses": "ヒント: 3秒長押しで解除",
  "Create / Change PIN": "PINを作成 / 変更",
  "Enter 4-digit PIN": "4桁のPINを入力",
  "Set Caregiver PIN": "保護者PINを設定",
  "Wrong PIN. Try again.": "PINが正しくありません。もう一度お試しください。",
  "Enter PIN": "PINを入力",
  "4-digit PIN": "4桁のPIN",
  "Hello": "こんにちは",
  "Hi": "こんにちは",
  "Welcome to BeeYou": "BeeYouへようこそ",
  "Have a wonderful, calm day!": "穏やかで素敵な一日を！",

  // Dashboard Customizer
  "Dashboard Tools": "ダッシュボードツール",
  "Active": "有効",
  "Choices": "ツール選択",
  "Order": "表示順",
  "Presets (5)": "プリセット (5)",
  "All ON": "すべてON",
  "All OFF": "すべてOFF",
  "Reset": "リセット",
  "All Tools": "すべてのツール",
  "Core & Schedule": "基本＆日課",
  "Sensory": "感覚サポート",
  "Health & Energy": "健康＆エネルギー",
  "Support": "サポート",
  "Core": "基本",
  "Health": "健康",
  "Curated Profile Presets": "厳選プロフィールプリセット",
  "Daily Welcome Greeting is Always Active": "毎日のあいさつは常にONです",
  "Daily Welcome Greeting is Always ON": "毎日のあいさつは常にONです",
  "Your mascot companion greeting and name banner are always active at the top of your dashboard.": "マスコットのあいさつとバナーは常にダッシュボード上部に表示されます。",
  "Mascot companion and greeting banner stay at the top of your dashboard.": "マスコットのあいさつとバナーは常にダッシュボード上部に表示されます。",
  "Design 1-tap widgets for phone or tablet home screen": "スマホやタブレットのホーム画面用ワンタップウィジェットを作成",
  "Widget Studio": "ウィジェットスタジオ",
  "Live Home Dashboard Sequence": "ホームダッシュボードの表示順",
  "This is the exact top-to-bottom layout of your home screen. Use the arrows to reorder items or hide any card.": "ホーム画面の上から下への表示順です。矢印で並び替えや非表示ができます。",
  "Daily Mascot Greeting & Banner": "毎日のマスコットあいさつ＆バナー",
  "Always displays at the very top of the dashboard": "常にダッシュボードの最上部に表示されます",
  "Fixed Header": "固定ヘッダー",
  "No tools are currently enabled": "有効なツールがありません",
  "Your home dashboard will start clean and empty. Switch back to Choices to pick tools, or apply a curated preset!": "ホームダッシュボードはすっきり空の状態で始まります。「ツール選択」で選ぶか、プリセットを適用してください！",
  "Apply Sensory Calm": "「感覚の落ち着き」を適用",
  "Apply School & Routine": "「学校＆ルーティン」を適用",
  "Pick Custom Tools": "カスタムツールを選択",
  "Dashboard starts clean & empty": "ダッシュボードはすっきり空の状態で開始",
  "tools active on dashboard": "個のツールが有効",
  "Save Dashboard": "ダッシュボードを保存",
  "Save My Dashboard": "ダッシュボードを保存",
  "Search tools...": "ツールを検索...",
  "Search tools (e.g. calm, schedule, sound, aac, timer)...": "ツールを検索（例: 落ち着き、スケジュール、音、AAC、タイマー）...",
  "Clear Filter": "フィルターを解除",
  "No tools match": "一致するツールがありません",
  "tools included": "個のツールを含む",
  "Apply Preset": "プリセットを適用",
  "What do you want on your home dashboard?": "ホームダッシュボードに何を表示しますか？",
  "Your home dashboard is currently empty. Choose which tools and widgets you want to see, or turn them on and off anytime.": "ホームダッシュボードは現在空です。表示したいツールを選んでください。いつでもON/OFFできます。",
  "Choose which tools appear on your home screen. Turn them ON or OFF anytime.": "ホーム画面に表示するツールを選びます。いつでもON/OFFを切り替えられます。",
  "Choose Tools & Widgets": "ツール＆ウィジェットを選択",
  "Tap the Customize Button": "「カスタマイズ」をタップ",
  "Choose Your Favorite Widgets": "お気に入りのウィジェットを選択",
  "Reorder & Design Device Widgets": "ウィジェットの並び替え・作成",
  "How to Add & Organize Home Widgets": "ホームウィジェットの追加と整理",

  // AAC & Communication
  "AAC": "AAC",
  "AAC Communication": "AACコミュニケーション",
  "Communication First": "コミュニケーション最優先",
  "Non-Verbal & AAC": "ノンバーバル＆AAC",
  "Instant speech phrases, printable communication passport & mood check-in for fast, clear expression.": "すばやく明確に意思を伝えるための音声フレーズ、印刷用パスポート、気分チェックイン。",
  "Quick Communication Phrases": "クイック発話フレーズ",
  "Speak": "話す",
  "Clear": "消去",
  "Delete": "削除",
  "Backspace": "1文字削除",
  "NEXT": "次へ",
  "Next": "次へ",
  "Hungry": "お腹がすいた",
  "Thirsty": "のどが渇いた",
  "I am hungry": "お腹がすいた",
  "I am thirsty": "のどが渇いた",
  "I need help": "手伝ってください",
  "I need the bathroom": "トイレに行きたい",
  "I want to take a break": "休憩したい",
  "I feel overwhelmed": "刺激が多すぎてつらい",
  "I need quiet space": "静かな場所に行きたい",
  "I'm On My Way": "今向かっています！",
  "I am ready": "準備ができました",
  "I want": "〜がほしい",
  "I feel": "〜な気持ち",
  "Yes": "はい",
  "No": "いいえ",
  "Please": "おねがい",
  "Thank you": "ありがとう",
  "Stop": "やめて",
  "More": "もっと",
  "Finished": "おしまい",
  "SmartFlow Next Word": "おすすめの次の言葉",

  // Sensory & Somatic Regulation
  "Box Breathing": "ボックス呼吸法",
  "5-4-3-2-1 Grounding": "5-4-3-2-1 感覚グラウンディング",
  "Grounding": "感覚グラウンディング",
  "Sensory Grounding": "感覚グラウンディング",
  "Visual Pie Clock": "ビジュアルタイマー",
  "Circular Pie Timer": "円形ビジュアルタイマー",
  "Visual Countdown Timer": "視覚的カウントダウンタイマー",
  "Pie timer": "円形タイマー",
  "Incredible 5-Point Scale": "5段階感情スケール",
  "5-Point Emotional Scale": "5段階感情スケール",
  "Spoon Theory Energy Budget": "スプーン理論エネルギー残量",
  "Spoon Energy Budget": "スプーンエネルギー残量",
  "Spoon stamina budget, decision wheel, routine checklist & visual timer to break choice paralysis.": "選択の疲れを防ぐためのスプーンエネルギー管理、ルーレット、ルーティン一覧、ビジュアルタイマー。",
  "Decision Wheel Spinner": "意思決定ルーレット",
  "Decision Wheel": "意思決定ルーレット",
  "Digital Fidget Corner": "デジタルフィジェット",
  "Digital Fidget Toys": "デジタルフィジェット",
  "Fidget & Play": "フィジェット＆プレイ",
  "Sensory Calm": "感覚の落ち着き",
  "Sensory & Focus": "感覚＆集中",
  "Quiet background soundscapes, digital fidgets, 5-point scale & mood log for calming & de-escalation.": "落ち着きを取り戻すための穏やかな環境音、デジタルフィジェット、5段階スケール、気分ログ。",
  "Sensory Soundscape": "感覚環境音",
  "School & Routine": "学校＆ルーティン",
  "Daily Structure": "一日のリズム",
  "Visual schedule, pie countdown timer, adventure social prep & quick speech tiles for daily routines.": "日々の生活のための視覚的スケジュール、円形タイマー、おでかけストーリー、クイック発話タイル。",
  "Essential 3": "基本の3つ",
  "Low Stimulation": "低刺激モード",
  "Ultra-clean baseline: Visual schedule, calming sensory soundscape, and daily mood journal.": "極めてシンプルな構成：視覚的スケジュール、穏やかな環境音、毎日の気分ログ。",
  "Focus & Energy": "集中＆エネルギー",
  "Executive Function": "実行機能サポート",
  "Focus": "集中",
  "Calm & Reset": "落ち着き＆リセット",
  "Sensory Play": "感覚プレイ",
  "Time & Focus": "時間＆集中",
  "Emotion & SOS": "感情＆SOS",
  "Sensory SOS": "感覚SOS",
  "Emergency Sensory Calm": "緊急感覚クールダウン",
  "Noise Meter": "騒音計",
  "Fluid Sandbox": "流体サンドボックス",
  "Calm Paint": "落ち着きのお絵かき",

  // Tab Guides
  "Home Dashboard Guide": "ホームダッシュボードの使い方",
  "Personalize your home screen with the exact tools and companions you need each day.": "毎日の生活に必要なツールやマスコットで、ホーム画面を自分好みに設定できます。",
  "Customize Dashboard Now": "今すぐダッシュボードをカスタマイズ",
  "Tap \"Customize\" or \"Widgets\" at the top of your screen, or scroll to the bottom and tap \"+ Customize Dashboard Widgets\".": "画面上部の「カスタマイズ」や「ウィジェット」をタップするか、一番下までスクロールして「＋ダッシュボードのカスタマイズ」をタップします。",
  "Step 1 • Location": "ステップ 1 • 場所",
  "Toggle tools on or off with a single tap: Mascot Companion, Today's Routine Schedule, Quick AAC Talker, Feelings Check-In, Soundscapes, and Visual Pie Timer.": "ワンタップでツールをON/OFFできます：マスコット、今日のルーティン、クイックAAC発話、気持ちのチェックイン、環境音、円形タイマー。",
  "Step 2 • Selection": "ステップ 2 • 選択",
  "Drag your favorite dashboard tools to the top, or tap \"Widgets\" to design 1-tap sensory and schedule widgets for your phone home screen.": "お気に入りのツールを上にドラッグするか、「ウィジェット」をタップしてスマホのホーム画面用ウィジェットを作成できます。",
  "Step 3 • Widgets & Layout": "ステップ 3 • ウィジェットと配置",

  "Visual Schedule Guide": "視覚的スケジュールの使い方",
  "How to Add & Customize Your Schedule": "スケジュールの追加とカスタマイズ",
  "Create predictable, supportive visual schedules with timers, sticker icons, and chimes.": "タイマー、ステッカー、チャイム音を使って、見通しが持てる安心のスケジュールを作成します。",
  "Customize Schedule Now": "今すぐスケジュールをカスタマイズ",
  "Tap Customize Schedule or + Add": "「スケジュールをカスタマイズ」または「＋追加」をタップ",
  "Tap the amber \"Customize Schedule\" button in the top header or tap \"+ New Routine\" to start building.": "上部ヘッダーの「スケジュールをカスタマイズ」または「＋新しいルーティン」をタップして作成を開始します。",
  "Step 1 • Action": "ステップ 1 • はじめに",
  "1-Tap Ready Templates": "ワンタップ簡単テンプレート",
  "Switch to the \"Templates\" tab to instantly import morning, evening, school, hygiene, and calm sanctuary flows with one click.": "「テンプレート」タブに切り替えると、朝、夜、学校、身支度、クールダウンの流れをワンクリックで取り込めます。",
  "Step 2 • Templates": "ステップ 2 • テンプレート",
  "Add Custom Steps & Timers": "ステップとタイマーの追加",
  "Customize step names, choose recognizable stickers, set optional step countdown timers, and choose calming completion chimes.": "ステップ名を変更し、わかりやすいステッカーを選び、カウントダウンタイマーや完了音を設定できます。",
  "Step 3 • Personalize": "ステップ 3 • カスタマイズ",

  "Sensory Toolkit Guide": "感覚ツールの使い方",
  "How to Add & Customize Sensory Tools": "感覚ツールの追加とカスタマイズ",
  "Keep the exact regulation, breathing, and focus tools you need organized and clutter-free.": "気持ちを落ち着かせ、呼吸や集中を助けるツールをすっきりと整理できます。",
  "Customize Tools Now": "今すぐツールをカスタマイズ",
  "Tap \"Customize\" in the top right corner of the Tools screen to open your sensory cards tray.": "ツール画面右上の「カスタマイズ」をタップして、感覚カードトレイを開きます。",
  "Step 1 • Open Tray": "ステップ 1 • トレイを開く",
  "Toggle Your Regulation Favorites": "お気に入りのツールを切り替え",
  "Turn on only the tools that help you feel grounded: Sensory Soundscapes, Visual Breathing Pacer, Fluid Sandbox, Noise Meter, Digital Fidgets, Calm Paint, and Decision Wheel.": "落ち着きを助けるツールだけをONにします：環境音、呼吸ペーサー、流体サンドボックス、騒音計、フィジェット、お絵かき、ルーレット。",
  "Step 2 • Select Tools": "ステップ 2 • ツール選択",
  "Reorder Your Regulation Cards": "カードの並び替え",
  "Position your most important calming and focus tools at the top so they are always instantly reachable when you need comfort.": "もっとも大切なツールを上に配置することで、必要なときにいつでもすぐに使えます。",
  "Step 3 • Layout": "ステップ 3 • 配置",

  "Me & Wellbeing Guide": "「わたし」と健康の使い方",
  "How to Add & Organize Wellbeing Cards": "ウェルビーイングカードの追加と整理",
  "Personalize self-advocacy cards, emergency profiles, health tracking, and daily check-ins.": "自己表現カード、緊急プロフィール、健康の記録、毎日のチェックインを設定できます。",
  "Customize Me Space Now": "「わたし」のエリアをカスタマイズ",
  "Tap \"Customize\" in the top header to manage which personal wellness cards appear in your space.": "上部ヘッダーの「カスタマイズ」をタップして、表示するカードを管理します。",
  "Step 1 • Header Button": "ステップ 1 • ヘッダーボタン",
  "Select Your Wellbeing Tools": "ツールを選択",
  "Choose which cards to display: Feelings & Thermometer, About Me & Emergency ID, Mood & Sensory Journal, Medication Reminders, Daily Recollection, Communication Passport, and Spoon Budget.": "表示するカードを選択します：感情温度計、自己紹介＆緊急ID、気分・感覚ログ、服薬リマインダー、一日のふりかえり、コミュニケーションパスポート、スプーン残量。",
  "Step 2 • Your Needs": "ステップ 2 • 必要なもの",
  "Self-Advocacy & Health Safety": "自己表現と健康・安全",
  "Keep your emergency ID, medical notes, and communication preferences ready to show helpers, teachers, or medical providers whenever needed.": "支援者や先生、医療関係者にすぐ見せられるよう、緊急IDや配慮事項を準備しておけます。",
  "Step 3 • Peace of Mind": "ステップ 3 • 安心と安全",

  "Got it, let me explore first": "了解、まずは使ってみる",
  "Step": "ステップ",

  // Caregiver & Profiles
  "Profiles": "プロフィール",
  "Profile": "プロフィール",
  "Switch Profile or Caregiver": "プロフィールまたは保護者の切り替え",
  "Who's Using BeeYou?": "だれがBeeYouを使いますか？",
  "Family Profiles": "家族のプロフィール",
  "Select your profile for instant access, or tap Caregiver to unlock with your PIN.": "プロフィールを選択してすぐに使うか、保護者をタップしてPINで解除してください。",
  "Primary Profile": "メインプロフィール",
  "Instant Access": "すぐに使う",
  "Caregiver": "保護者・支援者",
  "Alerts & Reports": "通知とレポート",
  "+ Add Profile": "＋ プロフィールを追加",
  "Add Profile": "プロフィールを追加",
  "Edit Profile": "プロフィールを編集",
  "Profile Name": "プロフィール名",
  "Packs": "パック",
  "Mon - Fri": "月〜金",
  "Weekends": "土・日",
  "Today": "今日",
  "Schedules & Calendar": "スケジュール＆カレンダー",
  "Schedules": "スケジュール",
  "What do you want on your schedule?": "スケジュールに何を表示しますか？",
  "Your visual schedule is currently empty. Choose which routines to enable or learn how to add custom schedules.": "視覚的スケジュールは現在空です。有効にしたいルーティンを選ぶか、新しくスケジュールを作成してください。"
};

// 2. Japanese Linguistic and Clinical Sanitization Rules
function applyLinguisticRules(translated, originalKey) {
  if (typeof translated !== 'string') return translated;
  let text = stripEmojis(translated);

  // Exact replacement match
  if (EXACT_REPLACEMENTS[originalKey]) {
    return EXACT_REPLACEMENTS[originalKey];
  }

  // 1. Learner -> Profile / User (Strict User Mandate)
  text = text.replace(/学習者/g, 'プロフィール');
  text = text.replace(/生徒/g, 'ユーザー');
  text = text.replace(/児童/g, 'お子さま');

  // 2. Physical House -> Home Dashboard
  if (originalKey.includes('Home') && !originalKey.includes('Homework') && !originalKey.includes('Homeless')) {
    text = text.replace(/家/g, 'ホーム');
    text = text.replace(/自宅/g, 'ホーム');
  }

  // 3. Electrical Earthing -> Grounding
  text = text.replace(/接地/g, 'グラウンディング');
  text = text.replace(/アース/g, 'グラウンディング');

  // 4. Commercial Purchase Order -> Sequence Order / Reorder
  if (originalKey.includes('Order') || originalKey.includes('Reorder')) {
    text = text.replace(/注文/g, '並び替え');
    text = text.replace(/発注/g, '表示順');
  }

  // 5. Bakery Pie -> Visual Countdown Timer
  if (originalKey.includes('Pie') || originalKey.includes('Clock') || originalKey.includes('Timer')) {
    text = text.replace(/パイ時計/g, '円形タイマー');
    text = text.replace(/パイタイマー/g, '円形タイマー');
    text = text.replace(/ケーキ時計/g, 'ビジュアルタイマー');
  }

  // 6. Box Breathing -> Somatic Breathing
  if (originalKey.includes('Box Breathing')) {
    text = text.replace(/箱呼吸/g, 'ボックス呼吸法');
  }

  return text.trim();
}

// 3. Batch Google Translate for missing strings with polite throttling
async function translateBatch(items) {
  const combined = items.map((it, idx) => `<<<${idx}>>> ${it}`).join('\n');
  const q = encodeURIComponent(combined);
  const url = `https://translate.googleapis.com/translate_a/single?client=dict-chrome-ex&sl=en&tl=ja&dt=t&q=${q}`;

  const res = await fetch(url);
  if (!res.ok) {
    throw new Error(`Google Translate API responded with status ${res.status}`);
  }

  const json = await res.json();
  const rawCombined = json[0].map(c => c[0]).join('');

  const results = [];
  for (let i = 0; i < items.length; i++) {
    const marker = `<<<${i}>>>`;
    const nextMarker = `<<<${i + 1}>>>`;
    const startIdx = rawCombined.indexOf(marker);

    if (startIdx !== -1) {
      const contentStart = startIdx + marker.length;
      const endIdx = rawCombined.indexOf(nextMarker, contentStart);
      const piece = endIdx !== -1
        ? rawCombined.substring(contentStart, endIdx)
        : rawCombined.substring(contentStart);

      const cleaned = applyLinguisticRules(piece.trim(), items[i]);
      results.push(cleaned || items[i]);
    } else {
      results.push(applyLinguisticRules(items[i], items[i]));
    }
  }

  return results;
}

async function main() {
  // First, apply all exact clinical replacements to existing keys in ja
  for (const [k, v] of Object.entries(EXACT_REPLACEMENTS)) {
    ja[k] = v;
  }

  // Sanitize existing keys in ja with linguistic rules and emoji removal
  for (const [k, v] of Object.entries(ja)) {
    if (typeof v === 'string') {
      ja[k] = applyLinguisticRules(v, k);
    }
  }

  // Translate missing keys in batches of 25
  const BATCH_SIZE = 25;
  const batches = [];
  for (let i = 0; i < missingKeys.length; i += BATCH_SIZE) {
    batches.push(missingKeys.slice(i, i + BATCH_SIZE));
  }

  console.log(`Translating ${missingKeys.length} missing keys into Japanese in ${batches.length} batches...`);
  let completed = 0;

  for (let i = 0; i < batches.length; i++) {
    const batch = batches[i];
    try {
      const toTranslate = [];
      const translatedMap = {};

      for (const item of batch) {
        if (EXACT_REPLACEMENTS[item]) {
          translatedMap[item] = EXACT_REPLACEMENTS[item];
        } else {
          toTranslate.push(item);
        }
      }

      if (toTranslate.length > 0) {
        const results = await translateBatch(toTranslate);
        toTranslate.forEach((item, idx) => {
          translatedMap[item] = results[idx];
        });
      }

      for (const item of batch) {
        ja[item] = translatedMap[item] || item;
      }

      completed += batch.length;
      if (i % 10 === 0 || i === batches.length - 1) {
        console.log(`Progress: ${completed} / ${missingKeys.length} keys processed...`);
      }

      await new Promise(r => setTimeout(r, 60));
    } catch (err) {
      console.warn(`Batch ${i} failed, translating individually:`, err.message);
      for (const item of batch) {
        if (EXACT_REPLACEMENTS[item]) {
          ja[item] = EXACT_REPLACEMENTS[item];
        } else {
          try {
            const q = encodeURIComponent(item);
            const r = await fetch(`https://translate.googleapis.com/translate_a/single?client=dict-chrome-ex&sl=en&tl=ja&dt=t&q=${q}`);
            if (r.ok) {
              const d = await r.json();
              ja[item] = applyLinguisticRules(d[0].map(c => c[0]).join(''), item);
            } else {
              ja[item] = item;
            }
          } catch {
            ja[item] = item;
          }
        }
      }
    }
  }

  // Final pass: ensure exact replacements are strictly applied
  for (const [k, v] of Object.entries(EXACT_REPLACEMENTS)) {
    ja[k] = v;
  }

  // Clean any escaped keys
  const cleanJa = {};
  for (const [k, v] of Object.entries(ja)) {
    const ck = k.replace(/\\'/g, "'").replace(/\\"/g, '"');
    const cv = typeof v === 'string' ? v.replace(/\\'/g, "'").replace(/\\"/g, '"') : v;
    cleanJa[ck] = cv;
    if (ck !== k) cleanJa[k] = cv;
  }

  // Save updated ja.json
  fs.writeFileSync(jaPath, JSON.stringify(cleanJa, null, 2), 'utf8');
  console.log(`\nSUCCESS! Updated public/locales/ja.json with ${Object.keys(cleanJa).length} total keys.`);
}

main().catch(console.error);
