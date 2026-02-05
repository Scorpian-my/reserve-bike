const express = require('express');
const router = express.Router();
const reservationController = require('../controllers/reservationController');
const { authenticate } = require('../middleware/auth');
const {
  validate,
  reserveBikeValidation,
  returnBikeValidation,
} = require('../middleware/validation');

router.get('/bikes', authenticate, reservationController.getAllBikes);

router.post(
  '/reserve',
  authenticate,
  reserveBikeValidation,
  validate,
  reservationController.reserveBike
);

router.get('/my-reservation', authenticate, reservationController.getMyReservation);

router.post('/cancel-reservation', authenticate, reservationController.cancelReservation);

router.post(
  '/return',
  authenticate,
  returnBikeValidation,
  validate,
  reservationController.returnBike
);

module.exports = router;
