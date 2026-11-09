const fs = require('fs');
const frCa = require('../public/locales/fr_ca.json');
const fr = require('../public/locales/fr.json');

console.log('Auditing fr_ca.json (total keys:', Object.keys(frCa).length, ')...');

const issues = {
  emojis: [],
  apprenant: [],
  tarte: [],
  miseALaTerre: [],
  respirationEnBoite: [],
  moteurCar: [],
  maisonAsHome: [],
  affameAsHungry: [],
  planningAsAnglicism: [],
  emailAsAnglicism: [],
  soignantVsProcheAidant: [],
  pinVsNip: [],
  englishFallbacks: []
};

const emojiRegex = /[\u{1F300}-\u{1FAFF}\u{2600}-\u{26FF}\u{2700}-\u{27BF}]/u;

for (const [key, val] of Object.entries(frCa)) {
  if (typeof val !== 'string') continue;

  if (emojiRegex.test(val)) {
    issues.emojis.push({ key, val });
  }
  if (/\bapprenant(e)?(s)?\b/i.test(val)) {
    issues.apprenant.push({ key, val });
  }
  if (/\btarte\b/i.test(val) && (key.toLowerCase().includes('timer') || key.toLowerCase().includes('clock') || key.toLowerCase().includes('pie'))) {
    issues.tarte.push({ key, val });
  }
  if (/mise à la terre/i.test(val) && (key.toLowerCase().includes('ground') || key.toLowerCase().includes('sensory'))) {
    issues.miseALaTerre.push({ key, val });
  }
  if (/respiration en bo[iî]te/i.test(val)) {
    issues.respirationEnBoite.push({ key, val });
  }
  if (/\bmoteur\b/i.test(val) && (key.toLowerCase().includes('motor') || key.toLowerCase().includes('plan'))) {
    issues.moteurCar.push({ key, val });
  }
  if (key === 'Home' && val === 'Maison') {
    issues.maisonAsHome.push({ key, val });
  }
  if (key === 'Hungry' && val === 'Affamé') {
    issues.affameAsHungry.push({ key, val });
  }
  if (/\bplanning\b/i.test(val)) {
    issues.planningAsAnglicism.push({ key, val });
  }
  if (/\be-?mail(s)?\b/i.test(val)) {
    issues.emailAsAnglicism.push({ key, val });
  }
  if (/\bsoignant(e)?(s)?\b/i.test(val) && key.toLowerCase().includes('caregiver')) {
    issues.soignantVsProcheAidant.push({ key, val });
  }
}

console.log('--- fr_ca Audit Results ---');
console.log('Emojis found:', issues.emojis.length);
console.log('Apprenant (forbidden term) found:', issues.apprenant.length);
console.log('Tarte (pie timer mistranslation):', issues.tarte.length);
console.log('Mise a la terre (grounding mistranslation):', issues.miseALaTerre.length);
console.log('Respiration en boite (canned air mistranslation):', issues.respirationEnBoite.length);
console.log('Moteur (car engine mistranslation):', issues.moteurCar.length);
console.log('Maison as Home:', issues.maisonAsHome.length);
console.log('Affame as Hungry:', issues.affameAsHungry.length);
console.log('Planning (France anglicism, should be Horaire):', issues.planningAsAnglicism.length);
console.log('Email (France anglicism, should be Courriel):', issues.emailAsAnglicism.length);
console.log('Soignant (should be Proche aidant):', issues.soignantVsProcheAidant.length);
