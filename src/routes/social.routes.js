const express = require('express');
const fs = require('fs');
const path = require('path');
const multer = require('multer');
const { requireAdminPin } = require('../middleware/auth');
const { SOCIAL_EXPORT_DIR } = require('../config/paths');
const {
  readSocialStore,
  getSyncCapabilities,
  computeCategoryCounts,
  runSocialSync,
  setCategoryOverride,
  deleteSocialPost,
  getIsSyncing
} = require('../services/socialSync.service');

const router = express.Router();

// Multer for uploading official Meta ZIP exports into data/social-export/
const exportStorage = multer.diskStorage({
  destination: (_req, _file, cb) => {
    if (!fs.existsSync(SOCIAL_EXPORT_DIR)) fs.mkdirSync(SOCIAL_EXPORT_DIR, { recursive: true });
    cb(null, SOCIAL_EXPORT_DIR);
  },
  filename: (_req, file, cb) => {
    const safe = path.basename(file.originalname).replace(/[^a-zA-Z0-9._-]/g, '-');
    cb(null, `${Date.now()}-${safe}`);
  }
});

const exportUpload = multer({
  storage: exportStorage,
  limits: { fileSize: 250 * 1024 * 1024 },
  fileFilter: (_req, file, cb) => {
    const ext = path.extname(file.originalname).toLowerCase();
    if (ext === '.zip' || ext === '.json') cb(null, true);
    else cb(new Error('Upload an official Meta .zip or .json export file.'));
  }
});

// GET /api/social/posts
router.get('/social/posts', (req, res) => {
  const store = readSocialStore();
  const allPosts = store.posts || [];
  const counts = computeCategoryCounts(allPosts);

  let filtered = allPosts;
  const { category, platform, media_type, year, search } = req.query;

  if (category && category !== 'all') {
    if (category === 'reels') {
      filtered = filtered.filter((p) => p.media_type === 'reel');
    } else {
      filtered = filtered.filter((p) => p.category === category);
    }
  }
  if (platform && platform !== 'all') {
    filtered = filtered.filter((p) => p.platform === platform || p.platform === 'both');
  }
  if (media_type && media_type !== 'all') {
    filtered = filtered.filter((p) => p.media_type === media_type);
  }
  if (year && year !== 'all') {
    filtered = filtered.filter((p) => String(p.date || '').startsWith(String(year)));
  }
  if (search) {
    const q = String(search).toLowerCase();
    filtered = filtered.filter((p) =>
      `${p.title || ''} ${p.caption || ''} ${p.category || ''} ${p.platform || ''}`.toLowerCase().includes(q)
    );
  }

  res.json({
    meta: store.meta,
    counts,
    capabilities: getSyncCapabilities(),
    posts: filtered
  });
});

// GET /api/social/status
router.get('/social/status', (_req, res) => {
  const store = readSocialStore();
  res.json({
    meta: store.meta,
    isSyncing: getIsSyncing(),
    capabilities: getSyncCapabilities(),
    counts: computeCategoryCounts(store.posts || []),
    syncLogs: store.syncLogs || []
  });
});

// POST /api/social/sync (Admin Protected Trigger)
router.post('/social/sync', requireAdminPin, async (req, res) => {
  try {
    const { mode = 'auto', limit = 200, url = '' } = req.body || {};
    const report = await runSocialSync({ mode, limit, url });
    const store = readSocialStore();
    res.json({
      report,
      meta: store.meta,
      counts: computeCategoryCounts(store.posts || []),
      syncLogs: (store.syncLogs || []).slice(0, 15)
    });
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

// POST /api/social/upload-export (Admin Protected ZIP/JSON Import + Auto-Parse)
router.post('/social/upload-export', requireAdminPin, exportUpload.single('exportFile'), async (req, res) => {
  if (!req.file) {
    return res.status(400).json({ error: 'No .zip or .json export file received.' });
  }
  try {
    const report = await runSocialSync({ mode: 'meta_export' });
    const store = readSocialStore();
    res.status(201).json({
      uploadedFile: req.file.filename,
      report,
      meta: store.meta,
      counts: computeCategoryCounts(store.posts || [])
    });
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

// PATCH /api/social/posts/:sourceId/category (Manual Category Override)
router.patch('/social/posts/:sourceId/category', requireAdminPin, (req, res) => {
  try {
    const { category } = req.body || {};
    const updated = setCategoryOverride(req.params.sourceId, category);
    if (!updated) return res.status(404).json({ error: 'Social post not found.' });
    res.json({ updated: true, post: updated });
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

// DELETE /api/social/posts/:sourceId
router.delete('/social/posts/:sourceId', requireAdminPin, (req, res) => {
  const ok = deleteSocialPost(req.params.sourceId);
  if (!ok) return res.status(404).json({ error: 'Social post not found.' });
  res.json({ deleted: true, source_id: req.params.sourceId });
});

module.exports = router;
