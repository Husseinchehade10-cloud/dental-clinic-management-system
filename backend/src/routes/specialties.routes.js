const express = require('express');
const router = express.Router();
const doctorController = require('../controllers/doctor.controller');
const { verifyToken, requireRole } = require('../middleware/auth.middleware');

const doctorOnly = [verifyToken, requireRole('Doctor')];

router.get('/', doctorController.getSpecialties);
router.get('/list', doctorController.getSpecialtiesList);
router.post('/', ...doctorOnly, doctorController.addSpecialty);

module.exports = router;
