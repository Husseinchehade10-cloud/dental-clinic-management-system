const express = require('express');
const router = express.Router();
const {
  getPatients,
  getPatientById,
  createPatient,
  updatePatient,
  deletePatient,
  getCities,
  createCity,
  checkUsernameAvailable
} = require('../controllers/patients.controller');

// City Routes
router.get('/cities', getCities);
router.post('/cities', createCity);

// Patient Routes
router.get('/', getPatients);
router.get('/check-username', checkUsernameAvailable);
router.get('/:id', getPatientById);
router.post('/', createPatient);
router.put('/:id', updatePatient);
router.delete('/:id', deletePatient);

module.exports = router;
