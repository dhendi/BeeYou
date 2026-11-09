const fs = require('fs');
const path = require('path');

const locales = {
  de: {
    'Supporting Profiles': 'Unterstützte Profile',
    'Select a profile to switch who you are supporting, or add a new family profile.': 'Wählen Sie ein Profil, um die unterstützte Person zu wechseln, oder fügen Sie ein neues Familienprofil hinzu.',
    'Supporting': 'Unterstützung',
    'Live Now': 'Jetzt live',
    'Tap to Switch': 'Tippen zum Wechseln',
    'Profiles': 'Profile',
    'Switch active profile': 'Aktives Profil wechseln',
    'Switch Profiles': 'Profile wechseln'
  },
  el: {
    'Supporting Profiles': 'Προφίλ Υποστήριξης',
    'Select a profile to switch who you are supporting, or add a new family profile.': 'Επιλέξτε ένα προφίλ για να αλλάξετε ποιον υποστηρίζετε ή προσθέστε ένα νέο οικογενειακό προφίλ.',
    'Supporting': 'Υποστήριξη',
    'Live Now': 'Ενεργό Τώρα',
    'Tap to Switch': 'Πατήστε για εναλλαγή',
    'Profiles': 'Προφίλ',
    'Switch active profile': 'Εναλλαγή ενεργού προφίλ',
    'Switch Profiles': 'Εναλλαγή Προφίλ'
  },
  es: {
    'Supporting Profiles': 'Perfiles de acompañamiento',
    'Select a profile to switch who you are supporting, or add a new family profile.': 'Selecciona un perfil para cambiar a quién estás apoyando o añade un nuevo perfil familiar.',
    'Supporting': 'Apoyando',
    'Live Now': 'En vivo ahora',
    'Tap to Switch': 'Toca para cambiar',
    'Profiles': 'Perfiles',
    'Switch active profile': 'Cambiar perfil activo',
    'Switch Profiles': 'Cambiar Perfiles'
  },
  fr: {
    'Supporting Profiles': 'Profils accompagnés',
    'Select a profile to switch who you are supporting, or add a new family profile.': 'Sélectionnez un profil pour changer la personne accompagnée ou ajoutez un nouveau profil familial.',
    'Supporting': 'Accompagnement',
    'Live Now': 'En direct',
    'Tap to Switch': 'Toucher pour changer',
    'Profiles': 'Profils',
    'Switch active profile': 'Changer de profil actif',
    'Switch Profiles': 'Changer de profil'
  },
  fr_ca: {
    'Supporting Profiles': 'Profils accompagnés',
    'Select a profile to switch who you are supporting, or add a new family profile.': 'Sélectionnez un profil pour changer la personne accompagnée ou ajoutez un nouveau profil familial.',
    'Supporting': 'Accompagnement',
    'Live Now': 'En direct',
    'Tap to Switch': 'Toucher pour changer',
    'Profiles': 'Profils',
    'Switch active profile': 'Changer de profil actif',
    'Switch Profiles': 'Changer de profil'
  },
  ja: {
    'Supporting Profiles': 'サポート中のプロファイル',
    'Select a profile to switch who you are supporting, or add a new family profile.': 'サポートする人を切り替えるプロファイルを選択するか、新しい家族プロファイルを追加してください。',
    'Supporting': 'サポート中',
    'Live Now': '現在ライブ',
    'Tap to Switch': 'タップして切り替え',
    'Profiles': 'プロファイル',
    'Switch active profile': 'アクティブなプロファイルを切り替え',
    'Switch Profiles': 'プロファイル切り替え'
  },
  ko: {
    'Supporting Profiles': '지원 중인 프로필',
    'Select a profile to switch who you are supporting, or add a new family profile.': '지원할 사람을 전환할 프로필을 선택하거나 새 가족 프로필을 추가하세요.',
    'Supporting': '지원 중',
    'Live Now': '현재 라이브',
    'Tap to Switch': '탭하여 전환',
    'Profiles': '프로필',
    'Switch active profile': '활성 프로필 전환',
    'Switch Profiles': '프로필 전환'
  },
  ru: {
    'Supporting Profiles': 'Поддерживаемые профили',
    'Select a profile to switch who you are supporting, or add a new family profile.': 'Выберите профиль, чтобы переключить того, кого вы поддерживаете, или добавьте новый семейный профиль.',
    'Supporting': 'Поддержка',
    'Live Now': 'Сейчас в эфире',
    'Tap to Switch': 'Нажмите для переключения',
    'Profiles': 'Профили',
    'Switch active profile': 'Переключить активный профиль',
    'Switch Profiles': 'Переключить профили'
  },
  vi: {
    'Supporting Profiles': 'Hồ sơ được hỗ trợ',
    'Select a profile to switch who you are supporting, or add a new family profile.': 'Chọn một hồ sơ để chuyển đổi người bạn đang hỗ trợ hoặc thêm hồ sơ gia đình mới.',
    'Supporting': 'Đang hỗ trợ',
    'Live Now': 'Đang trực tiếp',
    'Tap to Switch': 'Chạm để chuyển',
    'Profiles': 'Hồ sơ',
    'Switch active profile': 'Chuyển hồ sơ đang hoạt động',
    'Switch Profiles': 'Chuyển đổi hồ sơ'
  },
  zh: {
    'Supporting Profiles': '支持的个人档案',
    'Select a profile to switch who you are supporting, or add a new family profile.': '选择个人档案以切换您支持的对象，或添加新的家庭档案。',
    'Supporting': '支持中',
    'Live Now': '正在实时',
    'Tap to Switch': '轻点以切换',
    'Profiles': '个人档案',
    'Switch active profile': '切换当前个人档案',
    'Switch Profiles': '切换个人档案'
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
  console.log(`Updated ${lang}.json with ${Object.keys(translations).length} keys.`);
}
