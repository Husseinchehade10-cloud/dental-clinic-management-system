const express = require('express');
const router = express.Router();
const {
  getBookings,
  createBooking,
  updateBooking,
  deleteBooking,
  getCauses,
  createCause
} = require('../controllers/booking.controller');

// Booking Causes Routes
router.get('/causes', getCauses);
router.post('/causes', createCause);

// Booking Routes
router.get('/', getBookings);
router.post('/', createBooking);
router.put('/:id', updateBooking);
router.delete('/:id', deleteBooking);

module.exports = router;
