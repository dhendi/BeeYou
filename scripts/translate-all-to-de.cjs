const fs = require('fs');
const path = require('path');

const dePath = path.join(__dirname, '../public/locales/de.json');
const esPath = path.join(__dirname, '../public/locales/es.json');

const de = JSON.parse(fs.readFileSync(dePath, 'utf8'));
const es = JSON.parse(fs.readFileSync(esPath, 'utf8'));

// Identify missing keys in de
const missingKeys = Object.keys(es).filter(k => de[k] === undefined);
console.log(`Starting German (de) upgrade: ${missingKeys.length} missing keys to translate...`);

// Helper to strip emojis
function stripEmojis(str) {
  if (typeof str !== 'string') return str;
  return str.replace(/[\u{1F300}-\u{1FAFF}\u{2600}-\u{26FF}\u{2700}-\u{27BF}]/gu, '').replace(/\s{2,}/g, ' ').trim();
}

// 1. Explicit Clinical & Neurodiversity Dictionary for German (de)
const EXACT_REPLACEMENTS = {
  // Navigation & Core UI
  "Home": "Start",
  "Schedule": "Tagesplan",
  "Visual Schedule": "Visueller Ablaufplan",
  "Today's Schedule": "Heutiger Tagesplan",
  "My Day": "Mein Tag",
  "Toolkit": "Werkzeuge",
  "Tools": "Werkzeuge",
  "Sensory Toolkit": "Sensorische Werkzeuge",
  "Me": "Ich",
  "About Me": "Über mich",
  "Caregiver Hub": "Begleitpersonen-Bereich",
  "Caregiver Shield": "Begleitpersonen-Schutz",
  "Protected Setting": "Geschützter Bereich",
  "Hold button for 3 seconds or enter your 4-digit PIN to access caregiver settings": "Halte die Taste 3 Sekunden lang gedrückt oder gib deine 4-stellige PIN ein, um auf die Begleitpersonen-Einstellungen zuzugreifen",
  "Tip: 3s hold bypasses": "Tipp: 3 Sek. gedrückt halten entsperrt ohne PIN",
  "Create / Change PIN": "PIN erstellen / ändern",
  "Enter 4-digit PIN": "4-stellige PIN eingeben",
  "Set Caregiver PIN": "Begleitpersonen-PIN festlegen",
  "Wrong PIN. Try again.": "Falsche PIN. Bitte erneut versuchen.",
  "Enter PIN": "PIN eingeben",
  "4-digit PIN": "4-stellige PIN",

  // Dashboard Customizer
  "Dashboard Tools": "Dashboard-Werkzeuge",
  "Active": "Aktiv",
  "Choices": "Auswahl",
  "Order": "Reihenfolge",
  "Presets (5)": "Vorlagen (5)",
  "All ON": "Alle AN",
  "All OFF": "Alle AUS",
  "Reset": "Zurücksetzen",
  "All Tools": "Alle Werkzeuge",
  "Core & Schedule": "Basis & Ablauf",
  "Sensory": "Sensorik",
  "Health & Energy": "Gesundheit & Energie",
  "Support": "Unterstützung",
  "Curated Profile Presets": "Empfohlene Profil-Vorlagen",
  "Daily Welcome Greeting is Always Active": "Die tägliche Begrüßung ist immer aktiv",
  "Mascot companion and greeting banner stay at the top of your dashboard.": "Dein Maskottchen und das Begrüßungsbanner bleiben immer ganz oben auf deinem Dashboard.",
  "Design 1-tap widgets for phone or tablet home screen": "Erstelle 1-Tipp-Widgets für den Startbildschirm deines Telefons oder Tablets",
  "Widget Studio": "Widget-Studio",
  "Live Home Dashboard Sequence": "Live-Reihenfolge des Start-Dashboards",
  "This is the exact top-to-bottom layout of your home screen. Use the arrows to reorder items or hide any card.": "Dies ist die genaue Reihenfolge deines Startbildschirms von oben nach unten. Nutze die Pfeile zum Sortieren oder Ausblenden.",
  "Daily Mascot Greeting & Banner": "Tägliche Maskottchen-Begrüßung",
  "Always displays at the very top of the dashboard": "Wird immer ganz oben auf dem Dashboard angezeigt",
  "Fixed Header": "Fester Header",
  "No tools are currently enabled": "Derzeit sind keine Werkzeuge aktiviert",
  "Your home dashboard will start clean and empty. Switch back to Choices to pick tools, or apply a curated preset!": "Dein Start-Dashboard beginnt aufgeräumt und leer. Wechsle zurück zu Auswahl, um Werkzeuge zu wählen, oder wende eine empfohlene Vorlage an!",
  "Apply Sensory Calm": "Sensorische Ruhe anwenden",
  "Apply School & Routine": "Schule & Routine anwenden",
  "Pick Custom Tools": "Eigene Werkzeuge wählen",
  "Dashboard starts clean & empty": "Dashboard beginnt aufgeräumt & leer",
  "tools active on dashboard": "Werkzeuge auf dem Dashboard aktiv",
  "Save Dashboard": "Dashboard speichern",
  "Search tools...": "Werkzeuge suchen...",
  "Search tools (e.g. calm, schedule, sound, aac, timer)...": "Werkzeuge suchen (z. B. Ruhe, Ablauf, Sound, UK, Timer)...",
  "Clear Filter": "Filter löschen",
  "No tools match": "Keine Werkzeuge gefunden für",
  "tools included": "Werkzeuge enthalten",
  "Apply Preset": "Vorlage anwenden",
  "What do you want on your home dashboard?": "Was möchtest du auf deinem Start-Dashboard sehen?",
  "Your home dashboard is currently empty. Choose which tools and widgets you want to see, or turn them on and off anytime.": "Dein Start-Dashboard ist derzeit leer. Wähle, welche Werkzeuge und Widgets du sehen möchtest, oder schalte sie jederzeit ein und aus.",
  "Choose which tools appear on your home screen. Turn them ON or OFF anytime.": "Wähle, welche Werkzeuge auf deinem Startbildschirm erscheinen. Schalte sie jederzeit AN oder AUS.",
  "Choose Tools & Widgets": "Werkzeuge & Widgets wählen",
  "Tap the Customize Button": "Tippe auf Anpassen",
  "Choose Your Favorite Widgets": "Wähle deine Lieblings-Widgets",
  "Reorder & Design Device Widgets": "Geräte-Widgets anordnen & gestalten",
  "How to Add & Organize Home Widgets": "Start-Widgets hinzufügen & organisieren",

  // AAC & Communication
  "AAC": "UK",
  "AAC Communication": "UK-Kommunikation",
  "Communication First": "Kommunikation zuerst",
  "Non-Verbal & AAC": "Nicht-verbal & UK",
  "Instant speech phrases, printable communication passport & mood check-in for fast, clear expression.": "Sofortige Sprachphrasen, druckbarer Kommunikationspass und Gefühls-Check-in für schnelle, klare Verständigung.",
  "Quick Communication Phrases": "Schnelle Kommunikationssätze",
  "Speak": "Sprechen",
  "Clear": "Löschen",
  "Delete": "Löschen",
  "Backspace": "Rücktaste",
  "Hungry": "Ich habe Hunger",
  "Thirsty": "Ich habe Durst",
  "I am hungry": "Ich habe Hunger",
  "I am thirsty": "Ich habe Durst",
  "I need help": "Ich brauche Hilfe",
  "I need the bathroom": "Ich muss auf die Toilette",
  "I want to take a break": "Ich möchte eine Pause machen",
  "I feel overwhelmed": "Ich habe eine Reizüberflutung",
  "I need quiet space": "Ich brauche einen ruhigen Ort",
  "I'm On My Way": "Ich bin unterwegs!",
  "I am ready": "Ich bin bereit",
  "I want": "Ich möchte",
  "I feel": "Ich fühle mich",
  "Yes": "Ja",
  "No": "Nein",
  "Please": "Bitte",
  "Thank you": "Danke",
  "Stop": "Stopp",
  "More": "Mehr",
  "Finished": "Fertig",

  // Sensory & Regulation
  "Box Breathing": "Quadratische Atmung",
  "5-4-3-2-1 Grounding": "5-4-3-2-1 Sinnes-Erdung",
  "Grounding": "Sinnes-Erdung",
  "Sensory Grounding": "Sensorische Erdung",
  "Visual Pie Clock": "Visuelle Zeituhr",
  "Circular Pie Timer": "Kreisförmiger visueller Timer",
  "Visual Countdown Timer": "Visueller Countdown-Timer",
  "Pie timer": "Visueller Timer",
  "Incredible 5-Point Scale": "Unglaubliche 5-Punkte-Skala",
  "5-Point Emotional Scale": "5-Punkte-Gefühlsskala",
  "Spoon Theory Energy Budget": "Löffel-Theorie Energiebudget",
  "Spoon Energy Budget": "Löffel-Theorie Energiebudget",
  "Spoon stamina budget, decision wheel, routine checklist & visual timer to break choice paralysis.": "Löffel-Energiebudget, Entscheidungsrad, Routine-Checkliste und visueller Timer gegen Entscheidungsmüdigkeit.",
  "Decision Wheel Spinner": "Entscheidungsrad",
  "Digital Fidget Corner": "Digitale Fidget-Ecke",
  "Digital Fidget Toys": "Taktile Fidgets",
  "Fidget & Play": "Fidgets & Spielen",
  "Sensory Calm": "Sensorische Ruhe",
  "Sensory & Focus": "Sensorik & Fokus",
  "Quiet background soundscapes, digital fidgets, 5-point scale & mood log for calming & de-escalation.": "Beruhigende Klanglandschaften, digitale Fidgets, 5-Punkte-Skala und Stimmungstagebuch zur Entspannung.",
  "Sensory Soundscape": "Sensorische Klanglandschaft",
  "School & Routine": "Schule & Routine",
  "Daily Structure": "Tagesstruktur",
  "Visual schedule, pie countdown timer, adventure social prep & quick speech tiles for daily routines.": "Visueller Ablaufplan, Zeituhr, soziale Geschichten und schnelle Sprachkarten für tägliche Routinen.",
  "Essential 3": "3 Wesentliche",
  "Low Stimulation": "Reizarm",
  "Ultra-clean baseline: Visual schedule, calming sensory soundscape, and daily mood journal.": "Ultra-aufgeräumte Basis: Visueller Ablaufplan, beruhigende Klanglandschaft und tägliches Gefühlstagebuch.",
  "Focus & Energy": "Fokus & Energie",
  "Executive Function": "Exekutive Funktionen",

  // Routine Sequences
  "First": "Zuerst",
  "Then": "Dann",
  "First / Then": "Zuerst / Dann",
  "First Then": "Zuerst / Dann",
  "First/Then Schedules": "Zuerst/Dann-Ablaufpläne",
  "Completed": "Abgeschlossen",
  "Pending": "Ausstehend",
  "Next step": "Nächster Schritt",

  // Communication Passport
  "Communication Support Passport": "Unterstützender Kommunikationspass",
  "Support Passport": "Kommunikationspass",
  "1-page printable summary for teachers, doctors & dentists": "Druckbare 1-seitige Übersicht für Lehrkräfte, Ärzte und Therapeuten",
  "Emergency Information": "Notfallinformationen",
  "Sensory Sensitivities": "Sensorische Besonderheiten",
  "Communication Tips": "Kommunikationstipps",
  "Medical & Allergen Notes": "Medizinische Hinweise & Allergien",

  // Health & Reminders
  "Medication Reminders": "Medikamentenerinnerungen",
  "Mood Reflection Journal": "Gefühls- & Reflexionstagebuch",
  "Mood Journal": "Gefühlstagebuch",
  "Save Check-In": "Eintrag speichern",
  "Today's Adventure Spotlight": "Heutiges Abenteuer im Fokus",

  // Technology & Actions
  "Email": "E-Mail",
  "Send Email": "E-Mail senden",
  "Smartwatch": "Smartwatch",
  "Upload": "Hochladen",
  "Download": "Herunterladen",
  "Log in": "Anmelden",
  "Log out": "Abmelden"
};

// 2. Pattern replacements for clinical German accuracy
function applyLinguisticRules(text, original = '') {
  if (!text) return text;
  let out = text;

  // Rule 1: User mandate - use "Profil" instead of "Lernender" / "Schüler"
  out = out.replace(/\bder Lernende\b/gi, 'das Profil');
  out = out.replace(/\bdes Lernenden\b/gi, 'des Profils');
  out = out.replace(/\bden Lernenden\b/gi, 'das Profil');
  out = out.replace(/\bdem Lernenden\b/gi, 'dem Profil');
  out = out.replace(/\bLernende(r)?\b/gi, 'Profil');
  out = out.replace(/\bSchüler(in)?(nen)?\b/gi, 'Profil');

  // Rule 2: Grounding (sensory grounding, NOT electrical grounding wire)
  out = out.replace(/5-4-3-2-1 Erdung/gi, '5-4-3-2-1 Sinnes-Erdung');
  out = out.replace(/sensorische Erdung/gi, 'Sinnes-Erdung');
  out = out.replace(/Schutzerdung/gi, 'Sinnes-Erdung');

  // Rule 3: Visual pie clock / timer (NOT pastry pies or cakes)
  if (original.toLowerCase().includes('timer') || original.toLowerCase().includes('clock') || original.toLowerCase().includes('pie')) {
    out = out.replace(/Tortenuhr/gi, 'visuelle Zeituhr');
    out = out.replace(/Kuchenuhr/gi, 'visuelle Zeituhr');
    out = out.replace(/Kuchen-Timer/gi, 'visueller Timer');
    out = out.replace(/Torten-Timer/gi, 'visueller Timer');
  }

  // Rule 4: Box breathing (quadratische Atmung, NOT canned air or cardboard box)
  out = out.replace(/Box-Atmung/gi, 'Quadratische Atmung');
  out = out.replace(/Schachtelatmung/gi, 'Quadratische Atmung');
  out = out.replace(/Kasten-Atmung/gi, 'Quadratische Atmung');

  // Rule 5: Fine motor / motor planning (NOT car engines)
  out = out.replace(/Motorplanung/gi, 'motorische Planung');
  out = out.replace(/Motor-freundlich/gi, 'motorikfreundlich');
  out = out.replace(/Motorzittern/gi, 'motorisches Zittern');

  // Rule 6: Needs (1st person natural German)
  if (original.trim().toLowerCase() === 'hungry') out = 'Ich habe Hunger';
  if (original.trim().toLowerCase() === 'thirsty') out = 'Ich habe Durst';

  // Rule 7: Home navigation (Start / Startseite, NOT Zuhause or Heim)
  if (original.trim().toLowerCase() === 'home') out = 'Start';

  // Rule 8: Order (sequence, NOT commercial purchase order)
  if (original.trim().toLowerCase() === 'order') out = 'Reihenfolge';

  // Rule 9: Fidgets (tactile sensory tools, NOT restlessness)
  out = out.replace(/\bZappelspielzeug\b/gi, 'taktile Fidgets');
  out = out.replace(/\bUnruhe und Spiel\b/gi, 'Fidgets & Spielen');

  // Rule 10: Strip any emojis
  out = stripEmojis(out);

  return out;
}

// 3. Batch translation via Google Translate API
async function translateBatch(items) {
  const query = encodeURIComponent(items.join('\n'));
  const url = `https://translate.googleapis.com/translate_a/single?client=dict-chrome-ex&sl=en&tl=de&dt=t&q=${query}`;

  const res = await fetch(url, {
    headers: {
      'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36'
    }
  });

  if (!res.ok) {
    throw new Error(`HTTP ${res.status}`);
  }

  const data = await res.json();
  const rawText = data[0].map(c => c[0]).join('');
  const lines = rawText.split('\n');

  if (lines.length === items.length) {
    return lines.map((line, idx) => applyLinguisticRules(line, items[idx]));
  }

  // Fallback to individual translation if lines mismatch
  const individualResults = [];
  for (const item of items) {
    try {
      const q = encodeURIComponent(item);
      const r = await fetch(`https://translate.googleapis.com/translate_a/single?client=dict-chrome-ex&sl=en&tl=de&dt=t&q=${q}`);
      if (r.ok) {
        const d = await r.json();
        const single = d[0].map(c => c[0]).join('');
        individualResults.push(applyLinguisticRules(single, item));
      } else {
        individualResults.push(applyLinguisticRules(item, item));
      }
    } catch {
      individualResults.push(applyLinguisticRules(item, item));
    }
  }
  return individualResults;
}

async function main() {
  // First, apply all exact clinical replacements to existing keys in de
  for (const [k, v] of Object.entries(EXACT_REPLACEMENTS)) {
    de[k] = v;
  }

  // Also sanitize existing keys in de with linguistic rules and emoji removal
  for (const [k, v] of Object.entries(de)) {
    if (typeof v === 'string') {
      de[k] = applyLinguisticRules(v, k);
    }
  }

  // Translate missing keys in batches of 25
  const BATCH_SIZE = 25;
  const batches = [];
  for (let i = 0; i < missingKeys.length; i += BATCH_SIZE) {
    batches.push(missingKeys.slice(i, i + BATCH_SIZE));
  }

  console.log(`Translating ${missingKeys.length} missing keys into German in ${batches.length} batches...`);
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
        de[item] = translatedMap[item] || item;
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
          de[item] = EXACT_REPLACEMENTS[item];
        } else {
          try {
            const q = encodeURIComponent(item);
            const r = await fetch(`https://translate.googleapis.com/translate_a/single?client=dict-chrome-ex&sl=en&tl=de&dt=t&q=${q}`);
            if (r.ok) {
              const d = await r.json();
              de[item] = applyLinguisticRules(d[0].map(c => c[0]).join(''), item);
            } else {
              de[item] = item;
            }
          } catch {
            de[item] = item;
          }
        }
      }
    }
  }

  // Final pass: ensure exact replacements are strictly applied
  for (const [k, v] of Object.entries(EXACT_REPLACEMENTS)) {
    de[k] = v;
  }

  // Save updated de.json
  fs.writeFileSync(dePath, JSON.stringify(de, null, 2), 'utf8');
  console.log(`\nSUCCESS! Updated public/locales/de.json with ${Object.keys(de).length} total keys.`);
}

main().catch(console.error);
