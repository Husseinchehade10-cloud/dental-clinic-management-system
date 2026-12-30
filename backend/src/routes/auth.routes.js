const express = require('express');
const router = express.Router();
const { login, forgotPassword, verifyOtp, resetPassword, patientForgotPassword, checkStaffEmail, checkPatientUsername, getPatientResetRequests, resolvePatientReset, getPatientResetHistory } = require('../controllers/auth.controller');
const { verifyToken } = require('../middleware/auth.middleware');

router.post('/login', login);
router.post('/forgot-password', forgotPassword);
router.post('/verify-otp', verifyOtp);
router.post('/reset-password', resetPassword);

// Pre-validation checks — public (user is not logged in)
router.post('/check-staff-email', checkStaffEmail);
router.post('/check-patient-username', checkPatientUsername);

// Patient forgot password — public (patient is not logged in)
router.post('/patient-forgot-password', patientForgotPassword);
// Doctor/Secretary only — view and resolve pending patient reset requests
router.get('/patient-reset-requests', verifyToken, getPatientResetRequests);
router.post('/resolve-patient-reset', verifyToken, resolvePatientReset);
router.get('/patient-reset-history', verifyToken, getPatientResetHistory);

module.exports = router;