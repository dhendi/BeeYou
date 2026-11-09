const fs = require('fs');
const path = require('path');

const frPath = path.join(__dirname, '../public/locales/fr.json');
const fr = JSON.parse(fs.readFileSync(frPath, 'utf8'));

// Exact replacements and enhancements
const updates = {
  // Navigation & Core App
  "Home": "Accueil",
  "Then": "Ensuite",
  "Order": "Ordre",
  "Choices": "Choix",
  "Active": "actifs",
  "Save Dashboard": "Enregistrer le tableau de bord",
  "Dashboard Tools": "Outils du tableau de bord",
  "Curated Profile Presets": "Préréglages de profil personnalisés",
  "Presets (5)": "Préréglages (5)",
  "All ON": "Tout activer",
  "All OFF": "Tout désactiver",
  "Reset": "Réinitialiser",
  "All Tools": "Tous les outils",
  "Core & Schedule": "Base & Emploi du temps",
  "Sensory": "Sensoriel",
  "Health & Energy": "Santé & Énergie",
  "Support": "Soutien & Sécurité",
  "Daily Welcome Greeting is Always Active": "Le message d'accueil quotidien reste toujours actif",
  "Mascot companion and greeting banner stay at the top of your dashboard.": "La mascotte et le message d'accueil restent toujours en haut de votre tableau de bord.",
  "Search tools (e.g. calm, schedule, sound, aac, timer)...": "Rechercher des outils (ex. calme, routine, son, caa, minuteur)...",
  "Live Home Dashboard Sequence": "Ordre en direct du tableau de bord",
  "This is the exact top-to-bottom layout of your home screen. Use the arrows to reorder items or hide any card.": "Voici l'ordre exact de haut en bas sur votre écran d'accueil. Utilisez les flèches pour réordonner ou masquer un outil.",
  "Design 1-tap widgets for phone or tablet home screen": "Créer des widgets 1-tap pour l'écran d'accueil du téléphone ou de la tablette",
  "Widget Studio": "Studio de widgets",
  "Dashboard starts clean & empty": "Le tableau de bord démarre vierge et épuré",
  "tools active on dashboard": "outils actifs sur le tableau de bord",
  "Apply Preset": "Appliquer le préréglage",
  "tools included": "outils inclus",
  "Daily Mascot Greeting & Banner": "Message d'accueil et mascotte quotidienne",
  "Always displays at the very top of the dashboard": "S'affiche toujours tout en haut du tableau de bord",
  "Fixed Header": "En-tête fixe",
  "No tools are currently enabled": "Aucun outil n'est actuellement activé",
  "Your home dashboard will start clean and empty. Switch back to Choices to pick tools, or apply a curated preset!": "Votre écran d'accueil sera épuré. Revenez aux Choix pour sélectionner des outils ou appliquez un préréglage !",
  "Apply Sensory Calm": "Appliquer Calme sensoriel",
  "Apply School & Routine": "Appliquer École & Routines",
  "Pick Custom Tools": "Choisir des outils",

  // Curated Presets
  "Sensory Calm": "Calme sensoriel",
  "Quiet background soundscapes, digital fidgets, 5-point scale & mood log for calming & de-escalation.": "Ambiances sonores apaisantes, fidgets numériques, échelle en 5 points et journal d'humeur.",
  "School & Routine": "École & Routines",
  "Visual schedule, pie countdown timer, adventure social prep & quick speech tiles for daily routines.": "Emploi du temps visuel, minuteur circulaire, préparation sociale et tuiles vocales rapides.",
  "Communication First": "Priorité communication",
  "Instant speech phrases, printable communication passport & mood check-in for fast, clear expression.": "Phrases vocales instantanées, passeport de communication imprimable et bilan d'humeur.",
  "Focus & Energy": "Concentration & Énergie",
  "Spoon stamina budget, decision wheel, routine checklist & visual timer to break choice paralysis.": "Budget d'énergie en cuillères, roue de décision, liste de routines et minuteur visuel.",
  "Essential 3": "Les 3 essentiels",
  "Ultra-clean baseline: Visual schedule, calming sensory soundscape, and daily mood journal.": "Base épurée : emploi du temps visuel, ambiance sonore apaisante et journal d'humeur.",

  // Dashboard Widget Titles & Descriptions
  "Visual Schedule & Routine": "Emploi du temps visuel & Routines",
  "Step-by-step routine progress, timers, and sticker unlocks": "Progression pas à pas dans les routines, minuteurs et autocollants",
  "Quick Communication Phrases": "Phrases de communication rapide",
  "Instant speech tiles for fast, motor-friendly expression": "Tuiles vocales instantanées pour une expression rapide et fluide",
  "Incredible 5-Point Scale": "Échelle de régulation en 5 points",
  "Visual regulation thermometer with coping actions": "Thermomètre visuel de régulation émotionnelle avec stratégies de retour au calme",
  "Spoon Theory Energy Budget": "Budget d'énergie (Théorie des cuillères)",
  "Morning energy check-in and stamina cost tracker": "Bilan d'énergie matinal et suivi de la fatigue cognitive",
  "Visual Pie Clock": "Horloge visuelle circulaire",
  "Time Timer visual countdown disk with color warnings": "Disque visuel dégressif Time Timer avec repères de couleur",
  "Circular pie timer to clearly visualize time remaining for activities and transitions.": "Minuteur visuel circulaire pour visualiser clairement le temps restant pour les activités et transitions.",
  "Pie clock and countdown timers": "Horloge visuelle et minuteurs dégressifs",
  "Decision Wheel Spinner": "Roue de décision",
  "Break choice paralysis with an animated spin wheel": "Dépassez la paralysie du choix grâce à une roue animée",
  "Digital Fidget Corner": "Coin Fidgets numériques",
  "Bubble pop with haptics, sand ripples, and marble roll": "Bulles à éclater avec vibrations, sable interactif et billes",
  "Medication Reminders": "Rappels de médicaments",
  "Upcoming scheduled doses, supply tracking, and logged doses": "Prises programmées, suivi des réserves et historique des prises",
  "Mood Reflection Journal": "Journal d'humeur & de réflexion",
  "Deep feelings, sensory overload triggers, and body logs": "Émotions profondes, déclencheurs de surcharge et ressentis corporels",
  "Communication Support Passport": "Passeport de communication",
  "1-page printable summary for teachers, doctors & dentists": "Fiche récapitulative imprimable en 1 page pour enseignants, médecins et dentistes",
  "Today's Adventure Spotlight": "Aventure du jour à l'honneur",
  "Social story and life skills preparation walkthrough": "Histoire sociale et préparation pas à pas aux situations du quotidien",
  "Sensory Soundscape": "Ambiance sonore sensorielle",
  "Instant calming background noise: rain, ocean waves, stream & brown noise": "Bruits apaisants instantanés : pluie, vagues de l'océan, ruisseau et bruit brun",

  // Clinical, Sensory & Neurodivergent Terminology Fixes
  "Box Breathing": "Respiration carrée",
  "Box Breathing Pacer": "Guide de respiration carrée",
  "Visual breathing pacers (box breathing, flower breath) and soothing audio soundscapes.": "Guides de respiration visuels (respiration carrée, fleur) et ambiances sonores apaisantes.",
  "Box breathing, 17 soundscapes & grounding": "Respiration carrée, 17 ambiances sonores et ancrage sensoriel",
  "5-4-3-2-1 Grounding": "Ancrage sensoriel 5-4-3-2-1",
  "Grounding": "Ancrage sensoriel",
  "Guide • Grounded & Steady": "Guide • Ancré & Serein",
  "Stimming": "Autorégulation & Stimming",
  "Fidget Corner & Stimming": "Coin Fidget & Autorégulation",
  "Fidget & Play": "Fidgets & Jeux",
  "First / Then Motor Planning": "Planification motrice D'abord / Ensuite",
  "Enlarge button targets for motor-friendly tapping or make them compact to fit more tiles.": "Agrandissez les boutons pour faciliter la motricité ou réduisez-les pour afficher plus de tuiles.",
  "Save Check-In": "Enregistrer le bilan",
  "Hungry": "J'ai faim",
  "Thirsty": "J'ai soif",
  "Pain": "Douleur",
  "Meltdown": "Surcharge / Crise sensorielle",
  "Shutdown": "Repli sensoriel (Shutdown)",
  "Visual Schedule": "Emploi du temps visuel",
  "Practice Drill": "Exercice de simulation",
  "Safety Practice Drill": "Exercice pratique de sécurité",
  "Emergency SOS Alert": "Alerte d'urgence SOS",
  "Device Link": "Liaison d'appareil",
  "Pair Device": "Associer un appareil",
  "Scan QR Code to Link": "Scanner le code QR pour associer"
};

let updatedCount = 0;
let addedCount = 0;

for (const [k, v] of Object.entries(updates)) {
  if (fr[k]) {
    if (fr[k] !== v) {
      fr[k] = v;
      updatedCount++;
    }
  } else {
    fr[k] = v;
    addedCount++;
  }
}

fs.writeFileSync(frPath, JSON.stringify(fr, null, 2), 'utf8');

console.log(`French translations updated successfully!`);
console.log(`Updated keys: ${updatedCount}`);
console.log(`Added keys: ${addedCount}`);
console.log(`Total keys now: ${Object.keys(fr).length}`);
