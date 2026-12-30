const express = require('express');
const router = express.Router();
const dentalController = require('../controllers/dental.controller');
const uploadPatientPhoto = require('../config/multerPatientPhoto');
const { verifyToken, requireRole } = require('../middleware/auth.middleware');

const doctorOnly = [verifyToken, requireRole('Doctor')];
const staffOnly  = [verifyToken]; // Doctor OR Secretary

// ── Specific static routes FIRST (before any /:param routes) ──

// Installments (billing — secretary allowed)
router.get('/invoices/:invoiceId/installments', dentalController.getInvoiceInstallments);
router.post('/invoices/:invoiceId/installments', ...staffOnly, dentalController.createInvoiceInstallments);
router.post('/installments/:installmentId/pay', ...staffOnly, dentalController.payInstallment);
router.put('/treatments/:realWorkId/status', ...doctorOnly, dentalController.updateTreatmentStatus);

// Lab info per treatment
router.get('/treatments/:realWorkId/lab', dentalController.getTreatmentLab);
router.post('/treatments/:realWorkId/lab', ...doctorOnly, dentalController.upsertTreatmentLab);
router.delete('/treatments/:realWorkId/lab', ...doctorOnly, dentalController.deleteTreatmentLab);

// Treatment Sessions (TretSessions) — static before /:patientId
router.patch('/tret-sessions/:sessionId/status', ...staffOnly, dentalController.patchTretSessionStatus);
router.put('/tret-sessions/:sessionId', ...doctorOnly, dentalController.updateTretSession);
router.delete('/tret-sessions/:sessionId', ...doctorOnly, dentalController.deleteTretSession);

// Labs lookup — static before /:patientId
router.get('/labs', dentalController.getLabs);
router.post('/labs', dentalController.createLab);

// Materials lookup — static before /:patientId
router.get('/materials', dentalController.getMaterials);
router.post('/materials', dentalController.createMaterial);

// Invoices & Payments (billing — secretary allowed)
router.post('/invoices/:invoiceId/payments', ...staffOnly, dentalController.addInvoicePayment);

// Pace_Of_Photo (imaging/lab places) — static route, must be BEFORE /:patientId
router.get('/places', dentalController.getPaceOfPhotoPlaces);
router.post('/places', dentalController.createPaceOfPhotoPlace);

// Medications lookup — static route, must be BEFORE /:patientId
router.get('/medications', dentalController.getMedications);
router.post('/medications', dentalController.createMedication);

// Photo types lookup — static route, must be BEFORE /:patientId
router.get('/photo-types', dentalController.getPhotoTypes);
router.post('/photo-types', dentalController.createPhotoType);

// Diagnosis mutations (doctor only)
router.patch('/diagnoses/:id/service', ...doctorOnly, dentalController.patchDiagnosisService);
router.put('/diagnoses/:id', ...doctorOnly, dentalController.updateDiagnosis);
router.delete('/diagnoses/:id', ...doctorOnly, dentalController.deleteDiagnosis);
router.delete('/treatments/:id', ...doctorOnly, dentalController.deleteRealWork);

// Photo/prescription/medication deletes (doctor only)
router.delete('/photos/:id', ...doctorOnly, dentalController.deletePatientPhoto);
router.delete('/photo-types/:id', ...doctorOnly, dentalController.deletePhotoType);
router.delete('/places/:id', ...doctorOnly, dentalController.deletePaceOfPhoto);
router.delete('/prescriptions/:id', ...doctorOnly, dentalController.deletePrescription);
router.delete('/medications/:id', ...doctorOnly, dentalController.deleteMedication);

// Lab photo upload (doctor only)
router.post('/lab-photos/:prescriptionId/:photoOfPresecreptionId', ...doctorOnly, uploadPatientPhoto.single('photo'), dentalController.uploadLabPhoto);

// DiagnosesPatient status (doctor only)
router.put('/diagnoses-patient/:id/status', ...doctorOnly, dentalController.updateDiagnosesPatientStatus);

// All lab requests (Sending_To_Lab) across all patients — static before /:patientId
router.get('/lab-requests', dentalController.getAllLabRequests);

// ── Patient-specific routes (/:patientId) ──
router.get('/:patientId', dentalController.getPatientDentalRecords);
router.post('/:patientId/diagnoses', ...doctorOnly, dentalController.addDiagnosis);
router.get('/:patientId/diagnoses-patient', dentalController.getPatientDiagnosesPatient);
router.post('/:patientId/diagnoses-patient', ...doctorOnly, dentalController.createDiagnosesPatient);
router.post('/:patientId/treatments', ...doctorOnly, dentalController.addRealWork);
router.get('/:patientId/invoices', dentalController.getPatientInvoices);
router.get('/:patientId/prescriptions', dentalController.getPatientPrescriptions);
router.post('/:patientId/prescriptions', ...doctorOnly, dentalController.createPrescription);
router.post('/:patientId/lab-request', ...doctorOnly, dentalController.createLabRequest);
router.post('/:patientId/photos', uploadPatientPhoto.single('photo'), dentalController.uploadPatientPhoto);
// Treatment Sessions per patient
router.get('/:patientId/tret-sessions', dentalController.getPatientTretSessions);
router.post('/:patientId/tret-sessions', ...staffOnly, dentalController.createTretSession);

module.exports = router;
