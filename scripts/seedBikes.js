require('dotenv').config();
const { connectDB } = require('../config/db');
const { Bike } = require('../models');

async function seedBikes() {
  try {
    await connectDB();

    const count = Bike.count();
    if (count > 0) {
      console.log(`قبلاً ${count} دوچرخه در سیستم وجود دارد.`);
      process.exit(0);
      return;
    }

    const bikeNames = [
      'دوچرخه کوهستان حرفه‌ای', 'دوچرخه شهری سریع', 'دوچرخه هیبریدی راحت', 'دوچرخه مسابقه‌ای', 'دوچرخه خانوادگی',
      'دوچرخه برقی قدرتمند', 'دوچرخه جاده‌ای', 'دوچرخه BMX', 'دوچرخه ثابت', 'دوچرخه کوهستان حرفه‌ای ۲',
      'دوچرخه شهری سریع ۲', 'دوچرخه هیبریدی راحت ۲', 'دوچرخه مسابقه‌ای ۲', 'دوچرخه خانوادگی ۲',
      'دوچرخه برقی قدرتمند ۲', 'دوچرخه جاده‌ای ۲', 'دوچرخه BMX ۲', 'دوچرخه ثابت ۲', 'دوچرخه کوهستان حرفه‌ای ۳',
      'دوچرخه شهری سریع ۳'
    ];

    for (let i = 1; i <= 20; i++) {
      Bike.create({ bikeNumber: i, name: bikeNames[i-1], status: 'available' });
    }

    console.log('۲۰ دوچرخه با موفقیت ایجاد شدند.');
  } catch (error) {
    console.error('خطا:', error.message);
  } finally {
    process.exit(0);
  }
}

seedBikes();
