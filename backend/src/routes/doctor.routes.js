const express = require('express');
const router = express.Router();
const doctorController = require('../controllers/doctor.controller');
const uploadAvatar = require('../config/multerAvatar');

router.get('/stats', doctorController.getDashboardStats);
router.get('/profile', doctorController.getProfile);
router.put('/profile', doctorController.updateProfile);
router.put('/password', doctorController.updatePassword);
router.post('/avatar/upload', uploadAvatar.single('avatar'), doctorController.uploadAvatar);

module.exports = router;
