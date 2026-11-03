const fs = require('fs');

const content = fs.readFileSync('src/data/voicePersonasData.ts', 'utf-8');
const piperServiceContent = fs.readFileSync('src/services/piperTtsService.ts', 'utf-8');

const mapMatch = piperServiceContent.match(/export const PIPER_VOICE_MAP: Record<string, string> = \{([\s\S]*?)\};/);
const mapEntries = {};
if (mapMatch) {
  mapMatch[1].split('\n').forEach(line => {
    const m = line.match(/^\s*([a-zA-Z0-9_]+):\s*'([^']+)'/);
    if (m) mapEntries[m[1]] = m[2];
  });
}

// Parse VOICE_PERSONAS array items
const personas = [];
const blocks = content.split(/\{\s*id:\s*'/);

for (let i = 1; i < blocks.length; i++) {
  const block = blocks[i];
  const id = block.split("'")[0];
  const nameMatch = block.match(/name:\s*'([^']+)'/);
  const langMatch = block.match(/language:\s*'([^']+)'/);
  const piperMatch = block.match(/piperVoice:\s*'([^']*)'/);
  const previewMatch = block.match(/previewText:\s*'([^']+)'/);
  const categoryMatch = block.match(/category:\s*'([^']+)'/);

  personas.push({
    id,
    name: nameMatch ? nameMatch[1] : id,
    language: langMatch ? langMatch[1] : 'en',
    piperVoice: piperMatch ? piperMatch[1] : '',
    previewText: previewMatch ? previewMatch[1] : '',
    category: categoryMatch ? categoryMatch[1] : '',
  });
}

console.log(`Total Personas: ${personas.length}`);
personas.forEach((p, idx) => {
  const mapped = mapEntries[p.id];
  console.log(`${idx + 1}. [${p.id.padEnd(18)}] mapped: ${(mapped || 'NONE').padEnd(25)} | persona piperVoice: ${p.piperVoice || 'NONE'}`);
});
