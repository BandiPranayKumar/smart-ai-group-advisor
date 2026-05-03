const http = require('http');

const data = JSON.stringify({
  students: "Alice - Python, ML, 2 years\nBob - Design, Creative, 1 year\nCarol - Java, Leadership, 3 years\nDavid - SQL, Database, beginner",
  groupSize: "2"
});

const options = {
  hostname: 'localhost',
  port: 3000,
  path: '/api/generate-groups',
  method: 'POST',
  headers: {
    'Content-Type': 'application/json',
    'Content-Length': Buffer.byteLength(data)
  }
};

const req = http.request(options, (res) => {
  let body = '';
  res.on('data', (chunk) => { body += chunk; });
  res.on('end', () => {
    const parsed = JSON.parse(body);
    if (parsed.success) {
      console.log('✅ SUCCESS! Gemini responded:');
      console.log(parsed.result.substring(0, 500));
    } else {
      console.log('❌ ERROR:', parsed.error);
    }
  });
});

req.on('error', (e) => { console.error('Request error:', e.message); });
req.write(data);
req.end();
