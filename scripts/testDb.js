require('dotenv').config();
const { connectDB } = require('../config/db');
const { Bike } = require('../models');

async function testConnection() {
  console.log('در حال تست اتصال به SQLite...\n');
  try {
    await connectDB();

    const count = Bike.count();
    console.log('✓ اتصال برقرار شد');
    console.log('✓ تعداد دوچرخه\u200cها:', count);
  } catch (error) {
    console.error('\n✗ خطا:', error.message);
    process.exit(1);
  } finally {
    process.exit(0);
  }
}

testConnection();
