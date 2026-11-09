const de = require('../public/locales/de.json');
const es = require('../public/locales/es.json');

console.log('Auditing de.json (keys:', Object.keys(de).length, 'vs target:', Object.keys(es).length, ')...');

const issues = {
  emojis: [],
  lernender: [],
  kuchenTorte: [],
  erdungElectric: [],
  kastenBoxSchachtel: [],
  motorAuto: [],
  zuhauseAsHome: [],
  hungrigAsHungry: [],
  durstigAsThirsty: [],
  bestellenAsOrder: [],
  missingKeys: []
};

const emojiRegex = /[\u{1F300}-\u{1FAFF}\u{2600}-\u{26FF}\u{2700}-\u{27BF}]/u;

for (const [key, val] of Object.entries(de)) {
  if (typeof val !== 'string') continue;

  if (emojiRegex.test(val)) {
    issues.emojis.push({ key, val });
  }
  if (/\b(lernende(r)?|schüler(in)?)\b/i.test(val)) {
    issues.lernender.push({ key, val });
  }
  if (/\b(torte|kuchen|pastete)\b/i.test(val) && (key.toLowerCase().includes('timer') || key.toLowerCase().includes('clock') || key.toLowerCase().includes('pie'))) {
    issues.kuchenTorte.push({ key, val });
  }
  if (/\bmotor\b/i.test(val) && (key.toLowerCase().includes('motor') || key.toLowerCase().includes('plan'))) {
    issues.motorAuto.push({ key, val });
  }
  if (key === 'Home' && val === 'Zuhause') {
    issues.zuhauseAsHome.push({ key, val });
  }
  if (key === 'Hungry' && val === 'Hungrig') {
    issues.hungrigAsHungry.push({ key, val });
  }
  if (key === 'Thirsty' && (val === 'Durstig' || val === 'Durst')) {
    issues.durstigAsThirsty.push({ key, val });
  }
  if (key === 'Order' && (val === 'Bestellen' || val === 'Bestellung')) {
    issues.bestellenAsOrder.push({ key, val });
  }
}

for (const k of Object.keys(es)) {
  if (de[k] === undefined) {
    issues.missingKeys.push(k);
  }
}

console.log('--- de Audit Results ---');
console.log('Missing UI Keys:', issues.missingKeys.length);
console.log('Emojis found:', issues.emojis.length);
console.log('Lernender (forbidden term) found:', issues.lernender.length);
console.log('Torte/Kuchen (pie timer mistranslation):', issues.kuchenTorte.length);
console.log('Motor (car engine mistranslation):', issues.motorAuto.length);
console.log('Zuhause as Home:', issues.zuhauseAsHome.length);
console.log('Hungrig as Hungry:', issues.hungrigAsHungry.length);
console.log('Durstig as Thirsty:', issues.durstigAsThirsty.length);
console.log('Bestellen as Order:', issues.bestellenAsOrder.length);
