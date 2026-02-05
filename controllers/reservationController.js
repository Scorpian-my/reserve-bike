const { User, Bike, Reservation } = require('../models');
const generateUniqueDeliveryCode = require('../utils/generateDeliveryCode');

exports.getAllBikes = (req, res, next) => {
  try {
    const userId = req.user.userId;
    const user = User.findOne({ id: userId });

    // اگر کاربر موجودی ندارد، همه دوچرخه‌ها را نمایش می‌دهیم اما با وضعیت frozen
    let bikes = Bike.findAll();

    // دوچرخه‌های cancelled را از لیست اصلی حذف می‌کنیم
    bikes = bikes.filter(bike => bike.status !== 'cancelled');

    res.json({
      success: true,
      data: {
        bikes,
        userHasLowBalance: user.walletBalance === 0
      }
    });
  } catch (error) {
    next(error);
  }
};

exports.reserveBike = async (req, res, next) => {
  try {
    const { bikeId } = req.body;
    const userId = req.user.userId;

    // بررسی موجودی کیف پول
    const user = User.findOne({ id: userId });
    if (user.walletBalance < 1000) { // حداقل موجودی برای شروع
      return res.status(400).json({
        success: false,
        error: 'موجودی کیف پول شما کافی نیست. حداقل ۱۰۰۰ تومان نیاز است.',
      });
    }

    // بررسی رزرو فعال قبلی
    const activeReservation = Reservation.findOne({
      userId,
      status: 'active',
    });

    if (activeReservation) {
      return res.status(400).json({
        success: false,
        error: 'شما در حال حاضر یک دوچرخه رزرو دارید. ابتدا آن را بازگردانید.',
      });
    }

    // بررسی وضعیت دوچرخه
    const bike = Bike.findOne({ id: bikeId });
    if (!bike || bike.status !== 'available') {
      return res.status(400).json({
        success: false,
        error: 'این دوچرخه در حال حاضر در دسترس نیست.',
      });
    }

    // بررسی اینکه آیا دوچرخه توسط شخص دیگری رزرو نشده
    const existingReservation = Reservation.findOne({
      bikeId,
      status: 'active',
    });

    if (existingReservation) {
      return res.status(400).json({
        success: false,
        error: 'این دوچرخه توسط شخص دیگری رزرو شده است.',
      });
    }

    const deliveryCode = await generateUniqueDeliveryCode();

    const reservation = Reservation.create({
      userId,
      bikeId,
      deliveryCode,
      startTime: new Date(),
    });

    Bike.update(bikeId, { status: 'reserved' });

    // بروزرسانی real-time برای همه کاربران
    const { Bike: BikeModel } = require('../models');
    const updatedBikes = BikeModel.findAll();
    global.io.emit('bikesUpdate', updatedBikes);

    res.status(201).json({
      success: true,
      message: 'دوچرخه با موفقیت رزرو شد',
      data: {
        deliveryCode,
        startTime: reservation.startTime,
        bike: {
          id: bike.id,
          name: bike.name,
          bikeNumber: bike.bikeNumber
        }
      },
    });
  } catch (error) {
    next(error);
  }
};

exports.getMyReservation = (req, res, next) => {
  try {
    const userId = req.user.userId;

    // ابتدا رزرو active را چک می‌کنیم
    let reservation = Reservation.findOne({
      userId,
      status: 'active',
    });

    // اگر رزرو active وجود ندارد، رزرو cancelled را چک می‌کنیم
    if (!reservation) {
      reservation = Reservation.findOne({
        userId,
        status: 'cancelled',
      });
    }

    if (!reservation) {
      return res.json({
        success: true,
        data: { reservation: null }
      });
    }

    const bike = Bike.findOne({ id: reservation.bikeId });

    res.json({
      success: true,
      data: {
        reservation: {
          id: reservation.id,
          deliveryCode: reservation.deliveryCode,
          startTime: reservation.startTime,
          status: reservation.status,
          bike: bike
        }
      }
    });
  } catch (error) {
    next(error);
  }
};

exports.cancelReservation = (req, res, next) => {
  try {
    const { reservationId } = req.body;
    const userId = req.user.userId;

    const reservation = Reservation.findOne({
      id: reservationId,
      userId,
      status: 'active',
    });

    if (!reservation) {
      return res.status(404).json({
        success: false,
        error: 'رزرو یافت نشد.',
      });
    }

    const bike = Bike.findOne({ id: reservation.bikeId });
    const endTime = new Date();
    const startTime = new Date(reservation.startTime);
    const durationMs = endTime - startTime;
    const durationSeconds = Math.floor(durationMs / 1000);

    // محاسبه هزینه (۱۰۰۰ تومان به ازای هر ۱۰ ثانیه)
    const costPer10Seconds = 1000;
    const totalCost = Math.ceil(durationSeconds / 10) * costPer10Seconds;

    // بروزرسانی رزرو به وضعیت کنسل شده
    Reservation.update(reservation.id, {
      endTime,
      totalCost,
      status: 'cancelled',
    });

    // بروزرسانی وضعیت دوچرخه به حالت مشکل‌دار (قرمز)
    Bike.update(bike.id, { status: 'cancelled' });

    // موجودی کاربر را صفر کن
    User.update(userId, { walletBalance: 0 });

    // بروزرسانی real-time برای همه کاربران
    const { Bike: BikeModel } = require('../models');
    const updatedBikes = BikeModel.findAll();
    global.io.emit('bikesUpdate', updatedBikes);

    res.json({
      success: true,
      message: 'رزرو به دلیل کمبود موجودی کنسل شد',
      data: {
        durationSeconds,
        totalCost,
      },
    });
  } catch (error) {
    next(error);
  }
};

exports.returnBike = (req, res, next) => {
  try {
    const { deliveryCode } = req.body;
    const userId = req.user.userId;

    const reservation = Reservation.findOne({
      deliveryCode,
      status: 'active',
    });

    if (!reservation) {
      return res.status(404).json({
        success: false,
        error: 'کد تحویل نامعتبر است یا رزرو فعالی یافت نشد.',
      });
    }

    // بررسی اینکه رزرو متعلق به کاربر فعلی است
    if (reservation.userId !== userId) {
      return res.status(403).json({
        success: false,
        error: 'این کد تحویل متعلق به شما نیست.',
      });
    }

    const bike = Bike.findOne({ id: reservation.bikeId });
    const endTime = new Date();
    const startTime = new Date(reservation.startTime);
    const durationMs = endTime - startTime;
    const durationSeconds = Math.floor(durationMs / 1000);

    // محاسبه هزینه: ۱۰۰۰ تومان به ازای هر ۱۰ ثانیه
    const costPer10Seconds = 1000;
    const totalCost = Math.ceil(durationSeconds / 10) * costPer10Seconds;

    // بررسی موجودی کیف پول
    const user = User.findOne({ id: userId });
    if (user.walletBalance < totalCost) {
      return res.status(400).json({
        success: false,
        error: `موجودی کیف پول شما کافی نیست. هزینه: ${totalCost} تومان، موجودی: ${user.walletBalance} تومان`,
      });
    }

    // بروزرسانی رزرو
    Reservation.update(reservation.id, {
      endTime,
      totalCost,
      status: 'completed',
    });

    // بروزرسانی وضعیت دوچرخه
    Bike.update(bike.id, { status: 'available' });

    // کسر از کیف پول
    User.update(userId, { walletBalance: user.walletBalance - totalCost });

    // بروزرسانی real-time برای همه کاربران
    const { Bike: BikeModel } = require('../models');
    const updatedBikes = BikeModel.findAll();
    global.io.emit('bikesUpdate', updatedBikes);

    res.json({
      success: true,
      message: 'دوچرخه با موفقیت بازگردانده شد',
      data: {
        durationSeconds,
        totalCost,
        newBalance: user.walletBalance - totalCost,
      },
    });
  } catch (error) {
    next(error);
  }
};
