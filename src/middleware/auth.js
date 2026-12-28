const { readDB } = require('../db/store');

function requireAdminPin(req, res, next) {
  const db = readDB();
  const pin = req.headers['x-admin-pin'] || req.body?.adminPin;
  if (!pin || String(pin) !== String(db.club.adminPin || '2022')) {
    return res.status(401).json({ error: 'Invalid administrator PIN.' });
  }
  next();
}

module.exports = { requireAdminPin };
