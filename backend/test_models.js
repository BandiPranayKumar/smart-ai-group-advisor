require('dotenv').config();
const https = require('https');

const apiKey = process.env.GEMINI_API_KEY;
console.log('Key loaded:', apiKey ? 'YES (' + apiKey.substring(0,15) + '...)' : 'NO');

// Try different API versions and endpoints
const tests = [
  { path: '/v1/models/gemini-pro:generateContent', label: 'v1/gemini-pro' },
  { path: '/v1beta/models/gemini-pro:generateContent', label: 'v1beta/gemini-pro' },
  { path: '/v1beta/models/gemini-1.5-flash:generateContent', label: 'v1beta/gemini-1.5-flash' },
  { path: '/v1beta/models/gemini-2.0-flash-lite:generateContent', label: 'v1beta/gemini-2.0-flash-lite' },
];

async function test(path, label) {
  return new Promise((resolve) => {
    const body = JSON.stringify({ contents: [{ parts: [{ text: "Hi" }] }] });
    const req = https.request({
      hostname: 'generativelanguage.googleapis.com',
      path: `${path}?key=${apiKey}`,
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'Content-Length': Buffer.byteLength(body) }
    }, (res) => {
      let data = '';
      res.on('data', c => data += c);
      res.on('end', () => {
        const j = JSON.parse(data);
        if (j.candidates) {
          console.log(`✅ ${label}: WORKS! → "${j.candidates[0].content.parts[0].text.trim().substring(0,60)}"`);
        } else {
          console.log(`❌ ${label}: ${j.error?.code} - ${j.error?.status} - ${j.error?.message?.substring(0,80)}`);
        }
        resolve();
      });
    });
    req.on('error', e => { console.log(`❌ ${label}: NETWORK ERROR - ${e.message}`); resolve(); });
    req.write(body);
    req.end();
  });
}

async function listModels() {
  return new Promise((resolve) => {
    https.get(`https://generativelanguage.googleapis.com/v1beta/models?key=${apiKey}`, (res) => {
      let data = '';
      res.on('data', c => data += c);
      res.on('end', () => {
        const j = JSON.parse(data);
        if (j.models) {
          const names = j.models.map(m => m.name).filter(n => n.includes('gemini'));
          console.log('\n📋 Available models on your key:');
          names.forEach(n => console.log('  -', n));
        } else {
          console.log('\nCould not list models:', j.error?.message);
        }
        resolve();
      });
    }).on('error', e => { console.log('Error:', e.message); resolve(); });
  });
}

async function main() {
  await listModels();
  console.log('\n🧪 Testing endpoints:\n');
  for (const t of tests) {
    await test(t.path, t.label);
    await new Promise(r => setTimeout(r, 1500));
  }
}
main();
