const express = require('express');
const router = express.Router();
const {
  getDictionary,
  getPatientMedical,
  updatePatientMedicalCategory
} = require('../controllers/medical.controller');

// GET /medical/dict/:category - Get dictionary values for a specific category
router.get('/dict/:category', getDictionary);

// GET /medical/patient/:id - Get all selected medical data for a patient
router.get('/patient/:id', getPatientMedical);

// POST /medical/patient/:id/:category - Update specific medical category for a patient
router.post('/patient/:id/:category', updatePatientMedicalCategory);

module.exports = router;
