require('dotenv').config();
const express = require('express');
const cors = require('cors');
const http = require('http');
const socketIo = require('socket.io');
const { connectDB } = require('./config/db');
const { syncDB } = require('./models');
const authRoutes = require('./routes/authRoutes');
const reservationRoutes = require('./routes/reservationRoutes');
const errorHandler = require('./middleware/errorHandler');

const app = express();
const server = http.createServer(app);
const io = socketIo(server, {
  cors: {
    origin: "*",
    methods: ["GET", "POST"]
  }
});

const PORT = process.env.PORT || 3000;

app.use(cors());
app.use(express.json());
app.use(express.static('frontend'));

// Serve index.html for root path
app.get('/', (req, res) => {
  res.sendFile(__dirname + '/frontend/public/index.html');
});

// API Routes
app.use('/api/auth', authRoutes);
app.use('/api/bike', reservationRoutes);

app.get('/api/health', (req, res) => {
  res.json({ success: true, message: 'سیستم رزرو دوچرخه فعال است' });
});

// Socket.IO برای بروزرسانی real-time
io.on('connection', (socket) => {
  console.log('کاربر متصل شد:', socket.id);

  // ارسال لیست دوچرخه‌ها به کاربر جدید
  socket.on('getBikes', () => {
    const { Bike } = require('./models');
    const bikes = Bike.findAll();
    socket.emit('bikesUpdate', bikes);
  });

  socket.on('disconnect', () => {
    console.log('کاربر قطع شد:', socket.id);
  });
});

// Global variable for io
global.io = io;

app.use(errorHandler);

const start = async () => {
  await connectDB();
  await syncDB();
  server.listen(PORT, () => {
    console.log(`سرور روی پورت ${PORT} در حال اجراست`);
  });
};

start().catch((err) => {
  console.error(err);
  process.exit(1);
});
