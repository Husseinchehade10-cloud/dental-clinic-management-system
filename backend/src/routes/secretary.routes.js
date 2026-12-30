const express = require('express');
const router = express.Router();
const secretaryController = require('../controllers/secretary.controller');
const uploadSecretaryAvatar = require('../config/multerSecretary');
const { verifyToken, requireRole } = require('../middleware/auth.middleware');

const doctorOnly = [verifyToken, requireRole('Doctor')];
const secretaryOnly = [verifyToken, requireRole('Secretary')];

// Secretary self-service (must come before /:id to avoid param collision)
router.get('/me', ...secretaryOnly, secretaryController.getOwnProfile);
router.put('/me/password', ...secretaryOnly, secretaryController.changeOwnPassword);
router.put('/me', ...secretaryOnly, secretaryController.updateOwnProfile);
router.post('/me/avatar/upload', ...secretaryOnly, uploadSecretaryAvatar.single('avatar'), secretaryController.uploadSecretaryAvatar);

// Doctor-only management
router.get('/', secretaryController.getSecretaries);
router.post('/', ...doctorOnly, secretaryController.createSecretary);
router.put('/:id', ...doctorOnly, secretaryController.updateSecretary);
router.delete('/:id', ...doctorOnly, secretaryController.deleteSecretary);
router.post('/avatar/upload', ...doctorOnly, uploadSecretaryAvatar.single('avatar'), secretaryController.uploadSecretaryAvatar);

module.exports = router;
