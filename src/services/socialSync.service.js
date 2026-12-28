const fs = require('fs');
const path = require('path');
const { execFile, spawnSync } = require('child_process');
const { ROOT_DIR, SOCIAL_DATA_FILE, SOCIAL_EXPORT_DIR } = require('../config/paths');
const { VALID_CATEGORIES } = require('./categorizer');

const SYNC_SCRIPT = path.join(ROOT_DIR, 'scripts', 'sync_social.py');
let isSyncing = false;

function readSocialStore() {
  if (!fs.existsSync(SOCIAL_DATA_FILE)) {
    return {
      meta: {
        lastSyncedAt: null,
        lastSyncMode: null,
        lastSyncStatus: 'idle',
        totalPosts: 0,
        instagramAccount: process.env.IG_PROFILE_URL || 'https://www.instagram.com/electro_minds_club/',
        facebookPage: process.env.FB_PAGE_URL || 'https://www.facebook.com/share/1C7txz6Txc/'
      },
      categoryOverrides: {},
      syncLogs: [],
      posts: []
    };
  }
  return JSON.parse(fs.readFileSync(SOCIAL_DATA_FILE, 'utf8'));
}

function writeSocialStore(store) {
  fs.writeFileSync(SOCIAL_DATA_FILE, JSON.stringify(store, null, 2), 'utf8');
}

function commandExists(cmd) {
  const probe = process.platform === 'win32' ? 'where' : 'which';
  const res = spawnSync(probe, [cmd], { stdio: 'ignore' });
  return res.status === 0;
}

function countExportFiles() {
  if (!fs.existsSync(SOCIAL_EXPORT_DIR)) return 0;
  return fs
    .readdirSync(SOCIAL_EXPORT_DIR)
    .filter((name) => name !== '.gitkeep' && name !== '_extracted').length;
}

function getSyncCapabilities() {
  return {
    igGraphConfigured: Boolean(process.env.IG_USER_ID && process.env.IG_ACCESS_TOKEN),
    fbGraphConfigured: Boolean(process.env.FB_PAGE_ID && process.env.FB_ACCESS_TOKEN),
    exportItemsPresent: countExportFiles(),
    instaloaderInstalled: commandExists('instaloader'),
    ytDlpInstalled: commandExists('yt-dlp'),
    autoSyncEnabled: String(process.env.AUTO_SYNC_ENABLED || 'false').toLowerCase() === 'true',
    cronSchedule: process.env.SOCIAL_SYNC_CRON || '0 */6 * * *'
  };
}

function computeCategoryCounts(posts = []) {
  const counts = {
    all: posts.length,
    official_events: 0,
    workshops: 0,
    outings: 0,
    club_life: 0,
    reels: 0,
    instagram: 0,
    facebook: 0,
    both: 0
  };
  for (const p of posts) {
    if (counts[p.category] !== undefined) counts[p.category] += 1;
    if (p.media_type === 'reel') counts.reels += 1;
    if (p.platform === 'instagram') counts.instagram += 1;
    else if (p.platform === 'facebook') counts.facebook += 1;
    else if (p.platform === 'both') counts.both += 1;
  }
  return counts;
}

function runSocialSync({ mode = 'auto', limit = 200, url = '' } = {}) {
  return new Promise((resolve, reject) => {
    if (isSyncing) {
      return reject(new Error('A social media sync is already running. Please wait.'));
    }
    isSyncing = true;

    const pyCmd = process.platform === 'win32' ? 'python' : 'python3';
    const args = [SYNC_SCRIPT, '--mode', String(mode), '--limit', String(limit)];
    if (url) args.push('--url', String(url));

    execFile(pyCmd, args, { cwd: ROOT_DIR, timeout: 300000, maxBuffer: 10 * 1024 * 1024 }, (err, stdout, stderr) => {
      isSyncing = false;
      if (err) {
        return reject(new Error(stderr || err.message || 'Social sync script failed.'));
      }
      try {
        const lines = String(stdout || '').trim().split(/\r?\n/);
        const lastLine = lines[lines.length - 1] || '{}';
        const report = JSON.parse(lastLine);
        resolve(report);
      } catch (parseErr) {
        resolve({ status: 'completed', rawOutput: stdout, warning: parseErr.message });
      }
    });
  });
}

function setCategoryOverride(sourceId, category) {
  if (!VALID_CATEGORIES.includes(category)) {
    throw new Error(`Invalid category. Allowed: ${VALID_CATEGORIES.join(', ')}`);
  }
  const store = readSocialStore();
  const post = (store.posts || []).find((p) => p.source_id === sourceId);
  if (!post) return null;

  store.categoryOverrides = store.categoryOverrides || {};
  store.categoryOverrides[sourceId] = category;
  post.category = category;
  writeSocialStore(store);
  return post;
}

function deleteSocialPost(sourceId) {
  const store = readSocialStore();
  const before = (store.posts || []).length;
  store.posts = (store.posts || []).filter((p) => p.source_id !== sourceId);
  if (store.posts.length === before) return false;
  store.meta.totalPosts = store.posts.length;
  writeSocialStore(store);
  return true;
}

module.exports = {
  readSocialStore,
  writeSocialStore,
  getSyncCapabilities,
  computeCategoryCounts,
  runSocialSync,
  setCategoryOverride,
  deleteSocialPost,
  getIsSyncing: () => isSyncing
};
