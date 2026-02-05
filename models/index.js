const User = require('./User');
const Bike = require('./Bike');
const Reservation = require('./Reservation');

const syncDB = async () => {
  // جداول در connectDB ساخته می‌شوند
};

module.exports = {
  User,
  Bike,
  Reservation,
  syncDB,
};
