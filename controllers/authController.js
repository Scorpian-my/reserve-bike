const jwt = require('jsonwebtoken');
const { User } = require('../models');

const JWT_SECRET = process.env.JWT_SECRET || 'your-secret-key';

exports.register = async (req, res, next) => {
  try {
    const { nationalId, password } = req.body;

    // بررسی وجود کاربر
    const existingUser = User.findOne({ nationalId });
    if (existingUser) {
      return res.status(400).json({
        success: false,
        error: 'این کد ملی قبلاً ثبت‌نام کرده است.'
      });
    }

    // ایجاد کاربر جدید
    const user = await User.create({
      nationalId,
      password,
      walletBalance: 100000 // موجودی اولیه
    });

    // ایجاد توکن JWT
    const token = jwt.sign(
      { userId: user.id, nationalId: user.nationalId },
      JWT_SECRET,
      { expiresIn: '24h' }
    );

    res.status(201).json({
      success: true,
      message: 'ثبت‌نام با موفقیت انجام شد.',
      data: {
        token,
        user: {
          id: user.id,
          nationalId: user.nationalId,
          walletBalance: user.walletBalance
        }
      }
    });
  } catch (error) {
    next(error);
  }
};

exports.login = async (req, res, next) => {
  try {
    const { nationalId, password } = req.body;

    // یافتن کاربر
    const user = User.findOne({ nationalId });
    if (!user) {
      return res.status(401).json({
        success: false,
        error: 'کد ملی یا رمز عبور اشتباه است.'
      });
    }

    // بررسی رمز عبور
    const isValidPassword = await User.verifyPassword(password, user.password);
    if (!isValidPassword) {
      return res.status(401).json({
        success: false,
        error: 'کد ملی یا رمز عبور اشتباه است.'
      });
    }

    // ایجاد توکن JWT
    const token = jwt.sign(
      { userId: user.id, nationalId: user.nationalId },
      JWT_SECRET,
      { expiresIn: '24h' }
    );

    res.json({
      success: true,
      message: 'ورود با موفقیت انجام شد.',
      data: {
        token,
        user: {
          id: user.id,
          nationalId: user.nationalId,
          walletBalance: user.walletBalance
        }
      }
    });
  } catch (error) {
    next(error);
  }
};

exports.getProfile = (req, res, next) => {
  try {
    const user = User.findOne({ id: req.user.userId });
    if (!user) {
      return res.status(404).json({
        success: false,
        error: 'کاربر یافت نشد.'
      });
    }

    res.json({
      success: true,
      data: {
        user: {
          id: user.id,
          nationalId: user.nationalId,
          walletBalance: user.walletBalance
        }
      }
    });
  } catch (error) {
    next(error);
  }
};