const http = require('http');

const body = JSON.stringify({ nationalId: '2222222222' });

const req = http.request({
  hostname: 'localhost',
  port: 3000,
  path: '/api/bike/reserve',
  method: 'POST',
  headers: {
    'Content-Type': 'application/json',
    'Content-Length': Buffer.byteLength(body),
  },
}, (res) => {
  let data = '';
  res.on('data', (chunk) => data += chunk);
  res.on('end', () => console.log(JSON.stringify(JSON.parse(data), null, 2)));
});

req.write(body);
req.end();
