const fs = require('fs');
const path = require('path');

const viPath = path.join(__dirname, '../public/locales/vi.json');
const elPath = path.join(__dirname, '../public/locales/el.json');

const vi = JSON.parse(fs.readFileSync(viPath, 'utf8'));
const el = JSON.parse(fs.readFileSync(elPath, 'utf8'));

// Identify missing keys in vi compared to el (canonical 8,636 keys)
const missingKeys = Object.keys(el).filter(k => vi[k] === undefined);
console.log(`Starting Vietnamese (vi) upgrade: ${missingKeys.length} missing keys to translate...`);

// Helper to strip emojis
function stripEmojis(str) {
  if (typeof str !== 'string') return str;
  return str.replace(/[\u{1F300}-\u{1FAFF}\u{2600}-\u{26FF}\u{2700}-\u{27BF}]/gu, '').replace(/\s{2,}/g, ' ').trim();
}

// 1. Explicit Clinical, AAC, and UI Vietnamese Dictionary
const EXACT_REPLACEMENTS = {
  // Navigation & Core UI
  "Home": "Trang chủ",
  "Schedule": "Lịch trình",
  "Visual Schedule": "Lịch trình trực quan",
  "Today's Schedule": "Lịch trình hôm nay",
  "My Day": "Ngày của tôi",
  "Toolkit": "Công cụ",
  "Tools": "Công cụ",
  "Sensory Toolkit": "Bộ công cụ cảm giác",
  "Me": "Tôi",
  "About Me": "Về tôi",
  "Caregiver Hub": "Trung tâm người chăm sóc",
  "Caregiver Shield": "Bảo vệ người chăm sóc",
  "Protected Setting": "Cài đặt được bảo vệ",
  "Hold button for 3 seconds or enter your 4-digit PIN to access caregiver settings": "Nhấn giữ nút trong 3 giây hoặc nhập mã PIN 4 chữ số để vào cài đặt người chăm sóc",
  "Tip: 3s hold bypasses": "Mẹo: Giữ 3 giây để mở",
  "Create / Change PIN": "Tạo / Đổi mã PIN",
  "Enter 4-digit PIN": "Nhập mã PIN 4 chữ số",
  "Set Caregiver PIN": "Cài mã PIN người chăm sóc",
  "Wrong PIN. Try again.": "Sai mã PIN. Vui lòng thử lại.",
  "Enter PIN": "Nhập mã PIN",
  "4-digit PIN": "Mã PIN 4 chữ số",
  "Hello": "Xin chào",
  "Hi": "Chào bạn",
  "Welcome to BeeYou": "Chào mừng đến với BeeYou",
  "Have a wonderful, calm day!": "Chúc bạn một ngày tuyệt vời và bình yên!",

  // Quick Action Pills (Strictly Bounded Font Sizes)
  "Plans": "Kế hoạch",
  "Timer": "Hẹn giờ",
  "Focus": "Tập trung",
  "Print": "In",
  "Widgets": "Widget",
  "Customize": "Tùy chỉnh",
  "Theme": "Chủ đề",
  "Alerts": "Cảnh báo",
  "Schedules": "Lịch trình",
  "Packs": "Gói mẫu",
  "Adventures": "Khám phá",

  // Dashboard Customizer
  "Dashboard Tools": "Công cụ Bảng điều khiển",
  "Active": "Đang bật",
  "Choices": "Tùy chọn",
  "Order": "Thứ tự",
  "Presets (5)": "Mẫu sẵn (5)",
  "All ON": "Bật TẤT CẢ",
  "All OFF": "Tắt TẤT CẢ",
  "Reset": "Đặt lại",
  "All Tools": "Tất cả công cụ",
  "Core & Schedule": "Cơ bản & Lịch trình",
  "Sensory": "Cảm giác",
  "Health & Energy": "Sức khỏe & Năng lượng",
  "Support": "Hỗ trợ",
  "Core": "Cơ bản",
  "Health": "Sức khỏe",
  "Curated Profile Presets": "Mẫu hồ sơ tuyển chọn",
  "Daily Welcome Greeting is Always Active": "Lời chào hàng ngày luôn hiển thị",
  "Daily Welcome Greeting is Always ON": "Lời chào hàng ngày luôn hiển thị",
  "Your mascot companion greeting and name banner are always active at the top of your dashboard.": "Biểu tượng linh vật và biểu ngữ chào mừng luôn hiển thị ở đầu bảng điều khiển.",
  "Mascot companion and greeting banner stay at the top of your dashboard.": "Biểu tượng linh vật và biểu ngữ chào mừng luôn hiển thị ở đầu bảng điều khiển.",
  "Design 1-tap widgets for phone or tablet home screen": "Thiết kế widget 1 chạm cho màn hình chính của điện thoại hoặc máy tính bảng",
  "Widget Studio": "Xưởng Widget",
  "Live Home Dashboard Sequence": "Thứ tự bảng điều khiển trực tiếp",
  "This is the exact top-to-bottom layout of your home screen. Use the arrows to reorder items or hide any card.": "Đây là bố cục chính xác từ trên xuống dưới của màn hình chính. Sử dụng các mũi tên để sắp xếp lại hoặc ẩn thẻ.",
  "Daily Mascot Greeting & Banner": "Lời chào linh vật & Biểu ngữ",
  "Always displays at the very top of the dashboard": "Luôn hiển thị ở vị trí cao nhất trên bảng điều khiển",
  "Fixed Header": "Tiêu đề cố định",
  "No tools are currently enabled": "Hiện chưa có công cụ nào được bật",
  "Your home dashboard will start clean and empty. Switch back to Choices to pick tools, or apply a curated preset!": "Bảng điều khiển sẽ bắt đầu sạch sẽ và gọn gàng. Quay lại phần Tùy chọn để chọn công cụ hoặc áp dụng mẫu có sẵn!",
  "Apply Sensory Calm": "Áp dụng Dịu cảm giác",
  "Apply School & Routine": "Áp dụng Trường học & Lịch trình",
  "Pick Custom Tools": "Chọn công cụ tùy chỉnh",
  "Dashboard starts clean & empty": "Bảng điều khiển bắt đầu sạch sẽ & trống",
  "tools active on dashboard": "công cụ đang hoạt động",
  "Save Dashboard": "Lưu Bảng điều khiển",
  "Save My Dashboard": "Lưu Bảng điều khiển",
  "Search tools...": "Tìm kiếm công cụ...",
  "Search tools (e.g. calm, schedule, sound, aac, timer)...": "Tìm kiếm công cụ (vd: thư giãn, lịch trình, âm thanh, aac, hẹn giờ)...",
  "Clear Filter": "Xóa bộ lọc",
  "No tools match": "Không có công cụ nào khớp",
  "tools included": "công cụ bao gồm",
  "Apply Preset": "Áp dụng mẫu",
  "What do you want on your home dashboard?": "Bạn muốn thấy gì trên bảng điều khiển chính?",
  "Your home dashboard is currently empty. Choose which tools and widgets you want to see, or turn them on and off anytime.": "Bảng điều khiển chính hiện đang trống. Hãy chọn những công cụ và widget bạn muốn thấy, hoặc bật tắt chúng bất cứ lúc nào.",
  "Choose which tools appear on your home screen. Turn them ON or OFF anytime.": "Chọn những công cụ xuất hiện trên màn hình chính. Bật hoặc tắt chúng bất cứ khi nào.",
  "Choose Tools & Widgets": "Chọn Công cụ & Widget",
  "Tap the Customize Button": "Nhấn nút Tùy chỉnh",
  "Choose Your Favorite Widgets": "Chọn các Widget yêu thích",
  "Reorder & Design Device Widgets": "Sắp xếp lại & Thiết kế Widget",
  "How to Add & Organize Home Widgets": "Cách thêm & sắp xếp Widget màn hình chính",

  // AAC & Communication
  "AAC": "AAC",
  "AAC Communication": "Giao tiếp AAC",
  "Communication First": "Ưu tiên Giao tiếp",
  "Non-Verbal & AAC": "Phi ngôn ngữ & AAC",
  "Instant speech phrases, printable communication passport & mood check-in for fast, clear expression.": "Các cụm từ nói tức thì, hộ chiếu giao tiếp có thể in và nhật ký cảm xúc giúp biểu đạt nhanh chóng, rõ ràng.",
  "Quick Communication Phrases": "Cụm từ giao tiếp nhanh",
  "Speak": "NÓI",
  "Clear": "Xóa",
  "Delete": "Xóa ký tự",
  "Backspace": "Lùi lại",
  "NEXT": "TIẾP THEO",
  "Next": "Tiếp theo",
  "Hungry": "Đói",
  "Thirsty": "Khát",
  "I am hungry": "Con đói",
  "I am thirsty": "Con khát",
  "I need help": "Con cần giúp đỡ",
  "I need the bathroom": "Con cần đi vệ sinh",
  "I want to take a break": "Con muốn nghỉ ngơi",
  "I feel overwhelmed": "Con cảm thấy bị quá tải",
  "I need quiet space": "Con cần không gian yên tĩnh",
  "I'm On My Way": "Tôi đang đến đây!",
  "I am ready": "Tôi đã sẵn sàng",
  "I want": "Tôi muốn",
  "I feel": "Tôi cảm thấy",
  "Yes": "Có",
  "No": "Không",
  "Please": "Làm ơn",
  "Thank you": "Cảm ơn",
  "Stop": "Dừng lại",
  "More": "Thêm nữa",
  "Finished": "Đã xong",
  "SmartFlow Next Word": "Từ tiếp theo dự đoán",
  "Quick Chat": "Trò chuyện nhanh",
  "Quick": "Nhanh",
  "Core Board": "Bảng cốt lõi",
  "Core": "Cốt lõi",
  "Favorites": "Yêu thích",
  "Favs": "Yêu thích",
  "I": "Tôi",
  "You": "Bạn",
  "We": "Chúng ta",
  "Want": "Muốn",
  "Like": "Thích",
  "Need": "Cần",
  "Help": "Giúp đỡ",
  "Go": "Đi",

  // Grammatical Parts of Speech (AAC Badges)
  "Person": "Người",
  "Verb": "Động từ",
  "Noun": "Danh từ",
  "Descriptor": "Mô tả",
  "Social": "Xã hội",
  "Alert": "Cảnh báo",
  "Word": "Từ",

  // Sensory & Somatic Regulation (Clinical Accuracy)
  "Box Breathing": "Thở vuông 4-4-4-4",
  "Box Breathing Pacer": "Nhịp thở vuông 4-4-4-4",
  "5-4-3-2-1 Grounding": "Tiếp đất cảm giác 5-4-3-2-1",
  "Grounding": "Tiếp đất cảm giác",
  "Sensory Grounding": "Tiếp đất cảm giác",
  "Visual Pie Clock": "Đồng hồ đĩa trực quan",
  "Circular Pie Timer": "Đồng hồ đĩa tròn trực quan",
  "Visual Countdown Timer": "Đồng hồ đếm ngược trực quan",
  "Pie timer": "Đồng hồ đĩa trực quan",
  "Incredible 5-Point Scale": "Thang đo 5 mức cảm xúc",
  "5-Point Emotional Scale": "Thang đo cảm xúc 5 mức",
  "Spoon Theory Energy Budget": "Quản lý năng lượng muỗng",
  "Spoon Energy Budget": "Quản lý năng lượng muỗng",
  "Spoon stamina budget, decision wheel, routine checklist & visual timer to break choice paralysis.": "Quản lý năng lượng muỗng, vòng quay quyết định, danh sách lịch trình và đồng hồ đĩa trực quan giúp vượt qua do dự.",
  "Decision Wheel Spinner": "Vòng quay quyết định",
  "Decision Wheel": "Vòng quay quyết định",
  "Digital Fidget Corner": "Góc Fidget kỹ thuật số",
  "Digital Fidget Toys": "Đồ chơi Fidget kỹ thuật số",
  "Fidget & Play": "Fidget & Chơi",
  "Sensory Calm": "Dịu cảm giác",
  "Sensory & Focus": "Cảm giác & Tập trung",
  "Quiet background soundscapes, digital fidgets, 5-point scale & mood log for calming & de-escalation.": "Âm thanh thư giãn, fidget kỹ thuật số, thang đo 5 mức và nhật ký tâm trạng giúp xoa dịu cảm giác quá tải.",
  "Sensory Soundscape": "Âm thanh cảm giác",
  "School & Routine": "Trường học & Lịch trình",
  "Daily Structure": "Cấu trúc hàng ngày",
  "Visual schedule, pie countdown timer, adventure social prep & quick speech tiles for daily routines.": "Lịch trình trực quan, đồng hồ đĩa trực quan, truyện xã hội chuẩn bị và thẻ nói nhanh cho các sinh hoạt hàng ngày.",
  "Essential 3": "3 Điều thiết yếu",
  "Low Stimulation": "Kích thích thấp",
  "Ultra-clean baseline: Visual schedule, calming sensory soundscape, and daily mood journal.": "Bố cục cực kỳ tối giản: Lịch trình trực quan, âm thanh thư giãn và nhật ký tâm trạng hàng ngày.",
  "Focus & Energy": "Tập trung & Năng lượng",
  "Executive Function": "Chức năng điều hành",
  "Calm & Reset": "Thư giãn & Đặt lại",
  "Sensory Play": "Trò chơi cảm giác",
  "Time & Focus": "Thời gian & Tập trung",
  "Emotion & SOS": "Cảm xúc & SOS",
  "Sensory SOS": "SOS CẢM GIÁC",
  "Emergency Sensory Calm": "Thư giãn cảm giác khẩn cấp",
  "Noise Meter": "Máy đo độ ồn",
  "Fluid Sandbox": "Hộp cát chất lỏng",
  "Calm Paint": "Vẽ tranh thư giãn",

  // Tab Guides
  "Home Dashboard Guide": "Hướng dẫn Bảng điều khiển",
  "Personalize your home screen with the exact tools and companions you need each day.": "Tùy biến màn hình chính với chính xác những công cụ và người bạn đồng hành bạn cần mỗi ngày.",
  "Customize Dashboard Now": "Tùy chỉnh Bảng điều khiển ngay",
  "Tap \"Customize\" or \"Widgets\" at the top of your screen, or scroll to the bottom and tap \"+ Customize Dashboard Widgets\".": "Chạm vào \"Tùy chỉnh\" hoặc \"Widget\" ở đầu màn hình, hoặc cuộn xuống dưới và chạm \"+ Tùy chỉnh Widget Bảng điều khiển\".",
  "Step 1 • Location": "Bước 1 • Vị trí",
  "Toggle tools on or off with a single tap: Mascot Companion, Today's Routine Schedule, Quick AAC Talker, Feelings Check-In, Soundscapes, and Visual Pie Timer.": "Bật hoặc tắt công cụ chỉ với một lần chạm: Linh vật, Lịch trình hôm nay, Bảng nói AAC nhanh, Kiểm tra cảm xúc, Âm thanh và Đồng hồ đĩa trực quan.",
  "Step 2 • Selection": "Bước 2 • Lựa chọn",
  "Drag your favorite dashboard tools to the top, or tap \"Widgets\" to design 1-tap sensory and schedule widgets for your phone home screen.": "Kéo các công cụ yêu thích lên trên cùng, hoặc chạm \"Widget\" để thiết kế các widget cảm giác và lịch trình 1 chạm cho màn hình chính điện thoại.",
  "Step 3 • Widgets & Layout": "Bước 3 • Widget & Bố cục",

  "Visual Schedule Guide": "Hướng dẫn Lịch trình trực quan",
  "How to Add & Customize Your Schedule": "Cách thêm & tùy chỉnh lịch trình của bạn",
  "Create predictable, supportive visual schedules with timers, sticker icons, and chimes.": "Tạo các lịch trình trực quan có thể dự đoán, hỗ trợ bạn với đồng hồ đếm ngược, nhãn dán biểu tượng và chuông báo.",
  "Customize Schedule Now": "Tùy chỉnh Lịch trình ngay",
  "Tap Customize Schedule or + Add": "Chạm Tùy chỉnh Lịch trình hoặc + Thêm",
  "Tap the amber \"Customize Schedule\" button in the top header or tap \"+ New Routine\" to start building.": "Chạm vào nút màu hổ phách \"Tùy chỉnh lịch trình\" ở thanh tiêu đề hoặc chạm \"+ Lịch trình mới\" để bắt đầu.",
  "Step 1 • Action": "Bước 1 • Thao tác",
  "1-Tap Ready Templates": "Mẫu sẵn sàng với 1 chạm",
  "Switch to the \"Templates\" tab to instantly import morning, evening, school, hygiene, and calm sanctuary flows with one click.": "Chuyển sang tab \"Mẫu\" để nhập ngay lịch trình buổi sáng, buổi tối, trường học, vệ sinh cá nhân và thư giãn chỉ với một cú nhấp.",
  "Step 2 • Templates": "Bước 2 • Mẫu",
  "Add Custom Steps & Timers": "Thêm bước tùy chỉnh & Đồng hồ hẹn giờ",
  "Customize step names, choose recognizable stickers, set optional step countdown timers, and choose calming completion chimes.": "Tùy chỉnh tên các bước, chọn nhãn dán dễ nhận biết, cài đặt đồng hồ đếm ngược tùy chọn và chọn chuông báo hoàn thành êm dịu.",
  "Step 3 • Personalize": "Bước 3 • Cá nhân hóa",

  "Sensory Toolkit Guide": "Hướng dẫn Bộ công cụ cảm giác",
  "How to Add & Customize Sensory Tools": "Cách thêm & tùy chỉnh công cụ cảm giác",
  "Keep the exact regulation, breathing, and focus tools you need organized and clutter-free.": "Giữ cho các công cụ điều hòa, nhịp thở và tập trung bạn cần luôn gọn gàng và dễ dàng tiếp cận.",
  "Customize Tools Now": "Tùy chỉnh Công cụ ngay",
  "Tap \"Customize\" in the top right corner of the Tools screen to open your sensory cards tray.": "Chạm \"Tùy chỉnh\" ở góc trên cùng bên phải màn hình Công cụ để mở khay thẻ cảm giác.",
  "Step 1 • Open Tray": "Bước 1 • Mở khay",
  "Toggle Your Regulation Favorites": "Bật các công cụ điều hòa yêu thích",
  "Turn on only the tools that help you feel grounded: Sensory Soundscapes, Visual Breathing Pacer, Fluid Sandbox, Noise Meter, Digital Fidgets, Calm Paint, and Decision Wheel.": "Chỉ bật các công cụ giúp bạn an định: Âm thanh cảm giác, Nhịp thở trực quan, Hộp cát chất lỏng, Máy đo độ ồn, Fidget kỹ thuật số, Vẽ tranh thư giãn và Vòng quay quyết định.",
  "Step 2 • Select Tools": "Bước 2 • Chọn công cụ",
  "Reorder Your Regulation Cards": "Sắp xếp lại các thẻ điều hòa",
  "Position your most important calming and focus tools at the top so they are always instantly reachable when you need comfort.": "Đặt các công cụ thư giãn và tập trung quan trọng nhất lên đầu để luôn có thể chạm tới ngay khi cần xoa dịu.",
  "Step 3 • Layout": "Bước 3 • Bố cục",

  "Me & Wellbeing Guide": "Hướng dẫn Tôi & Sức khỏe",
  "How to Add & Organize Wellbeing Cards": "Cách thêm & sắp xếp các thẻ sức khỏe",
  "Personalize self-advocacy cards, emergency profiles, health tracking, and daily check-ins.": "Cá nhân hóa các thẻ tự vận động, hồ sơ khẩn cấp, theo dõi sức khỏe và ghi nhận cảm xúc hàng ngày.",
  "Customize Me Space Now": "Tùy chỉnh Không gian của tôi ngay",
  "Tap \"Customize\" in the top header to manage which personal wellness cards appear in your space.": "Chạm \"Tùy chỉnh\" ở tiêu đề trên cùng để quản lý các thẻ sức khỏe cá nhân xuất hiện trong không gian của bạn.",
  "Step 1 • Header Button": "Bước 1 • Nút tiêu đề",
  "Select Your Wellbeing Tools": "Chọn công cụ sức khỏe của bạn",
  "Choose which cards to display: Feelings & Thermometer, About Me & Emergency ID, Mood & Sensory Journal, Medication Reminders, Daily Recollection, Communication Passport, and Spoon Budget.": "Chọn những thẻ muốn hiển thị: Cảm xúc & Nhiệt kế, Về tôi & Thẻ khẩn cấp, Nhật ký tâm trạng & cảm giác, Nhắc nhở thuốc men, Chiêm nghiệm hàng ngày, Hộ chiếu giao tiếp và Quản lý muỗng.",
  "Step 2 • Your Needs": "Bước 2 • Nhu cầu của bạn",
  "Self-Advocacy & Health Safety": "Tự vận động & An toàn sức khỏe",
  "Keep your emergency ID, medical notes, and communication preferences ready to show helpers, teachers, or medical providers whenever needed.": "Giữ thẻ căn cước khẩn cấp, ghi chú y tế và ưu tiên giao tiếp sẵn sàng xuất trình cho người hỗ trợ, giáo viên hoặc nhân viên y tế bất cứ khi nào cần.",
  "Step 3 • Peace of Mind": "Bước 3 • An tâm & Bình yên",

  "Got it, let me explore first": "Đã hiểu, để tôi tự khám phá trước",
  "Step": "Bước",

  // Caregiver & Profiles (Strict Mandate: Always "Hồ sơ", NEVER "Người học / Học sinh")
  "Profiles": "Hồ sơ",
  "Profile": "Hồ sơ",
  "Switch Profile or Caregiver": "Đổi hồ sơ hoặc Người chăm sóc",
  "Who's Using BeeYou?": "Ai đang sử dụng BeeYou?",
  "Family Profiles": "Hồ sơ gia đình",
  "Select your profile for instant access, or tap Caregiver to unlock with your PIN.": "Chọn hồ sơ của bạn để truy cập ngay, hoặc chạm vào Người chăm sóc để mở khóa bằng mã PIN.",
  "Primary Profile": "Hồ sơ chính",
  "Instant Access": "Truy cập ngay",
  "Caregiver": "Người chăm sóc",
  "Alerts & Reports": "Cảnh báo & Báo cáo",
  "+ Add Profile": "+ Thêm hồ sơ",
  "Add Profile": "Thêm hồ sơ",
  "Edit Profile": "Chỉnh sửa hồ sơ",
  "Profile Name": "Tên hồ sơ",
  "Mon - Fri": "Th 2 - Th 6",
  "Weekends": "Cuối tuần",
  "Today": "Hôm nay",
  "Schedules & Calendar": "Lịch trình & Lịch",
  "What do you want on your schedule?": "Bạn muốn hiển thị gì trên lịch trình của mình?",
  "Your visual schedule is currently empty. Choose which routines to enable or learn how to add custom schedules.": "Lịch trình trực quan của bạn hiện đang trống. Hãy chọn lịch trình muốn bật hoặc tìm hiểu cách thêm lịch trình tùy chỉnh.",
  "Pick Routines": "Chọn lịch trình",
  "Choose Routines": "Chọn lịch trình",
  "Communication Support Passport": "Hộ chiếu hỗ trợ giao tiếp",
  "Mood Reflection Journal": "Nhật ký tâm trạng & chiêm nghiệm",
  "Mood & Reflection Journal": "Nhật ký tâm trạng & chiêm nghiệm",
  "Fidgets • Calming • Timers • Coping": "Fidgets • Thư giãn • Hẹn giờ • Ứng phó",
  "Fidgets": "Fidgets"
};

// 2. Vietnamese Linguistic and Clinical Sanitization Rules
function applyLinguisticRules(translated, originalKey) {
  if (typeof translated !== 'string') return translated;
  let text = stripEmojis(translated);

  // Exact replacement match
  if (EXACT_REPLACEMENTS[originalKey]) {
    return EXACT_REPLACEMENTS[originalKey];
  }

  // 1. Learner / Student -> Profile / User (Strict User Mandate)
  text = text.replace(/học sinh/gi, 'hồ sơ');
  text = text.replace(/người học/gi, 'hồ sơ');
  text = text.replace(/học viên/gi, 'người dùng');

  // 2. Physical House -> Home Dashboard
  if (originalKey.includes('Home') && !originalKey.includes('Homework') && !originalKey.includes('Homeless')) {
    text = text.replace(/ngôi nhà/gi, 'trang chủ');
    text = text.replace(/về nhà/gi, 'về trang chủ');
  }

  // 3. Electrical Earthing -> Grounding
  if (originalKey.includes('Grounding') || originalKey.includes('grounding')) {
    text = text.replace(/nối đất/gi, 'tiếp đất cảm giác');
    text = text.replace(/dây tiếp địa/gi, 'tiếp đất cảm giác');
  }

  // 4. Commercial Purchase Order -> Sequence Order / Reorder
  if (originalKey.includes('Order') || originalKey.includes('Reorder')) {
    text = text.replace(/đặt hàng/gi, 'sắp xếp lại');
    text = text.replace(/gọi món/gi, 'thứ tự');
  }

  // 5. Bakery Pie -> Visual Countdown Timer
  if (originalKey.includes('Pie') || originalKey.includes('Clock') || originalKey.includes('Timer')) {
    text = text.replace(/đồng hồ bánh/gi, 'đồng hồ đĩa trực quan');
    text = text.replace(/đồng hồ hình bánh/gi, 'đồng hồ đĩa trực quan');
    text = text.replace(/bánh nướng/gi, 'đồng hồ đĩa');
  }

  // 6. Box Breathing -> Somatic Breathing
  if (originalKey.includes('Box Breathing') || originalKey.includes('box breathing')) {
    text = text.replace(/hơi thở hộp/gi, 'thở vuông 4-4-4-4');
    text = text.replace(/thở dạng hộp/gi, 'thở vuông 4-4-4-4');
  }

  return text.trim();
}

// 3. Batch Google Translate for missing strings with polite throttling
async function translateBatch(items) {
  const combined = items.map((it, idx) => `<<<${idx}>>> ${it}`).join('\n');
  const q = encodeURIComponent(combined);
  const url = `https://translate.googleapis.com/translate_a/single?client=dict-chrome-ex&sl=en&tl=vi&dt=t&q=${q}`;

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
  // First, apply all exact clinical replacements to existing keys in vi
  for (const [k, v] of Object.entries(EXACT_REPLACEMENTS)) {
    vi[k] = v;
  }

  // Sanitize existing keys in vi with linguistic rules and emoji removal
  for (const [k, v] of Object.entries(vi)) {
    if (typeof v === 'string') {
      vi[k] = applyLinguisticRules(v, k);
    }
  }

  // Translate missing keys in batches of 25
  const BATCH_SIZE = 25;
  const batches = [];
  for (let i = 0; i < missingKeys.length; i += BATCH_SIZE) {
    batches.push(missingKeys.slice(i, i + BATCH_SIZE));
  }

  console.log(`Translating ${missingKeys.length} missing keys into Vietnamese in ${batches.length} batches...`);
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
        vi[item] = translatedMap[item] || item;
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
          vi[item] = EXACT_REPLACEMENTS[item];
        } else {
          try {
            const q = encodeURIComponent(item);
            const r = await fetch(`https://translate.googleapis.com/translate_a/single?client=dict-chrome-ex&sl=en&tl=vi&dt=t&q=${q}`);
            if (r.ok) {
              const d = await r.json();
              vi[item] = applyLinguisticRules(d[0].map(c => c[0]).join(''), item);
            } else {
              vi[item] = item;
            }
          } catch {
            vi[item] = item;
          }
        }
      }
    }
  }

  // Final pass: ensure exact replacements are strictly applied
  for (const [k, v] of Object.entries(EXACT_REPLACEMENTS)) {
    vi[k] = v;
  }

  // Clean any escaped keys and leading markdown markers
  const cleanVi = {};
  for (const [k, v] of Object.entries(vi)) {
    const ck = k.replace(/\\'/g, "'").replace(/\\"/g, '"');
    let cv = typeof v === 'string' ? v.replace(/\\'/g, "'").replace(/\\"/g, '"') : v;
    if (typeof cv === 'string') {
      cv = cv.replace(/^>\s*/, '').trim();
    }
    cleanVi[ck] = cv;
    if (ck !== k) cleanVi[k] = cv;
  }

  // Save updated vi.json
  fs.writeFileSync(viPath, JSON.stringify(cleanVi, null, 2), 'utf8');
  console.log(`\nSUCCESS! Updated public/locales/vi.json with ${Object.keys(cleanVi).length} total keys.`);
}

main().catch(console.error);
