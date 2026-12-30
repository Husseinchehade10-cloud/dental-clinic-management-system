const express = require('express');
const router = express.Router();
const offersController = require('../controllers/offers.controller');
const { verifyToken } = require('../middleware/auth.middleware');

const staffOnly = [verifyToken];

router.get(   '/',    offersController.getOffers);           // public — patients can read active offers
router.post(  '/',    ...staffOnly, offersController.createOffer);
router.put(   '/:id', ...staffOnly, offersController.updateOffer);
router.delete('/:id', ...staffOnly, offersController.deleteOffer);

module.exports = router;