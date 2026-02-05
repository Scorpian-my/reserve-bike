require('dotenv').config();
const http = require('http');

async function run() {
  const { connectDB } = require('../config/db');
  const app = require('../server');
  // Actually we need to start the server - let me require the express app
  // The server.js doesn't export the app. Let me make a different test.
  const server = http.createServer((req, res) => {
    if (req.url === '/test' && req.method === 'POST') {
      let body = '';
      req.on('data', c => body += c);
      req.on('end', async () => {
        try {
          const { connectDB } = require('../config/db');
          const { Bike, Reservation } = require('../models');
          await connectDB();
          const { nationalId } = JSON.parse(body);
          const bike = Bike.findOne({ status: 'available' });
          if (!bike) throw new Error('No bike');
          const code = Math.floor(100000 + Math.random() * 900000).toString();
          const reservation = Reservation.create({ nationalId, deliveryCode: code, bikeId: bike.id, startTime: new Date() });
          Bike.update(bike.id, { status: 'reserved' });
          res.end(JSON.stringify({ success: true, deliveryCode: code }));
        } catch (e) {
          res.statusCode = 500;
          res.end(JSON.stringify({ error: e.message, stack: e.stack }));
        }
      });
    }
  });
  await connectDB();
  server.listen(3001, async () => {
    const body = JSON.stringify({ nationalId: '1234567890' });
    const req = http.request({
      hostname: 'localhost', port: 3001, path: '/test', method: 'POST',
      headers: { 'Content-Type': 'application/json', 'Content-Length': Buffer.byteLength(body) },
    }, (res) => {
      let data = '';
      res.on('data', c => data += c);
      res.on('end', () => {
        console.log(data);
        server.close();
        process.exit(0);
      });
    });
    req.write(body);
    req.end();
  });
}

run().catch(e => { console.error(e); process.exit(1); });
