const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const multer = require('multer');
const env = require('../config/env');
const AppError = require('../utils/AppError');

const ALLOWED_MIME_TYPES = new Map([
  ['image/jpeg', '.jpg'],
  ['image/png', '.png'],
  ['image/webp', '.webp'],
  ['image/gif', '.gif'],
]);

function ensureUploadDir() {
  if (!fs.existsSync(env.uploadDir)) {
    fs.mkdirSync(env.uploadDir, { recursive: true });
  }
}

const storage = multer.diskStorage({
  destination: (_req, _file, cb) => {
    ensureUploadDir();
    cb(null, env.uploadDir);
  },
  filename: (_req, file, cb) => {
    const ext = ALLOWED_MIME_TYPES.get(file.mimetype);
    if (!ext) {
      return cb(new AppError(400, 'Only JPG, PNG, WebP, and GIF images are allowed.'));
    }
    const uniqueName = `item-${Date.now()}-${crypto.randomBytes(8).toString('hex')}${ext}`;
    cb(null, uniqueName);
  },
});

const fileFilter = (_req, file, cb) => {
  if (!ALLOWED_MIME_TYPES.has(file.mimetype)) {
    return cb(new AppError(400, 'Invalid image format. Only JPG, PNG, WebP, and GIF are allowed.'));
  }

  const ext = path.extname(file.originalname || '').toLowerCase();
  const allowedExts = ['.jpg', '.jpeg', '.png', '.webp', '.gif'];
  if (ext && !allowedExts.includes(ext)) {
    return cb(new AppError(400, 'Invalid image file extension.'));
  }

  cb(null, true);
};

const upload = multer({
  storage,
  fileFilter,
  limits: {
    fileSize: env.maxFileSizeBytes,
    files: 1,
  },
});

module.exports = {
  uploadSingleImage: upload.single('image'),
  ensureUploadDir,
  ALLOWED_MIME_TYPES,
};
