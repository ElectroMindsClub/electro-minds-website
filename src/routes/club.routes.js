const express = require('express');
const { readDB, writeDB, computeLiveStats } = require('../db/store');
const { requireAdminPin, verifyAdminPassword, isRateLimited, recordFailure, clearFailures } = require('../middleware/auth');
const { readSocialStore } = require('../services/socialSync.service');
const { pullFromCloud, getCloudStatus } = require('../services/cloudStore.service');
const { writeOrganizedCsv } = require('../services/registrations.service');

const router = express.Router();

router.get('/health', (_req, res) => {
  const db = readDB();
  const socialStore = readSocialStore();
  res.json({
    status: 'online',
    club: db.club.name,
    uptimeSeconds: Math.floor(process.uptime()),
    timestamp: new Date().toISOString(),
    routes: [
      '/api/overview',
      '/api/socials',
      '/api/social/posts',
      '/api/social/status',
      '/api/social/sync',
      '/api/events',
      '/api/competitions',
      '/api/bootcamps',
      '/api/weekly-workshops',
      '/api/outings',
      '/api/members-of-month',
      '/api/projects',
      '/api/photos',
      '/api/statistics'
    ],
    counts: {
      socials: db.socials.length,
      syncedSocialPosts: (socialStore.posts || []).length,
      events: db.events.length,
      competitions: (db.competitions || []).length,
      bootcamps: db.bootcamps.length,
      weeklyWorkshops: db.weeklyWorkshops.length,
      outings: db.outings.length,
      membersOfMonth: db.membersOfMonth.length,
      projects: db.projects.length,
      photos: db.photos.length
    }
  });
});

router.get('/overview', async (_req, res) => {
  await pullFromCloud(false, writeOrganizedCsv);
  const db = readDB();
  const { adminPin, ...publicClub } = db.club;
  res.json({
    club: publicClub,
    boardMembers: db.boardMembers || [],
    vipMembers: db.vipMembers || [],
    socials: db.socials || [],
    events: db.events || [],
    competitions: db.competitions || [],
    bootcamps: db.bootcamps || [],
    weeklyWorkshops: db.weeklyWorkshops || [],
    outings: db.outings || [],
    membersOfMonth: db.membersOfMonth || [],
    projects: db.projects || [],
    photos: db.photos || [],
    portalLinks: db.portalLinks || {
      registrationsDescription: 'Fill in your details below to join Electro Minds Club. Your registration is securely recorded and organized for the club administration.',
      recruitmentsDescription: 'Learn about our recruited Soft Skills Staff and the official procedure to upgrade from Active Member to VIP Member.',
      registrationsLinks: [],
      recruitmentsLinks: []
    },
    statistics: computeLiveStats(db)
  });
});

router.post('/admin/verify', (req, res) => {
  if (isRateLimited(req)) {
    return res.status(429).json({ authorized: false, error: 'Too many failed attempts. Try again later.' });
  }
  const { pin, password } = req.body || {};
  const candidate = String(password || pin || '');
  if (verifyAdminPassword(candidate)) {
    clearFailures(req);
    return res.json({ authorized: true });
  }
  recordFailure(req);
  return res.status(401).json({ authorized: false, error: 'Incorrect administrator password.' });
});

router.get('/admin/cloud-status', requireAdminPin, (_req, res) => {
  res.json(getCloudStatus());
});

router.post('/admin/cloud-sync', requireAdminPin, async (_req, res) => {
  const pulled = await pullFromCloud(true, writeOrganizedCsv);
  res.json({ synced: pulled, status: getCloudStatus() });
});

router.get('/club', (_req, res) => {
  const db = readDB();
  const { adminPin, ...publicClub } = db.club;
  res.json(publicClub);
});

router.put('/club', requireAdminPin, (req, res) => {
  const db = readDB();
  const fields = ['name', 'motto', 'university', 'location', 'email', 'phone', 'foundedYear'];
  fields.forEach((f) => {
    if (req.body[f] !== undefined) db.club[f] = req.body[f];
  });
  writeDB(db);
  const { adminPin, ...publicClub } = db.club;
  res.json({ updated: true, club: publicClub });
});

// Competitions CRUD
router.get('/competitions', (_req, res) => {
  res.json(readDB().competitions || []);
});

router.post('/competitions', requireAdminPin, (req, res) => {
  const db = readDB();
  const { number, wilaya, thematic, date, summary } = req.body || {};
  if (!wilaya || !thematic) return res.status(400).json({ error: 'Wilaya and Thematic are required.' });
  db.competitions = db.competitions || [];
  const nextNum = number || String(db.competitions.length + 1).padStart(2, '0');
  const item = {
    id: `comp-${Date.now()}`,
    number: String(nextNum).trim(),
    wilaya: String(wilaya).trim(),
    thematic: String(thematic).trim(),
    date: String(date || '').trim(),
    location: String(wilaya).trim(),
    category: 'National Competition',
    title: { fr: `${nextNum} — ${thematic} (${wilaya})`, en: `${nextNum} — ${thematic} (${wilaya})`, ar: `${nextNum} — ${thematic} (${wilaya})` },
    summary: { fr: summary || '', en: summary || '', ar: summary || '' },
    cover: '',
    photos: []
  };
  db.competitions.push(item);
  writeDB(db);
  res.status(201).json(item);
});

router.put('/competitions/:id', requireAdminPin, (req, res) => {
  const db = readDB();
  const item = (db.competitions || []).find((c) => c.id === req.params.id);
  if (!item) return res.status(404).json({ error: 'Competition not found.' });
  const { number, wilaya, thematic, date, summary } = req.body || {};
  if (number !== undefined) item.number = String(number).trim();
  if (wilaya !== undefined) { item.wilaya = String(wilaya).trim(); item.location = item.wilaya; }
  if (thematic !== undefined) item.thematic = String(thematic).trim();
  if (date !== undefined) item.date = String(date).trim();
  if (summary !== undefined) item.summary = { fr: summary, en: summary, ar: summary };
  item.title = { fr: `${item.number} — ${item.thematic} (${item.wilaya})`, en: `${item.number} — ${item.thematic} (${item.wilaya})`, ar: `${item.number} — ${item.thematic} (${item.wilaya})` };
  writeDB(db);
  res.json(item);
});

router.delete('/competitions/:id', requireAdminPin, (req, res) => {
  const db = readDB();
  const before = (db.competitions || []).length;
  db.competitions = (db.competitions || []).filter((c) => c.id !== req.params.id);
  if (db.competitions.length === before) return res.status(404).json({ error: 'Competition not found.' });
  writeDB(db);
  res.json({ deleted: true, id: req.params.id });
});

// Executive Board CRUD
router.post('/board', requireAdminPin, (req, res) => {
  const db = readDB();
  const { role, name, department } = req.body || {};
  if (!role || !name) return res.status(400).json({ error: 'Role and Name are required.' });
  db.boardMembers = db.boardMembers || [];
  const item = { role: String(role).trim(), name: String(name).trim(), department: String(department || 'Executive Board').trim() };
  db.boardMembers.push(item);
  writeDB(db);
  res.status(201).json(item);
});

router.put('/board/:idx', requireAdminPin, (req, res) => {
  const db = readDB();
  const i = Number(req.params.idx);
  if (!db.boardMembers || Number.isNaN(i) || i < 0 || i >= db.boardMembers.length) {
    return res.status(404).json({ error: 'Board member not found.' });
  }
  const { role, name, department } = req.body || {};
  if (role !== undefined) db.boardMembers[i].role = String(role).trim();
  if (name !== undefined) db.boardMembers[i].name = String(name).trim();
  if (department !== undefined) db.boardMembers[i].department = String(department).trim();
  writeDB(db);
  res.json(db.boardMembers[i]);
});

router.delete('/board/:idx', requireAdminPin, (req, res) => {
  const db = readDB();
  const i = Number(req.params.idx);
  if (!db.boardMembers || Number.isNaN(i) || i < 0 || i >= db.boardMembers.length) {
    return res.status(404).json({ error: 'Board member not found.' });
  }
  db.boardMembers.splice(i, 1);
  writeDB(db);
  res.json({ deleted: true, idx: i });
});

// VIP Members CRUD
router.post('/vips', requireAdminPin, (req, res) => {
  const db = readDB();
  const { name } = req.body || {};
  if (!name) return res.status(400).json({ error: 'VIP member name is required.' });
  db.vipMembers = db.vipMembers || [];
  const item = { name: String(name).trim() };
  db.vipMembers.push(item);
  writeDB(db);
  res.status(201).json(item);
});

router.delete('/vips/:idx', requireAdminPin, (req, res) => {
  const db = readDB();
  const i = Number(req.params.idx);
  if (!db.vipMembers || Number.isNaN(i) || i < 0 || i >= db.vipMembers.length) {
    return res.status(404).json({ error: 'VIP member not found.' });
  }
  db.vipMembers.splice(i, 1);
  writeDB(db);
  res.json({ deleted: true, idx: i });
});

// Portal Links & Descriptions (Registrations & Recruitments — Admin Managed)
function ensurePortalLinks(db) {
  if (!db.portalLinks) {
    db.portalLinks = {
      registrationsDescription: 'Fill in your details below to join Electro Minds Club. Your registration is securely recorded and organized for the club administration.',
      recruitmentsDescription: 'Learn about our recruited Soft Skills Staff and the official procedure to upgrade from Active Member to VIP Member.',
      registrationsLinks: [],
      recruitmentsLinks: []
    };
  }
  return db.portalLinks;
}

router.get('/portal-links', (_req, res) => {
  res.json(ensurePortalLinks(readDB()));
});

router.put('/portal-links/descriptions', requireAdminPin, (req, res) => {
  const db = readDB();
  const pl = ensurePortalLinks(db);
  const { registrationsDescription, recruitmentsDescription } = req.body || {};
  if (registrationsDescription !== undefined) pl.registrationsDescription = String(registrationsDescription).trim();
  if (recruitmentsDescription !== undefined) pl.recruitmentsDescription = String(recruitmentsDescription).trim();
  writeDB(db);
  res.json(pl);
});

router.post('/portal-links', requireAdminPin, (req, res) => {
  const db = readDB();
  const pl = ensurePortalLinks(db);
  const { section, title, url, description } = req.body || {};
  if (!title || !url) return res.status(400).json({ error: 'Link title and URL are required.' });
  const key = section === 'recruitments' ? 'recruitmentsLinks' : 'registrationsLinks';
  const item = {
    id: `lnk-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
    title: String(title).trim(),
    url: String(url).trim(),
    description: String(description || '').trim()
  };
  pl[key] = pl[key] || [];
  pl[key].push(item);
  writeDB(db);
  res.status(201).json(item);
});

router.delete('/portal-links/:section/:id', requireAdminPin, (req, res) => {
  const db = readDB();
  const pl = ensurePortalLinks(db);
  const key = req.params.section === 'recruitments' ? 'recruitmentsLinks' : 'registrationsLinks';
  const before = (pl[key] || []).length;
  pl[key] = (pl[key] || []).filter((l) => l.id !== req.params.id);
  if (pl[key].length === before) return res.status(404).json({ error: 'Link not found.' });
  writeDB(db);
  res.json({ deleted: true, id: req.params.id });
});

// Social Networks
router.get('/socials', (_req, res) => {
  res.json(readDB().socials || []);
});

router.post('/socials', requireAdminPin, (req, res) => {
  const db = readDB();
  const { platform, handle, url, followers, description, accent, icon } = req.body || {};
  if (!platform || !url) return res.status(400).json({ error: 'Platform and URL are required.' });
  const item = {
    id: `soc-${Date.now()}`,
    platform: String(platform).trim(),
    handle: String(handle || platform).trim(),
    url: String(url).trim(),
    followers: String(followers || 'Active').trim(),
    metricLabel: { fr: 'Communaute', en: 'Community', ar: 'المجتمع' },
    description: {
      fr: description || `Suivez Electro Minds Club sur ${platform}.`,
      en: description || `Follow Electro Minds Club on ${platform}.`,
      ar: description || `تابع نادي Electro Minds على ${platform}.`
    },
    accent: accent || '#38BDF8',
    icon: String(icon || platform).toLowerCase(),
    active: true
  };
  db.socials.push(item);
  writeDB(db);
  res.status(201).json(item);
});

router.delete('/socials/:id', requireAdminPin, (req, res) => {
  const db = readDB();
  const before = db.socials.length;
  db.socials = db.socials.filter((s) => s.id !== req.params.id);
  if (db.socials.length === before) return res.status(404).json({ error: 'Social link not found.' });
  writeDB(db);
  res.json({ deleted: true, id: req.params.id });
});

// Statistics
router.get('/statistics', (_req, res) => {
  res.json(computeLiveStats(readDB()));
});

router.put('/statistics', requireAdminPin, (req, res) => {
  const db = readDB();
  const { kpis } = req.body || {};
  if (kpis && typeof kpis === 'object') {
    for (const [k, v] of Object.entries(kpis)) {
      if (k in db.statistics.kpis && !Number.isNaN(Number(v))) {
        db.statistics.kpis[k] = Number(v);
      }
    }
  }
  writeDB(db);
  res.json(computeLiveStats(db));
});

module.exports = router;
