const fs = require('fs');
const path = require('path');

const zhPath = path.join(__dirname, '../public/locales/zh.json');
const elPath = path.join(__dirname, '../public/locales/el.json');

const zh = JSON.parse(fs.readFileSync(zhPath, 'utf8'));
const el = JSON.parse(fs.readFileSync(elPath, 'utf8'));

// Identify missing keys in zh compared to el (canonical 8,636 keys)
const missingKeys = Object.keys(el).filter(k => zh[k] === undefined);
console.log(`Starting Simplified Chinese (zh) upgrade: ${missingKeys.length} missing keys to translate...`);

// Helper to strip emojis
function stripEmojis(str) {
  if (typeof str !== 'string') return str;
  return str.replace(/[\u{1F300}-\u{1FAFF}\u{2600}-\u{26FF}\u{2700}-\u{27BF}]/gu, '').replace(/\s{2,}/g, ' ').trim();
}

// 1. Explicit Clinical, AAC, and UI Chinese Dictionary
const EXACT_REPLACEMENTS = {
  // Navigation & Core UI
  "Home": "首页",
  "Schedule": "日程",
  "Visual Schedule": "可视化日程",
  "Today's Schedule": "今日日程",
  "My Day": "我的一天",
  "Toolkit": "工具箱",
  "Tools": "工具箱",
  "Sensory Toolkit": "感官工具箱",
  "Me": "我的",
  "About Me": "关于我",
  "Caregiver Hub": "照护者中心",
  "Caregiver Shield": "照护者防护锁",
  "Protected Setting": "受保护设置",
  "Hold button for 3 seconds or enter your 4-digit PIN to access caregiver settings": "长按按钮3秒或输入4位PIN码以进入照护者设置",
  "Tip: 3s hold bypasses": "提示：长按3秒可跳过",
  "Create / Change PIN": "创建 / 修改PIN码",
  "Enter 4-digit PIN": "输入4位PIN码",
  "Set Caregiver PIN": "设置照护者PIN码",
  "Wrong PIN. Try again.": "PIN码错误，请重试。",
  "Enter PIN": "输入PIN码",
  "4-digit PIN": "4位PIN码",
  "Hello": "你好",
  "Hi": "嗨",
  "Welcome to BeeYou": "欢迎来到 BeeYou",
  "Have a wonderful, calm day!": "祝你度过美好平静的一天！",

  // Quick Action Pills
  "Plans": "计划变更",
  "Timer": "计时器",
  "Focus": "专注",
  "Print": "打印",
  "Widgets": "小组件",
  "Customize": "自定义",
  "Theme": "主题",
  "Alerts": "提醒",
  "Schedules": "日程",
  "Packs": "预设包",
  "Adventures": "探索故事",

  // Dashboard Customizer
  "Dashboard Tools": "仪表板工具",
  "Active": "已启用",
  "Choices": "选项",
  "Order": "排序",
  "Presets (5)": "预设方案 (5)",
  "All ON": "全部开启",
  "All OFF": "全部关闭",
  "Reset": "重置",
  "All Tools": "全部工具",
  "Core & Schedule": "基础与日程",
  "Sensory": "感官调节",
  "Health & Energy": "健康与精力",
  "Support": "辅助工具",
  "Core": "基础",
  "Health": "健康",
  "Curated Profile Presets": "精选档案预设",
  "Daily Welcome Greeting is Always Active": "每日问候始终保持开启",
  "Daily Welcome Greeting is Always ON": "每日问候始终保持开启",
  "Your mascot companion greeting and name banner are always active at the top of your dashboard.": "吉祥物问候与姓名横幅始终固定在仪表板顶部。",
  "Mascot companion and greeting banner stay at the top of your dashboard.": "吉祥物问候与姓名横幅始终固定在仪表板顶部。",
  "Design 1-tap widgets for phone or tablet home screen": "为手机或平板主屏幕设计一键式感官与日程小组件",
  "Widget Studio": "小组件工坊",
  "Live Home Dashboard Sequence": "实时首页布局顺序",
  "This is the exact top-to-bottom layout of your home screen. Use the arrows to reorder items or hide any card.": "这是首页自上而下的完整排列顺序。使用箭头调整顺序或隐藏任意卡片。",
  "Daily Mascot Greeting & Banner": "每日吉祥物问候与横幅",
  "Always displays at the very top of the dashboard": "始终显示在仪表板最上方",
  "Fixed Header": "固定顶部栏",
  "No tools are currently enabled": "当前未开启任何工具",
  "Your home dashboard will start clean and empty. Switch back to Choices to pick tools, or apply a curated preset!": "首页将以极简清爽状态呈现。返回“选项”挑选工具，或直接应用精选预设！",
  "Apply Sensory Calm": "应用感官平静预设",
  "Apply School & Routine": "应用校园与作息预设",
  "Pick Custom Tools": "自选定制工具",
  "Dashboard starts clean & empty": "仪表板以极简清爽呈现",
  "tools active on dashboard": "个工具已在仪表板启用",
  "Save Dashboard": "保存仪表板",
  "Save My Dashboard": "保存我的仪表板",
  "Search tools...": "搜索工具...",
  "Search tools (e.g. calm, schedule, sound, aac, timer)...": "搜索工具（如：平静、日程、声音、aac、计时器）...",
  "Clear Filter": "清除筛选",
  "No tools match": "没有找到匹配的工具",
  "tools included": "个包含的工具",
  "Apply Preset": "应用预设",
  "What do you want on your home dashboard?": "你想在首页看到哪些工具？",
  "Your home dashboard is currently empty. Choose which tools and widgets you want to see, or turn them on and off anytime.": "首页目前为空。请选择你想展示的工具和小组件，你可以随时开启或关闭它们。",
  "Choose which tools appear on your home screen. Turn them ON or OFF anytime.": "选择在主屏幕上显示的工具，随时可以开启或关闭。",
  "Choose Tools & Widgets": "挑选工具与小组件",
  "Tap the Customize Button": "点击“自定义”按钮",
  "Choose Your Favorite Widgets": "选择你最喜爱的小组件",
  "Reorder & Design Device Widgets": "排序并设计设备小组件",
  "How to Add & Organize Home Widgets": "如何添加与管理主屏幕小组件",

  // AAC & Communication
  "AAC": "AAC",
  "AAC Communication": "AAC 辅助沟通",
  "Communication First": "沟通优先",
  "Non-Verbal & AAC": "非语言与 AAC",
  "Instant speech phrases, printable communication passport & mood check-in for fast, clear expression.": "即时发声短语、可打印沟通护照及情绪记录，助你快速清晰表达。",
  "Quick Communication Phrases": "快速沟通短语",
  "Speak": "发声",
  "Clear": "清空",
  "Delete": "删除",
  "Backspace": "回退",
  "NEXT": "下一步",
  "Next": "下一步",
  "Hungry": "肚子饿",
  "Thirsty": "口渴",
  "I am hungry": "我饿了",
  "I am thirsty": "我渴了",
  "I need help": "我需要帮助",
  "I need the bathroom": "我想去洗手间",
  "I want to take a break": "我想休息一下",
  "I feel overwhelmed": "我感到过载了",
  "I need quiet space": "我需要安静的空间",
  "I'm On My Way": "我马上就到！",
  "I am ready": "我准备好了",
  "I want": "我想要",
  "I feel": "我感觉",
  "Yes": "是的",
  "No": "不要",
  "Please": "请",
  "Thank you": "谢谢",
  "Stop": "停止",
  "More": "还要",
  "Finished": "完成了",
  "SmartFlow Next Word": "SmartFlow 预测词",
  "Quick Chat": "快速对话",
  "Quick": "快捷",
  "Core Board": "核心词板",
  "Core": "核心",
  "Favorites": "收藏夹",
  "Favs": "收藏",
  "I": "我",
  "You": "你",
  "We": "我们",
  "Want": "想要",
  "Like": "喜欢",
  "Need": "需要",
  "Help": "帮助",
  "Go": "去",

  // Grammatical Parts of Speech (AAC Badges)
  "Person": "人物",
  "Verb": "动词",
  "Noun": "名词",
  "Descriptor": "描述词",
  "Social": "社交",
  "Alert": "警报",
  "Word": "词语",

  // Clinical Somatic & Regulation
  "Box Breathing": "方框呼吸法 (4-4-4-4)",
  "Box Breathing Pacer": "方框呼吸导引器",
  "5-4-3-2-1 Grounding": "5-4-3-2-1 感官着陆法",
  "Grounding": "感官着陆",
  "Sensory Grounding": "感官着陆",
  "Visual Pie Clock": "可视化圆盘倒计时器",
  "Circular Pie Timer": "圆形圆盘计时器",
  "Visual Countdown Timer": "可视化倒计时器",
  "Pie timer": "圆盘倒计时器",
  "Incredible 5-Point Scale": "神奇5分情绪量表",
  "5-Point Emotional Scale": "5分情绪量表",
  "Spoon Theory Energy Budget": "汤匙理论精力管理",
  "Spoon Energy Budget": "汤匙精力管理",
  "Spoon stamina budget, decision wheel, routine checklist & visual timer to break choice paralysis.": "汤匙耐力预算、决策转盘、作息清单与可视化计时器，助你摆脱选择困难。",
  "Decision Wheel Spinner": "决策转盘",
  "Decision Wheel": "决策转盘",
  "Digital Fidget Corner": "数字减压角",
  "Digital Fidget Toys": "数字减压小玩具",
  "Fidget & Play": "减压互动",
  "Sensory Calm": "感官平静",
  "Sensory & Focus": "感官与专注",
  "Quiet background soundscapes, digital fidgets, 5-point scale & mood log for calming & de-escalation.": "宁静背景音景、数字减压小玩具、5分量表及情绪日志，帮助平复心情与降温。",
  "Sensory Soundscape": "感官音景",
  "School & Routine": "校园与作息",
  "Daily Structure": "日常结构",
  "Visual schedule, pie countdown timer, adventure social prep & quick speech tiles for daily routines.": "可视化作息表、圆盘倒计时器、社交情境预习与快速沟通卡，助力日常生活。",
  "Essential 3": "核心三项",
  "Low Stimulation": "低感官刺激",
  "Ultra-clean baseline: Visual schedule, calming sensory soundscape, and daily mood journal.": "极简基础配置：可视化作息、舒缓感官音景及每日情绪日志。",
  "Focus & Energy": "专注与精力",
  "Executive Function": "执行功能",
  "Calm & Reset": "平复与重置",
  "Sensory Play": "感官探索",
  "Time & Focus": "时间与专注",
  "Emotion & SOS": "情绪与求助",
  "Sensory SOS": "感官求助 SOS",
  "Emergency Sensory Calm": "紧急感官平复",
  "Noise Meter": "环境噪音监测仪",
  "Fluid Sandbox": "流体解压沙盒",
  "Calm Paint": "沉浸静心绘画",
  "Ultra-quiet, gentle grounding voice for sensory overwhelm.": "超静音柔和沉稳音色，专为缓解感官过载而设计。",
  "Steady, grounded voice for reassurance during difficult moments.": "沉稳安定音色，在情绪波动时给予安抚与支持。",

  // Tab Guides
  "Home Dashboard Guide": "首页仪表板指南",
  "Personalize your home screen with the exact tools and companions you need each day.": "个性化定制主屏幕，配置你每天所需的一切工具与伙伴。",
  "Customize Dashboard Now": "立即自定义仪表板",
  "Tap \"Customize\" or \"Widgets\" at the top of your screen, or scroll to the bottom and tap \"+ Customize Dashboard Widgets\".": "点击屏幕顶部的“自定义”或“小组件”，或滑动至底部点击“+ 自定义仪表板小组件”。",
  "Step 1 • Location": "第 1 步 • 位置入口",
  "Toggle tools on or off with a single tap: Mascot Companion, Today's Routine Schedule, Quick AAC Talker, Feelings Check-In, Soundscapes, and Visual Pie Timer.": "一键开启或关闭工具：吉祥物伙伴、今日作息表、快捷 AAC 发声卡、情绪记录、舒缓音景及圆盘倒计时器。",
  "Step 2 • Selection": "第 2 步 • 工具挑选",
  "Drag your favorite dashboard tools to the top, or tap \"Widgets\" to design 1-tap sensory and schedule widgets for your phone home screen.": "将最常用的工具拖动至顶端，或点击“小组件”为手机桌面设计一键式感官与作息小组件。",
  "Step 3 • Widgets & Layout": "第 3 步 • 组件与布局",

  "Visual Schedule Guide": "可视化日程指南",
  "How to Add & Customize Your Schedule": "如何添加与自定义你的日程",
  "Create predictable, supportive visual schedules with timers, sticker icons, and chimes.": "利用计时器、贴纸图标与舒缓提示音，创建具有可预测性与支持性的可视化作息。",
  "Customize Schedule Now": "立即自定义日程",
  "Tap Customize Schedule or + Add": "点击自定义日程或 + 添加",
  "Tap the amber \"Customize Schedule\" button in the top header or tap \"+ New Routine\" to start building.": "点击顶部黄色“自定义日程”按钮或点击“+ 新建日程”开始创建。",
  "Step 1 • Action": "第 1 步 • 开始创建",
  "1-Tap Ready Templates": "一键就绪的精选模板",
  "Switch to the \"Templates\" tab to instantly import morning, evening, school, hygiene, and calm sanctuary flows with one click.": "切换到“模板”标签页，一键导入早晨、晚间、学校、卫生习惯和静心放松流程。",
  "Step 2 • Templates": "第 2 步 • 导入模板",
  "Add Custom Steps & Timers": "添加自定义步骤与倒计时",
  "Customize step names, choose recognizable stickers, set optional step countdown timers, and choose calming completion chimes.": "自定义步骤名称，挑选易于辨识的贴纸，设置可选的步骤倒计时，并选择舒缓的完成提示音。",
  "Step 3 • Personalize": "第 3 步 • 个性化定制",

  "Sensory Toolkit Guide": "感官工具箱指南",
  "How to Add & Customize Sensory Tools": "如何添加与管理感官调节工具",
  "Keep the exact regulation, breathing, and focus tools you need organized and clutter-free.": "保持调节、呼吸与专注工具井井有条，随时轻松获取。",
  "Customize Tools Now": "立即管理工具箱",
  "Tap \"Customize\" in the top right corner of the Tools screen to open your sensory cards tray.": "点击工具屏幕右上角的“自定义”打开感官卡片托盘。",
  "Step 1 • Open Tray": "第 1 步 • 打开管理面板",
  "Toggle Your Regulation Favorites": "开启你喜爱的调节工具",
  "Turn on only the tools that help you feel grounded: Sensory Soundscapes, Visual Breathing Pacer, Fluid Sandbox, Noise Meter, Digital Fidgets, Calm Paint, and Decision Wheel.": "仅开启有助于身心着陆的工具：感官音景、呼吸导引、流体沙盒、噪音监测、数字减压小玩具、静心绘画与决策转盘。",
  "Step 2 • Select Tools": "第 2 步 • 筛选工具",
  "Reorder Your Regulation Cards": "调整调节卡片顺序",
  "Position your most important calming and focus tools at the top so they are always instantly reachable when you need comfort.": "将最重要的平复与专注工具放置在最顶端，以便在需要安抚时随时触手可及。",
  "Step 3 • Layout": "第 3 步 • 优化布局",

  "Me & Wellbeing Guide": "个人与健康指南",
  "How to Add & Organize Wellbeing Cards": "如何添加与管理个人健康卡片",
  "Personalize self-advocacy cards, emergency profiles, health tracking, and daily check-ins.": "个性化配置自我主张卡、紧急档案、健康追踪及日常情绪打卡。",
  "Customize Me Space Now": "立即管理个人空间",
  "Tap \"Customize\" in the top header to manage which personal wellness cards appear in your space.": "点击顶部横幅的“自定义”，管理在个人空间中展示的健康卡片。",
  "Step 1 • Header Button": "第 1 步 • 顶部按钮",
  "Select Your Wellbeing Tools": "选择你的个人健康工具",
  "Choose which cards to display: Feelings & Thermometer, About Me & Emergency ID, Mood & Sensory Journal, Medication Reminders, Daily Recollection, Communication Passport, and Spoon Budget.": "挑选要展示的卡片：情绪温度计、关于我与紧急身份卡、情绪与感官日志、服药提醒、每日回忆、沟通护照及汤匙精力预算。",
  "Step 2 • Your Needs": "第 2 步 • 贴合需求",
  "Self-Advocacy & Health Safety": "自我主张与健康安全",
  "Keep your emergency ID, medical notes, and communication preferences ready to show helpers, teachers, or medical providers whenever needed.": "将紧急身份卡、医疗备注及沟通偏好随时备好，在需要时快速出示给支持者、老师或医护人员。",
  "Step 3 • Peace of Mind": "第 3 步 • 安心无忧",

  "Got it, let me explore first": "知道了，先让我自己看看",
  "Step": "第",

  // Caregiver & Profiles
  "Profiles": "个人档案",
  "Profile": "个人档案",
  "Switch Profile or Caregiver": "切换个人档案或照护者",
  "Who's Using BeeYou?": "谁正在使用 BeeYou？",
  "Family Profiles": "家庭档案",
  "Select your profile for instant access, or tap Caregiver to unlock with your PIN.": "选择你的个人档案以直接进入，或点击照护者输入PIN码解锁。",
  "Primary Profile": "主要档案",
  "Instant Access": "直接进入",
  "Caregiver": "照护者",
  "Alerts & Reports": "通知与周报",
  "+ Add Profile": "+ 添加档案",
  "Add Profile": "添加档案",
  "Edit Profile": "编辑档案",
  "Profile Name": "档案名称",
  "Mon - Fri": "周一至周五",
  "Weekends": "周末",
  "Today": "今天",
  "Schedules & Calendar": "日程与日历",
  "What do you want on your schedule?": "你想在日程表中看到什么？",
  "Your visual schedule is currently empty. Choose which routines to enable or learn how to add custom schedules.": "你的可视化日程表目前为空。请选择想要启用的日常流程，或学习如何添加自定义日程。",
  "Pick Routines": "选择日常流程",
  "Choose Routines": "选择日常流程",
  "Communication Support Passport": "沟通支持护照",
  "Mood Reflection Journal": "情绪反思与感官日志",
  "Mood & Reflection Journal": "情绪反思与感官日志",
  "Fidgets • Calming • Timers • Coping": "减压小玩具 • 平复 • 计时器 • 应对策略",
  "Fidgets": "减压小工具"
};

// 2. Chinese Linguistic and Clinical Sanitization Rules
function applyLinguisticRules(translated, originalKey) {
  if (typeof translated !== 'string') return translated;
  let text = stripEmojis(translated);

  // Exact replacement match
  if (EXACT_REPLACEMENTS[originalKey]) {
    return EXACT_REPLACEMENTS[originalKey];
  }

  // 1. Learner / Student -> Profile / User (Strict Mandate)
  text = text.replace(/学习者/g, '个人档案');
  text = text.replace(/学员/g, '用户');
  text = text.replace(/学生/g, '档案');

  // 2. Physical House -> Home Dashboard
  if (originalKey.includes('Home') && !originalKey.includes('Homework') && !originalKey.includes('Homeless')) {
    text = text.replace(/家/g, '首页');
    text = text.replace(/房屋/g, '首页');
  }

  // 3. Electrical Earthing -> Grounding
  if (originalKey.includes('Grounding') || originalKey.includes('grounding') || originalKey.includes('grounded')) {
    text = text.replace(/接地气/g, '沉稳安定');
    text = text.replace(/接地/g, '感官着陆');
  }

  // 4. Commercial Purchase Order -> Sequence Order / Reorder
  if (originalKey.includes('Order') || originalKey.includes('Reorder')) {
    text = text.replace(/下单/g, '重新排序');
    text = text.replace(/订购/g, '排序');
  }

  // 5. Bakery Pie -> Visual Countdown Timer
  if (originalKey.includes('Pie') || originalKey.includes('Clock') || originalKey.includes('Timer')) {
    text = text.replace(/馅饼计时器/g, '圆盘倒计时器');
    text = text.replace(/饼计时器/g, '圆盘倒计时器');
    text = text.replace(/饼图倒计时/g, '圆盘倒计时');
  }

  // 6. Box Breathing -> Somatic Breathing
  if (originalKey.includes('Box Breathing') || originalKey.includes('box breathing')) {
    text = text.replace(/箱式呼吸起搏器/g, '方框呼吸导引器');
    text = text.replace(/箱式呼吸/g, '方框呼吸法');
    text = text.replace(/盒子呼吸/g, '方框呼吸法');
  }

  return text.trim();
}

// 3. Batch Google Translate for missing strings with polite throttling
async function translateBatch(items) {
  const combined = items.map((it, idx) => `<<<${idx}>>> ${it}`).join('\n');
  const q = encodeURIComponent(combined);
  const url = `https://translate.googleapis.com/translate_a/single?client=dict-chrome-ex&sl=en&tl=zh-CN&dt=t&q=${q}`;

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
  // First, apply all exact clinical replacements to existing keys in zh
  for (const [k, v] of Object.entries(EXACT_REPLACEMENTS)) {
    zh[k] = v;
  }

  // Sanitize existing keys in zh with linguistic rules and emoji removal
  for (const [k, v] of Object.entries(zh)) {
    if (typeof v === 'string') {
      zh[k] = applyLinguisticRules(v, k);
    }
  }

  // Translate missing keys in batches of 25
  const BATCH_SIZE = 25;
  const batches = [];
  for (let i = 0; i < missingKeys.length; i += BATCH_SIZE) {
    batches.push(missingKeys.slice(i, i + BATCH_SIZE));
  }

  console.log(`Translating ${missingKeys.length} missing keys into Simplified Chinese in ${batches.length} batches...`);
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
        zh[item] = translatedMap[item] || item;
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
          zh[item] = EXACT_REPLACEMENTS[item];
        } else {
          try {
            const q = encodeURIComponent(item);
            const r = await fetch(`https://translate.googleapis.com/translate_a/single?client=dict-chrome-ex&sl=en&tl=zh-CN&dt=t&q=${q}`);
            if (r.ok) {
              const d = await r.json();
              zh[item] = applyLinguisticRules(d[0].map(c => c[0]).join(''), item);
            } else {
              zh[item] = item;
            }
          } catch {
            zh[item] = item;
          }
        }
      }
    }
  }

  // Final pass: ensure exact replacements are strictly applied
  for (const [k, v] of Object.entries(EXACT_REPLACEMENTS)) {
    zh[k] = v;
  }

  // Clean any escaped keys and leading markdown markers
  const cleanZh = {};
  for (const [k, v] of Object.entries(zh)) {
    const ck = k.replace(/\\'/g, "'").replace(/\\"/g, '"');
    let cv = typeof v === 'string' ? v.replace(/\\'/g, "'").replace(/\\"/g, '"') : v;
    if (typeof cv === 'string') {
      cv = cv.replace(/^>\s*/, '').trim();
    }
    cleanZh[ck] = cv;
    if (ck !== k) cleanZh[k] = cv;
  }

  // Save updated zh.json
  fs.writeFileSync(zhPath, JSON.stringify(cleanZh, null, 2), 'utf8');
  console.log(`\nSUCCESS! Updated public/locales/zh.json with ${Object.keys(cleanZh).length} total keys.`);
}

main().catch(console.error);
