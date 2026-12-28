const fs = require('fs');
const path = require('path');
const multer = require('multer');
const { UPLOADS_DIR, MEDIA_CATEGORIES } = require('../config/paths');

Object.values(MEDIA_CATEGORIES).forEach(({ folder }) => {
  const dir = path.join(UPLOADS_DIR, folder);
  if (!fs.existsSync(dir)) {
    fs.mkdirSync(dir, { recursive: true });
  }
});

const storage = multer.diskStorage({
  destination: (req, _file, cb) => {
    const rawCat = String(req.body?.album || req.body?.category || req.query?.album || 'events').toLowerCase();
    const cat = MEDIA_CATEGORIES[rawCat] ? MEDIA_CATEGORIES[rawCat].folder : 'events';
    const targetDir = path.join(UPLOADS_DIR, cat);
    if (!fs.existsSync(targetDir)) fs.mkdirSync(targetDir, { recursive: true });
    cb(null, targetDir);
  },
  filename: (_req, file, cb) => {
    const ext = path.extname(file.originalname).toLowerCase() || '.jpg';
    const base = path
      .basename(file.originalname, ext)
      .replace(/[^a-zA-Z0-9_-]/g, '-')
      .slice(0, 40);
    cb(null, `${Date.now()}-${base}${ext}`);
  }
});

const upload = multer({
  storage,
  limits: { fileSize: 12 * 1024 * 1024 },
  fileFilter: (_req, file, cb) => {
    const allowed = ['image/jpeg', 'image/png', 'image/webp', 'image/gif'];
    if (allowed.includes(file.mimetype)) cb(null, true);
    else cb(new Error('Unsupported image format. Use JPG, PNG, WEBP, or GIF.'));
  }
});

module.exports = { upload };
