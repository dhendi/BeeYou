/**
 * Clinical AAC Smart Grammar & Natural Language Smoother
 * 
 * Automatically transforms telegraphic AAC word sequences into fluent,
 * grammatically correct natural language on the spot across all supported languages.
 * 
 * Architecture:
 * - Metadata-driven tokenization (Fitzgerald Key colorType)
 * - Zero hardcoded vocabulary bloat
 * - Language-aware coordination ("and", "y", "et", "und", "と", "和", etc.)
 * - Dynamic subject pronoun resolution (I, yo, je, ich, etc.)
 */

import { AACItem, FavoriteSentence } from '../types';
import { conjugateEnglishSingleVerb } from './aacInflections';

// Base English core action verbs for raw string input fallback (AACItem tiles use metadata: colorType === 'verb')
const CORE_ACTION_VERBS = new Set([
  'go', 'look', 'see', 'watch', 'want', 'need', 'like', 'love', 'eat', 'drink',
  'play', 'help', 'stop', 'wait', 'read', 'write', 'draw', 'color', 'run', 'walk',
  'jump', 'climb', 'sleep', 'listen', 'hear', 'touch', 'feel', 'open', 'close',
  'give', 'take', 'find', 'make', 'build', 'tell', 'talk', 'speak', 'sing', 'dance',
  'wash', 'clean', 'brush', 'put', 'get', 'come', 'sit', 'stand', 'push', 'pull',
  'throw', 'catch', 'ride', 'drive', 'swim', 'hug', 'kiss', 'share', 'choose'
]);

// German core action verbs
const GERMAN_CORE_ACTION_VERBS = new Set([
  'gehen', 'gehe', 'geht', 'schauen', 'schaue', 'schaut', 'sehen', 'sehe', 'sieht',
  'wollen', 'will', 'willst', 'möchten', 'möchte', 'brauchen', 'brauche', 'braucht',
  'mögen', 'mag', 'lieben', 'liebe', 'essen', 'esse', 'isst', 'trinken', 'trinke', 'trinkt',
  'spielen', 'spiele', 'spielt', 'helfen', 'helfe', 'hilft', 'stoppen', 'stopp', 'warten', 'warte',
  'wartet', 'lesen', 'lese', 'liest', 'schreiben', 'schreibe', 'schreibt', 'malen', 'male', 'malt',
  'zeichnen', 'zeichne', 'rennt', 'rennen', 'renne', 'laufen', 'laufe', 'läuft',
  'springen', 'springe', 'springt', 'klettern', 'klettere', 'klettert', 'schlafen', 'schlafe', 'schläft',
  'hören', 'höre', 'hört', 'anfassen', 'fühlen', 'fühle', 'fühlt', 'öffnen', 'öffne', 'öffnet',
  'schließen', 'schließe', 'schließt', 'aufmachen', 'zumachen', 'geben', 'gebe', 'gibt', 'nehmen', 'nehme', 'nimmt',
  'finden', 'finde', 'findet', 'machen', 'mache', 'macht', 'bauen', 'baue', 'baut', 'sagen', 'sage', 'sagt',
  'sprechen', 'spreche', 'spricht', 'reden', 'rede', 'redet', 'singen', 'singe', 'singt', 'tanzen', 'tanze', 'tanzt',
  'waschen', 'wasche', 'wäscht', 'putzen', 'putze', 'putzt', 'hinsetzen', 'sitzen', 'sitze', 'sitzt',
  'stehen', 'stehe', 'steht', 'aufstehen', 'drücken', 'drücke', 'drückt', 'schieben', 'schiebe', 'schiebt',
  'schubsen', 'schubse', 'schubst', 'ziehen', 'ziehe', 'zieht', 'werfen', 'werfe', 'wirft', 'fangen', 'fange', 'fängt',
  'fahren', 'fahre', 'fährt', 'schwimmen', 'schwimme', 'schwimmt', 'haben', 'habe', 'hat', 'hast',
  'sein', 'bin', 'bist', 'ist', 'sind'
]);

// Greek core action verbs
const GREEK_CORE_ACTION_VERBS = new Set([
  'θέλω', 'θέλεις', 'θέλει', 'χρειάζομαι', 'χρειάζεσαι', 'χρειάζεται',
  'τρώω', 'τρως', 'τρώει', 'πίνω', 'πίνεις', 'πίνει', 'παίζω', 'παίζεις', 'παίζει',
  'πηγαίνω', 'πάω', 'πηγαίνεις', 'πάει', 'βλέπω', 'βλέπεις', 'βλέπει', 'κοιτάζω', 'κοιτάω',
  'βοηθάω', 'βοήθεια', 'βοήθα', 'σταματάω', 'σταμάτα', 'περιμένω', 'περίμενε',
  'διαβάζω', 'γράφω', 'ζωγραφίζω', 'χρωματίζω', 'τρέχω', 'περπατάω', 'πηδάω',
  'σκαρφαλώνω', 'κοιμάμαι', 'ακούω', 'αγγίζω', 'νιώθω', 'ανοίγω', 'κλείνω',
  'δίνω', 'παίρνω', 'βρίσκω', 'φτιάχνω', 'λέω', 'μιλάω', 'τραγουδάω', 'χορεύω',
  'πλένω', 'καθαρίζω', 'βουρτσίζω', 'βάζω', 'έρχομαι', 'κάθομαι', 'στέκομαι',
  'σπρώχνω', 'τραβάω', 'πετάω', 'πιάνω', 'οδηγώ', 'κολυμπάω', 'πονάω', 'πεινάω',
  'διψάω', 'έχω', 'έχεις', 'έχει', 'είμαι', 'είσαι', 'είναι'
]);

// French core action verbs
const FRENCH_CORE_ACTION_VERBS = new Set([
  'aller', 'vais', 'va', 'vont', 'regarder', 'regarde', 'voir', 'vois', 'voit',
  'vouloir', 'veux', 'veut', 'voulez', 'voudrais', 'besoin', 'aimer', 'aime', 'adore',
  'manger', 'mange', 'boire', 'bois', 'boit', 'jouer', 'joue', 'aider', 'aide',
  'arrêter', 'arrête', 'attendre', 'attends', 'lire', 'lis', 'lit', 'écrire', 'écris',
  'écrit', 'dessiner', 'dessine', 'colorier', 'courir', 'cours', 'marcher', 'marche',
  'sauter', 'saute', 'grimper', 'grimpe', 'dormir', 'dors', 'dort', 'écouter', 'écoute',
  'entendre', 'toucher', 'touche', 'sentir', 'sens', 'ouvrir', 'ouvre', 'fermer', 'ferme',
  'donner', 'donne', 'prendre', 'prends', 'trouver', 'trouve', 'faire', 'fais', 'fait',
  'construire', 'dire', 'dis', 'dit', 'parler', 'parle', 'chanter', 'chante', 'danser', 'danse',
  'laver', 'lave', 'nettoyer', 'nettoie', 'brosser', 'mettre', 'mets', 'venir', 'viens',
  'vient', 'asseoir', 'assieds', 'lever', 'pousser', 'pousse', 'tirer', 'tire', 'lancer',
  'lance', 'attraper', 'attrape', 'conduire', 'conduis', 'nager', 'nage', 'avoir', 'ai', 'as', 'a',
  'être', 'suis', 'es', 'est', 'sommes'
]);

// Spanish core action verbs
const SPANISH_CORE_ACTION_VERBS = new Set([
  'ir', 'voy', 'va', 'vamos', 'van', 'mirar', 'miro', 'mira', 'ver', 'veo', 've',
  'querer', 'quiero', 'quiere', 'queremos', 'quieren', 'necesitar', 'necesito', 'necesita',
  'gustar', 'gusta', 'amar', 'amo', 'ama', 'comer', 'como', 'come', 'comemos', 'beber',
  'bebo', 'bebe', 'tomar', 'tomo', 'toma', 'jugar', 'juego', 'juega', 'jugamos',
  'ayudar', 'ayudo', 'ayuda', 'parar', 'paro', 'para', 'esperar', 'espero', 'espera',
  'leer', 'leo', 'lee', 'escribir', 'escribo', 'escribe', 'dibujar', 'dibujo', 'dibuja',
  'colorear', 'correr', 'corro', 'corre', 'caminar', 'camino', 'camina', 'andar',
  'saltar', 'salto', 'salta', 'escalar', 'subir', 'dormir', 'duermo', 'duerme',
  'escuchar', 'escucho', 'escucha', 'oír', 'oigo', 'oye', 'tocar', 'toco', 'toca',
  'sentir', 'siento', 'siente', 'abrir', 'abro', 'abre', 'cerrar', 'cierro', 'cierra',
  'dar', 'doy', 'da', 'agarrar', 'encontrar', 'encuentro', 'hacer', 'hago',
  'hace', 'construir', 'decir', 'digo', 'dice', 'hablar', 'hablo', 'habla', 'cantar',
  'canto', 'canta', 'bailar', 'bailo', 'baila', 'lavar', 'lavo', 'lava', 'limpiar',
  'limpio', 'limpia', 'cepillar', 'poner', 'pongo', 'pone', 'venir', 'vengo', 'viene',
  'sentar', 'siento', 'sienta', 'empujar', 'empujo', 'empuja', 'jalar',
  'lanzar', 'tirar', 'atrapar', 'manejar', 'conducir', 'nadar', 'nado', 'nada', 'tener',
  'tengo', 'tiene', 'tenemos', 'estar', 'estoy', 'está', 'están', 'ser', 'soy', 'es'
]);

// Russian core action verbs
const RUSSIAN_CORE_ACTION_VERBS = new Set([
  'хотеть', 'хочу', 'хочет', 'хотим', 'хотите', 'хотят',
  'нужно', 'надо', 'нужен', 'нужна', 'нужны',
  'любить', 'люблю', 'любит', 'нравиться', 'нравится',
  'есть', 'ем', 'ест', 'кушать', 'кушаю', 'кушает', 'покушать',
  'пить', 'пью', 'пьет', 'попить', 'выпить',
  'играть', 'играю', 'играет', 'поиграть',
  'помочь', 'помогите', 'помоги', 'помогать', 'помогаю', 'помогает',
  'стоп', 'остановись', 'остановиться', 'стоять', 'стой', 'подожди', 'ждать', 'жду', 'ждет',
  'читать', 'читаю', 'читает', 'почитать',
  'писать', 'пишу', 'пишет',
  'рисовать', 'рисую', 'рисует', 'раскрашивать',
  'бегать', 'бегу', 'бежит', 'идти', 'иду', 'идет', 'пойти', 'ходить', 'хожу',
  'прыгать', 'прыгаю', 'прыгает', 'лазить', 'залезать',
  'спать', 'сплю', 'спит', 'поспать', 'вздремнуть',
  'слушать', 'слушаю', 'слушает', 'послушать', 'слышать', 'слышу',
  'трогать', 'трогаю', 'чувствовать', 'чувствую',
  'открыть', 'открой', 'открывать', 'закрыть', 'закрой', 'закрывать',
  'дать', 'дай', 'давать', 'даю', 'взять', 'возьми', 'брать', 'беру',
  'найти', 'находить', 'нахожу',
  'делать', 'делаю', 'сделать', 'строить', 'строю',
  'сказать', 'скажи', 'говорить', 'говорю', 'говорит',
  'петь', 'пою', 'поет', 'танцевать', 'танцую', 'танцует',
  'мыть', 'мою', 'помыть', 'чистить', 'чищу',
  'положить', 'класть', 'сесть', 'сидеть', 'сижу', 'сидит', 'встать',
  'толкать', 'толкаю', 'тянуть', 'бросать', 'брось', 'ловить', 'поймай',
  'кататься', 'катаюсь', 'ехать', 'еду', 'едет', 'водить', 'плавать', 'плаваю',
  'болит', 'болеть', 'болят'
]);

// Vietnamese core action verbs
const VIETNAMESE_CORE_ACTION_VERBS = new Set([
  'muốn', 'cần', 'thích', 'yêu', 'ăn', 'uống', 'chơi', 'đi', 'nhìn', 'xem', 'thấy',
  'giúp', 'giúp đỡ', 'dừng', 'dừng lại', 'chờ', 'đợi', 'đọc', 'viết', 'vẽ',
  'chạy', 'đi bộ', 'nhảy', 'leo', 'ngủ', 'nghe', 'chạm', 'cảm thấy', 'mở', 'đóng',
  'cho', 'tặng', 'lấy', 'tìm', 'làm', 'xây', 'nói', 'hát', 'nhảy múa', 'múa',
  'rửa', 'lau', 'dọn dẹp', 'đánh răng', 'đặt', 'để', 'đến', 'ngồi', 'đứng',
  'đẩy', 'kéo', 'ném', 'bắt', 'lái', 'bơi', 'ôm', 'hôn', 'chia sẻ', 'chọn',
  'có', 'là', 'đau'
]);

// Chinese core action verbs
const CHINESE_CORE_ACTION_VERBS = new Set([
  '想', '想要', '要', '需要', '喜欢', '爱', '吃', '喝', '玩', '去', '走',
  '看', '瞧', '看书', '听', '帮', '帮助', '停', '停止', '等', '等待',
  '读', '写', '画', '画画', '涂色', '跑', '跳', '爬', '睡', '睡觉',
  '摸', '感觉', '开', '打开', '关', '关闭', '给', '拿', '找', '做',
  '造', '搭', '说', '讲', '唱', '唱歌', '跳舞', '洗', '清洁', '刷',
  '刷牙', '放', '来', '坐', '站', '推', '拉', '扔', '接', '骑',
  '开车', '游', '游泳', '抱', '拥抱', '亲', '分享', '选', '选择',
  '有', '是', '疼', '痛'
]);

// Japanese core action verbs
const JAPANESE_CORE_ACTION_VERBS = new Set([
  '食べる', '食べたい', '飲む', '飲みたい', '遊ぶ', '遊びたい', '行く', '行きたい',
  '見る', '見たい', '聞く', '聞きたい', '欲しい', '必要', '手伝う', '手伝って',
  '助ける', '助けて', '止まる', '止まって', 'やめる', 'やめて', '待つ', '待って',
  '読む', '書く', '描く', 'お絵かき', 'ぬりえ', '走る', '歩く', '跳ぶ', '飛ぶ',
  '登る', '寝る', '触る', '感じる', '開ける', '開けて', '閉める', '閉めて',
  'あげる', 'ちょうだい', '取る', 'もらう', '探す', '作る', '話す', '歌う',
  '踊る', '洗う', '座る', '立つ', '押す', '引く', '投げる', '乗る',
  '運転する', '泳ぐ', '抱きしめる', '選ぶ', '痛い', '痛む'
]);

// Korean core action verbs
const KOREAN_CORE_ACTION_VERBS = new Set([
  '원해요', '원해', '필요해요', '필요해', '좋아해요', '사랑해요', '먹어요', '먹고 싶어요',
  '마셔요', '마시고 싶어요', '놀아요', '놀고 싶어요', '가요', '가고 싶어요', '봐요', '보고 싶어요',
  '들어요', '듣고 싶어요', '도와줘요', '도와주세요', '도움', '멈춰요', '그만', '그만해요',
  '기다려요', '읽어요', '써요', '그려요', '색칠해요', '달려요', '뛰어요', '올라가요',
  '자요', '만져요', '느껴요', '열어요', '닫아요', '줘요', '받아요', '찾아요',
  '만들어요', '말해요', '노래해요', '춤춰요', '씻어요', '앉아요', '일어서요', '밀어요',
  '당겨요', '던져요', '타요', '운전해요', '수영해요', '아파요', '아파'
]);

// Chinese predicate adjectives (states/feelings)
const CHINESE_PREDICATE_ADJECTIVES = new Set([
  '累', '困', '饿', '渴', '难过', '伤心', '开心', '高兴', '害怕', '生气',
  '生病', '疼', '痛', '冷', '热', '无聊', '兴奋', '好', '不好', '棒',
  '饱', '舒服', '不舒服', '安静', '吵'
]);

// Vietnamese predicate adjectives (states/feelings)
const VIETNAMESE_PREDICATE_ADJECTIVES = new Set([
  'mệt', 'đói', 'khát', 'buồn', 'vui', 'tức giận', 'giận', 'sợ', 'sợ hãi',
  'ốm', 'bệnh', 'đau', 'khỏe', 'nóng', 'lạnh', 'chán', 'hào hứng', 'tốt', 'ngoan'
]);

// Japanese predicate adjectives (states/feelings)
const JAPANESE_PREDICATE_ADJECTIVES = new Set([
  '疲れた', 'お腹が空いた', 'おなかすいた', 'のどが渇いた', 'のどかわいた', '悲しい',
  '嬉しい', 'うれしい', '楽しい', '怖い', '怒っている', 'おこっている', '病気',
  '痛い', '寒い', '暑い', '退屈', '興奮', '良い', 'いい', '悪い', '大丈夫'
]);

// Korean predicate adjectives (states/feelings)
const KOREAN_PREDICATE_ADJECTIVES = new Set([
  '피곤해요', '피곤해', '배고파요', '배고파', '목말라요', '목말라', '슬퍼요', '슬퍼',
  '기뻐요', '기뻐', '행복해요', '행복해', '즐거워요', '즐거워', '무서워요', '무서워',
  '화나요', '화나', '아파요', '아파', '추워요', '추워', '더워요', '더워',
  '심심해요', '심심해', '좋아요', '좋아', '괜찮아요', '괜찮아'
]);

// Verbs that take an infinitive "to" before another verb in English
const CATENATIVE_VERBS = new Set([
  'want', 'need', 'like', 'love', 'prefer', 'hope', 'try', 'learn', 'hate', 'start'
]);

// Adjectives, feelings, and physical states that require a copula "to be"
const STATE_ADJECTIVES = new Set([
  'happy', 'sad', 'tired', 'sleepy', 'hungry', 'thirsty', 'angry', 'mad', 'frustrated',
  'scared', 'afraid', 'worried', 'calm', 'sick', 'hurt', 'pain', 'cold', 'hot', 'warm',
  'bored', 'excited', 'proud', 'confused', 'ready', 'finished', 'done', 'all done',
  'fine', 'good', 'bad', 'great', 'awesome', 'okay', 'busy', 'silly'
]);

/**
 * Identifies whether an AAC token is a verb or action.
 * Priority 1: Metadata from AACItem (colorType: 'verb' or 'action', category: 'actions')
 * Priority 2: Algorithmic / core set fallback for raw string tokens
 */
export function isVerbToken(token?: string | AACItem): boolean {
  if (!token) return false;
  if (typeof token !== 'string') {
    if (token.colorType === 'verb') return true;
    if (token.category === 'actions') return true;
  }
  const clean = cleanToken(token);
  if (!clean) return false;
  return (
    CORE_ACTION_VERBS.has(clean) ||
    CATENATIVE_VERBS.has(clean) ||
    GERMAN_CORE_ACTION_VERBS.has(clean) ||
    GREEK_CORE_ACTION_VERBS.has(clean) ||
    FRENCH_CORE_ACTION_VERBS.has(clean) ||
    SPANISH_CORE_ACTION_VERBS.has(clean) ||
    RUSSIAN_CORE_ACTION_VERBS.has(clean) ||
    VIETNAMESE_CORE_ACTION_VERBS.has(clean) ||
    CHINESE_CORE_ACTION_VERBS.has(clean) ||
    JAPANESE_CORE_ACTION_VERBS.has(clean) ||
    KOREAN_CORE_ACTION_VERBS.has(clean)
  );
}

// Verbs that can form bare serial motion constructions (e.g. "go look", "come see", "help clean")
const SERIAL_MOTION_VERBS = new Set(['go', 'come', 'help']);

// Attributive modifiers that attach directly to the following noun
const ATTRIBUTIVE_MODIFIERS = new Set([
  'more', 'big', 'little', 'small', 'huge', 'tiny', 'hot', 'cold', 'warm', 'cool',
  'good', 'bad', 'new', 'old', 'red', 'blue', 'green', 'yellow', 'orange', 'purple',
  'pink', 'black', 'white', 'brown', 'sweet', 'sour', 'yummy', 'spicy', 'clean',
  'dirty', 'soft', 'hard', 'one', 'two', 'three', 'four', 'five', 'some', 'any',
  'a', 'an', 'the', 'my', 'your', 'this', 'that', 'these', 'those'
]);

const CONJUNCTIONS = new Set(['and', 'or', 'but', 'then', 'plus', 'with', 'without', 'y', 'et', 'und', 'и', 'και', 'và']);
const PREPOSITIONS = new Set(['in', 'on', 'at', 'to', 'for', 'from', 'with', 'about', 'by', 'under', 'over', 'into', 'de', 'en', 'para', 'por', 'dans', 'à', 'zu', 'mit']);

// Location smoothing (e.g., "go bathroom" -> "go to the bathroom")
const LOCATION_SMOOTHING: Record<string, string> = {
  'bathroom': 'to the bathroom',
  'restroom': 'to the restroom',
  'toilet': 'to the bathroom',
  'park': 'to the park',
  'playground': 'to the playground',
  'school': 'to school',
  'home': 'home',
  'bed': 'to bed',
  'outside': 'outside',
  'inside': 'inside',
  'car': 'to the car',
  'bus': 'to the bus',
  'store': 'to the store',
};

// Language-aware conjunctions
export const LANGUAGE_CONJUNCTIONS: Record<string, string> = {
  en: 'and',
  es: 'y',
  fr: 'et',
  fr_ca: 'et',
  de: 'und',
  el: 'και',
  ru: 'и',
  vi: 'và',
  zh: '和',
  ja: 'と',
  ko: '와',
};

// Language-aware subject pronoun normalizations (converts object/disjunctive forms to subject forms)
export const LANGUAGE_SUBJECT_PRONOUNS: Record<string, Record<string, string>> = {
  en: {
    'me': 'I',
    'us': 'we',
    'him': 'he',
    'her': 'she',
    'them': 'they',
  },
  es: {
    'mí': 'yo',
    'me': 'yo',
    'ti': 'tú',
    'te': 'tú',
    'nosotros': 'nosotros',
    'nos': 'nosotros',
  },
  fr: {
    'moi': 'je',
    'nous': 'nous',
    'lui': 'il',
    'elle': 'elle',
  },
  fr_ca: {
    'moi': 'je',
    'nous': 'nous',
    'lui': 'il',
    'elle': 'elle',
  },
  de: {
    'mich': 'ich',
    'mir': 'ich',
    'uns': 'wir',
    'dich': 'du',
    'dir': 'du',
    'ihn': 'er',
    'ihm': 'er',
    'sie': 'sie',
    'ihr': 'ihr',
    'ihnen': 'sie',
  },
  el: {
    'με': 'εγώ',
    'μένα': 'εγώ',
    'εμένα': 'εγώ',
    'μας': 'εμείς',
    'σε': 'εσύ',
    'εσένα': 'εσύ',
    'τον': 'αυτός',
    'την': 'αυτή',
    'τους': 'αυτοί',
  },
  ru: {
    'меня': 'я',
    'мне': 'я',
    'тебя': 'ты',
    'тебе': 'ты',
    'нас': 'мы',
    'нам': 'мы',
    'его': 'он',
    'ему': 'он',
    'её': 'она',
    'ей': 'она',
    'их': 'они',
    'им': 'они',
  },
  vi: {
    'tôi': 'tôi',
    'mình': 'tôi',
    'em': 'tôi',
    'con': 'tôi',
    'chúng tôi': 'chúng tôi',
    'chúng ta': 'chúng ta',
  },
  zh: {
    '我': '我',
    '你': '你',
    '他': '他',
    '她': '她',
    '我们': '我们',
    '你们': '你们',
    '他们': '他们',
  },
  ja: {
    '私': '私',
    'わたし': '私',
    '僕': '私',
    'ぼく': '私',
    'おれ': '私',
    'あたし': '私',
    'あなた': 'あなた',
    '彼': '彼',
    '彼女': '彼女',
    '私たち': '私たち',
  },
  ko: {
    '나': '나',
    '저': '나',
    '내가': '나',
    '너': '너',
    '우리': '우리',
    '그': '그',
    '그녀': '그녀',
  },
};

/**
 * Canonical dictionary of built-in AAC dual-label vocabulary.
 * Maps recognized built-in dual-label compounds to their primary word for consistent visual display and speech.
 * Only explicitly listed built-in labels are normalized; all custom user phrases and unknown
 * slash compounds are strictly preserved.
 */
export const DUAL_LABEL_VOCABULARY: Record<string, string> = {
  // Core Pronouns & Affirmations
  'i / me': 'I',
  'i/me': 'I',
  'yes / good': 'Yes',
  'yes/good': 'Yes',
  'no / stop': 'No',
  'no/stop': 'No',
  'my / mine': 'My',
  'my/mine': 'My',

  // Core Actions & Inflections
  'see / look': 'See',
  'see/look': 'See',
  'draw / color': 'Draw',
  'draw/color': 'Draw',
  'sleep / nap': 'Sleep',
  'sleep/nap': 'Sleep',
  'buy / pay': 'Buy',
  'buy/pay': 'Buy',

  // Medical, Physical & Sensory States
  'hurt / pain': 'Hurt',
  'hurt/pain': 'Hurt',
  'hurt / fell': 'Hurt',
  'hurt/fell': 'Hurt',
  'hot / fever': 'Hot',
  'hot/fever': 'Hot',
  'cold / chills': 'Cold',
  'cold/chills': 'Cold',
  'shot / vaccine': 'Shot',
  'shot/vaccine': 'Shot',
  'toilet / potty': 'Toilet',
  'toilet/potty': 'Toilet',
  'doctor / clinic': 'Doctor',
  'doctor/clinic': 'Doctor',

  // Objects, Places & People
  'mom / dad': 'Mom',
  'mom/dad': 'Mom',
  'ipad / tablet': 'Tablet',
  'ipad/tablet': 'Tablet',
  'tablet / ipad': 'Tablet',
  'tablet/ipad': 'Tablet',
  'tablet / video': 'Tablet',
  'tablet/video': 'Tablet',
  'lunch / snack': 'Lunch',
  'lunch/snack': 'Lunch',
  'fruit / apples': 'Fruit',
  'fruit/apples': 'Fruit',
  'bill / check': 'Check',
  'bill/check': 'Check',
  'blocks / lego': 'Blocks',
  'blocks/lego': 'Blocks',
  'lego / blocks': 'Lego',
  'lego/blocks': 'Lego',
  'outside / walk': 'Outside',
  'outside/walk': 'Outside',
  'outside / recess': 'Outside',
  'outside/recess': 'Outside',
  'car / bus': 'Car',
  'car/bus': 'Car',

  // Chinese Dual-Label Compounds
  '妈妈 / 爸爸': '妈妈',
  '妈妈/爸爸': '妈妈',
  '打针 / 疫苗': '打针',
  '打针/疫苗': '打针',
  '发热 / 发烧': '发热',
  '发热/发烧': '发热',
  '发冷 / 发抖': '发冷',
  '发冷/发抖': '发冷',
  '画画 / 涂色': '画画',
  '画画/涂色': '画画',
  'ipad / 平板电脑': '平板电脑',
  'ipad/平板电脑': '平板电脑',
  '午餐 / 点心': '午餐',
  '午餐/点心': '午餐',
  '账单 / 结账': '账单',
  '账单/结账': '账单',
  '睡觉 / 小睡': '睡觉',
  '睡觉/小睡': '睡觉',
  '平板 / 视频': '平板',
  '平板/视频': '平板',
  '捉迷藏 / 捉人游戏': '捉迷藏',
  '捉迷藏/捉人游戏': '捉迷藏',
  '受伤 / 摔倒': '受伤',
  '受伤/摔倒': '受伤',
  '我的/我的': '我的',
  '我的 / 我的': '我的',

  // Vietnamese Dual-Label Compounds
  'khối / lego': 'Khối',
  'khối/lego': 'Khối',
  'bên ngoài / đi bộ': 'Bên ngoài',
  'bên ngoài/đi bộ': 'Bên ngoài',
  'ôtô / xe buýt': 'Ôtô',
  'ôtô/xe buýt': 'Ôtô',
  'đọc / truyện': 'Đọc',
  'đọc/truyện': 'Đọc',
  'giờ ăn / ăn nhẹ': 'Giờ ăn',
  'giờ ăn/ăn nhẹ': 'Giờ ăn',
  'bô / phòng tắm': 'Phòng tắm',
  'bô/phòng tắm': 'Phòng tắm',
  'của tôi / của tôi': 'Của tôi',
  'của tôi/của tôi': 'Của tôi',

  // Japanese Dual-Label Compounds
  'お母さん / お父さん': 'お母さん',
  'お母さん/お父さん': 'お母さん',
  'ママ / パパ': 'ママ',
  'ママ/パパ': 'ママ',
  '注射 / ワクチン': '注射',
  '注射/ワクチン': '注射',
  '熱 / 発熱': '熱',
  '熱/発熱': '熱',
  '寒気 / 悪寒': '寒気',
  '寒気/悪寒': '寒気',
  'お絵かき / ぬりえ': 'お絵かき',
  'お絵かき/ぬりえ': 'お絵かき',
  'タブレット / ipad': 'タブレット',
  'タブレット/ipad': 'タブレット',
  '昼食 / おやつ': '昼食',
  '昼食/おやつ': '昼食',
  'お会計 / 伝票': 'お会計',
  'お会計/伝票': 'お会計',
  '寝る / お昼寝': '寝る',
  '寝る/お昼寝': '寝る',
  'タブレット / 動画': 'タブレット',
  'タブレット/動画': 'タブレット',
  '鬼ごっこ / 追いかけっこ': '鬼ごっこ',
  '鬼ごっこ/追いかけっこ': '鬼ごっこ',
  '痛い / 転んだ': '痛い',
  '痛い/転んだ': '痛い',

  // Korean Dual-Label Compounds
  '엄마 / 아빠': '엄마',
  '엄마/아빠': '엄마',
  '주사 / 백신': '주사',
  '주사/백신': '주사',
  '열 / 발열': '열',
  '열/발열': '열',
  '오한 / 떨림': '오한',
  '오한/떨림': '오한',
  '그림 / 색칠': '그림',
  '그림/색칠': '그림',
  '태블릿 / 아이패드': '태블릿',
  '태블릿/아이패드': '태블릿',
  '점심 / 간식': '점심',
  '점심/간식': '점심',
  '계산서 / 영수증': '계산서',
  '계산서/영수증': '계산서',
  '수면 / 낮잠': '수면',
  '수면/낮잠': '수면',
  '태블릿 / 영상': '태블릿',
  '태블릿/영상': '태블릿',
  '술래잡기 / 잡기놀이': '술래잡기',
  '술래잡기/잡기놀い': '술래잡기',
  '아픔 / 넘어짐': '아픔',
  '아픔/넘어짐': '아픔',

  // Greek Dual-Label Compounds
  'μαμά / μπαμπάς': 'Μαμά',
  'μαμά/μπαμπάς': 'Μαμά',
  'ναι / καλό': 'Ναι',
  'ναι/καλό': 'Ναι',
  'όχι / σταμάτα': 'Όχι',
  'όχι/σταμάτα': 'Όχι',
  'εγώ / εμένα': 'Εγώ',
  'εγώ/εμένα': 'Εγώ',
  'δικό μου / δικά μου': 'Δικό μου',
  'δικό μου/δικά μου': 'Δικό μου',
  'φαγητό / σνακ': 'Φαγητό',
  'φαγητό/σνακ': 'Φαγητό',
  'νερό / ποτό': 'Νερό',
  'νερό/ποτό': 'Νερό',
  'πόνος / πονάω': 'Πονάω',
  'πόνος/πονάω': 'Πονάω',
  'τουαλέτα / μπάνιο': 'Τουαλέτα',
  'τουαλέτα/μπάνιο': 'Τουαλέτα',
  'τάμπλετ / βίντεο': 'Τάμπλετ',
  'τάμπλετ/βίντεο': 'Τάμπλετ',
  'έξω / βόλτα': 'Έξω',
  'έξω/βόλτα': 'Έξω',
};

const LEGITIMATE_SLASH_ABBREVIATIONS = new Set([
  'and/or',
  'w/o',
  'w/',
  'c/o',
  'n/a',
  'a/c',
  'either/or',
]);

/**
 * Normalizes recognized built-in dual-label AAC vocabulary (such as "I / Me" or "Yes / Good")
 * to its primary word while safely preserving user-authored phrases and custom tiles.
 *
 * Requirements:
 * 1. Normalize ONLY explicitly recognized built-in dual-label vocabulary.
 * 2. Preserve all other slash-containing text exactly, including custom tiles, phrases, abbreviations, and fractions
 *    (e.g., "red/blue", "mother/father", "coffee/tea", "tea and/or coffee", "w/o ice", "1/2 cup").
 * 3. Never guess from arbitrary text using generic regular expressions.
 * 4. Respect explicit tile metadata (e.g. isCustom, symbolSource: 'custom') when provided.
 */
export function normalizeDualLabel(
  text: string,
  metadata?: AACItem | { isCustom?: boolean; symbolSource?: string; id?: string }
): string {
  if (!text || typeof text !== 'string') return '';
  const trimmed = text.trim();
  if (!trimmed) return '';

  // 1. Explicit tile metadata check: if tile is custom, preserve its text exactly
  if (metadata && (metadata.isCustom === true || metadata.symbolSource === 'custom')) {
    return trimmed;
  }

  // 2. Direct dictionary lookup for explicitly recognized built-in dual-label vocabulary
  const lower = trimmed.toLowerCase();
  if (DUAL_LABEL_VOCABULARY[lower]) {
    return DUAL_LABEL_VOCABULARY[lower];
  }

  // Check normalized whitespace around slash (e.g. "I   /   Me" -> "i / me")
  const canonicalKey = lower.replace(/\s*\/\s*/g, ' / ');
  if (DUAL_LABEL_VOCABULARY[canonicalKey]) {
    return DUAL_LABEL_VOCABULARY[canonicalKey];
  }

  // Check compact slash without spaces (e.g. "I/Me" -> "i/me")
  const compactKey = lower.replace(/\s*\/\s*/g, '/');
  if (DUAL_LABEL_VOCABULARY[compactKey]) {
    return DUAL_LABEL_VOCABULARY[compactKey];
  }

  // 3. For any other slash-containing text (custom tiles, user phrases, abbreviations, fractions):
  // Strictly preserve the text exactly as entered without guessing or truncating.
  return trimmed;
}

/**
 * Normalizes an AAC token to clean lowercase text
 */
function cleanToken(token: string | AACItem): string {
  if (!token) return '';
  // When composing multi-word sentences, prioritize the constituent token's concise label (e.g. 'Sad', 'Headphones')
  // over the full-phrase solitary speechText (e.g. 'I feel sad', 'I need my headphones') to prevent duplicate grammar.
  const raw = typeof token === 'string' ? token : (token.label || token.speechText || '');
  const metadata = typeof token !== 'string' ? token : undefined;
  const normalized = normalizeDualLabel(raw.trim(), metadata);
  return normalized.toLowerCase();
}

/**
 * Formats a series of noun phrases or items using the language's native coordination rules.
 * English: "apple, pizza, and cookie" (Oxford comma)
 * Spanish: "manzana, pizza y galleta" (or "e" before 'i')
 * French: "pomme, pizza et biscuit"
 * German: "Apfel, Pizza und Keks"
 * Japanese: "りんごとピザとクッキー"
 * Chinese: "苹果、披萨和饼干"
 */
export function formatConjunctionSeries(series: string[], lang: string = 'en'): string {
  if (!series || series.length === 0) return '';
  if (series.length === 1) return series[0];

  const normalizedLang = (lang || 'en').toLowerCase().split('-')[0];
  let conj = LANGUAGE_CONJUNCTIONS[lang] || LANGUAGE_CONJUNCTIONS[normalizedLang] || 'and';

  // Spanish phonetic exception: 'y' becomes 'e' before words starting with 'i' or 'hi'
  if (normalizedLang === 'es' && series.length > 1) {
    const lastWord = series[series.length - 1].toLowerCase().trim();
    if (lastWord.startsWith('i') || (lastWord.startsWith('hi') && !lastWord.startsWith('hie'))) {
      conj = 'e';
    }
  }

  // CJK languages
  if (normalizedLang === 'ja') {
    return series.join('と');
  }
  if (normalizedLang === 'zh') {
    if (series.length === 2) return `${series[0]}和${series[1]}`;
    return `${series.slice(0, -1).join('、')}和${series[series.length - 1]}`;
  }
  if (normalizedLang === 'ko') {
    return series.reduce((acc, curr, idx) => {
      if (idx === 0) return curr;
      const prev = series[idx - 1].trim();
      const lastChar = prev.charCodeAt(prev.length - 1);
      const hasBatchim = lastChar >= 0xAC00 && lastChar <= 0xD7A3 && (lastChar - 0xAC00) % 28 > 0;
      const particle = hasBatchim ? '과' : '와';
      return `${acc}${particle} ${curr}`;
    }, '');
  }

  // Western languages
  if (series.length === 2) {
    return `${series[0]} ${conj} ${series[1]}`;
  }

  if (normalizedLang === 'en') {
    // Oxford comma
    const head = series.slice(0, -1).join(', ');
    return `${head}, ${conj} ${series[series.length - 1]}`;
  } else {
    // Standard European style (no Oxford comma)
    const head = series.slice(0, -1).join(', ');
    return `${head} ${conj} ${series[series.length - 1]}`;
  }
}

/**
 * Identifies whether an AAC token is a noun or entity.
 * Priority 1: AACItem metadata (colorType: 'noun' or category) - zero hardcoded words needed!
 * Priority 2: Fallback for raw text strings based on grammatical part of speech.
 */
export function isNounToken(token: string | AACItem): boolean {
  if (!token) return false;

  // Metadata check for AACItem objects (100% scalable to millions of words and custom photo tiles)
  if (typeof token !== 'string') {
    if (token.colorType === 'noun') return true;
    if (
      ['food', 'drinks', 'activities', 'places', 'people', 'personal'].includes(token.category) &&
      token.colorType !== 'verb' &&
      token.colorType !== 'adjective'
    ) {
      return true;
    }
  }

  const clean = cleanToken(token);
  if (!clean) return false;

  // Disqualify known function words, verbs, adjectives, and pronouns
  const isVerb = isVerbToken(token);
  const isAdj = STATE_ADJECTIVES.has(clean) || ATTRIBUTIVE_MODIFIERS.has(clean) || CHINESE_PREDICATE_ADJECTIVES.has(clean) || VIETNAMESE_PREDICATE_ADJECTIVES.has(clean) || JAPANESE_PREDICATE_ADJECTIVES.has(clean) || KOREAN_PREDICATE_ADJECTIVES.has(clean);
  const isPronoun = [
    'i', 'me', 'my', 'you', 'your', 'he', 'him', 'his', 'she', 'her', 'we', 'us', 'they', 'them', 'it',
    'yo', 'mí', 'tú', 'él', 'ella', 'nosotros', 'ellos',
    'je', 'moi', 'tu', 'il', 'elle', 'nous', 'vous', 'ils',
    'ich', 'mich', 'mir', 'du', 'dich', 'dir', 'er', 'sie', 'es', 'wir', 'ihr',
    'tôi', 'mình', 'em', 'con', 'chúng tôi', 'chúng ta', 'bạn',
    '我', '你', '他', '她', '它', '我们', '你们', '他们',
    '私', 'わたし', '僕', 'ぼく', 'おれ', 'あたし', 'あなた', '彼', '彼女', '私たち', 'ぼくたち',
    '나', '저', '내가', '너', '우리', '저희', '그', '그녀'
  ].includes(clean);
  const isPrepositionOrConj = PREPOSITIONS.has(clean) || CONJUNCTIONS.has(clean);
  const isSpecial = ['yes', 'no', 'stop', 'please', 'help', 'what', 'where', 'when', 'why', 'how', 'not', 'sí', 'non', 'nein', 'ja', 'có', 'không', 'được', 'xin', '是', '不', '要', '停', '请', 'はい', 'いいえ', 'やめて', 'ストップ', '네', '아니오', '아니요', '그만', '제발'].includes(clean);

  return !isVerb && !isAdj && !isPronoun && !isPrepositionOrConj && !isSpecial;
}

function resolveLanguage(lang?: string): string {
  if (lang) return lang.toLowerCase().replace('-', '_');
  if (typeof window !== 'undefined') {
    try {
      const storedLang = localStorage.getItem('beeyou_lang');
      if (storedLang) return storedLang.toLowerCase().replace('-', '_');
      const storedAppState = localStorage.getItem('beeyou_app_state_v1');
      if (storedAppState) {
        const parsed = JSON.parse(storedAppState);
        if (parsed?.settings?.language) return parsed.settings.language.toLowerCase().replace('-', '_');
      }
      const stored = localStorage.getItem('beeyou_settings');
      if (stored) {
        const parsed = JSON.parse(stored);
        if (parsed.language) return parsed.language.toLowerCase().replace('-', '_');
      }
    } catch {}
  }
  return 'en';
}

/**
 * Applies natural French grammatical elision (l'élision française).
 * Transforms 'je' -> 'j'', 'de' -> 'd'', 'ne' -> 'n'', 'le/la' -> 'l'', etc.
 * when followed by a vowel or mute 'h'.
 */
export function applyFrenchElision(text: string): string {
  if (!text) return '';
  return text
    // je -> j' (e.g. je ai -> j'ai, je aime -> j'aime, je écoute -> j'écoute)
    .replace(/\b([Jj]e)\s+([aeiouyéèêëàâîïôùûhAEIOUYÉÈÊËÀÂÎÏÔÙÛH])/g, (match, p1, p2) => {
      const isUpper = p1[0] === 'J';
      return (isUpper ? "J'" : "j'") + p2;
    })
    // de -> d' (e.g. de eau -> d'eau, de aide -> d'aide)
    .replace(/\b([Dd]e)\s+([aeiouyéèêëàâîïôùûhAEIOUYÉÈÊËÀÂÎÏÔÙÛH])/g, (match, p1, p2) => {
      const isUpper = p1[0] === 'D';
      return (isUpper ? "D'" : "d'") + p2;
    })
    // ne -> n' (e.g. ne ai -> n'ai)
    .replace(/\b([Nn]e)\s+([aeiouyéèêëàâîïôùûhAEIOUYÉÈÊËÀÂÎÏÔÙÛH])/g, (match, p1, p2) => {
      const isUpper = p1[0] === 'N';
      return (isUpper ? "N'" : "n'") + p2;
    })
    // que -> qu'
    .replace(/\b([Qq]ue)\s+([aeiouyéèêëàâîïôùûhAEIOUYÉÈÊËÀÂÎÏÔÙÛH])/g, (match, p1, p2) => {
      const isUpper = p1[0] === 'Q';
      return (isUpper ? "Qu'" : "qu'") + p2;
    })
    // le / la -> l'
    .replace(/\b([Ll][ea])\s+([aeiouyéèêëàâîïôùûhAEIOUYÉÈÊËÀÂÎÏÔÙÛH])/g, (match, p1, p2) => {
      const isUpper = p1[0] === 'L';
      return (isUpper ? "L'" : "l'") + p2;
    })
    // me, te, se -> m', t', s'
    .replace(/\b([MTSmts]e)\s+([aeiouyéèêëàâîïôùûhAEIOUYÉÈÊËÀÂÎÏÔÙÛH])/g, (match, p1, p2) => {
      const isUpper = p1[0] === p1[0].toUpperCase();
      const prefix = p1[0];
      return (isUpper ? prefix.toUpperCase() + "'" : prefix.toLowerCase() + "'") + p2;
    });
}

/**
 * Adjusts token labels on the spot for visual display in the sentence builder.
 * e.g., if user taps "ME" followed by "GO", the first token "ME" transforms to "I".
 */
export function adjustSentenceTokensOnTheSpot(tokens: string[], language?: string): string[] {
  if (!tokens || tokens.length === 0) return [];
  const result = [...tokens];
  const lang = resolveLanguage(language);
  const pronounMap = LANGUAGE_SUBJECT_PRONOUNS[lang] || LANGUAGE_SUBJECT_PRONOUNS['en'] || {};

  for (let i = 0; i < result.length; i++) {
    const raw = result[i].trim();
    const currentLower = raw.toLowerCase();
    const nextClean = i + 1 < result.length ? cleanToken(result[i + 1]) : '';

    if (pronounMap[currentLower]) {
      const isStart = (i === 0);
      const followedByVerb = nextClean && (isVerbToken(result[i + 1]) || nextClean === 'go' || nextClean === 'look');
      const followedByAdjective = nextClean && STATE_ADJECTIVES.has(nextClean);

      if (isStart || followedByVerb || followedByAdjective) {
        const replacement = pronounMap[currentLower];
        result[i] = raw === raw.toUpperCase() ? replacement.toUpperCase() : replacement;
      }
    }
  }

  return result;
}

interface IntermediateGrammarItem {
  text: string;
  token?: string | AACItem;
  role: 'subject' | 'object' | 'copula' | 'adj' | 'verb' | 'particle' | 'noun' | 'modifier' | 'conj' | 'prep' | 'other';
}

/**
 * Generates a grammatically fluent, natural spoken sentence from an array of AAC tokens.
 * Automatically inserts additive coordinators ("and", lists) for consecutive objects/foods/actions.
 * 
 * Example:
 *   autocorrectAacGrammar(["I", "WANT", "PIZZA", "APPLE"]) => "I want pizza and apple"
 *   autocorrectAacGrammar(["PIZZA", "APPLE", "COOKIE"])   => "Pizza, apple, and cookie"
 *   autocorrectAacGrammar(["ME", "GO", "LOOK"])           => "I go look"
 *   autocorrectAacGrammar(["ME", "TIRED", "HUNGRY"])      => "I am tired and hungry"
 */
export function autocorrectAacGrammar(tokens: (string | AACItem)[], language?: string): string {
  if (!tokens || tokens.length === 0) return '';

  const lang = resolveLanguage(language);
  const words = tokens.map(cleanToken).filter(Boolean);
  if (words.length === 0) return '';

  const pronounMap = LANGUAGE_SUBJECT_PRONOUNS[lang] || LANGUAGE_SUBJECT_PRONOUNS['en'] || {};

  // Single word: return capitalized
  if (words.length === 1) {
    const single = words[0];
    if (pronounMap[single]) return pronounMap[single];
    return single.charAt(0).toUpperCase() + single.slice(1);
  }

  // 1. First pass: Apply pronoun corrections, copula to-be, catenative "to", and location smoothing
  const intermediate: IntermediateGrammarItem[] = [];

  for (let i = 0; i < words.length; i++) {
    const word = words[i];
    const prev = i > 0 ? words[i - 1] : '';
    const next = i + 1 < words.length ? words[i + 1] : '';
    const origToken = tokens[i];

    // 1. Pronoun Case Correction
    if (pronounMap[word]) {
      const nextToken = i + 1 < tokens.length ? tokens[i + 1] : undefined;
      const isPrecedingVerb = nextToken && (isVerbToken(nextToken) || next === 'go' || next === 'look');
      const isPrecedingAdj = next && STATE_ADJECTIVES.has(next);
      const isConjunction = CONJUNCTIONS.has(prev);

      if (i === 0 || isPrecedingVerb || isPrecedingAdj || isConjunction) {
        intermediate.push({ text: pronounMap[word], token: origToken, role: 'subject' });
        continue;
      } else {
        intermediate.push({ text: word, token: origToken, role: 'object' });
        continue;
      }
    }

    // 2. English Copula "to be" insertion for adjectives/states
    if (lang === 'en' && STATE_ADJECTIVES.has(word)) {
      const lastTokenText = intermediate[intermediate.length - 1]?.text?.toLowerCase();
      if (lastTokenText === 'i') {
        intermediate.push({ text: 'am', role: 'copula' });
      } else if (lastTokenText === 'you' || lastTokenText === 'we' || lastTokenText === 'they') {
        intermediate.push({ text: 'are', role: 'copula' });
      } else if (lastTokenText === 'he' || lastTokenText === 'she' || lastTokenText === 'it') {
        intermediate.push({ text: 'is', role: 'copula' });
      }
      intermediate.push({ text: word, token: origToken, role: 'adj' });
      continue;
    }

    // 3. English Catenative Verb + Infinitive Particle "to"
    if (lang === 'en' && prev && CATENATIVE_VERBS.has(prev) && isVerbToken(origToken || word) && word !== 'help' && word !== 'food') {
      intermediate.push({ text: 'to', role: 'particle' });
      intermediate.push({ text: word, token: origToken, role: 'verb' });
      continue;
    }

    // 4. English "Go" + Location smoothing
    if (lang === 'en' && prev === 'go' && LOCATION_SMOOTHING[word]) {
      intermediate.push({ text: LOCATION_SMOOTHING[word], token: origToken, role: 'noun' });
      continue;
    }

    // 5. English Third-person subject-verb agreement (dynamic morphology)
    const lastWord = intermediate[intermediate.length - 1]?.text?.toLowerCase();
    if (lang === 'en' && (lastWord === 'he' || lastWord === 'she' || lastWord === 'it') && isVerbToken(origToken || word)) {
      const conjugated = conjugateEnglishSingleVerb(word);
      if (conjugated?.present_s) {
        intermediate.push({ text: conjugated.present_s, token: origToken, role: 'verb' });
        continue;
      }
    }

    // 6. French Copula & Auxiliary insertion for states and feelings
    if ((lang === 'fr' || lang === 'fr_ca') && intermediate.length > 0) {
      const lastTokenText = intermediate[intermediate.length - 1]?.text?.toLowerCase();
      if (lastTokenText === 'je' || lastTokenText === "j'") {
        const FRENCH_AVOIR_STATES = new Set(['faim', 'soif', 'peur', 'chaud', 'froid', 'mal', 'besoin']);
        const FRENCH_ETRE_STATES = new Set([
          'fatigué', 'fatiguée', 'triste', 'heureux', 'heureuse', 'content', 'contente',
          'prêt', 'prête', 'malade', 'en colère', 'calme', 'inquiet', 'inquiète',
          'effrayé', 'effrayée', 'perdu', 'perdue', 'seul', 'seule', 'excité', 'excitée'
        ]);

        if (FRENCH_AVOIR_STATES.has(word)) {
          intermediate.push({ text: 'ai', role: 'copula' });
          intermediate.push({ text: word, token: origToken, role: 'noun' });
          continue;
        } else if (FRENCH_ETRE_STATES.has(word)) {
          intermediate.push({ text: 'suis', role: 'copula' });
          intermediate.push({ text: word, token: origToken, role: 'adj' });
          continue;
        }
      }
    }

    // 7. German Copula & Auxiliary insertion for states and feelings
    if (lang === 'de' && intermediate.length > 0) {
      const lastTokenText = intermediate[intermediate.length - 1]?.text?.toLowerCase();
      if (lastTokenText === 'ich') {
        const GERMAN_HABEN_STATES: Record<string, string> = {
          'hunger': 'Hunger',
          'durst': 'Durst',
          'angst': 'Angst',
          'schmerzen': 'Schmerzen',
          'weh': 'weh',
        };
        const GERMAN_SEIN_STATES = new Set([
          'müde', 'traurig', 'froh', 'glücklich', 'bereit', 'fertig', 'krank',
          'wütend', 'sauer', 'ruhig', 'hungrig', 'durstig', 'stolz', 'aufgeregt',
          'verwirrt', 'kalt', 'warm', 'heiß', 'alleine', 'einsam'
        ]);

        if (GERMAN_HABEN_STATES[word]) {
          intermediate.push({ text: 'habe', role: 'copula' });
          intermediate.push({ text: GERMAN_HABEN_STATES[word], token: origToken, role: 'noun' });
          continue;
        } else if (GERMAN_SEIN_STATES.has(word)) {
          intermediate.push({ text: 'bin', role: 'copula' });
          intermediate.push({ text: word, token: origToken, role: 'adj' });
          continue;
        }
      }
    }

    // 8. Greek Copula insertion for states and feelings
    if (lang === 'el' && intermediate.length > 0) {
      const lastTokenText = intermediate[intermediate.length - 1]?.text?.toLowerCase();
      if (lastTokenText === 'εγώ' || lastTokenText === 'εγω') {
        const GREEK_EIMAI_STATES = new Set([
          'κουρασμένος', 'κουρασμένη', 'λυπημένος', 'λυπημένη', 'χαρούμενος', 'χαρούμενη',
          'έτοιμος', 'έτοιμη', 'άρρωστος', 'άρρωστη', 'θυμωμένος', 'θυμωμένη',
          'ήρεμος', 'ήρεμη', 'περήφανος', 'περήφανη', 'ενθουσιασμένος', 'ενθουσιασμένη',
          'μπερδεμένος', 'μπερδεμένη', 'μόνος', 'μόνη', 'καλά'
        ]);

        if (GREEK_EIMAI_STATES.has(word)) {
          intermediate.push({ text: 'είμαι', role: 'copula' });
          intermediate.push({ text: word, token: origToken, role: 'adj' });
          continue;
        }
      }
    }

    // 9. Spanish Copula & Auxiliary insertion for states and feelings
    if (lang === 'es' && intermediate.length > 0) {
      const lastTokenText = intermediate[intermediate.length - 1]?.text?.toLowerCase();
      if (lastTokenText === 'yo') {
        const SPANISH_TENER_STATES: Record<string, string> = {
          'hambre': 'hambre',
          'sed': 'sed',
          'miedo': 'miedo',
          'calor': 'calor',
          'frío': 'frío',
          'frio': 'frío',
          'dolor': 'dolor',
          'sueño': 'sueño',
          'sueno': 'sueño',
        };
        const SPANISH_ESTAR_STATES = new Set([
          'cansado', 'cansada', 'triste', 'feliz', 'contento', 'contenta', 'listo', 'lista',
          'enfermo', 'enferma', 'enojado', 'enojada', 'molesto', 'molesta', 'calmado', 'calmada',
          'asustado', 'asustada', 'aburrido', 'aburrida', 'emocionado', 'emocionada', 'orgulloso',
          'orgullosa', 'confundido', 'confundida', 'solo', 'sola', 'bien', 'mal'
        ]);

        if (SPANISH_TENER_STATES[word]) {
          intermediate.push({ text: 'tengo', role: 'copula' });
          intermediate.push({ text: SPANISH_TENER_STATES[word], token: origToken, role: 'noun' });
          continue;
        } else if (SPANISH_ESTAR_STATES.has(word)) {
          intermediate.push({ text: 'estoy', role: 'copula' });
          intermediate.push({ text: word, token: origToken, role: 'adj' });
          continue;
        }
      }
    }

    // 10. Russian Dative state smoothing
    if (lang === 'ru' && intermediate.length > 0) {
      const lastItem = intermediate[intermediate.length - 1];
      const lastTokenText = lastItem?.text?.toLowerCase();
      if (lastTokenText === 'я') {
        const RUSSIAN_DATIVE_STATES = new Set([
          'холодно', 'жарко', 'страшно', 'больно', 'нужно', 'надо', 'плохо', 'хорошо', 'грустно', 'скучно'
        ]);

        if (RUSSIAN_DATIVE_STATES.has(word)) {
          lastItem.text = 'мне';
          intermediate.push({ text: word, token: origToken, role: 'adj' });
          continue;
        }
      }
    }

    // 11. Chinese predicate adjective state smoothing (e.g. 我 + 累 -> 我很累)
    if (lang === 'zh' && intermediate.length > 0) {
      const lastTokenText = intermediate[intermediate.length - 1]?.text;
      if (['我', '你', '他', '她', '我们', '你们', '他们'].includes(lastTokenText)) {
        if (CHINESE_PREDICATE_ADJECTIVES.has(word)) {
          intermediate.push({ text: '很', role: 'modifier' });
          intermediate.push({ text: word, token: origToken, role: 'adj' });
          continue;
        }
      }
    }

    // 12. Vietnamese predicate adjective state smoothing (e.g. Tôi + mệt -> Tôi mệt)
    if (lang === 'vi' && intermediate.length > 0) {
      if (VIETNAMESE_PREDICATE_ADJECTIVES.has(word)) {
        intermediate.push({ text: word, token: origToken, role: 'adj' });
        continue;
      }
    }

    // 13. Japanese predicate adjective state smoothing (e.g. 私 + 疲れた -> 私は疲れた)
    if (lang === 'ja' && intermediate.length > 0) {
      const lastTokenText = intermediate[intermediate.length - 1]?.text;
      if (['私', 'わたし', '僕', 'ぼく', 'あなた', '彼', '彼女', '私たち'].includes(lastTokenText)) {
        if (JAPANESE_PREDICATE_ADJECTIVES.has(word)) {
          intermediate.push({ text: 'は', role: 'particle' });
          intermediate.push({ text: word, token: origToken, role: 'adj' });
          continue;
        }
      }
    }

    // 14. Korean predicate adjective state smoothing (e.g. 나 + 피곤해요 -> 나 피곤해요)
    if (lang === 'ko' && intermediate.length > 0) {
      if (KOREAN_PREDICATE_ADJECTIVES.has(word)) {
        intermediate.push({ text: word, token: origToken, role: 'adj' });
        continue;
      }
    }

    // Classify syntactic role
    let role: IntermediateGrammarItem['role'] = 'other';
    if (origToken && typeof origToken !== 'string') {
      if (origToken.colorType === 'verb') role = 'verb';
      else if (origToken.colorType === 'noun') role = 'noun';
      else if (origToken.colorType === 'subject') role = 'subject';
      else if (origToken.colorType === 'adjective') role = 'adj';
      else if (isNounToken(origToken)) role = 'noun';
    } else {
      if (isVerbToken(word)) role = 'verb';
      else if (ATTRIBUTIVE_MODIFIERS.has(word)) role = 'modifier';
      else if (CONJUNCTIONS.has(word)) role = 'conj';
      else if (PREPOSITIONS.has(word)) role = 'prep';
      else if (isNounToken(word)) role = 'noun';
    }

    intermediate.push({ text: word, token: origToken, role });
  }

  // 2. Second pass: Additive Coordination & Series Formulation
  const finalPieces: string[] = [];
  let i = 0;

  while (i < intermediate.length) {
    const item = intermediate[i];

    // Check if this starts a noun phrase (either a noun, or an attributive modifier followed by a noun)
    const isModifierBeforeNoun = item.role === 'modifier' && (i + 1 < intermediate.length && intermediate[i + 1].role === 'noun');
    const isStartOfNounPhrase = item.role === 'noun' || isModifierBeforeNoun;

    // Check if this noun phrase is part of an additive series of 2+ noun phrases
    if (isStartOfNounPhrase) {
      const collectNounPhrase = (idx: number): { text: string; nextIdx: number } | null => {
        if (idx >= intermediate.length) return null;
        if (intermediate[idx].role === 'modifier' && idx + 1 < intermediate.length && intermediate[idx + 1].role === 'noun') {
          const sep = ['zh', 'ja'].includes(lang.split('-')[0]) ? '' : ' ';
          return {
            text: `${intermediate[idx].text}${sep}${intermediate[idx + 1].text}`,
            nextIdx: idx + 2,
          };
        } else if (intermediate[idx].role === 'noun') {
          return {
            text: intermediate[idx].text,
            nextIdx: idx + 1,
          };
        }
        return null;
      };

      const firstNP = collectNounPhrase(i);
      if (firstNP) {
        const series: string[] = [firstNP.text];
        let currIdx = firstNP.nextIdx;

        while (currIdx < intermediate.length) {
          if (intermediate[currIdx].role === 'conj') break;
          if (intermediate[currIdx].role === 'prep' || intermediate[currIdx].role === 'verb') break;

          const nextNP = collectNounPhrase(currIdx);
          if (nextNP) {
            series.push(nextNP.text);
            currIdx = nextNP.nextIdx;
          } else {
            break;
          }
        }

        if (series.length > 1) {
          finalPieces.push(formatConjunctionSeries(series, lang));
          i = currIdx;
          continue;
        }
      }
    }

    // Two consecutive predicate adjectives: [tired, hungry] -> "tired and hungry"
    if (item.role === 'adj' && i + 1 < intermediate.length && intermediate[i + 1].role === 'adj') {
      finalPieces.push(formatConjunctionSeries([item.text, intermediate[i + 1].text], lang));
      i += 2;
      continue;
    }

    // Serial motion verbs (e.g. "go look", "come see", "help clean") preserve bare construction without conjunction
    if (SERIAL_MOTION_VERBS.has(item.text) && i + 1 < intermediate.length && intermediate[i + 1].role === 'verb') {
      finalPieces.push(item.text);
      i++;
      continue;
    }

    // Two consecutive action verbs after a catenative: [eat, drink] -> "eat and drink"
    if (item.role === 'verb' && i + 1 < intermediate.length && intermediate[i + 1].role === 'verb' && !CATENATIVE_VERBS.has(item.text)) {
      finalPieces.push(formatConjunctionSeries([item.text, intermediate[i + 1].text], lang));
      i += 2;
      continue;
    }

    finalPieces.push(item.text);
    i++;
  }

  // Join sentence
  let sentence = (['zh', 'ja'].includes(lang.split('-')[0]))
    ? finalPieces.join('')
    : finalPieces.join(' ').trim();

  // Apply French Elision (e.g. Je ai -> J'ai, Je aime -> J'aime, de eau -> d'eau)
  if (lang === 'fr' || lang === 'fr_ca') {
    sentence = applyFrenchElision(sentence);
  }

  if (sentence.length > 0) {
    sentence = sentence.charAt(0).toUpperCase() + sentence.slice(1);
  }

  return sentence;
}

/**
 * Normalizes an AAC sentence or phrase back to canonical English.
 * Solves the issue where sentences saved while testing in French, Vietnamese, Japanese, etc.
 * get stuck in translation when returning to English or switching languages.
 */
export function normalizeAacSentenceToEnglish(text: string): string {
  if (!text) return '';
  const trimmed = text.trim();
  const lower = trimmed.toLowerCase();

  // 1. Multi-lingual phrase normalizations
  // French
  if (lower === 'je veux de la nourriture') {
    return 'I want food';
  }
  if (lower === 'je veux une boisson') {
    return 'I want a drink';
  }
  if (lower === 'je veux de l\'eau' || lower === 'je veux de leau') {
    return 'I want water';
  }
  if (lower.startsWith('je mon') || lower.startsWith('j\'ai besoin de mon') || lower.startsWith('j\'ai besoin de mes')) {
    return 'I need my';
  }
  if (lower.startsWith('je veux mon') || lower.startsWith('je veux mes')) {
    return 'I want my';
  }
  if (lower.startsWith('je veux jouer aux lego') || lower.startsWith('je veux jouer au lego')) {
    return 'I want to play lego';
  }
  if (lower === 'je veux jouer') {
    return 'I want to play';
  }
  if (lower === 'je veux manger') {
    return 'I want to eat';
  }
  if (lower === 'je veux boire') {
    return 'I want to drink';
  }
  if (lower === 'j\'ai besoin d\'aide' || lower === 'j ai besoin d aide') {
    return 'I need help';
  }
  if (lower === 'j\'ai besoin d\'une pause' || lower === 'j ai besoin d une pause') {
    return 'I need a break';
  }
  if (lower === 'j\'ai besoin' || lower === 'j ai besoin') {
    return 'I need';
  }
  if (lower === 'je veux') {
    return 'I want';
  }

  // Vietnamese
  if (lower === 'tôi muốn đồ ăn' || lower === 'tôi muốn thức ăn') {
    return 'I want food';
  }
  if (lower === 'tôi muốn nước' || lower === 'tôi muốn uống nước') {
    return 'I want water';
  }
  if (lower === 'tôi muốn một đồ uống' || lower === 'tôi muốn một thức uống') {
    return 'I want a drink';
  }
  if (lower === 'tôi muốn cái này' || lower === 'tôi muốn điều này') {
    return 'I want this';
  }
  if (lower.startsWith('tôi cần của') || lower.startsWith('tôi cần của tôi') || lower.startsWith('tôi cần tai nghe của tôi')) {
    return 'I need my';
  }
  if (lower.startsWith('tôi muốn của')) {
    return 'I want my';
  }
  if (lower.startsWith('tôi muốn chơi lego')) {
    return 'I want to play lego';
  }
  if (lower === 'tôi muốn chơi') {
    return 'I want to play';
  }
  if (lower === 'tôi muốn ăn') {
    return 'I want to eat';
  }
  if (lower === 'tôi muốn uống') {
    return 'I want to drink';
  }
  if (lower === 'tôi cần giúp đỡ' || lower === 'tôi cần sự giúp đỡ' || lower === 'tôi cần giúp') {
    return 'I need help';
  }
  if (lower === 'tôi cần nghỉ ngơi') {
    return 'I need a break';
  }
  if (lower === 'tôi cần') {
    return 'I need';
  }
  if (lower === 'tôi muốn') {
    return 'I want';
  }

  // Chinese
  if (trimmed === '我要食物' || trimmed === '我想吃东西' || trimmed === '我要吃东西') {
    return 'I want food';
  }
  if (trimmed === '我要水' || trimmed === '我要喝水') {
    return 'I want water';
  }
  if (trimmed === '我想喝水' || trimmed === '我想喝饮料' || trimmed === '我要饮料') {
    return 'I want a drink';
  }
  if (trimmed === '我要玩' || trimmed === '我想玩') {
    return 'I want to play';
  }
  if (trimmed === '我要吃' || trimmed === '我想吃') {
    return 'I want to eat';
  }
  if (trimmed === '我要喝' || trimmed === '我想喝') {
    return 'I want to drink';
  }
  if (trimmed === '我需要休息' || trimmed === '我想休息') {
    return 'I need a break';
  }
  if (trimmed === '我需要帮助' || trimmed === '帮帮我' || trimmed === '请帮我') {
    return 'I need help';
  }
  if (trimmed === '我要这个' || trimmed === '我想要这个') {
    return 'I want this';
  }
  if (trimmed.startsWith('我需要我的')) {
    return 'I need my';
  }
  if (trimmed.startsWith('我要我的') || trimmed.startsWith('我想要我的')) {
    return 'I want my';
  }
  if (trimmed.includes('玩乐高') || trimmed.includes('玩积木')) {
    return 'I want to play lego';
  }
  if (trimmed === '我需要') {
    return 'I need';
  }
  if (trimmed === '我要' || trimmed === '我想要') {
    return 'I want';
  }

  // Japanese
  if (trimmed === '食べ物が欲しい' || trimmed === '食べたい' || trimmed === 'ご飯が食べたい') {
    return 'I want food';
  }
  if (trimmed === '水が欲しい' || trimmed === 'お水が欲しい' || trimmed === '水' || trimmed === 'お水') {
    return 'I want water';
  }
  if (trimmed === '飲み物が欲しい' || trimmed === '飲みたい') {
    return 'I want a drink';
  }
  if (trimmed === '遊びたい') {
    return 'I want to play';
  }
  if (trimmed === 'これが欲しい' || trimmed === 'これ欲しい') {
    return 'I want this';
  }
  if (trimmed === '休憩したい' || trimmed === '休憩が必要' || trimmed === '休みたい') {
    return 'I need a break';
  }
  if (trimmed === '助けて' || trimmed === '手伝って' || trimmed === '手伝ってください' || trimmed === '助けてください') {
    return 'I need help';
  }
  if (trimmed === 'どこかへ行く') {
    return 'Go somewhere';
  }
  if (trimmed === '今の気持ち') {
    return 'How I feel';
  }
  if (trimmed === 'やめてください' || trimmed === 'やめて') {
    return 'Please stop';
  }
  if (trimmed.startsWith('私必要私の') || trimmed.startsWith('私のヘッドフォンが必要') || trimmed === '私必要') {
    return trimmed.includes('私の') ? 'I need my' : 'I need';
  }
  if (trimmed.startsWith('私欲しい私の') || trimmed === '私欲しい') {
    return trimmed.includes('私の') ? 'I want my' : 'I want';
  }
  if (trimmed.includes('レゴで遊びたい') || trimmed.includes('ブロックで遊びたい')) {
    return 'I want to play lego';
  }
  if (trimmed === '私必要' || trimmed === '必要') {
    return 'I need';
  }
  if (trimmed === '私欲しい' || trimmed === '欲しい') {
    return 'I want';
  }

  // Korean
  if (trimmed === '음식을 원해요' || trimmed === '음식 원해요' || trimmed === '음식') {
    return 'I want food';
  }
  if (trimmed === '마실 것을 원해요' || trimmed === '음료를 원해요' || trimmed === '마실 것') {
    return 'I want a drink';
  }
  if (trimmed === '물을 원해요' || trimmed === '물 원해요' || trimmed === '물') {
    return 'I want water';
  }
  if (trimmed === '놀고 싶어요' || trimmed === '놀기') {
    return 'I want to play';
  }
  if (trimmed === '먹고 싶어요' || trimmed === '먹기') {
    return 'I want to eat';
  }
  if (trimmed === '마시고 싶어요' || trimmed === '마시기') {
    return 'I want to drink';
  }
  if (trimmed === '이것을 원해요' || trimmed === '이거 원해요') {
    return 'I want this';
  }
  if (trimmed === '쉬고 싶어요' || trimmed === '휴식이 필요해요' || trimmed === '휴식 필요') {
    return 'I need a break';
  }
  if (trimmed === '도움이 필요해요' || trimmed === '도와주세요' || trimmed === '도움') {
    return 'I need help';
  }
  if (trimmed === '어딘가 가고 싶어요') {
    return 'Go somewhere';
  }
  if (trimmed === '지금 내 기분') {
    return 'How I feel';
  }
  if (trimmed === '그만해 주세요' || trimmed === '그만') {
    return 'Please stop';
  }
  if (trimmed.startsWith('내 헤드폰이 필요해요') || trimmed.startsWith('나의 헤드폰이 필요해요') || trimmed.startsWith('나 필요 나의')) {
    return 'I need my';
  }
  if (trimmed.startsWith('내 것이 필요해요') || trimmed.startsWith('내 거 필요해요')) {
    return 'I need my';
  }
  if (trimmed.startsWith('내 것을 원해요') || trimmed.startsWith('내 거 원해요')) {
    return 'I want my';
  }
  if (trimmed.includes('레고 놀이 하고 싶어요') || trimmed.includes('블록 놀이 하고 싶어요') || trimmed.includes('레고 하고 싶어요')) {
    return 'I want to play lego';
  }
  if (trimmed === '필요해요' || trimmed === '필요해' || trimmed === '나 필요') {
    return 'I need';
  }
  if (trimmed === '원해요' || trimmed === '원해' || trimmed === '나 원해') {
    return 'I want';
  }

  // Spanish
  if (lower === 'quiero comida') {
    return 'I want food';
  }
  if (lower === 'quiero una bebida' || lower === 'quiero beber' || lower === 'quiero tomar') {
    return 'I want a drink';
  }
  if (lower === 'quiero agua') {
    return 'I want water';
  }
  if (lower === 'quiero jugar') {
    return 'I want to play';
  }
  if (lower === 'quiero comer') {
    return 'I want to eat';
  }
  if (lower === 'necesito un descanso') {
    return 'I need a break';
  }
  if (lower === 'necesito ayuda') {
    return 'I need help';
  }
  if (lower === 'quiero esto') {
    return 'I want this';
  }
  if (lower.startsWith('yo necesito mi') || lower.startsWith('necesito mi') || lower.startsWith('necesito mis')) {
    return 'I need my';
  }
  if (lower.startsWith('yo quiero mi') || lower.startsWith('quiero mi') || lower.startsWith('quiero mis')) {
    return 'I want my';
  }
  if (lower.startsWith('quiero jugar legos') || lower.startsWith('quiero jugar lego')) {
    return 'I want to play lego';
  }
  if (lower === 'necesito') {
    return 'I need';
  }
  if (lower === 'quiero') {
    return 'I want';
  }

  // German
  if (lower === 'ich will essen' || lower === 'ich möchte essen') {
    return 'I want food';
  }
  if (lower === 'ich will trinken' || lower === 'ich möchte trinken') {
    return 'I want a drink';
  }
  if (lower === 'ich will wasser' || lower === 'ich möchte wasser') {
    return 'I want water';
  }
  if (lower === 'ich will spielen' || lower === 'ich möchte spielen') {
    return 'I want to play';
  }
  if (lower === 'ich brauche eine pause') {
    return 'I need a break';
  }
  if (lower === 'ich brauche hilfe') {
    return 'I need help';
  }
  if (lower === 'ich will das' || lower === 'ich möchte das') {
    return 'I want this';
  }
  if (lower.startsWith('ich brauche meine') || lower.startsWith('ich brauche mein')) {
    return 'I need my';
  }
  if (lower.startsWith('ich möchte mein') || lower.startsWith('ich möchte meine') || lower.startsWith('ich will mein') || lower.startsWith('ich will meine')) {
    return 'I want my';
  }
  if (lower.startsWith('ich möchte lego spielen') || lower.startsWith('ich will lego spielen')) {
    return 'I want to play lego';
  }
  if (lower === 'ich brauche') {
    return 'I need';
  }
  if (lower === 'ich möchte' || lower === 'ich will') {
    return 'I want';
  }

  // Greek
  if (lower === 'θέλω φαγητό' || lower === 'θελω φαγητο') {
    return 'I want food';
  }
  if (lower === 'θέλω νερό' || lower === 'θελω νερο') {
    return 'I want water';
  }
  if (lower === 'θέλω ένα ποτό' || lower === 'θελω ενα ποτο' || lower === 'θέλω να πιω') {
    return 'I want a drink';
  }
  if (lower === 'θέλω να παίξω' || lower === 'θελω να παιξω') {
    return 'I want to play';
  }
  if (lower === 'χρειάζομαι διάλειμμα' || lower === 'χρειαζομαι διαλειμμα') {
    return 'I need a break';
  }
  if (lower === 'χρειάζομαι βοήθεια' || lower === 'χρειαζομαι βοηθεια') {
    return 'I need help';
  }
  if (lower === 'θέλω αυτό' || lower === 'θελω αυτο') {
    return 'I want this';
  }
  if (lower.startsWith('χρειάζομαι το') || lower.startsWith('χρειάζομαι τα') || lower.startsWith('χρειαζομαι το')) {
    return 'I need my';
  }
  if (lower.startsWith('θέλω το') || lower.startsWith('θέλω τα') || lower.startsWith('θελω το')) {
    return 'I want my';
  }
  if (lower === 'χρειάζομαι' || lower === 'χρειαζομαι') {
    return 'I need';
  }
  if (lower === 'θέλω' || lower === 'θελω') {
    return 'I want';
  }

  // Russian
  if (lower === 'я хочу есть' || lower === 'я хочу кушать' || lower === 'хочу есть') {
    return 'I want food';
  }
  if (lower === 'я хочу пить' || lower === 'хочу пить') {
    return 'I want a drink';
  }
  if (lower === 'я хочу воду' || lower === 'хочу воду') {
    return 'I want water';
  }
  if (lower === 'я хочу играть' || lower === 'хочу играть') {
    return 'I want to play';
  }
  if (lower === 'мне нужен перерыв' || lower === 'нужен перерыв') {
    return 'I need a break';
  }
  if (lower === 'мне нужна помощь' || lower === 'нужна помощь') {
    return 'I need help';
  }
  if (lower === 'я хочу это' || lower === 'хочу это') {
    return 'I want this';
  }
  if (lower.startsWith('мне нужны мои') || lower.startsWith('мне нужен мой') || lower.startsWith('мне нужна моя')) {
    return 'I need my';
  }
  if (lower.startsWith('я хочу мой') || lower.startsWith('я хочу мою') || lower.startsWith('я хочу мои')) {
    return 'I want my';
  }
  if (lower.startsWith('я хочу играть в лего') || lower.startsWith('хочу играть в лего')) {
    return 'I want to play lego';
  }
  if (lower === 'мне нужно' || lower === 'мне надо') {
    return 'I need';
  }
  if (lower === 'я хочу' || lower === 'хочу') {
    return 'I want';
  }

  return trimmed;
}

/**
 * Sanitizes and migrates stored favorite sentences.
 * Normalizes any sentences that were saved in foreign languages back to canonical English,
 * and deduplicates/merges counts into their English counterpart.
 */
export function sanitizeAndMigrateFavoriteSentences(sentences: FavoriteSentence[]): FavoriteSentence[] {
  if (!Array.isArray(sentences)) return [];

  const result: FavoriteSentence[] = [];
  const seenIndexByKey = new Map<string, number>();

  for (const item of sentences) {
    if (!item || !item.text) continue;
    const normalizedText = normalizeAacSentenceToEnglish(item.text);
    const key = normalizedText.toLowerCase().replace(/[^a-z0-9]/g, '');

    if (seenIndexByKey.has(key)) {
      const idx = seenIndexByKey.get(key)!;
      result[idx] = {
        ...result[idx],
        usageCount: (result[idx].usageCount || 1) + (item.usageCount || 1),
        isParentPinned: result[idx].isParentPinned || item.isParentPinned,
        audioDataUrl: result[idx].audioDataUrl || item.audioDataUrl,
        audioRecordedBy: result[idx].audioRecordedBy || item.audioRecordedBy,
      };
    } else {
      const sanitizedItem: FavoriteSentence = {
        ...item,
        text: normalizedText,
        speechText: normalizedText,
      };
      seenIndexByKey.set(key, result.length);
      result.push(sanitizedItem);
    }
  }

  return result;
}
