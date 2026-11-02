const fs = require('fs');
const path = require('path');

let apiKey = '';
if (fs.existsSync('.env')) {
  const m = fs.readFileSync('.env', 'utf8').match(/GEMINI_API_KEY=["']?([^"'\r\n]+)["']?/);
  if (m) apiKey = m[1].trim();
}

if (!apiKey) {
  console.error('No GEMINI_API_KEY found in .env');
  process.exit(1);
}

const PERSONAS = [
  {
    id: 'danny',
    voice: 'Puck',
    style: 'energetic youthful boy tone, articulate, clear everyday speech, clinical AAC assistive communication, crisp pronunciation',
  },
  {
    id: 'amy',
    voice: 'Puck',
    style: 'warm friendly conversational female child tone, natural cadence, clear everyday AAC speech, gentle pronunciation',
  },
];

const CORE_VOCABULARY = [
  'Want',
  'Need',
  'Help',
  'Stop',
  'More',
  'All done',
  'Yes',
  'No',
  'Please',
  'Thank you',
  'Go',
  'See',
  'Like',
  "Don't",
  'Wait',
  'Break',
  'Water',
  'Food',
  'Bathroom',
  'Play',
  'Eat',
  'Drink',
  'Feel',
  'Happy',
  'Sad',
  'Tired',
  'Hello',
  'Good night',
  'Good morning',
  'I',
  'You',
  'We',
  'My',
  'What Next?',
  'I want food',
  'I want a drink',
  'I want to play',
  'Go somewhere',
  'How I feel',
  'I need a break',
  'I want this',
  'I need help',
  'Please stop',
  'I want dinner',
  'Quiet time please',
  'Read a story',
  'I feel sleepy',
  'Comfort hug',
  'Yes, thank you',
];

function getSlug(text) {
  return text.toLowerCase().trim().replace(/[^a-z0-9]/g, '');
}

async function synthesizeText(text, personaConfig) {
  const endpoint = 'https://generativelanguage.googleapis.com/v1beta/interactions';
  const payload = {
    model: 'gemini-3.8-flash-tts',
    input: [
      {
        type: 'user_input',
        content: [
          {
            type: 'text',
            text,
            annotations: [
              {
                type: 'speech_metadata',
                style: personaConfig.style,
              },
            ],
          },
        ],
      },
    ],
    response_format: { type: 'audio' },
    generation_config: {
      speech_config: [{ voice: personaConfig.voice }],
    },
  };

  const res = await fetch(endpoint, {
    method: 'POST',
    headers: { 'x-goog-api-key': apiKey, 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  });

  if (!res.ok) {
    const err = await res.text();
    throw new Error(`HTTP ${res.status}: ${err.slice(0, 150)}`);
  }

  const json = await res.json();
  const step = json.steps && json.steps[0];
  const audioPart = step?.content?.find((c) => c.type === 'audio' || c.audio);
  const audioData = audioPart?.audio || audioPart;
  const base64 = audioData?.data;

  if (!base64) {
    throw new Error('No audio data in response: ' + JSON.stringify(json).slice(0, 100));
  }

  return Buffer.from(base64, 'base64');
}

async function run() {
  console.log('--- Generating Missing Core Audio with Rate-Limit Pacing (6.5s delay) ---');
  let totalGenerated = 0;
  let totalSkipped = 0;

  for (const persona of PERSONAS) {
    const dir = path.join(process.cwd(), 'public', 'assets', 'audio', 'aac', persona.id);
    if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });

    console.log(`\n=== Processing Persona: ${persona.id} (${persona.voice}) ===`);

    for (const phrase of CORE_VOCABULARY) {
      const slug = getSlug(phrase);
      const filePath = path.join(dir, `${slug}.mp3`);

      if (fs.existsSync(filePath) && fs.statSync(filePath).size > 1000) {
        totalSkipped++;
        continue;
      }

      let attempts = 0;
      let success = false;
      while (attempts < 3 && !success) {
        attempts++;
        try {
          const buf = await synthesizeText(phrase, persona);
          fs.writeFileSync(filePath, buf);
          totalGenerated++;
          success = true;
          console.log(`  [OK] ${persona.id}/${slug}.mp3 (${(buf.length / 1024).toFixed(1)} KB) -> "${phrase}"`);
          // 6.5s delay keeps strictly under 10 RPM (limit: 10 req/min)
          await new Promise((r) => setTimeout(r, 6500));
        } catch (err) {
          console.warn(`  [ATTEMPT ${attempts} FAILED] ${persona.id}/${slug}: ${err.message}`);
          if (err.message.includes('429')) {
            console.log('    Sleeping 35s to clear 10 RPM window...');
            await new Promise((r) => setTimeout(r, 35000));
          } else {
            await new Promise((r) => setTimeout(r, 2000));
          }
        }
      }
    }
  }

  console.log(`\nCompleted! Generated: ${totalGenerated}, Skipped: ${totalSkipped}`);
}

run().catch(console.error);
