const fs = require('fs');
const path = require('path');

const koPath = path.join(__dirname, '../public/locales/ko.json');
const ko = JSON.parse(fs.readFileSync(koPath, 'utf8'));

console.log('Polishing Korean (ko) Clinical, Somatic, and Neurodivergent terms...');

const REFINEMENTS = {
  // Pie timer fixes
  "Toggle tools on or off with a single tap: Mascot Companion, Today's Routine Schedule, Quick AAC Talker, Feelings Check-In, Soundscapes, and Visual Pie Timer.": "원터치로 도구를 켜거나 끄세요: 마스코트 친구, 오늘 일정, 빠른 AAC 발화기, 감정 체크인, 사운드스케이프 및 원형 타이머.",
  "Toggle tools on or off with a single tap: Mascot Companion, Today\'s Routine Schedule, Quick AAC Talker, Feelings Check-In, Soundscapes, and Visual Pie Timer.": "원터치로 도구를 켜거나 끄세요: 마스코트 친구, 오늘 일정, 빠른 AAC 발화기, 감정 체크인, 사운드스케이프 및 원형 타이머.",
  "Circular pie timer to clearly visualize time remaining for activities and transitions.": "활동 및 전환에 남은 시간을 한눈에 직관적으로 보여주는 시각적 원형 타이머.",
  "Pie clock and countdown timers": "원형 시계 및 카운트다운 타이머",
  "Visual Pie Clock": "시각적 원형 타이머",
  "Circular Pie Timer": "원형 디스크 타이머",
  "Visual Countdown Timer": "시각적 카운트다운 타이머",
  "Pie timer": "원형 타이머",
  "Pie Clock": "원형 타이머",
  "Close Pie Clock": "원형 타이머 닫기",
  "Open Full Pie Clock": "전체 원형 타이머 열기",
  "Choose the sound that plays when any visual pie clock or routine timer expires.": "원형 타이머나 일과 타이머가 종료될 때 재생할 차임벨 소리를 선택하세요.",

  // Grounding & Somatics
  "Guide • Grounded & Steady": "가이드 • 차분하고 안정적인",
  "Speech Coach • Crisp & Grounded": "스피치 코치 • 또렷하고 차분한",
  "Box breathing, 17 soundscapes & grounding": "상자 호흡법, 17가지 사운드 및 감각 그라운딩",
  "Patient, grounded fatherly tone for steady emotional security.": "정서적 안정감을 주는 인내심 있고 든든한 아버지의 음성.",
  "grounded mindful anchor, steady, calm, reassuring cadence": "차분한 마음챙김의 닻, 안정적이고 평온하며 안도감을 주는 어조",
  "gentle fatherly voice, patient, grounded, comforting warmth": "다정하고 든든한 아버지의 목소리, 인내심 있고 차분하며 포근한 온기",
  "Record Mom, Dad, or your child's voice for emotional grounding": "정서적 안정을 위해 엄마, 아빠 또는 아이의 목소리를 녹음하세요",
  "Record Mom, Dad, or your child\'s voice for emotional grounding": "정서적 안정을 위해 엄마, 아빠 또는 아이의 목소리를 녹음하세요",
  "5-4-3-2-1 Grounding": "5-4-3-2-1 감각 착지법 (그라운딩)",
  "Grounding": "감각 착지 (그라운딩)",
  "Sensory Grounding": "감각 안정 그라운딩",
  "Ultra-quiet, gentle grounding voice for sensory overwhelm.": "감각 과부하를 완화하도록 세심하게 설계된 극저소음의 부드럽고 차분한 안정 음성입니다.",
  "Steady, grounded voice for reassurance during difficult moments.": "힘든 순간에 안정감과 위로를 전하는 차분하고 신뢰감 있는 음성입니다.",

  // Somatics & Breathing Pacer
  "Focus Pacer": "집중 페이서 가이드",
  "Gentle Pacing Active": "부드러운 페이서 가이드 활성화됨",
  "Step Pacer": "단계별 진행 페이서",
  "Visual Breath Pacer": "시각적 호흡 가이드 페이서",
  "Calm Down Tools & Breathing Pacer": "마음 진정 도구 및 호흡 가이드",
  "Calming Toolkit & Breathing Pacer": "진정 도구함 및 호흡 가이드",
  "Box breathing & flower pacer": "상자 호흡 및 꽃 호흡 가이드",
  "Fidgets & pacers": "피젯 토이 및 호흡 가이드",
  "Visual step schedule pacer with customizable countdowns": "맞춤형 카운트다운이 포함된 시각적 일정 진행 가이드",
  "Fidget toys, calm breathing pacers, visual countdown timers, and decision tools.": "감각 피젯 토이, 차분한 호흡 가이드, 시각적 카운트다운 타이머 및 결정 도구.",
  "Visual breathing pacers (box breathing, flower breath) and soothing audio soundscapes.": "시각적 호흡 가이드(상자 호흡, 꽃 호흡) 및 편안한 배경 사운드스케이프.",
  "Box Breathing": "상자 호흡법 (4-4-4-4)",
  "Box Breathing Pacer": "상자 호흡 가이드 페이서",

  // Fidgets
  "Squishy Fidget": "말랑말랑 스퀴시 피젯",
  "Fidget Corner & Stimming": "피젯 코너 및 자기조절 (Stimming)",
  "I want my fidget toy": "내 피젯 장난감을 원해요",
  "Pack sunglasses & fidget": "선글라스와 피젯 챙기기",
  "Pack comfort fidget": "애착 피젯 토이 챙기기",
  "Digital Fidget & Bubble Pop": "디지털 피젯 및 뽁뽁이 터뜨리기",
  "We can sit, look at magazines, play with a fidget, or listen to headphones.": "우리는 앉아서 잡지를 보거나, 피젯 토이를 만지거나, 헤드폰으로 음악을 들을 수 있어요.",
  "Stimming / Fidget Toy": "자기조절 / 피젯 장난감",
  "Digital Fidgets": "디지털 감각 피젯",
  "Fidgets, breathing, and visual timer": "피젯 토이, 호흡 가이드 및 원형 타이머",
  "Switch to Digital Fidget Toys": "디지털 피젯 토이로 전환",
  "Fidgets • Calming • Timers • Coping": "피젯 토이 • 평온 • 타이머 • 대처 전략",
  "Fidgets": "피젯 토이",

  // Self-Advocacy & AAC
  "Digital ID & Advocacy Badge": "디지털 ID 및 자기 옹호 배지",
  "Your Me & Wellbeing section is currently empty. Choose which cards, logs, and self-advocacy tools you want to see, or turn them on and off anytime.": "내 정보 및 웰빙 공간이 현재 비어 있습니다. 표시할 카드, 일기 및 자기 옹호 도구를 선택하세요. 언제든 변경할 수 있습니다.",
  "Your tools library is currently empty. Choose which calming, sensory, and focus tools you want to see, or turn them on and off anytime.": "도구함이 현재 비어 있습니다. 표시할 마음 안정, 감각 및 집중 도구를 선택하세요. 언제든 켜거나 끌 수 있습니다.",
  "What do you want on your Me & Wellbeing tab?": "내 정보 탭에 어떤 카드를 배치할까요?",
  "What do you want in your tools library?": "도구함에 어떤 도구를 배치할까요?",
  "Turn All Tools ON": "전체 도구 켜기",
  "Turn All Cards ON": "전체 카드 켜기",
  "Turn On All Tools": "전체 도구 켜기",
  "Turn On All Cards": "전체 카드 켜기",
  "Pick Cards": "카드 선택",
  "Pick Tools": "도구 선택"
};

let count = 0;
for (const [k, v] of Object.entries(REFINEMENTS)) {
  ko[k] = v;
  count++;
}

// Regex sweep for generic issues
for (const [k, v] of Object.entries(ko)) {
  if (typeof v !== 'string') continue;
  let text = v;

  if (text.includes('파이 타이머') || text.includes('파이 시계')) {
    text = text.replace(/원형 파이 타이머/g, '시각적 원형 타이머');
    text = text.replace(/파이 타이머/g, '원형 타이머');
    text = text.replace(/파이 시계/g, '원형 타이머');
  }

  if (text.includes('접지') && (k.toLowerCase().includes('ground') || k.toLowerCase().includes('calm') || k.toLowerCase().includes('voice'))) {
    text = text.replace(/접지 음성/g, '안정 음성');
    text = text.replace(/접지/g, '감각 그라운딩');
  }

  if (text !== v) {
    ko[k] = text;
    count++;
  }
}

fs.writeFileSync(koPath, JSON.stringify(ko, null, 2), 'utf8');
console.log(`Korean refinements applied: ${count} keys updated.`);
