const fs = require('fs');
const path = require('path');

const zhPath = path.join(__dirname, '../public/locales/zh.json');
const zh = JSON.parse(fs.readFileSync(zhPath, 'utf8'));

console.log('Polishing Simplified Chinese (zh) Clinical, Neurodivergent, and Somatic terms...');

const REFINEMENTS = {
  // Pacer & Cardiac fixes
  "Focus Pacer": "专注节奏导引",
  "Gentle Pacing Active": "温和节奏导引已开启",
  "Step Pacer": "步骤进度导引",
  "Visual Breath Pacer": "可视化呼吸导引器",
  "Calm Down Tools & Breathing Pacer": "平复工具与呼吸导引",
  "Calming Toolkit & Breathing Pacer": "舒缓工具箱与呼吸导引",
  "Box breathing & flower pacer": "方框呼吸与花朵呼吸导引",
  "Fidgets & pacers": "减压玩具与呼吸导引",
  "Visual step schedule pacer with customizable countdowns": "带有可自定义倒计时的可视化步骤进度导引",
  "Fidget toys, calm breathing pacers, visual countdown timers, and decision tools.": "减压小玩具、平静呼吸导引器、可视化倒计时器与决策工具。",
  "Visual breathing pacers (box breathing, flower breath) and soothing audio soundscapes.": "可视化呼吸导引器（方框呼吸法、花朵呼吸）与舒缓感官音景。",

  // Fidget & Stimming fixes
  "Squishy Fidget": "慢回弹捏捏乐",
  "Fidget Corner & Stimming": "减压角与自我调节",
  "I want my fidget toy": "我想要我的减压玩具",
  "Pack sunglasses & fidget": "带上太阳镜和减压小玩具",
  "Pack comfort fidget": "带上安抚减压小玩具",
  "Digital Fidget & Bubble Pop": "数字减压小玩具与按压泡泡",
  "We can sit, look at magazines, play with a fidget, or listen to headphones.": "我们可以坐下来、翻翻杂志、玩玩减压小玩具或戴上耳机听声音。",
  "Stimming / Fidget Toy": "自我调节 / 减压玩具",
  "Digital Fidgets": "数字减压小玩具",
  "Fidgets, breathing, and visual timer": "减压小玩具、舒缓呼吸与圆盘计时器",
  "Switch to Digital Fidget Toys": "切换到数字减压小玩具",

  // Grounding & Earthing fixes
  "Guide • Grounded & Steady": "指南 • 沉稳坚定",
  "Speech Coach • Crisp & Grounded": "言语教练 • 清晰沉稳",
  "Box breathing, 17 soundscapes & grounding": "方框呼吸法、17款音景与感官着陆",
  "Patient, grounded fatherly tone for steady emotional security.": "耐心沉稳的父亲音色，提供稳定的安全感。",
  "grounded mindful anchor, steady, calm, reassuring cadence": "沉稳的正念之锚，节奏平稳从容、令人安心",
  "gentle fatherly voice, patient, grounded, comforting warmth": "温柔慈爱的父亲音色，耐心沉稳、温暖宽厚",
  "Record Mom, Dad, or your child's voice for emotional grounding": "录制父母或孩子熟悉的声音，提供情感安抚与稳定感",
  "Record Mom, Dad, or your child\'s voice for emotional grounding": "录制父母或孩子熟悉的声音，提供情感安抚与稳定感",

  // Pie Timer & Clock fixes
  "Circular pie timer to clearly visualize time remaining for activities and transitions.": "可视化圆盘倒计时器，清晰直观显示活动与过渡的剩余时间。",
  "Pie Clock": "圆盘倒计时钟",
  "Close Pie Clock": "关闭圆盘时钟",
  "Open Full Pie Clock": "打开完整圆盘时钟",
  "Pie clock and countdown timers": "圆盘时钟与倒计时器",
  "Step-by-step visual routines and pie timer transitions.": "分步可视化流程与圆盘倒计时过渡。",
  "Choose the sound that plays when any visual pie clock or routine timer expires.": "选择圆盘倒计时或作息计时结束时播放的提示音。",
  "Circular Pie Timer": "圆形圆盘计时器",
  "Pie timer": "圆盘倒计时器",

  // Self-advocacy & empty state fixes
  "Digital ID & Advocacy Badge": "数字身份卡与自我主张徽章",
  "Your Me & Wellbeing section is currently empty. Choose which cards, logs, and self-advocacy tools you want to see, or turn them on and off anytime.": "你的“个人健康”空间目前为空。选择你想要查看的卡片、日志与自我主张工具，随时可以开启或关闭。",
  "Your tools library is currently empty. Choose which calming, sensory, and focus tools you want to see, or turn them on and off anytime.": "你的工具箱目前为空。选择你想要查看的平复、感官与专注工具，随时可以开启或关闭。",
  "What do you want on your Me & Wellbeing tab?": "你想在“个人空间”中看到哪些卡片？",
  "What do you want in your tools library?": "你想在工具箱中看到哪些工具？",
  "Turn All Tools ON": "开启全部工具",
  "Turn All Cards ON": "开启全部卡片",
  "Turn On All Tools": "开启全部工具",
  "Turn On All Cards": "开启全部卡片",
  "Pick Cards": "挑选卡片",
  "Pick Tools": "挑选工具",

  // Clinical SLP & Neurodiversity fixes
  "Select report focus or recipient": "选择报告重点或接收人",
  "Copied SLP Note!": "已复制言语治疗 (SLP) 记录！",
  "Copied Summary!": "已复制摘要！",
  "Sensory Coping Toolkit & De-Escalation Utilization (OT Review)": "感官应对工具箱与情绪降温策略（OT 审查）",
  "Designed for teens and adults. Tracks emotional intensity, energy levels, sensory distress, triggers, and neurodivergent coping strategies.": "专为青少年和成人设计。追踪情绪强度、能量水平、感官过载困扰、触发因素与神经多样性应对策略。",
  "Write freely... How did your day feel? Did anything trigger sensory overwhelm or masking fatigue? What does your nervous system need right now?": "随心书写...你今天感觉如何？是否有事情引发了感官过载或伪装疲劳？你的神经系统现在需要什么？",
  "Track daily physical and social spoons before sensory exhaustion or burnout hits.": "在感官耗竭或精力耗尽 (burnout) 来临前，追踪每日身体与社交精力汤匙。",
  "Take a quick sensory rest break to restore 1 spoon": "进行短暂的感官休息以恢复 1 只精力汤匙",
  "These steps were deferred to protect sensory spoons. Useful for speech therapists & occupational therapists to identify high-friction demands.": "这些步骤已推迟以保护感官精力汤匙。有助于言语治疗师与职业治疗师识别高摩擦任务。",
  "Zero-glare deep navy/slate tiles for evening routines and sensory light sensitivity.": "零眩光深蓝/深灰色卡片，适合晚间作息及对光线敏感的人群。",
  "Controls the background coloring of all AAC tiles across the app.": "控制整个应用中所有 AAC 沟通卡片的背景颜色。",
  "Pure white buttons with high-contrast dark borders. Eliminates background colors for communicators with visual sensitivities or CVI.": "具有高对比度深色边框的纯白按钮。为有视觉敏感或脑源性视觉障碍 (CVI) 的沟通者去除彩色背景。"
};

let modifiedCount = 0;
for (const [k, v] of Object.entries(REFINEMENTS)) {
  zh[k] = v;
  modifiedCount++;
}

// Regex sweep for generic issues
for (const [k, v] of Object.entries(zh)) {
  if (typeof v !== 'string') continue;
  let text = v;

  // Fix any remaining pacemaker mistranslations
  if (text.includes('起搏器')) {
    text = text.replace(/起搏器/g, '节奏导引器');
  }

  // Fix any remaining electrical earthing in calming
  if (text.includes('接地气')) {
    text = text.replace(/接地气/g, '沉稳安定');
  }

  // Fix any remaining '举报' (report police/snitch) where clinical report was intended
  if (text.includes('举报') && (k.toLowerCase().includes('report') || k.toLowerCase().includes('summary'))) {
    text = text.replace(/举报/g, '报告');
  }

  // Fix any remaining '坐立不安' in fidget contexts
  if (text.includes('坐立不安') && (k.toLowerCase().includes('fidget') || k.toLowerCase().includes('play'))) {
    text = text.replace(/坐立不安的玩具/g, '减压小玩具');
    text = text.replace(/坐立不安/g, '减压小玩具');
  }

  // Fix any remaining bakery pie in timers
  if (text.includes('饼计时器') || text.includes('饼图时钟') || text.includes('饼时钟')) {
    text = text.replace(/圆形饼计时器/g, '圆形圆盘倒计时器');
    text = text.replace(/饼计时器/g, '圆盘倒计时器');
    text = text.replace(/饼图时钟/g, '圆盘倒计时钟');
    text = text.replace(/饼时钟/g, '圆盘倒计时钟');
  }

  if (text !== v) {
    zh[k] = text;
    modifiedCount++;
  }
}

fs.writeFileSync(zhPath, JSON.stringify(zh, null, 2), 'utf8');
console.log(`Refinements applied! Modified ${modifiedCount} keys in public/locales/zh.json.`);
