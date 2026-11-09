const es = require('../public/locales/es.json');
const frCa = require('../public/locales/fr_ca.json');

console.log('Auditing es.json (keys:', Object.keys(es).length, 'vs target:', Object.keys(frCa).length, ')...');

const issues = {
  emojis: [],
  aprendiz: [],
  pastelTarta: [],
  puestaATierra: [],
  respiracionCaja: [],
  motorAuto: [],
  hogarCasaAsHome: [],
  hambrientoAsHungry: [],
  sedientoAsThirsty: [],
  pedidoAsOrder: [],
  missingKeys: []
};

const emojiRegex = /[\u{1F300}-\u{1FAFF}\u{2600}-\u{26FF}\u{2700}-\u{27BF}]/u;

for (const [key, val] of Object.entries(es)) {
  if (typeof val !== 'string') continue;

  if (emojiRegex.test(val)) {
    issues.emojis.push({ key, val });
  }
  if (/\baprendiz(a)?(es)?\b/i.test(val)) {
    issues.aprendiz.push({ key, val });
  }
  if (/\b(pastel|tarta)\b/i.test(val) && (key.toLowerCase().includes('timer') || key.toLowerCase().includes('clock') || key.toLowerCase().includes('pie'))) {
    issues.pastelTarta.push({ key, val });
  }
  if (/puesta a tierra/i.test(val) && (key.toLowerCase().includes('ground') || key.toLowerCase().includes('sensory'))) {
    issues.puestaATierra.push({ key, val });
  }
  if (/respiraci[oó]n (en|de) caja/i.test(val)) {
    issues.respiracionCaja.push({ key, val });
  }
  if (/\bmotor\b/i.test(val) && (key.toLowerCase().includes('motor') || key.toLowerCase().includes('plan'))) {
    issues.motorAuto.push({ key, val });
  }
  if (key === 'Home' && (val === 'Hogar' || val === 'Casa')) {
    issues.hogarCasaAsHome.push({ key, val });
  }
  if (key === 'Hungry' && val === 'Hambriento') {
    issues.hambrientoAsHungry.push({ key, val });
  }
  if (key === 'Thirsty' && val === 'Sediento') {
    issues.sedientoAsThirsty.push({ key, val });
  }
  if (key === 'Order' && val === 'Pedido') {
    issues.pedidoAsOrder.push({ key, val });
  }
}

for (const k of Object.keys(frCa)) {
  if (es[k] === undefined) {
    issues.missingKeys.push(k);
  }
}

console.log('--- es Audit Results ---');
console.log('Missing UI Keys:', issues.missingKeys.length);
console.log('Emojis found:', issues.emojis.length);
console.log('Aprendiz (forbidden term) found:', issues.aprendiz.length);
console.log('Pastel/Tarta (pie timer mistranslation):', issues.pastelTarta.length);
console.log('Puesta a tierra (grounding mistranslation):', issues.puestaATierra.length);
console.log('Respiracion de caja (canned air mistranslation):', issues.respiracionCaja.length);
console.log('Motor (car engine mistranslation):', issues.motorAuto.length);
console.log('Hogar/Casa as Home:', issues.hogarCasaAsHome.length);
console.log('Hambriento as Hungry:', issues.hambrientoAsHungry.length);
console.log('Sediento as Thirsty:', issues.sedientoAsThirsty.length);
console.log('Pedido as Order:', issues.pedidoAsOrder.length);
