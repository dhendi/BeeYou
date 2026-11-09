const fs = require('fs');

const updates = {
  de: {
    "Focus": "Fokus",
    "Packs": "Pakete",
    "Primary Profile": "Hauptprofil",
    "Calm & Reset": "Beruhigung & Reset",
    "Sensory Play": "Sensorisches Spiel",
    "Time & Focus": "Zeit & Fokus",
    "Emotion & SOS": "Gefühle & SOS",
    "Mon - Fri": "Mo - Fr",
    "Weekends": "Wochenenden",
    "Schedules & Calendar": "Tagespläne & Kalender",
    "Schedules": "Tagespläne",
    "What do you want on your schedule?": "Was möchtest du in deinem Tagesplan haben?",
    "Your visual schedule is currently empty. Choose which routines to enable or learn how to add custom schedules.": "Dein visueller Ablaufplan ist derzeit leer. Wähle, welche Routinen du aktivieren möchtest, oder erfahre, wie du benutzerdefinierte Abläufe hinzufügst."
  },
  es: {
    "Focus": "Enfoque",
    "Packs": "Paquetes",
    "Primary Profile": "Perfil Principal",
    "Calm & Reset": "Calma y Reinicio",
    "Sensory Play": "Juego Sensorial",
    "Time & Focus": "Tiempo y Enfoque",
    "Emotion & SOS": "Emoción y SOS",
    "Mon - Fri": "Lun - Vie",
    "Weekends": "Fines de semana",
    "Schedules & Calendar": "Horarios y Calendario",
    "Schedules": "Horarios"
  },
  fr: {
    "Focus": "Concentration",
    "Packs": "Packs",
    "Primary Profile": "Profil principal",
    "Calm & Reset": "Calme & Réinitialisation",
    "Sensory Play": "Jeu Sensoriel",
    "Time & Focus": "Temps & Concentration",
    "Emotion & SOS": "Émotion & SOS",
    "Mon - Fri": "Lun - Ven",
    "Weekends": "Fins de semaine",
    "Schedules & Calendar": "Horaires & Calendrier",
    "Schedules": "Horaires"
  },
  fr_ca: {
    "Focus": "Concentration",
    "Packs": "Trousses",
    "Primary Profile": "Profil principal",
    "Calm & Reset": "Calme & Réinitialisation",
    "Sensory Play": "Jeu sensoriel",
    "Time & Focus": "Temps & Concentration",
    "Emotion & SOS": "Émotion & SOS",
    "Mon - Fri": "Lun - Ven",
    "Weekends": "Fins de semaine",
    "Schedules & Calendar": "Horaires et Calendrier",
    "Schedules": "Horaires"
  }
};

for (const [lang, dict] of Object.entries(updates)) {
  const filePath = `public/locales/${lang}.json`;
  if (fs.existsSync(filePath)) {
    const data = JSON.parse(fs.readFileSync(filePath, 'utf8'));
    for (const [k, v] of Object.entries(dict)) {
      data[k] = v;
    }
    fs.writeFileSync(filePath, JSON.stringify(data, null, 2), 'utf8');
    console.log(`Updated ${filePath} with ${Object.keys(dict).length} refined keys.`);
  }
}
