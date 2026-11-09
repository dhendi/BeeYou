const fs = require('fs');

// 1. Refine German de.json
const dePath = 'public/locales/de.json';
const de = JSON.parse(fs.readFileSync(dePath, 'utf8'));

const germanRefinements = {
  // Category Badges
  "Health": "Gesundheit",
  "Core": "Kern",
  "Sensory": "Sensorik",
  "Support": "Unterstützung",

  // AAC Next Pill
  "NEXT": "WEITER",
  "Next": "Weiter",

  // Tab Guide - Home
  "Home Dashboard Guide": "Leitfaden für das Start-Dashboard",
  "How to Add & Organize Home Widgets": "Start-Widgets hinzufügen und anordnen",
  "Personalize your home screen with the exact tools and companions you need each day.": "Personalisieren Sie Ihren Startbildschirm mit genau den Werkzeugen und Begleitern, die Sie jeden Tag benötigen.",
  "Customize Dashboard Now": "Dashboard jetzt anpassen",
  "Tap the Customize Button": "Auf Anpassen tippen",
  "Tap \"Customize\" or \"Widgets\" at the top of your screen, or scroll to the bottom and tap \"+ Customize Dashboard Widgets\".": "Tippen Sie oben auf dem Bildschirm auf „Anpassen“ oder „Widgets“ oder scrollen Sie nach unten und tippen Sie auf „+ Dashboard-Widgets anpassen“.",
  "Step 1 • Location": "Schritt 1 • Position",
  "Choose Your Favorite Widgets": "Lieblings-Widgets auswählen",
  "Toggle tools on or off with a single tap: Mascot Companion, Today's Routine Schedule, Quick AAC Talker, Feelings Check-In, Soundscapes, and Visual Pie Timer.": "Werkzeuge mit einem Antippen aktivieren oder deaktivieren: Maskottchen-Begleiter, Heutiger Tagesplan, Schnelle UK-Sprachausgabe, Gefühls-Check, Klangwelten und Visuelle Zeituhr.",
  "Step 2 • Selection": "Schritt 2 • Auswahl",
  "Reorder & Design Device Widgets": "Geräte-Widgets anordnen & gestalten",
  "Drag your favorite dashboard tools to the top, or tap \"Widgets\" to design 1-tap sensory and schedule widgets for your phone home screen.": "Ziehen Sie Ihre bevorzugten Dashboard-Werkzeuge nach oben oder tippen Sie auf „Widgets“, um sensorische und zeitgesteuerte Widgets für Ihren Telefon-Startbildschirm zu gestalten.",
  "Step 3 • Widgets & Layout": "Schritt 3 • Widgets & Layout",

  // Tab Guide - Schedule
  "Visual Schedule Guide": "Leitfaden für den visuellen Ablaufplan",
  "How to Add & Customize Your Schedule": "So fügen Sie Ihren Tagesplan hinzu und passen ihn an",
  "Create predictable, supportive visual schedules with timers, sticker icons, and chimes.": "Erstellen Sie vorhersehbare, unterstützende visuelle Ablaufpläne mit Timern, Aufklebersymbolen und Glockenspielen.",
  "Customize Schedule Now": "Tagesplan jetzt anpassen",
  "Tap Customize Schedule or + Add": "Auf Tagesplan anpassen oder + Hinzufügen tippen",
  "Tap the amber \"Customize Schedule\" button in the top header or tap \"+ New Routine\" to start building.": "Tippen Sie auf die bernsteinfarbene Schaltfläche „Tagesplan anpassen“ in der oberen Kopfzeile oder auf „+ Neue Routine“, um mit der Erstellung zu beginnen.",
  "Step 1 • Action": "Schritt 1 • Aktion",
  "1-Tap Ready Templates": "Fertige Vorlagen mit 1 Tipp",
  "Switch to the \"Templates\" tab to instantly import morning, evening, school, hygiene, and calm sanctuary flows with one click.": "Wechseln Sie zur Registerkarte „Vorlagen“, um mit einem Klick sofort Morgen-, Abend-, Schul-, Hygiene- und Ruhezohnen-Abläufe zu importieren.",
  "Step 2 • Templates": "Schritt 2 • Vorlagen",
  "Add Custom Steps & Timers": "Benutzerdefinierte Schritte & Timer hinzufügen",
  "Customize step names, choose recognizable stickers, set optional step countdown timers, and choose calming completion chimes.": "Passen Sie Schrittnamen an, wählen Sie vertraute Aufkleber, stellen Sie optionale Schritt-Countdown-Timer ein und wählen Sie beruhigende Abschlussglocken.",
  "Step 3 • Personalize": "Schritt 3 • Personalisieren",

  // Tab Guide - Tools
  "Sensory Toolkit Guide": "Leitfaden für das sensorische Toolkit",
  "How to Add & Customize Sensory Tools": "Sensorische Werkzeuge hinzufügen & anpassen",
  "Keep the exact regulation, breathing, and focus tools you need organized and clutter-free.": "Bewahren Sie die genauen Regulierungs-, Atmungs- und Fokuswerkzeuge, die Sie benötigen, organisiert und übersichtlich auf.",
  "Customize Tools Now": "Werkzeuge jetzt anpassen",
  "Tap \"Customize\" in the top right corner of the Tools screen to open your sensory cards tray.": "Tippen Sie in der oberen rechten Ecke des Werkzeug-Bildschirms auf „Anpassen“, um Ihre Sinneskarten-Schublade zu öffnen.",
  "Step 1 • Open Tray": "Schritt 1 • Schublade öffnen",
  "Toggle Your Regulation Favorites": "Regulierungs-Favoriten aktivieren",
  "Turn on only the tools that help you feel grounded: Sensory Soundscapes, Visual Breathing Pacer, Fluid Sandbox, Noise Meter, Digital Fidgets, Calm Paint, and Decision Wheel.": "Aktivieren Sie nur die Werkzeuge, die Ihnen bei der Sinnes-Erdung helfen: Sensorische Klangwelten, Visueller Atem-Pacer, Flüssigkeits-Sandkasten, Lärmmesser, Digitale Fidgets, Beruhigendes Malen und Entscheidungsrad.",
  "Step 2 • Select Tools": "Schritt 2 • Werkzeuge auswählen",
  "Reorder Your Regulation Cards": "Regulierungskarten neu anordnen",
  "Position your most important calming and focus tools at the top so they are always instantly reachable when you need comfort.": "Positionieren Sie Ihre wichtigsten Beruhigungs- und Konzentrationswerkzeuge oben, damit Sie sie bei Bedarf immer sofort griffbereit haben.",
  "Step 3 • Layout": "Schritt 3 • Anordnung",

  // Tab Guide - Me
  "Me & Wellbeing Guide": "Leitfaden für Mich & Wohlbefinden",
  "How to Add & Organize Wellbeing Cards": "Wohlfühlkarten hinzufügen & organisieren",
  "Personalize self-advocacy cards, emergency profiles, health tracking, and daily check-ins.": "Personalisieren Sie Selbstvertretungskarten, Notfallprofile, Gesundheitsverfolgung und tägliche Check-ins.",
  "Customize Me Space Now": "Meinen Bereich jetzt anpassen",
  "Tap \"Customize\" in the top header to manage which personal wellness cards appear in your space.": "Tippen Sie oben in der Kopfzeile auf „Anpassen“, um festzulegen, welche persönlichen Wellnesskarten in Ihrem Bereich angezeigt werden.",
  "Step 1 • Header Button": "Schritt 1 • Kopfzeilen-Schaltfläche",
  "Select Your Wellbeing Tools": "Wählen Sie Ihre Wohlfühl-Tools aus",
  "Choose which cards to display: Feelings & Thermometer, About Me & Emergency ID, Mood & Sensory Journal, Medication Reminders, Daily Recollection, Communication Passport, and Spoon Budget.": "Wählen Sie aus, welche Karten angezeigt werden sollen: Gefühls-Thermometer, Über mich & Notfallausweis, Stimmungs- und Sinnes-Tagebuch, Medikamentenerinnerungen, Tagesrückblick, Kommunikationspass und Löffel-Energiebudget.",
  "Step 2 • Your Needs": "Schritt 2 • Ihre Bedürfnisse",
  "Self-Advocacy & Health Safety": "Selbstvertretung & Gesundheitssicherheit",
  "Keep your emergency ID, medical notes, and communication preferences ready to show helpers, teachers, or medical providers whenever needed.": "Halten Sie Ihren Notfallausweis, medizinische Notizen und Kommunikationspräferenzen bereit, um sie Helfern, Lehrern oder medizinischem Fachpersonal bei Bedarf zu zeigen.",
  "Step 3 • Peace of Mind": "Schritt 3 • Sicherheit & Schutz",

  // General Guide Buttons
  "Got it, let me explore first": "Verstanden, zuerst erkunden",
  "Step": "Schritt",

  // Customizer Header & Controls
  "Dashboard Tools": "Dashboard-Werkzeuge",
  "Choices": "Auswahl",
  "Order": "Reihenfolge",
  "Active": "Aktiv",
  "Presets (5)": "Vorlagen (5)",
  "All ON": "Alle AN",
  "All OFF": "Alle AUS",
  "Reset": "Zurücksetzen",
  "Search tools...": "Werkzeuge suchen...",
  "All Tools": "Alle Werkzeuge",
  "Core & Schedule": "Basis & Ablauf",
  "Health & Energy": "Gesundheit & Energie",
  "Curated Profile Presets": "Kuratierte Profil-Vorlagen",
  "Apply Preset": "Vorlage anwenden",
  "tools included": "Werkzeuge enthalten",
  "Save My Dashboard": "Dashboard speichern",
  "Close": "Schließen"
};

for (const [k, v] of Object.entries(germanRefinements)) {
  de[k] = v;
}

fs.writeFileSync(dePath, JSON.stringify(de, null, 2), 'utf8');
console.log('Successfully updated de.json with refined guide and customizer translations.');

// Also add Health and NEXT to es, fr, fr_ca
const otherLocales = [
  { file: 'public/locales/es.json', health: 'Salud', next: 'SIGUIENTE' },
  { file: 'public/locales/fr.json', health: 'Santé', next: 'SUIVANT' },
  { file: 'public/locales/fr_ca.json', health: 'Santé', next: 'SUIVANT' }
];

for (const item of otherLocales) {
  if (fs.existsSync(item.file)) {
    const data = JSON.parse(fs.readFileSync(item.file, 'utf8'));
    data['Health'] = item.health;
    data['NEXT'] = item.next;
    data['Next'] = item.next;
    fs.writeFileSync(item.file, JSON.stringify(data, null, 2), 'utf8');
    console.log(`Updated ${item.file} with Health and NEXT`);
  }
}
