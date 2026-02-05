const { Reservation } = require('../models');

/**
 * تولید کد تحویل تصادفی 6 رقمی منحصر به فرد
 */
async function generateUniqueDeliveryCode() {
  const maxAttempts = 10;

  for (let attempt = 0; attempt < maxAttempts; attempt++) {
    const code = Math.floor(100000 + Math.random() * 900000).toString();

    const exists = Reservation.findOne({ deliveryCode: code });
    if (!exists) {
      return code;
    }
  }

  throw new Error('امکان تولید کد تحویل منحصر به فرد وجود ندارد. لطفاً دوباره تلاش کنید.');
}

module.exports = generateUniqueDeliveryCode;
