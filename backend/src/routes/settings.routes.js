const express = require('express');
const router = express.Router();
const upload = require('../config/multer');
const {
  getSocialLinks,
  updateSocialLinks,
  getRoleBackgrounds,
  getRoleBackgroundByRole,
  updateRoleBackground,
  uploadRoleBackground,
} = require('../controllers/settings.controller');

router.get('/social-links', getSocialLinks);
router.put('/social-links', updateSocialLinks);
router.get('/role-backgrounds', getRoleBackgrounds);
router.get('/role-backgrounds/:role', getRoleBackgroundByRole);
router.put('/role-backgrounds/:role', updateRoleBackground);
router.post('/role-backgrounds/:role/upload', upload.single('background'), uploadRoleBackground);

module.exports = router;
