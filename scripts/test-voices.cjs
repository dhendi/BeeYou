const fs = require('fs');

let apiKey = '';
if (fs.existsSync('.env')) {
  const m = fs.readFileSync('.env', 'utf8').match(/GEMINI_API_KEY=["']?([^"'\r\n]+)["']?/);
  if (m) apiKey = m[1].trim();
}

async function testVoices() {
  const voices = ['Puck', 'Aoede', 'Fenrir', 'Charon', 'Kore'];
  for (const v of voices) {
    const payload = {
      model: 'gemini-3.8-flash-tts',
      input: [{
        type: 'user_input',
        content: [{
          type: 'text',
          text: 'Hello, this is a voice test.',
        }]
      }],
      response_format: { type: 'audio' },
      generation_config: {
        speech_config: [{ voice: v }]
      }
    };
    const res = await fetch('https://generativelanguage.googleapis.com/v1beta/interactions', {
      method: 'POST',
      headers: { 'x-goog-api-key': apiKey, 'Content-Type': 'application/json' },
      body: JSON.stringify(payload)
    });
    console.log(v, 'Status:', res.status);
    if (!res.ok) console.log(await res.text());
    await new Promise(r => setTimeout(r, 6500));
  }
}
testVoices().catch(console.error);
