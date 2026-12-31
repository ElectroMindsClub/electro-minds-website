const fs = require('fs');
const path = require('path');
const { ROOT_DIR, DATA_FILE } = require('../config/paths');

const DATA_DIR = path.join(ROOT_DIR, 'data');
const REG_JSON_PATH = path.join(DATA_DIR, 'registrations.json');

const state = {
  lastPullAt: null,
  lastPushAt: null,
  lastError: null,
  pullInFlight: null,
  lastPullMs: 0,
  writeQueue: Promise.resolve()
};

const PULL_TTL_MS = 15000;

function getConfig() {
  return {
    gistId: (process.env.SYNC_GIST_ID || '').trim(),
    token: (process.env.SYNC_GIST_TOKEN || '').trim()
  };
}

function isCloudConfigured() {
  const { gistId, token } = getConfig();
  return Boolean(gistId && token);
}

function getCloudStatus() {
  const { gistId } = getConfig();
  return {
    configured: isCloudConfigured(),
    provider: 'Private GitHub Gist',
    gistId: gistId ? `${gistId.slice(0, 6)}...${gistId.slice(-4)}` : null,
    lastPullAt: state.lastPullAt,
    lastPushAt: state.lastPushAt,
    lastError: state.lastError
  };
}

async function pullFromCloud(force = false, onRegistrationsUpdated = null) {
  if (!isCloudConfigured()) return false;
  const now = Date.now();
  if (!force && now - state.lastPullMs < PULL_TTL_MS) return false;
  if (state.pullInFlight) return state.pullInFlight;

  const { gistId, token } = getConfig();
  state.pullInFlight = (async () => {
    try {
      const res = await fetch(`https://api.github.com/gists/${encodeURIComponent(gistId)}`, {
        headers: {
          Authorization: `Bearer ${token}`,
          Accept: 'application/vnd.github+json',
          'User-Agent': 'ElectroMindsClub-CloudStore/1.0'
        }
      });
      if (!res.ok) {
        throw new Error(`Cloud pull HTTP ${res.status}`);
      }
      const gist = await res.json();
      const files = gist.files || {};

      // Hydrate club-data.json if present & valid JSON
      if (files['club-data.json']) {
        let rawClub = files['club-data.json'].content;
        if (files['club-data.json'].truncated && files['club-data.json'].raw_url) {
          const rawRes = await fetch(files['club-data.json'].raw_url, {
            headers: { Authorization: `Bearer ${token}`, 'User-Agent': 'ElectroMindsClub-CloudStore/1.0' }
          });
          if (rawRes.ok) rawClub = await rawRes.text();
        }
        if (rawClub) {
          const parsed = JSON.parse(rawClub);
          if (parsed && parsed.club) {
            fs.mkdirSync(DATA_DIR, { recursive: true });
            fs.writeFileSync(DATA_FILE, JSON.stringify(parsed, null, 2), 'utf8');
          }
        }
      }

      // Hydrate registrations.json if present & valid JSON array
      if (files['registrations.json']) {
        let rawReg = files['registrations.json'].content;
        if (files['registrations.json'].truncated && files['registrations.json'].raw_url) {
          const rawRes = await fetch(files['registrations.json'].raw_url, {
            headers: { Authorization: `Bearer ${token}`, 'User-Agent': 'ElectroMindsClub-CloudStore/1.0' }
          });
          if (rawRes.ok) rawReg = await rawRes.text();
        }
        if (rawReg) {
          const parsedReg = JSON.parse(rawReg);
          if (Array.isArray(parsedReg)) {
            fs.mkdirSync(DATA_DIR, { recursive: true });
            fs.writeFileSync(REG_JSON_PATH, JSON.stringify(parsedReg, null, 2), 'utf8');
            if (typeof onRegistrationsUpdated === 'function') {
              onRegistrationsUpdated(parsedReg);
            }
          }
        }
      }

      state.lastPullMs = Date.now();
      state.lastPullAt = new Date().toISOString();
      state.lastError = null;
      return true;
    } catch (err) {
      state.lastError = err.message;
      console.error('[CloudStore] Pull failed:', err.message);
      return false;
    } finally {
      state.pullInFlight = null;
    }
  })();

  return state.pullInFlight;
}

function pushFileToCloud(filename, contentString) {
  if (!isCloudConfigured()) return Promise.resolve(false);
  const { gistId, token } = getConfig();

  state.writeQueue = state.writeQueue
    .then(async () => {
      const res = await fetch(`https://api.github.com/gists/${encodeURIComponent(gistId)}`, {
        method: 'PATCH',
        headers: {
          Authorization: `Bearer ${token}`,
          Accept: 'application/vnd.github+json',
          'Content-Type': 'application/json',
          'User-Agent': 'ElectroMindsClub-CloudStore/1.0'
        },
        body: JSON.stringify({
          files: {
            [filename]: { content: contentString }
          }
        })
      });
      if (!res.ok) {
        throw new Error(`Cloud push HTTP ${res.status}`);
      }
      state.lastPushAt = new Date().toISOString();
      state.lastPullMs = Date.now();
      state.lastError = null;
      return true;
    })
    .catch((err) => {
      state.lastError = err.message;
      console.error(`[CloudStore] Push (${filename}) failed:`, err.message);
      return false;
    });

  return state.writeQueue;
}

module.exports = {
  isCloudConfigured,
  getCloudStatus,
  pullFromCloud,
  pushFileToCloud
};
