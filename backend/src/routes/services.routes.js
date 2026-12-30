const express = require('express');
const router = express.Router();
const {
  getServiceCategories,
  createServiceCategory,
  updateCategory,
  deleteServiceCategory,
  getServices,
  createService,
  updateService,
  deleteService,
  getDiagnoses,
  createDiagnosis,
  updateDiagnosis,
  deleteDiagnosis,
  getCustomIconsLibrary,
  uploadServiceIconFile,
  uploadDiagIconFile,
  uploadCategoryIconFile
} = require('../controllers/services.controller');

const { uploadServiceIcon, uploadDiagIcon, uploadCategoryIcon } = require('../config/multerIcons');

// Icons Library
router.get('/icons-library', getCustomIconsLibrary);

// Categories
router.get('/categories', getServiceCategories);
router.post('/categories', createServiceCategory);
router.put('/categories/:id', updateCategory);
router.delete('/categories/:id', deleteServiceCategory);
router.post('/categories/upload-icon', uploadCategoryIcon.single('icon'), uploadCategoryIconFile);

// Services
router.get('/', getServices);
router.post('/', createService);
router.put('/:id', updateService);
router.delete('/:id', deleteService);
router.post('/upload-icon', uploadServiceIcon.single('icon'), uploadServiceIconFile);

// Diagnoses
router.get('/diagnoses/list', getDiagnoses);
router.post('/diagnoses/list', createDiagnosis);
router.put('/diagnoses/list/:id', updateDiagnosis);
router.delete('/diagnoses/list/:id', deleteDiagnosis);
router.post('/diagnoses/upload-icon', uploadDiagIcon.single('icon'), uploadDiagIconFile);

module.exports = router;
