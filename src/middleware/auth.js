const crypto = require('crypto');

const PASSWORD_SALT = 'emc-bba-2026-auth-v1';
const PASSWORD_HASH_HEX = '2e2a3d2fec1d5d11c60decaf13af9492e62edd8464aac8d8383a573c538c4180';

// Simple in-memory rate limiter for failed admin auth attempts (per IP)
const failedAttempts = new Map();
const MAX_ATTEMPTS = 10;
const WINDOW_MS = 15 * 60 * 1000;

function getClientKey(req) {
  return String(req.headers['x-forwarded-for'] || req.socket?.remoteAddress || 'unknown').split(',')[0].trim();
}

function isRateLimited(req) {
  const key = getClientKey(req);
  const rec = failedAttempts.get(key);
  if (!rec) return false;
  if (Date.now() - rec.firstAt > WINDOW_MS) {
    failedAttempts.delete(key);
    return false;
  }
  return rec.count >= MAX_ATTEMPTS;
}

function recordFailure(req) {
  const key = getClientKey(req);
  const now = Date.now();
  const rec = failedAttempts.get(key);
  if (!rec || now - rec.firstAt > WINDOW_MS) {
    failedAttempts.set(key, { count: 1, firstAt: now });
  } else {
    rec.count += 1;
  }
}

function clearFailures(req) {
  failedAttempts.delete(getClientKey(req));
}

function verifyAdminPassword(candidate) {
  if (!candidate || typeof candidate !== 'string') return false;
  const trimmed = candidate.trim();
  if (!trimmed) return false;

  // Optional Render / .env override
  if (process.env.ADMIN_PASSWORD && process.env.ADMIN_PASSWORD.trim()) {
    const expectedBuf = Buffer.from(process.env.ADMIN_PASSWORD.trim(), 'utf8');
    const providedBuf = Buffer.from(trimmed, 'utf8');
    if (expectedBuf.length !== providedBuf.length) return false;
    return crypto.timingSafeEqual(expectedBuf, providedBuf);
  }

  const derived = crypto.scryptSync(trimmed, PASSWORD_SALT, 32);
  const expected = Buffer.from(PASSWORD_HASH_HEX, 'hex');
  if (derived.length !== expected.length) return false;
  return crypto.timingSafeEqual(derived, expected);
}

function requireAdminPin(req, res, next) {
  if (isRateLimited(req)) {
    return res.status(429).json({ error: 'Too many failed attempts. Please wait 15 minutes.' });
  }
  const provided = req.headers['x-admin-pin'] || req.body?.adminPin;
  if (!verifyAdminPassword(String(provided || ''))) {
    recordFailure(req);
    return res.status(401).json({ error: 'Invalid administrator password.' });
  }
  clearFailures(req);
  return next();
}

module.exports = {
  verifyAdminPassword,
  requireAdminPin,
  isRateLimited,
  recordFailure,
  clearFailures
};
