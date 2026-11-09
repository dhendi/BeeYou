const fs = require('fs');
const path = require('path');

const frCaPath = path.join(__dirname, '../public/locales/fr_ca.json');
const frPath = path.join(__dirname, '../public/locales/fr.json');

const frCa = JSON.parse(fs.readFileSync(frCaPath, 'utf8'));
const fr = JSON.parse(fs.readFileSync(frPath, 'utf8'));

console.log('Starting comprehensive French Canadian (fr_ca) linguistic & clinical overhaul...');

let replacedCount = 0;

// Helper to clean emojis
function stripEmojis(str) {
  if (typeof str !== 'string') return str;
  return str.replace(/[\u{1F300}-\u{1FAFF}\u{2600}-\u{26FF}\u{2700}-\u{27BF}]/gu, '').replace(/\s{2,}/g, ' ').trim();
}

// 1. Explicit Clinical, AAC & Canadian Neurodivergent Terminology Map
const EXACT_REPLACEMENTS = {
  // Navigation & Core UI
  "Home": "Accueil",
  "Schedule": "Horaire",
  "Visual Schedule": "Horaire visuel",
  "Today's Schedule": "Horaire d'aujourd'hui",
  "My Day": "Ma journée",
  "Toolkit": "Boîte à outils",
  "Tools": "Outils",
  "Sensory Toolkit": "Boîte à outils sensoriels",
  "Me": "Moi",
  "About Me": "À propos de moi",
  "Caregiver Hub": "Espace proches aidants",
  "Caregiver Shield": "Verrou du proche aidant",
  "Protected Setting": "Paramètre protégé",
  "Hold button for 3 seconds or enter your 4-digit PIN to access caregiver settings": "Maintenez le bouton enfoncé pendant 3 secondes ou entrez votre NIP à 4 chiffres pour accéder aux paramètres proches aidants",
  "Tip: 3s hold bypasses": "Astuce : maintenir 3s déverrouille sans NIP",
  "Create / Change PIN": "Créer / Modifier le NIP",
  "Enter 4-digit PIN": "Entrer le NIP à 4 chiffres",
  "Set Caregiver PIN": "Définir le NIP du proche aidant",
  "Wrong PIN. Try again.": "NIP erroné. Veuillez réessayer.",
  "Enter PIN": "Entrer le NIP",
  "4-digit PIN": "NIP à 4 chiffres",

  // Dashboard Customizer
  "Dashboard Tools": "Outils du tableau de bord",
  "Active": "Actif",
  "Choices": "Choix",
  "Order": "Ordre",
  "Presets (5)": "Préréglages (5)",
  "All ON": "Tous activés",
  "All OFF": "Tous désactivés",
  "Reset": "Réinitialiser",
  "All Tools": "Tous les outils",
  "Core & Schedule": "Base & Horaire",
  "Sensory": "Sensoriel",
  "Health & Energy": "Santé & Énergie",
  "Support": "Soutien",
  "Curated Profile Presets": "Préréglages de profil recommandés",
  "Daily Welcome Greeting is Always Active": "Le message d'accueil quotidien est toujours actif",
  "Mascot companion and greeting banner stay at the top of your dashboard.": "La mascotte et la bannière d'accueil restent toujours en haut de votre tableau de bord.",
  "Design 1-tap widgets for phone or tablet home screen": "Créez des widgets en 1 touche pour l'écran d'accueil de votre téléphone ou tablette",
  "Widget Studio": "Studio de widgets",
  "Live Home Dashboard Sequence": "Ordre d'affichage du tableau de bord",
  "This is the exact top-to-bottom layout of your home screen. Use the arrows to reorder items or hide any card.": "Voici l'ordre exact de haut en bas de votre écran d'accueil. Utilisez les flèches pour réorganiser ou masquer un outil.",
  "Daily Mascot Greeting & Banner": "Mascotte et message d'accueil quotidien",
  "Always displays at the very top of the dashboard": "S'affiche toujours tout en haut du tableau de bord",
  "Fixed Header": "En-tête fixe",
  "No tools are currently enabled": "Aucun outil n'est actuellement activé",
  "Your home dashboard will start clean and empty. Switch back to Choices to pick tools, or apply a curated preset!": "Votre tableau de bord sera épuré et vide au départ. Revenez à l'onglet Choix pour sélectionner des outils ou appliquez un préréglage recommandé !",
  "Apply Sensory Calm": "Appliquer Calme sensoriel",
  "Apply School & Routine": "Appliquer École & Routines",
  "Pick Custom Tools": "Choisir des outils sur mesure",
  "Dashboard starts clean & empty": "Le tableau de bord commence vide et épuré",
  "tools active on dashboard": "outils actifs sur le tableau de bord",
  "Save Dashboard": "Enregistrer le tableau de bord",
  "Search tools...": "Rechercher des outils...",
  "Search tools (e.g. calm, schedule, sound, aac, timer)...": "Rechercher des outils (ex. calme, horaire, son, caa, minuteur)...",
  "Clear Filter": "Effacer le filtre",
  "No tools match": "Aucun outil ne correspond à",
  "tools included": "outils inclus",
  "Apply Preset": "Appliquer le préréglage",

  // AAC & Expression
  "AAC": "CAA",
  "AAC Communication": "Communication CAA",
  "Communication First": "Communication d'abord",
  "Non-Verbal & AAC": "Non-verbal & CAA",
  "Instant speech phrases, printable communication passport & mood check-in for fast, clear expression.": "Phrases vocales instantanées, passeport de communication imprimable et bilan d'humeur pour s'exprimer vite et clairement.",
  "Quick Communication Phrases": "Phrases de communication rapide",
  "Speak": "Parler",
  "Clear": "Effacer",
  "Delete": "Supprimer",
  "Backspace": "Retour",
  "Hungry": "J'ai faim",
  "Thirsty": "J'ai soif",
  "I am hungry": "J'ai faim",
  "I am thirsty": "J'ai soif",
  "I need help": "J'ai besoin d'aide",
  "I need the bathroom": "Je dois aller aux toilettes",
  "I want to take a break": "Je veux faire une pause",
  "I feel overwhelmed": "Je vis une surcharge sensorielle",
  "I need quiet space": "J'ai besoin de calme",
  "I'm On My Way": "Je m'en viens !",
  "I am ready": "Je suis prêt(e)",
  "I want": "Je veux",
  "I feel": "Je me sens",
  "Yes": "Oui",
  "No": "Non",
  "Please": "S'il vous plaît",
  "Thank you": "Merci",
  "Stop": "Arrêter",
  "More": "Encore",
  "Finished": "Terminé",

  // Canadian French Meals
  "Breakfast": "Déjeuner",
  "Eat breakfast": "Déjeuner",
  "Lunch": "Dîner",
  "Lunch time": "L'heure du dîner",
  "Dinner": "Souper",
  "Dinner time": "L'heure du souper",
  "Snack": "Collation",
  "Snack time": "L'heure de la collation",

  // Sensory & Regulation
  "Box Breathing": "Respiration carrée",
  "5-4-3-2-1 Grounding": "Ancrage sensoriel 5-4-3-2-1",
  "Grounding": "Ancrage sensoriel",
  "Sensory Grounding": "Ancrage sensoriel",
  "Visual Pie Clock": "Disque visuel du temps",
  "Circular Pie Timer": "Minuteur visuel circulaire",
  "Visual Countdown Timer": "Minuteur visuel",
  "Pie timer": "Minuteur visuel",
  "Incredible 5-Point Scale": "Échelle de régulation en 5 points",
  "5-Point Emotional Scale": "Échelle émotionnelle en 5 points",
  "Spoon Theory Energy Budget": "Budget d'énergie (Théorie des cuillères)",
  "Spoon Energy Budget": "Budget d'énergie (Théorie des cuillères)",
  "Spoon stamina budget, decision wheel, routine checklist & visual timer to break choice paralysis.": "Budget d'énergie, roue de décision, liste de routines et minuteur visuel pour surmonter l'hésitation.",
  "Decision Wheel Spinner": "Roue de décision",
  "Digital Fidget Corner": "Coin Fidgets numériques",
  "Digital Fidget Toys": "Fidgets numériques",
  "Fidget & Play": "Fidgets & Jeux",
  "Sensory Calm": "Calme sensoriel",
  "Sensory & Focus": "Sensoriel & Concentration",
  "Quiet background soundscapes, digital fidgets, 5-point scale & mood log for calming & de-escalation.": "Ambiances sonores apaisantes, fidgets numériques, échelle en 5 points et journal d'humeur pour s'apaiser et décompresser.",
  "Sensory Soundscape": "Ambiance sonore sensorielle",
  "School & Routine": "École & Routines",
  "Daily Structure": "Structure quotidienne",
  "Visual schedule, pie countdown timer, adventure social prep & quick speech tiles for daily routines.": "Horaire visuel, minuteur circulaire, préparation sociale par aventures et tuiles vocales rapides pour les routines quotidiennes.",
  "Essential 3": "3 Essentiels",
  "Low Stimulation": "Faible stimulation",
  "Ultra-clean baseline: Visual schedule, calming sensory soundscape, and daily mood journal.": "Base ultra-épurée : horaire visuel, ambiance sonore apaisante et journal d'humeur quotidien.",
  "Focus & Energy": "Concentration & Énergie",
  "Executive Function": "Fonctions exécutives",

  // Routine Sequences
  "First": "D'abord",
  "Then": "Ensuite",
  "First / Then": "D'abord / Ensuite",
  "First Then": "D'abord / Ensuite",
  "First/Then Schedules": "Horaires D'abord / Ensuite",
  "Completed": "Terminé",
  "Pending": "En attente",
  "Next step": "Étape suivante",

  // Communication Passport
  "Communication Support Passport": "Passeport de communication",
  "Support Passport": "Passeport de soutien",
  "1-page printable summary for teachers, doctors & dentists": "Fiche de synthèse imprimable d'une page pour enseignants, médecins et dentistes",
  "Emergency Information": "Renseignements d'urgence",
  "Sensory Sensitivities": "Sensibilités sensorielles",
  "Communication Tips": "Conseils de communication",
  "Medical & Allergen Notes": "Notes médicales & allergies",

  // Health & Reminders
  "Medication Reminders": "Rappels de médicaments",
  "Mood Reflection Journal": "Journal d'humeur & de réflexion",
  "Mood Journal": "Journal d'humeur",
  "Save Check-In": "Enregistrer le bilan",
  "Today's Adventure Spotlight": "Aventure du jour à l'honneur",

  // Technology & Canadian Terms
  "Email": "Courriel",
  "Send Email": "Envoyer un courriel",
  "Smartwatch": "Montre intelligente",
  "Upload": "Téléverser",
  "Download": "Télécharger",
  "Log in": "Connexion",
  "Log out": "Déconnexion"
};

// 2. Pattern & Regex Replacements for Canadian French
const PATTERN_REPLACEMENTS = [
  // Pastry pie timer mistranslations
  { pattern: /horloge visuelle à tarte/gi, replacement: "disque visuel du temps" },
  { pattern: /minuteur à tarte/gi, replacement: "minuteur visuel circulaire" },
  { pattern: /compte à rebours à tarte/gi, replacement: "minuteur visuel" },
  { pattern: /à tarte/gi, replacement: "circulaire visuel" },

  // Electrical grounding mistranslations
  { pattern: /mise à la terre 5-4-3-2-1/gi, replacement: "ancrage sensoriel 5-4-3-2-1" },
  { pattern: /mise à la terre sensorielle/gi, replacement: "ancrage sensoriel" },
  { pattern: /mise à la terre/gi, replacement: "ancrage sensoriel" },

  // Canned air breathing
  { pattern: /respiration en bo[iî]te/gi, replacement: "respiration carrée" },

  // Car engine mistranslations
  { pattern: /planification du moteur/gi, replacement: "planification motrice" },
  { pattern: /respectueux du moteur/gi, replacement: "adapté à la motricité" },
  { pattern: /options tactiles à moteur fin/gi, replacement: "options tactiles de motricité fine" },
  { pattern: /moteur fin/gi, replacement: "motricité fine" },

  // Profile vs Learner (Forbidden term)
  { pattern: /\bapprenant(e)?s?\b/gi, replacement: "profil" },
  { pattern: /profil de l'apprenant/gi, replacement: "profil" },

  // Planning -> Horaire (Canadian French)
  { pattern: /planning visuel/gi, replacement: "horaire visuel" },
  { pattern: /planning/gi, replacement: "horaire" },

  // Soignant -> Proche aidant (Québec standard for family/caregiver)
  { pattern: /espace soignant/gi, replacement: "espace proches aidants" },
  { pattern: /bouclier du soignant/gi, replacement: "verrou du proche aidant" },
  { pattern: /paramètres du soignant/gi, replacement: "paramètres du proche aidant" },
  { pattern: /portail du soignant/gi, replacement: "portail des proches aidants" },
  { pattern: /soignant/gi, replacement: "proche aidant" },

  // France e-mail -> Courriel
  { pattern: /\be-?mail(s)?\b/gi, replacement: "courriel" },

  // Affamé -> J'ai faim
  { pattern: /^Affamé$/gi, replacement: "J'ai faim" },

  // Order as sequence vs restaurant order
  { pattern: /^Commande$/gi, replacement: "Ordre" },

  // Save check-in
  { pattern: /enregistrer l'enregistrement/gi, replacement: "enregistrer le bilan" },

  // PIN -> NIP (Canada)
  { pattern: /\bcode PIN\b/gi, replacement: "NIP" },
  { pattern: /\bPIN à 4 chiffres\b/gi, replacement: "NIP à 4 chiffres" }
];

// Apply exact replacements
for (const [k, v] of Object.entries(EXACT_REPLACEMENTS)) {
  frCa[k] = v;
  replacedCount++;
}

// Process every key in frCa
for (const [key, val] of Object.entries(frCa)) {
  if (typeof val !== 'string') continue;

  let current = val;

  // Clean emojis
  const stripped = stripEmojis(current);
  if (stripped !== current) {
    current = stripped;
    replacedCount++;
  }

  // Apply pattern replacements
  for (const { pattern, replacement } of PATTERN_REPLACEMENTS) {
    if (pattern.test(current)) {
      current = current.replace(pattern, replacement);
      replacedCount++;
    }
  }

  frCa[key] = current;
}

// Ensure all keys in fr exist in fr_ca
for (const [k, v] of Object.entries(fr)) {
  if (frCa[k] === undefined) {
    frCa[k] = v;
    replacedCount++;
  }
}

// Save upgraded fr_ca.json
fs.writeFileSync(frCaPath, JSON.stringify(frCa, null, 2), 'utf8');
console.log(`Successfully upgraded fr_ca.json! (Keys: ${Object.keys(frCa).length}, Total adjustments: ${replacedCount})`);
