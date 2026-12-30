const multer = require('multer');
const path = require('path');
const fs = require('fs');

// Helper to create and return storage
const getStorageForDir = (subDir) => {
  const uploadDir = path.join(__dirname, '../../uploads', subDir);
  if (!fs.existsSync(uploadDir)) {
    fs.mkdirSync(uploadDir, { recursive: true });
  }

  return multer.diskStorage({
    destination: (req, file, cb) => {
      cb(null, uploadDir);
    },
    filename: (req, file, cb) => {
      const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1E9);
      const ext = path.extname(file.originalname);
      cb(null, 'icon-' + uniqueSuffix + ext);
    }
  });
};

const uploadServiceIcon = multer({ storage: getStorageForDir('icons/services') });
const uploadDiagIcon = multer({ storage: getStorageForDir('icons/diagnoses') });
const uploadCategoryIcon = multer({ storage: getStorageForDir('icons/categories') });

module.exports = {
  uploadServiceIcon,
  uploadDiagIcon,
  uploadCategoryIcon
};
