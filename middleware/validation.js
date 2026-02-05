const { body, validationResult } = require('express-validator');

const validate = (req, res, next) => {
  const errors = validationResult(req);

  if (errors.isEmpty()) {
    return next();
  }

  const extractedErrors = errors.array().map((err) => ({
    field: err.path,
    message: err.msg,
  }));

  return res.status(400).json({
    success: false,
    error: 'خطا در اعتبارسنجی ورودی',
    details: extractedErrors,
  });
};

const registerValidation = [
  body('nationalId')
    .notEmpty()
    .withMessage('کد ملی الزامی است')
    .isLength({ min: 10, max: 10 })
    .withMessage('کد ملی باید ۱۰ رقم باشد')
    .isNumeric()
    .withMessage('کد ملی باید فقط شامل اعداد باشد'),
  body('password')
    .notEmpty()
    .withMessage('رمز عبور الزامی است')
    .isLength({ min: 6 })
    .withMessage('رمز عبور باید حداقل ۶ کاراکتر باشد'),
];

const loginValidation = [
  body('nationalId')
    .notEmpty()
    .withMessage('کد ملی الزامی است')
    .isLength({ min: 10, max: 10 })
    .withMessage('کد ملی باید ۱۰ رقم باشد')
    .isNumeric()
    .withMessage('کد ملی باید فقط شامل اعداد باشد'),
  body('password')
    .notEmpty()
    .withMessage('رمز عبور الزامی است'),
];

const reserveBikeValidation = [
  body('bikeId')
    .notEmpty()
    .withMessage('شناسه دوچرخه الزامی است')
    .isNumeric()
    .withMessage('شناسه دوچرخه باید عدد باشد'),
];

const returnBikeValidation = [
  body('deliveryCode')
    .notEmpty()
    .withMessage('کد تحویل الزامی است')
    .isLength({ min: 6, max: 6 })
    .withMessage('کد تحویل باید ۶ رقم باشد')
    .isNumeric()
    .withMessage('کد تحویل باید فقط شامل اعداد باشد'),
];

module.exports = {
  validate,
  registerValidation,
  loginValidation,
  reserveBikeValidation,
  returnBikeValidation,
};
