const fs = require('fs');
const path = require('path');

const esPath = path.join(__dirname, '../public/locales/es.json');
const frCaPath = path.join(__dirname, '../public/locales/fr_ca.json');

const es = JSON.parse(fs.readFileSync(esPath, 'utf8'));
const frCa = JSON.parse(fs.readFileSync(frCaPath, 'utf8'));

// Identify missing keys in es
const missingKeys = Object.keys(frCa).filter(k => es[k] === undefined);
console.log(`Starting Spanish (es) upgrade: ${missingKeys.length} missing keys to translate...`);

// Helper to strip emojis
function stripEmojis(str) {
  if (typeof str !== 'string') return str;
  return str.replace(/[\u{1F300}-\u{1FAFF}\u{2600}-\u{26FF}\u{2700}-\u{27BF}]/gu, '').replace(/\s{2,}/g, ' ').trim();
}

// 1. Explicit Clinical & Neurodiversity Dictionary for Spanish (es)
const EXACT_REPLACEMENTS = {
  // Navigation & Core UI
  "Home": "Inicio",
  "Schedule": "Horario",
  "Visual Schedule": "Horario visual",
  "Today's Schedule": "Horario de hoy",
  "My Day": "Mi día",
  "Toolkit": "Herramientas",
  "Tools": "Herramientas",
  "Sensory Toolkit": "Caja de herramientas sensoriales",
  "Me": "Yo",
  "About Me": "Sobre mí",
  "Caregiver Hub": "Panel de cuidadores",
  "Caregiver Shield": "Escudo del cuidador",
  "Protected Setting": "Ajuste protegido",
  "Hold button for 3 seconds or enter your 4-digit PIN to access caregiver settings": "Mantén presionado el botón durante 3 segundos o ingresa tu PIN de 4 dígitos para acceder a los ajustes de cuidadores",
  "Tip: 3s hold bypasses": "Consejo: mantener 3 s desbloquea sin PIN",
  "Create / Change PIN": "Crear / Cambiar PIN",
  "Enter 4-digit PIN": "Ingresar PIN de 4 dígitos",
  "Set Caregiver PIN": "Establecer PIN del cuidador",
  "Wrong PIN. Try again.": "PIN incorrecto. Inténtalo de nuevo.",
  "Enter PIN": "Ingresar PIN",
  "4-digit PIN": "PIN de 4 dígitos",

  // Dashboard Customizer
  "Dashboard Tools": "Herramientas del panel",
  "Active": "Activo",
  "Choices": "Opciones",
  "Order": "Orden",
  "Presets (5)": "Preajustes (5)",
  "All ON": "Todos activados",
  "All OFF": "Todos desactivados",
  "Reset": "Restablecer",
  "All Tools": "Todas las herramientas",
  "Core & Schedule": "Básicos y Horario",
  "Sensory": "Sensorial",
  "Health & Energy": "Salud y Energía",
  "Support": "Apoyo",
  "Curated Profile Presets": "Preajustes de perfil recomendados",
  "Daily Welcome Greeting is Always Active": "El saludo diario siempre está activo",
  "Mascot companion and greeting banner stay at the top of your dashboard.": "Tu mascota compañera y el mensaje de saludo siempre permanecen en la parte superior de tu panel.",
  "Design 1-tap widgets for phone or tablet home screen": "Diseña widgets de 1 toque para la pantalla de inicio de tu teléfono o tableta",
  "Widget Studio": "Estudio de widgets",
  "Live Home Dashboard Sequence": "Secuencia en vivo del panel de inicio",
  "This is the exact top-to-bottom layout of your home screen. Use the arrows to reorder items or hide any card.": "Esta es la distribución exacta de arriba a abajo de tu pantalla de inicio. Usa las flechas para reordenar o ocultar cualquier herramienta.",
  "Daily Mascot Greeting & Banner": "Mascota y saludo diario",
  "Always displays at the very top of the dashboard": "Siempre se muestra en la parte superior del panel",
  "Fixed Header": "Encabezado fijo",
  "No tools are currently enabled": "No hay herramientas activadas actualmente",
  "Your home dashboard will start clean and empty. Switch back to Choices to pick tools, or apply a curated preset!": "Tu panel de inicio comenzará limpio y vacío. Vuelve a Opciones para elegir herramientas o aplica un preajuste recomendado.",
  "Apply Sensory Calm": "Aplicar Calma sensorial",
  "Apply School & Routine": "Aplicar Escuela y Rutina",
  "Pick Custom Tools": "Elegir herramientas personalizadas",
  "Dashboard starts clean & empty": "El panel comienza limpio y despejado",
  "tools active on dashboard": "herramientas activas en el panel",
  "Save Dashboard": "Guardar panel",
  "Search tools...": "Buscar herramientas...",
  "Search tools (e.g. calm, schedule, sound, aac, timer)...": "Buscar herramientas (ej. calma, horario, sonido, caa, temporizador)...",
  "Clear Filter": "Borrar filtro",
  "No tools match": "Ninguna herramienta coincide con",
  "tools included": "herramientas incluidas",
  "Apply Preset": "Aplicar preajuste",

  // AAC & Communication
  "AAC": "CAA",
  "AAC Communication": "Comunicación CAA",
  "Communication First": "Comunicación primero",
  "Non-Verbal & AAC": "No verbal y CAA",
  "Instant speech phrases, printable communication passport & mood check-in for fast, clear expression.": "Frases de voz instantáneas, pasaporte de comunicación imprimible y registro de emociones para una expresión rápida y clara.",
  "Quick Communication Phrases": "Frases de comunicación rápida",
  "Speak": "Hablar",
  "Clear": "Borrar",
  "Delete": "Eliminar",
  "Backspace": "Retroceso",
  "Hungry": "Tengo hambre",
  "Thirsty": "Tengo sed",
  "I am hungry": "Tengo hambre",
  "I am thirsty": "Tengo sed",
  "I need help": "Necesito ayuda",
  "I need the bathroom": "Necesito ir al baño",
  "I want to take a break": "Quiero tomar un descanso",
  "I feel overwhelmed": "Siento sobrecarga sensorial",
  "I need quiet space": "Necesito un espacio tranquilo",
  "I'm On My Way": "¡Voy en camino!",
  "I am ready": "Estoy listo/a",
  "I want": "Quiero",
  "I feel": "Me siento",
  "Yes": "Sí",
  "No": "No",
  "Please": "Por favor",
  "Thank you": "Gracias",
  "Stop": "Parar",
  "More": "Más",
  "Finished": "Terminado",

  // Sensory & Regulation
  "Box Breathing": "Respiración cuadrada",
  "5-4-3-2-1 Grounding": "Anclaje sensorial 5-4-3-2-1",
  "Grounding": "Anclaje sensorial",
  "Sensory Grounding": "Anclaje sensorial",
  "Visual Pie Clock": "Temporizador visual circular",
  "Circular Pie Timer": "Temporizador circular visual",
  "Visual Countdown Timer": "Temporizador visual",
  "Pie timer": "Temporizador visual",
  "Incredible 5-Point Scale": "Increíble escala de 5 puntos",
  "5-Point Emotional Scale": "Escala emocional de 5 puntos",
  "Spoon Theory Energy Budget": "Presupuesto de energía (Teoría de las cucharas)",
  "Spoon Energy Budget": "Presupuesto de energía (Teoría de las cucharas)",
  "Spoon stamina budget, decision wheel, routine checklist & visual timer to break choice paralysis.": "Presupuesto de energía, rueda de decisión, lista de rutinas y temporizador visual para superar la parálisis de elección.",
  "Decision Wheel Spinner": "Rueda de decisiones",
  "Digital Fidget Corner": "Rincón de fidgets digitales",
  "Digital Fidget Toys": "Fidgets táctiles",
  "Fidget & Play": "Fidgets y juegos",
  "Sensory Calm": "Calma sensorial",
  "Sensory & Focus": "Sensorial y Concentración",
  "Quiet background soundscapes, digital fidgets, 5-point scale & mood log for calming & de-escalation.": "Paisajes sonoros relajantes, fidgets digitales, escala de 5 puntos y diario de emociones para la calma y autorregulación.",
  "Sensory Soundscape": "Paisaje sonoro sensorial",
  "School & Routine": "Escuela y Rutina",
  "Daily Structure": "Estructura diaria",
  "Visual schedule, pie countdown timer, adventure social prep & quick speech tiles for daily routines.": "Horario visual, temporizador visual, preparación para historias sociales y fichas de voz rápida para las rutinas diarias.",
  "Essential 3": "3 Esenciales",
  "Low Stimulation": "Baja estimulación",
  "Ultra-clean baseline: Visual schedule, calming sensory soundscape, and daily mood journal.": "Base ultra limpia: Horario visual, sonido sensorial relajante y diario de emociones diario.",
  "Focus & Energy": "Concentración y Energía",
  "Executive Function": "Funciones ejecutivas",

  // Routine Sequences
  "First": "Primero",
  "Then": "Luego",
  "First / Then": "Primero / Luego",
  "First Then": "Primero / Luego",
  "First/Then Schedules": "Horarios Primero / Luego",
  "Completed": "Completado",
  "Pending": "Pendiente",
  "Next step": "Siguiente paso",

  // Communication Passport
  "Communication Support Passport": "Pasaporte de apoyo a la comunicación",
  "Support Passport": "Pasaporte de apoyo",
  "1-page printable summary for teachers, doctors & dentists": "Resumen imprimible de 1 página para maestros, médicos y dentistas",
  "Emergency Information": "Información de emergencia",
  "Sensory Sensitivities": "Sensibilidades sensoriales",
  "Communication Tips": "Consejos de comunicación",
  "Medical & Allergen Notes": "Notas médicas y alergias",

  // Health & Reminders
  "Medication Reminders": "Recordatorios de medicamentos",
  "Mood Reflection Journal": "Diario de emociones y reflexión",
  "Mood Journal": "Diario de emociones",
  "Save Check-In": "Guardar registro",
  "Today's Adventure Spotlight": "Aventura destacada de hoy",

  // Technology & Actions
  "Email": "Correo electrónico",
  "Send Email": "Enviar correo",
  "Smartwatch": "Reloj inteligente",
  "Upload": "Subir",
  "Download": "Descargar",
  "Log in": "Iniciar sesión",
  "Log out": "Cerrar sesión"
};

// 2. Pattern replacements for clinical Spanish accuracy
function applyLinguisticRules(text, original = '') {
  if (!text) return text;
  let out = text;

  // Rule 1: User mandate - use "perfil" instead of "aprendiz"
  out = out.replace(/\b[Ee]l aprendiz\b/gi, 'el perfil');
  out = out.replace(/\b[Dd]el aprendiz\b/gi, 'del perfil');
  out = out.replace(/\b[Ll]os aprendices\b/gi, 'los perfiles');
  out = out.replace(/\baprendiz(a)?(es)?\b/gi, 'perfil');

  // Rule 2: Grounding (sensory grounding, NOT electrical earthing wire)
  out = out.replace(/puesta a tierra 5-4-3-2-1/gi, 'anclaje sensorial 5-4-3-2-1');
  out = out.replace(/puesta a tierra sensorial/gi, 'anclaje sensorial');
  out = out.replace(/puesta a tierra/gi, 'anclaje sensorial');

  // Rule 3: Visual pie clock / timer (NOT pastry pies or cakes)
  if (original.toLowerCase().includes('timer') || original.toLowerCase().includes('clock') || original.toLowerCase().includes('pie')) {
    out = out.replace(/reloj de (pastel|tarta)/gi, 'temporizador visual circular');
    out = out.replace(/temporizador de (pastel|tarta)/gi, 'temporizador visual circular');
    out = out.replace(/cuenta regresiva de (pastel|tarta)/gi, 'temporizador visual');
    out = out.replace(/a (pastel|tarta)/gi, 'circular');
  }

  // Rule 4: Box breathing (respiración cuadrada, NOT canned air or cardboard boxes)
  out = out.replace(/respiraci[oó]n (en|de) caja/gi, 'respiración cuadrada');
  out = out.replace(/estimulador respiratorio en caja/gi, 'guía de respiración cuadrada');

  // Rule 5: Fine motor / motor planning (NOT car engines)
  out = out.replace(/planificaci[oó]n del motor/gi, 'planificación motora');
  out = out.replace(/amigable con el motor/gi, 'adaptado a la motricidad');
  out = out.replace(/opciones t[aá]ctiles de motor fino/gi, 'opciones táctiles de motricidad fina');
  out = out.replace(/motor fino/gi, 'motricidad fina');
  out = out.replace(/temblores del motor/gi, 'temblores motores');

  // Rule 6: Needs (1st person natural Spanish)
  if (original.trim().toLowerCase() === 'hungry') out = 'Tengo hambre';
  if (original.trim().toLowerCase() === 'thirsty') out = 'Tengo sed';

  // Rule 7: Home navigation (Inicio, NOT Casa or Hogar)
  if (original.trim().toLowerCase() === 'home') out = 'Inicio';

  // Rule 8: Order (sequence, NOT restaurant/commercial purchase order)
  if (original.trim().toLowerCase() === 'order') out = 'Orden';

  // Rule 9: Fidgets (tactile sensory toys, NOT restlessness)
  out = out.replace(/\bjuguetes inquietos\b/gi, 'fidgets táctiles');
  out = out.replace(/\binquietud y juego\b/gi, 'fidgets y juegos');

  // Rule 10: Strip any emojis
  out = stripEmojis(out);

  return out;
}

// 3. Batch translation via Google Translate API
async function translateBatch(items) {
  const query = encodeURIComponent(items.join('\n'));
  const url = `https://translate.googleapis.com/translate_a/single?client=dict-chrome-ex&sl=en&tl=es&dt=t&q=${query}`;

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
      const r = await fetch(`https://translate.googleapis.com/translate_a/single?client=dict-chrome-ex&sl=en&tl=es&dt=t&q=${q}`);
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
  // First, apply all exact clinical replacements to existing keys in es
  for (const [k, v] of Object.entries(EXACT_REPLACEMENTS)) {
    es[k] = v;
  }

  // Also sanitize existing keys in es with linguistic rules and emoji removal
  for (const [k, v] of Object.entries(es)) {
    if (typeof v === 'string') {
      es[k] = applyLinguisticRules(v, k);
    }
  }

  // Translate missing keys in batches of 25
  const BATCH_SIZE = 25;
  const batches = [];
  for (let i = 0; i < missingKeys.length; i += BATCH_SIZE) {
    batches.push(missingKeys.slice(i, i + BATCH_SIZE));
  }

  console.log(`Translating ${missingKeys.length} missing keys in ${batches.length} batches...`);
  let completed = 0;

  for (let i = 0; i < batches.length; i++) {
    const batch = batches[i];
    try {
      // Check if any in batch have exact replacement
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
        es[item] = translatedMap[item] || item;
      }

      completed += batch.length;
      if (i % 10 === 0 || i === batches.length - 1) {
        console.log(`Progress: ${completed} / ${missingKeys.length} keys processed...`);
      }

      // Small delay to prevent rate limits
      await new Promise(r => setTimeout(r, 60));
    } catch (err) {
      console.warn(`Batch ${i} failed, translating individually:`, err.message);
      for (const item of batch) {
        if (EXACT_REPLACEMENTS[item]) {
          es[item] = EXACT_REPLACEMENTS[item];
        } else {
          try {
            const q = encodeURIComponent(item);
            const r = await fetch(`https://translate.googleapis.com/translate_a/single?client=dict-chrome-ex&sl=en&tl=es&dt=t&q=${q}`);
            if (r.ok) {
              const d = await r.json();
              es[item] = applyLinguisticRules(d[0].map(c => c[0]).join(''), item);
            } else {
              es[item] = item;
            }
          } catch {
            es[item] = item;
          }
        }
      }
    }
  }

  // Final pass: ensure exact replacements are strictly applied
  for (const [k, v] of Object.entries(EXACT_REPLACEMENTS)) {
    es[k] = v;
  }

  // Save updated es.json
  fs.writeFileSync(esPath, JSON.stringify(es, null, 2), 'utf8');
  console.log(`\nSUCCESS! Updated public/locales/es.json with ${Object.keys(es).length} total keys.`);
}

main().catch(console.error);
