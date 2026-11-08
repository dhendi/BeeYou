const fs = require('fs');
const path = require('path');

const koPath = path.join(__dirname, '../public/locales/ko.json');
const elPath = path.join(__dirname, '../public/locales/el.json');

const ko = JSON.parse(fs.readFileSync(koPath, 'utf8'));
const el = JSON.parse(fs.readFileSync(elPath, 'utf8'));

// Identify missing keys in ko compared to el (canonical 8,636 keys)
const missingKeys = Object.keys(el).filter(k => ko[k] === undefined);
console.log(`Starting Korean (ko) upgrade: ${missingKeys.length} missing keys to translate...`);

// Helper to strip emojis
function stripEmojis(str) {
  if (typeof str !== 'string') return str;
  return str.replace(/[\u{1F300}-\u{1FAFF}\u{2600}-\u{26FF}\u{2700}-\u{27BF}]/gu, '').replace(/\s{2,}/g, ' ').trim();
}

// 1. Explicit Clinical, AAC, and UI Korean Dictionary
const EXACT_REPLACEMENTS = {
  // Navigation & Core UI
  "Home": "홈",
  "Schedule": "일정",
  "Visual Schedule": "시각적 일정표",
  "Today's Schedule": "오늘의 일정",
  "My Day": "나의 하루",
  "Toolkit": "도구함",
  "Tools": "도구함",
  "Sensory Toolkit": "감각 도구함",
  "Me": "내 정보",
  "About Me": "내 정보",
  "Caregiver Hub": "보호자 허브",
  "Caregiver Shield": "보호자 보호 잠금",
  "Protected Setting": "보호된 설정",
  "Hold button for 3 seconds or enter your 4-digit PIN to access caregiver settings": "보호자 설정에 접근하려면 버튼을 3초간 길게 누르거나 4자리 PIN을 입력하세요",
  "Tip: 3s hold bypasses": "팁: 3초간 누르면 바로 접근",
  "Create / Change PIN": "PIN 생성 / 변경",
  "Enter 4-digit PIN": "4자리 PIN 입력",
  "Set Caregiver PIN": "보호자 PIN 설정",
  "Wrong PIN. Try again.": "잘못된 PIN입니다. 다시 시도하세요.",
  "Enter PIN": "PIN 입력",
  "4-digit PIN": "4자리 PIN",
  "Hello": "안녕하세요",
  "Hi": "안녕",
  "Welcome to BeeYou": "BeeYou에 오신 것을 환영합니다",
  "Have a wonderful, calm day!": "행복하고 평온한 하루 보내세요!",

  // Quick Action Pills
  "Plans": "계획 변경",
  "Timer": "타이머",
  "Focus": "집중",
  "Print": "인쇄",
  "Widgets": "위젯",
  "Customize": "맞춤설정",
  "Theme": "테마",
  "Alerts": "알림",
  "Schedules": "일정",
  "Packs": "패키지",
  "Adventures": "모험",

  // Dashboard Customizer
  "Dashboard Tools": "대시보드 도구",
  "Active": "활성",
  "Choices": "도구 선택",
  "Order": "순서 변경",
  "Presets (5)": "프리셋 (5)",
  "All ON": "전체 켜기",
  "All OFF": "전체 끄기",
  "Reset": "초기화",
  "All Tools": "전체 도구",
  "Core & Schedule": "기본 및 일정",
  "Sensory": "감각 조절",
  "Health & Energy": "건강 및 에너지",
  "Support": "지원 도구",
  "Core": "기본",
  "Health": "건강",
  "Curated Profile Presets": "추천 프로필 프리셋",
  "Daily Welcome Greeting is Always Active": "일일 환영 인사는 항상 활성화되어 있습니다",
  "Daily Welcome Greeting is Always ON": "일일 환영 인사는 항상 켜져 있습니다",
  "Your mascot companion greeting and name banner are always active at the top of your dashboard.": "마스코트 친구의 인사와 이름 배너가 항상 대시보드 상단에 표시됩니다.",
  "Mascot companion and greeting banner stay at the top of your dashboard.": "마스코트 친구와 인사 배너가 항상 대시보드 상단에 유지됩니다.",
  "Design 1-tap widgets for phone or tablet home screen": "휴대폰 또는 태블릿 홈 화면을 위한 원터치 감각 및 일정 위젯 디자인",
  "Widget Studio": "위젯 스튜디오",
  "Live Home Dashboard Sequence": "실시간 홈 대시보드 순서",
  "This is the exact top-to-bottom layout of your home screen. Use the arrows to reorder items or hide any card.": "홈 화면의 위에서 아래로의 정확한 배치 순서입니다. 화살표를 사용하여 순서를 바꾸거나 카드를 숨길 수 있습니다.",
  "Daily Mascot Greeting & Banner": "일일 마스코트 인사 및 배너",
  "Always displays at the very top of the dashboard": "항상 대시보드 최상단에 표시됩니다",
  "Fixed Header": "고정 상단 바",
  "No tools are currently enabled": "현재 활성화된 도구가 없습니다",
  "Your home dashboard will start clean and empty. Switch back to Choices to pick tools, or apply a curated preset!": "홈 대시보드가 깔끔하고 비어 있는 상태로 시작됩니다. 도구 선택 탭으로 돌아가 원하는 도구를 고르거나 추천 프리셋을 적용하세요!",
  "Apply Sensory Calm": "감각 평온 프리셋 적용",
  "Apply School & Routine": "학교 및 일과 프리셋 적용",
  "Pick Custom Tools": "도구 직접 선택",
  "Dashboard starts clean & empty": "대시보드가 깔끔하게 비어 있는 상태로 시작",
  "tools active on dashboard": "개의 도구가 대시보드에 활성화됨",
  "Save Dashboard": "대시보드 저장",
  "Save My Dashboard": "내 대시보드 저장",
  "Search tools...": "도구 검색...",
  "Search tools (e.g. calm, schedule, sound, aac, timer)...": "도구 검색 (예: 평온, 일정, 사운드, aac, 타이머)...",
  "Clear Filter": "필터 지우기",
  "No tools match": "일치하는 도구가 없습니다",
  "tools included": "개의 포함된 도구",
  "Apply Preset": "프리셋 적용",
  "What do you want on your home dashboard?": "홈 대시보드에 어떤 도구를 배치할까요?",
  "Your home dashboard is currently empty. Choose which tools and widgets you want to see, or turn them on and off anytime.": "홈 대시보드가 현재 비어 있습니다. 보고 싶은 도구와 위젯을 선택하세요. 언제든지 켜거나 끌 수 있습니다.",
  "Choose which tools appear on your home screen. Turn them ON or OFF anytime.": "홈 화면에 표시할 도구를 선택하세요. 언제든지 켜거나 끌 수 있습니다.",
  "Choose Tools & Widgets": "도구 및 위젯 선택",
  "Tap the Customize Button": "맞춤설정 버튼 탭",
  "Choose Your Favorite Widgets": "좋아하는 위젯 선택",
  "Reorder & Design Device Widgets": "기기 위젯 순서 정렬 및 디자인",
  "How to Add & Organize Home Widgets": "홈 위젯을 추가하고 정리하는 방법",

  // AAC & Communication
  "AAC": "AAC",
  "AAC Communication": "AAC 보완대체의사소통",
  "Communication First": "소통이 최우선",
  "Non-Verbal & AAC": "비언어 및 AAC",
  "Instant speech phrases, printable communication passport & mood check-in for fast, clear expression.": "빠르고 명확한 표현을 위한 즉각적인 음성 구문, 인쇄 가능한 의사소통 여권 및 감정 체크인.",
  "Quick Communication Phrases": "빠른 대화 구문",
  "Speak": "말하기",
  "Clear": "지우기",
  "Delete": "삭제",
  "Backspace": "지우기",
  "NEXT": "다음",
  "Next": "다음",
  "Hungry": "배고파요",
  "Thirsty": "목말라요",
  "I am hungry": "배가 고파요",
  "I am thirsty": "목이 말라요",
  "I need help": "도와주세요",
  "I need the bathroom": "화장실에 가고 싶어요",
  "I want to take a break": "잠깐 쉬고 싶어요",
  "I feel overwhelmed": "감각 과부하가 와서 힘들어요",
  "I need quiet space": "조용한 공간이 필요해요",
  "I'm On My Way": "지금 가는 중이에요!",
  "I am ready": "준비되었어요",
  "I want": "원해요",
  "I feel": "느껴요",
  "Yes": "네",
  "No": "아니요",
  "Please": "부탁해요",
  "Thank you": "감사합니다",
  "Stop": "멈춰요",
  "More": "더 원해요",
  "Finished": "다 끝났어요",
  "SmartFlow Next Word": "SmartFlow 추천 단어",
  "Quick Chat": "빠른 대화",
  "Quick": "빠른 대화",
  "Core Board": "핵심 어휘판",
  "Core": "핵심 어휘",
  "Favorites": "즐겨찾기",
  "Favs": "즐겨찾기",
  "I": "나",
  "You": "너",
  "We": "우리",
  "Want": "원하다",
  "Like": "좋아하다",
  "Need": "필요하다",
  "Help": "도움",
  "Go": "가다",

  // Grammatical Parts of Speech (AAC Badges)
  "Person": "인물",
  "Verb": "동사",
  "Noun": "명사",
  "Descriptor": "설명어",
  "Social": "사회적 표현",
  "Alert": "알림",
  "Word": "단어",

  // Clinical Somatic & Regulation
  "Box Breathing": "상자 호흡법 (4-4-4-4)",
  "Box Breathing Pacer": "상자 호흡 가이드 페이서",
  "5-4-3-2-1 Grounding": "5-4-3-2-1 감각 착지법 (그라운딩)",
  "Grounding": "감각 착지 (그라운딩)",
  "Sensory Grounding": "감각 안정 그라운딩",
  "Visual Pie Clock": "시각적 원형 타이머",
  "Circular Pie Timer": "원형 디스크 타이머",
  "Visual Countdown Timer": "시각적 카운트다운 타이머",
  "Pie timer": "원형 타이머",
  "Pie Clock": "원형 타이머",
  "Close Pie Clock": "원형 타이머 닫기",
  "Open Full Pie Clock": "전체 원형 타이머 열기",
  "Pie clock and countdown timers": "원형 시계 및 카운트다운 타이머",
  "Step-by-step visual routines and pie timer transitions.": "단계별 시각적 일과 및 원형 타이머 전환 안내.",
  "Circular pie timer to clearly visualize time remaining for activities and transitions.": "활동 및 전환에 남은 시간을 한눈에 직관적으로 보여주는 시각적 원형 타이머.",
  "Incredible 5-Point Scale": "원더풀 5단계 감정 척도",
  "5-Point Emotional Scale": "5단계 감정 척도",
  "Spoon Theory Energy Budget": "스푼 이론 에너지 관리",
  "Spoon Energy Budget": "스푼 에너지 관리",
  "Spoon stamina budget, decision wheel, routine checklist & visual timer to break choice paralysis.": "선택 장애를 극복하기 위한 스푼 체력 관리, 결정 룰렛, 일과 체크리스트 및 시각적 타이머.",
  "Decision Wheel Spinner": "결정 룰렛",
  "Decision Wheel": "결정 룰렛",
  "Digital Fidget Corner": "디지털 감각 피젯 공간",
  "Digital Fidget Toys": "디지털 감각 피젯 토이",
  "Fidget & Play": "피젯 놀이 및 안정",
  "Sensory Calm": "감각 평온",
  "Sensory & Focus": "감각과 집중",
  "Quiet background soundscapes, digital fidgets, 5-point scale & mood log for calming & de-escalation.": "마음 안정과 긴장 완화를 위한 잔잔한 배경음, 디지털 피젯, 5단계 감정 척도 및 기분 일기.",
  "Sensory Soundscape": "감각 사운드스케이프",
  "School & Routine": "학교 및 일과",
  "Daily Structure": "하루 일과 구성",
  "Visual schedule, pie countdown timer, adventure social prep & quick speech tiles for daily routines.": "일상 루틴을 위한 시각적 일정표, 원형 카운트다운 타이머, 상황별 사회성 준비 및 빠른 발화 카드.",
  "Essential 3": "필수 3가지",
  "Low Stimulation": "저자극 모드",
  "Ultra-clean baseline: Visual schedule, calming sensory soundscape, and daily mood journal.": "극도로 깔끔한 기본 환경: 시각적 일정표, 차분한 감각 사운드 및 일일 기분 일기.",
  "Focus & Energy": "집중과 활력",
  "Executive Function": "실행 기능 지원",
  "Calm & Reset": "진정 및 리셋",
  "Sensory Play": "감각 놀이",
  "Time & Focus": "시간과 집중",
  "Emotion & SOS": "감정과 긴급도움",
  "Sensory SOS": "감각 긴급 SOS",
  "Emergency Sensory Calm": "응급 감각 안정",
  "Noise Meter": "소음 측정기",
  "Fluid Sandbox": "유체 샌드박스",
  "Calm Paint": "마음 안정 드로잉",
  "Ultra-quiet, gentle grounding voice for sensory overwhelm.": "감각 과부하를 완화하도록 세심하게 설계된 극저소음의 부드럽고 차분한 안정 음성입니다.",
  "Steady, grounded voice for reassurance during difficult moments.": "힘든 순간에 안정감과 위로를 전하는 차분하고 신뢰감 있는 음성입니다.",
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

  // Fidget & Stimming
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

  // Grounding
  "Guide • Grounded & Steady": "가이드 • 차분하고 안정적인",
  "Speech Coach • Crisp & Grounded": "스피치 코치 • 또렷하고 차분한",
  "Box breathing, 17 soundscapes & grounding": "상자 호흡법, 17가지 사운드 및 감각 그라운딩",
  "Patient, grounded fatherly tone for steady emotional security.": "정서적 안정감을 주는 인내심 있고 든든한 아버지의 음성.",
  "grounded mindful anchor, steady, calm, reassuring cadence": "차분한 마음챙김의 닻, 안정적이고 평온하며 안도감을 주는 어조",
  "gentle fatherly voice, patient, grounded, comforting warmth": "다정하고 든든한 아버지의 목소리, 인내심 있고 차분하며 포근한 온기",
  "Record Mom, Dad, or your child's voice for emotional grounding": "정서적 안정을 위해 엄마, 아빠 또는 아이의 목소리를 녹음하세요",
  "Record Mom, Dad, or your child\'s voice for emotional grounding": "정서적 안정을 위해 엄마, 아빠 또는 아이의 목소리를 녹음하세요",

  // Tab Guides
  "Home Dashboard Guide": "홈 대시보드 가이드",
  "Personalize your home screen with the exact tools and companions you need each day.": "매일 필요한 도구와 마스코트 친구로 홈 화면을 맞춤 구성하세요.",
  "Customize Dashboard Now": "지금 대시보드 맞춤설정",
  "Tap \"Customize\" or \"Widgets\" at the top of your screen, or scroll to the bottom and tap \"+ Customize Dashboard Widgets\".": "화면 상단의 \"맞춤설정\" 또는 \"위젯\"을 탭하거나 맨 아래로 스크롤하여 \"+ 대시보드 위젯 맞춤설정\"을 탭하세요.",
  "Step 1 • Location": "1단계 • 위치 및 진입",
  "Toggle tools on or off with a single tap: Mascot Companion, Today's Routine Schedule, Quick AAC Talker, Feelings Check-In, Soundscapes, and Visual Pie Timer.": "원터치로 도구를 켜거나 끄세요: 마스코트 친구, 오늘 일정, 빠른 AAC 발화기, 감정 체크인, 사운드스케이프 및 원형 타이머.",
  "Step 2 • Selection": "2단계 • 도구 선택",
  "Drag your favorite dashboard tools to the top, or tap \"Widgets\" to design 1-tap widgets for your phone home screen.": "가장 좋아하는 대시보드 도구를 맨 위로 끌어다 놓거나 \"위젯\"을 탭하여 휴대폰 홈 화면용 위젯을 만드세요.",
  "Step 3 • Widgets & Layout": "3단계 • 위젯 및 레이아웃",

  "Visual Schedule Guide": "시각적 일정표 가이드",
  "How to Add & Customize Your Schedule": "일정을 추가하고 맞춤설정하는 방법",
  "Create predictable, supportive visual schedules with timers, sticker icons, and chimes.": "타이머, 스티커 아이콘, 차임벨로 예측 가능하고 든든한 시각적 일정을 만드세요.",
  "Customize Schedule Now": "지금 일정 맞춤설정",
  "Tap Customize Schedule or + Add": "일정 맞춤설정 또는 + 추가 탭",
  "Tap the amber \"Customize Schedule\" button in the top header or tap \"+ New Routine\" to start building.": "상단 헤더의 노란색 \"일정 맞춤설정\" 버튼을 탭하거나 \"+ 새 일과\"를 탭하여 일정을 만드세요.",
  "Step 1 • Action": "1단계 • 만들기 시작",
  "1-Tap Ready Templates": "원터치 준비 완료 템플릿",
  "Switch to the \"Templates\" tab to instantly import morning, evening, school, hygiene, and calm sanctuary flows with one click.": "\"템플릿\" 탭으로 전환하여 아침, 저녁, 학교, 위생 및 마음 안정 일과를 한 번의 클릭으로 즉시 가져오세요.",
  "Step 2 • Templates": "2단계 • 템플릿 가져오기",
  "Add Custom Steps & Timers": "맞춤 단계 및 타이머 추가",
  "Customize step names, choose recognizable stickers, set optional step countdown timers, and choose calming completion chimes.": "단계 이름을 바꾸고, 알기 쉬운 스티커를 고르고, 카운트다운 타이머를 설정하며, 차분한 완료 차임벨을 선택하세요.",
  "Step 3 • Personalize": "3단계 • 나만의 맞춤설정",

  "Sensory Toolkit Guide": "감각 도구함 가이드",
  "How to Add & Customize Sensory Tools": "감각 도구를 추가하고 맞춤설정하는 방법",
  "Keep the exact regulation, breathing, and focus tools you need organized and clutter-free.": "필요한 자기조절, 호흡, 집중 도구를 깔끔하게 정돈하여 언제든 쉽게 사용하세요.",
  "Customize Tools Now": "지금 도구 맞춤설정",
  "Tap \"Customize\" in the top right corner of the Tools screen to open your sensory cards tray.": "도구 화면 오른쪽 상단의 \"맞춤설정\"을 탭하여 감각 카드 패널을 엽니다.",
  "Step 1 • Open Tray": "1단계 • 패널 열기",
  "Toggle Your Regulation Favorites": "선호하는 자기조절 도구 켜기",
  "Turn on only the tools that help you feel grounded: Sensory Soundscapes, Visual Breathing Pacer, Fluid Sandbox, Noise Meter, Digital Fidgets, Calm Paint, and Decision Wheel.": "마음 안정에 도움이 되는 도구만 켜두세요: 감각 사운드스케이프, 시각적 호흡 페이서, 유체 샌드박스, 소음 측정기, 디지털 피젯, 마음 안정 드로잉 및 결정 룰렛.",
  "Step 2 • Select Tools": "2단계 • 도구 선택",
  "Reorder Your Regulation Cards": "자기조절 카드 순서 정렬",
  "Position your most important calming and focus tools at the top so they are always instantly reachable when you need comfort.": "위로와 안정이 필요할 때 바로 손이 닿도록 가장 중요한 안정 및 집중 도구를 맨 위에 배치하세요.",
  "Step 3 • Layout": "3단계 • 레이아웃 배치",

  "Me & Wellbeing Guide": "내 정보 및 웰빙 가이드",
  "How to Add & Organize Wellbeing Cards": "웰빙 카드를 추가하고 정리하는 방법",
  "Personalize self-advocacy cards, emergency profiles, health tracking, and daily check-ins.": "자기 옹호 카드, 비상 프로필, 건강 추적 및 일일 체크인을 맞춤 설정하세요.",
  "Customize Me Space Now": "지금 내 공간 맞춤설정",
  "Tap \"Customize\" in the top header to manage which personal wellness cards appear in your space.": "상단 헤더의 \"맞춤설정\"을 탭하여 내 공간에 표시할 개인 웰빙 카드를 관리하세요.",
  "Step 1 • Header Button": "1단계 • 상단 버튼",
  "Select Your Wellbeing Tools": "나만의 웰빙 도구 선택",
  "Choose which cards to display: Feelings & Thermometer, About Me & Emergency ID, Mood & Sensory Journal, Medication Reminders, Daily Recollection, Communication Passport, and Spoon Budget.": "표시할 카드를 선택하세요: 감정 온도계, 내 소개 및 비상 ID, 기분 및 감각 일기, 복약 알림, 하루 회상, 의사소통 여권 및 스푼 예산.",
  "Step 2 • Your Needs": "2단계 • 필요에 맞게 선택",
  "Self-Advocacy & Health Safety": "자기 옹호 및 건강 안전",
  "Keep your emergency ID, medical notes, and communication preferences ready to show helpers, teachers, or medical providers whenever needed.": "도우미, 교사 또는 의료진에게 언제든 보여줄 수 있도록 비상 ID, 의료 메모 및 의사소통 선호 사항을 준비해 두세요.",
  "Step 3 • Peace of Mind": "3단계 • 안심과 평온",

  "Got it, let me explore first": "알겠어요, 먼저 둘러볼게요",
  "Step": "단계",

  // Caregiver & Profiles
  "Profiles": "프로필",
  "Profile": "프로필",
  "Switch Profile or Caregiver": "프로필 또는 보호자 전환",
  "Who's Using BeeYou?": "누가 BeeYou를 사용하나요?",
  "Family Profiles": "가족 프로필",
  "Select your profile for instant access, or tap Caregiver to unlock with your PIN.": "프로필을 선택하여 바로 시작하거나, 보호자를 탭하고 PIN을 입력하여 잠금을 해제하세요.",
  "Primary Profile": "기본 프로필",
  "Instant Access": "바로 시작",
  "Caregiver": "보호자",
  "Alerts & Reports": "알림 및 주간 리포트",
  "+ Add Profile": "+ 프로필 추가",
  "Add Profile": "프로필 추가",
  "Edit Profile": "프로필 편집",
  "Profile Name": "프로필 이름",
  "Mon - Fri": "월 - 금",
  "Weekends": "주말",
  "Today": "오늘",
  "Schedules & Calendar": "일정 및 캘린더",
  "What do you want on your schedule?": "일정에 어떤 항목을 추가할까요?",
  "Your visual schedule is currently empty. Choose which routines to enable or learn how to add custom schedules.": "시각적 일정표가 현재 비어 있습니다. 활성화할 일과를 선택하거나 나만의 일정을 추가하는 방법을 알아보세요.",
  "Pick Routines": "일과 선택",
  "Choose Routines": "일과 선택",
  "Communication Support Passport": "의사소통 지원 여권",
  "Mood Reflection Journal": "감정 성찰 및 감각 일기",
  "Mood & Reflection Journal": "감정 성찰 및 감각 일기",

  // Self-advocacy & empty state fixes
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
  "Pick Tools": "도구 선택",

  // Clinical SLP & Neurodiversity fixes
  "Select report focus or recipient": "리포트 중점 사항 또는 수신자 선택",
  "Copied SLP Note!": "언어치료(SLP) 기록 복사됨!",
  "Copied Summary!": "요약 리포트 복사됨!",
  "Sensory Coping Toolkit & De-Escalation Utilization (OT Review)": "감각 대처 도구함 및 긴장 완화 활용도 (작업치료 OT 분석)",
  "Designed for teens and adults. Tracks emotional intensity, energy levels, sensory distress, triggers, and neurodivergent coping strategies.": "청소년 및 성인을 위해 설계되었습니다. 감정 강도, 에너지 수준, 감각 과부하 스트레스, 유발 요인 및 신경다양성 대처 전략을 추적합니다.",
  "Write freely... How did your day feel? Did anything trigger sensory overwhelm or masking fatigue? What does your nervous system need right now?": "자유롭게 적어보세요... 오늘 하루는 어땠나요? 감각 과부하나 가면 쓰기(마스킹) 피로를 유발한 일이 있었나요? 지금 내 신경계에 필요한 것은 무엇인가요?",
  "Track daily physical and social spoons before sensory exhaustion or burnout hits.": "감각적 탈진이나 번아웃이 오기 전에 매일의 신체적, 사회적 스푼(에너지)을 추적하세요.",
  "Take a quick sensory rest break to restore 1 spoon": "짧은 감각 휴식을 취하여 스푼 1개를 충전하세요",
  "These steps were deferred to protect sensory spoons. Useful for speech therapists & occupational therapists to identify high-friction demands.": "감각 스푼을 아끼기 위해 이 단계들을 뒤로 미뤘습니다. 언어치료사와 작업치료사가 부담이 큰 과제를 파악하는 데 유용합니다.",
  "Zero-glare deep navy/slate tiles for evening routines and sensory light sensitivity.": "저녁 일과 및 빛에 민감한 분들을 위한 눈부심 없는 딥네이비/슬레이트 카드.",
  "Controls the background coloring of all AAC tiles across the app.": "앱 전체의 모든 AAC 의사소통 카드의 배경 색상을 관리합니다.",
  "Pure white buttons with high-contrast dark borders. Eliminates background colors for communicators with visual sensitivities or CVI.": "시각적 민감성이나 뇌성 시각장애(CVI)를 가진 소통자를 위해 배경색을 없앤 고대비 어두운 테두리의 순백색 버튼."
};

// 2. Korean Linguistic and Clinical Sanitization Rules
function applyLinguisticRules(translated, originalKey) {
  if (typeof translated !== 'string') return translated;
  let text = stripEmojis(translated);

  // Exact replacement match
  if (EXACT_REPLACEMENTS[originalKey]) {
    return EXACT_REPLACEMENTS[originalKey];
  }

  // 1. Learner / Student -> Profile / User (Strict Mandate)
  text = text.replace(/학습자/g, '프로필');

  // 2. Physical House -> Home Dashboard
  if (originalKey.includes('Home') && !originalKey.includes('Homework') && !originalKey.includes('Homeless')) {
    text = text.replace(/집으로/g, '홈');
    text = text.replace(/집/g, '홈');
  }

  // 3. Electrical Earthing -> Sensory Grounding
  if (originalKey.includes('Grounding') || originalKey.includes('grounding') || originalKey.includes('grounded')) {
    text = text.replace(/접지/g, '감각 그라운딩');
  }

  // 4. Commercial Purchase Order -> Sequence Order / Reorder
  if (originalKey.includes('Order') || originalKey.includes('Reorder')) {
    text = text.replace(/주문/g, '순서');
    text = text.replace(/주문하다/g, '정렬하다');
  }

  // 5. Bakery Pie -> Visual Countdown Timer
  if (originalKey.includes('Pie') || originalKey.includes('Clock') || originalKey.includes('Timer')) {
    text = text.replace(/파이 타이머/g, '원형 타이머');
    text = text.replace(/파이 시계/g, '원형 타이머');
    text = text.replace(/원형 파이/g, '원형 디스크');
  }

  // 6. Box Breathing -> Somatic Breathing
  if (originalKey.includes('Box Breathing') || originalKey.includes('box breathing')) {
    text = text.replace(/박스 호흡 조율기/g, '상자 호흡 페이서');
    text = text.replace(/박스 호흡/g, '상자 호흡법');
  }

  // 7. Pacemaker cleanup
  if (text.includes('조율기') && (originalKey.includes('Pacer') || originalKey.includes('Breathing'))) {
    text = text.replace(/조율기/g, '가이드 페이서');
  }

  return text.trim();
}

// 3. Batch Google Translate for missing strings with polite throttling
async function translateBatch(items) {
  const combined = items.map((it, idx) => `<<<${idx}>>> ${it}`).join('\n');
  const q = encodeURIComponent(combined);
  const url = `https://translate.googleapis.com/translate_a/single?client=dict-chrome-ex&sl=en&tl=ko&dt=t&q=${q}`;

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
  // First, apply all exact clinical replacements to existing keys in ko
  for (const [k, v] of Object.entries(EXACT_REPLACEMENTS)) {
    ko[k] = v;
  }

  // Sanitize existing keys in ko with linguistic rules and emoji removal
  for (const [k, v] of Object.entries(ko)) {
    if (typeof v === 'string') {
      ko[k] = applyLinguisticRules(v, k);
    }
  }

  // Translate missing keys in batches of 25
  const BATCH_SIZE = 25;
  const batches = [];
  for (let i = 0; i < missingKeys.length; i += BATCH_SIZE) {
    batches.push(missingKeys.slice(i, i + BATCH_SIZE));
  }

  console.log(`Translating ${missingKeys.length} missing keys into Korean in ${batches.length} batches...`);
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
        ko[item] = translatedMap[item] || item;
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
          ko[item] = EXACT_REPLACEMENTS[item];
        } else {
          try {
            const q = encodeURIComponent(item);
            const r = await fetch(`https://translate.googleapis.com/translate_a/single?client=dict-chrome-ex&sl=en&tl=ko&dt=t&q=${q}`);
            if (r.ok) {
              const d = await r.json();
              ko[item] = applyLinguisticRules(d[0].map(c => c[0]).join(''), item);
            } else {
              ko[item] = item;
            }
          } catch {
            ko[item] = item;
          }
        }
      }
    }
  }

  // Final pass: ensure exact replacements are strictly applied
  for (const [k, v] of Object.entries(EXACT_REPLACEMENTS)) {
    ko[k] = v;
  }

  // Clean any escaped keys and leading markdown markers
  const cleanKo = {};
  for (const [k, v] of Object.entries(ko)) {
    const ck = k.replace(/\\'/g, "'").replace(/\\"/g, '"');
    let cv = typeof v === 'string' ? v.replace(/\\'/g, "'").replace(/\\"/g, '"') : v;
    if (typeof cv === 'string') {
      cv = cv.replace(/^>\s*/, '').trim();
    }
    cleanKo[ck] = cv;
    if (ck !== k) cleanKo[k] = cv;
  }

  // Save updated ko.json
  fs.writeFileSync(koPath, JSON.stringify(cleanKo, null, 2), 'utf8');
  console.log(`\nSUCCESS! Updated public/locales/ko.json with ${Object.keys(cleanKo).length} total keys.`);
}

main().catch(console.error);
