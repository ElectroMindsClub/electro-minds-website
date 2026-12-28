const express = require('express');
const fs = require('fs');
const path = require('path');
const { readDB, writeDB } = require('../db/store');
const { requireAdminPin } = require('../middleware/auth');
const { upload } = require('../middleware/upload');
const { PUBLIC_DIR, MEDIA_CATEGORIES } = require('../config/paths');

const router = express.Router();

// ==========================================
// EVENTS (2022 - 2026 CHRONOLOGICAL ARCHIVE)
// ==========================================
router.get('/events', (req, res) => {
  let items = readDB().events || [];
  const { year, search } = req.query;
  if (year && year !== 'all') items = items.filter((e) => String(e.year) === String(year));
  if (search) {
    const q = String(search).toLowerCase();
    items = items.filter((e) =>
      `${e.title?.fr || ''} ${e.title?.en || ''} ${e.category || ''} ${e.location || ''}`.toLowerCase().includes(q)
    );
  }
  res.json(items);
});

router.post('/events', requireAdminPin, (req, res) => {
  const db = readDB();
  const { title, date, location, category, summary, instagramUrl, participants, photos, highlights } = req.body || {};
  if (!title || !date) return res.status(400).json({ error: 'Title and date are required.' });
  const year = String(date).slice(0, 4);
  const photoList = Array.isArray(photos) && photos.length ? photos : ['/images/events/event-robotics-expo.svg'];
  const item = {
    id: `ev-${Date.now()}`,
    year,
    date,
    title: typeof title === 'object' ? title : { fr: title, en: title, ar: title },
    location: location || 'Universite BBA, Bordj Bou Arreridj',
    category: category || 'Event',
    participants: Number(participants) || 80,
    instagramUrl: instagramUrl || '',
    cover: photoList[0],
    photos: photoList,
    summary: typeof summary === 'object' ? summary : { fr: summary || '', en: summary || '', ar: summary || '' },
    highlights: Array.isArray(highlights)
      ? highlights
      : String(highlights || '')
          .split(',')
          .map((s) => s.trim())
          .filter(Boolean)
  };
  db.events.unshift(item);
  db.statistics.kpis.eventsHosted += 1;
  writeDB(db);
  res.status(201).json(item);
});

router.delete('/events/:id', requireAdminPin, (req, res) => {
  const db = readDB();
  const before = (db.events || []).length;
  db.events = (db.events || []).filter((e) => e.id !== req.params.id);
  if (db.events.length === before) return res.status(404).json({ error: 'Event not found.' });
  writeDB(db);
  res.json({ deleted: true, id: req.params.id });
});

// ==========================================
// BOOTCAMPS (ARCHIVED TRACKS)
// ==========================================
router.get('/bootcamps', (req, res) => {
  let items = readDB().bootcamps || [];
  if (req.query.year && req.query.year !== 'all') {
    items = items.filter((b) => String(b.year) === String(req.query.year));
  }
  res.json(items);
});

router.post('/bootcamps', requireAdminPin, (req, res) => {
  const db = readDB();
  const { title, date, duration, location, category, level, participants, summary, instagramUrl, photos, highlights } = req.body || {};
  if (!title || !date) return res.status(400).json({ error: 'Title and date are required.' });
  const photoList = Array.isArray(photos) && photos.length ? photos : ['/images/bootcamps/bootcamp-embedded.svg'];
  const item = {
    id: `bc-${Date.now()}`,
    year: String(date).slice(0, 4),
    date,
    duration: duration || '3 Days',
    location: location || 'Labo Electro Minds, Univ-BBA',
    category: category || 'Embedded & Robotics',
    level: level || 'All Levels',
    participants: Number(participants) || 35,
    instagramUrl: instagramUrl || '',
    title: typeof title === 'object' ? title : { fr: title, en: title, ar: title },
    summary: typeof summary === 'object' ? summary : { fr: summary || '', en: summary || '', ar: summary || '' },
    cover: photoList[0],
    photos: photoList,
    highlights: Array.isArray(highlights)
      ? highlights
      : String(highlights || '')
          .split(',')
          .map((s) => s.trim())
          .filter(Boolean)
  };
  db.bootcamps.unshift(item);
  db.statistics.kpis.bootcampsRun += 1;
  writeDB(db);
  res.status(201).json(item);
});

router.put('/bootcamps/:id', requireAdminPin, (req, res) => {
  const db = readDB();
  const item = (db.bootcamps || []).find((b) => b.id === req.params.id);
  if (!item) return res.status(404).json({ error: 'Bootcamp not found.' });
  const { title, location, duration, summary, highlights } = req.body || {};
  if (title !== undefined) item.title = { fr: title, en: title, ar: title };
  if (location !== undefined) item.location = String(location).trim();
  if (duration !== undefined) item.duration = String(duration).trim();
  if (summary !== undefined) item.summary = { fr: summary, en: summary, ar: summary };
  if (highlights !== undefined) {
    item.highlights = Array.isArray(highlights)
      ? highlights
      : String(highlights).split('\n').map((s) => s.trim()).filter(Boolean);
  }
  writeDB(db);
  res.json(item);
});

router.delete('/bootcamps/:id', requireAdminPin, (req, res) => {
  const db = readDB();
  const before = (db.bootcamps || []).length;
  db.bootcamps = (db.bootcamps || []).filter((b) => b.id !== req.params.id);
  if (db.bootcamps.length === before) return res.status(404).json({ error: 'Bootcamp not found.' });
  writeDB(db);
  res.json({ deleted: true, id: req.params.id });
});

// ==========================================
// WEEKLY WORKSHOPS (INSTAGRAM ARCHIVE PATH)
// ==========================================
router.get('/weekly-workshops', (req, res) => {
  let items = readDB().weeklyWorkshops || [];
  const { season, search } = req.query;
  if (season && season !== 'all') items = items.filter((w) => String(w.season) === String(season));
  if (search) {
    const q = String(search).toLowerCase();
    items = items.filter((w) =>
      `${w.title?.fr || ''} ${w.title?.en || ''} ${w.topic || ''} ${w.episode || ''}`.toLowerCase().includes(q)
    );
  }
  res.json(items);
});

router.post('/weekly-workshops', requireAdminPin, (req, res) => {
  const db = readDB();
  const { title, date, season, episode, topic, mentor, location, summary, instagramUrl, photos } = req.body || {};
  if (!title || !date) return res.status(400).json({ error: 'Title and date are required.' });
  const photoList = Array.isArray(photos) && photos.length ? photos : ['/images/workshops/workshop-pcb.svg'];
  const item = {
    id: `ww-${Date.now()}`,
    year: String(date).slice(0, 4),
    season: season || '2025/2026',
    episode: episode || `WW-${String((db.weeklyWorkshops || []).length + 1).padStart(2, '0')}`,
    date,
    topic: topic || 'Electronics',
    mentor: mentor || 'Electro Minds Technical Team',
    location: location || 'Electronics Faculty Top Floor, Univ-BBA',
    instagramUrl: instagramUrl || '',
    title: typeof title === 'object' ? title : { fr: title, en: title, ar: title },
    summary: typeof summary === 'object' ? summary : { fr: summary || '', en: summary || '', ar: summary || '' },
    cover: photoList[0],
    photos: photoList
  };
  db.weeklyWorkshops.unshift(item);
  db.statistics.kpis.workshopsDelivered += 1;
  writeDB(db);
  res.status(201).json(item);
});

// ==========================================
// OUTINGS & SCIENTIFIC FIELD TRIPS
// ==========================================
router.get('/outings', (req, res) => {
  let items = readDB().outings || [];
  if (req.query.year && req.query.year !== 'all') {
    items = items.filter((o) => String(o.year) === String(req.query.year));
  }
  res.json(items);
});

router.post('/outings', requireAdminPin, (req, res) => {
  const db = readDB();
  const { title, date, destination, city, participants, summary, instagramUrl, photos, highlights } = req.body || {};
  if (!title || !date) return res.status(400).json({ error: 'Title and date are required.' });
  const photoList = Array.isArray(photos) && photos.length ? photos : ['/images/outings/industrial-outing.svg'];
  const item = {
    id: `out-${Date.now()}`,
    year: String(date).slice(0, 4),
    date,
    destination: destination || 'Industrial Hub',
    city: city || 'Bordj Bou Arreridj',
    participants: Number(participants) || 40,
    instagramUrl: instagramUrl || '',
    title: typeof title === 'object' ? title : { fr: title, en: title, ar: title },
    summary: typeof summary === 'object' ? summary : { fr: summary || '', en: summary || '', ar: summary || '' },
    cover: photoList[0],
    photos: photoList,
    highlights: Array.isArray(highlights)
      ? highlights
      : String(highlights || '')
          .split(',')
          .map((s) => s.trim())
          .filter(Boolean)
  };
  db.outings.unshift(item);
  db.statistics.kpis.outingsOrganized = (db.statistics.kpis.outingsOrganized || 0) + 1;
  writeDB(db);
  res.status(201).json(item);
});

router.put('/outings/:id', requireAdminPin, (req, res) => {
  const db = readDB();
  const item = (db.outings || []).find((o) => o.id === req.params.id);
  if (!item) return res.status(404).json({ error: 'Trip not found.' });
  const { company, location, summary, highlights } = req.body || {};
  if (company !== undefined) {
    item.company = String(company).trim();
    item.title = { fr: item.company, en: item.company, ar: item.company };
  }
  if (location !== undefined) item.location = String(location).trim();
  if (summary !== undefined) item.summary = { fr: summary, en: summary, ar: summary };
  if (highlights !== undefined) {
    item.highlights = Array.isArray(highlights)
      ? highlights
      : String(highlights).split('\n').map((s) => s.trim()).filter(Boolean);
  }
  writeDB(db);
  res.json(item);
});

router.delete('/outings/:id', requireAdminPin, (req, res) => {
  const db = readDB();
  const before = (db.outings || []).length;
  db.outings = (db.outings || []).filter((o) => o.id !== req.params.id);
  if (db.outings.length === before) return res.status(404).json({ error: 'Trip not found.' });
  writeDB(db);
  res.json({ deleted: true, id: req.params.id });
});

// ==========================================
// MEMBERS OF THE MONTH
// ==========================================
router.get('/members-of-month', (req, res) => {
  let items = readDB().membersOfMonth || [];
  if (req.query.year && req.query.year !== 'all') {
    items = items.filter((m) => String(m.year) === String(req.query.year));
  }
  res.json(items);
});

router.post('/members-of-month', requireAdminPin, (req, res) => {
  const db = readDB();
  const { name, month, year, department, role, achievement, photo, instagramUrl } = req.body || {};
  if (!name || !month) return res.status(400).json({ error: 'Name and month are required.' });
  const item = {
    id: `mom-${Date.now()}`,
    name: String(name).trim(),
    month: String(month).trim(),
    year: String(year || new Date().getFullYear()),
    department: department || 'Embedded Systems',
    role: role || 'Active Member',
    achievement: typeof achievement === 'object' ? achievement : { fr: achievement || '', en: achievement || '', ar: achievement || '' },
    photo: photo || '/images/members/member-spotlight.svg',
    instagramUrl: instagramUrl || ''
  };
  db.membersOfMonth.unshift(item);
  writeDB(db);
  res.status(201).json(item);
});

// ==========================================
// PROJECTS (ALL GITHUB REPOS + PHOTOS)
// ==========================================
router.get('/projects', (_req, res) => {
  res.json(readDB().projects || []);
});

// ==========================================
// ORGANIZED PHOTOS + MULTI-PHOTO INSTAGRAM IMPORTER
// ==========================================
router.get('/photos', (req, res) => {
  let photos = readDB().photos || [];
  const { album, year, search } = req.query;
  if (album && album !== 'all') photos = photos.filter((p) => p.album === album);
  if (year && year !== 'all') photos = photos.filter((p) => String(p.year) === String(year));
  if (search) {
    const q = String(search).toLowerCase();
    photos = photos.filter((p) =>
      `${p.title || ''} ${p.caption || ''} ${p.albumLabel || ''} ${p.pathTag || ''}`.toLowerCase().includes(q)
    );
  }
  res.json(photos);
});

// Upload 1 or multiple photos directly into the right category folder on disk (Admin only)
router.post('/photos/upload', requireAdminPin, upload.array('photos', 20), (req, res) => {
  const db = readDB();
  const files = req.files || [];
  if (!files.length) return res.status(400).json({ error: 'No image files uploaded.' });

  const rawAlbum = String(req.body.album || 'events').toLowerCase();
  const cat = MEDIA_CATEGORIES[rawAlbum] ? rawAlbum : 'events';
  const catMeta = MEDIA_CATEGORIES[cat];
  const dateStr = req.body.date || new Date().toISOString().slice(0, 10);
  const year = dateStr.slice(0, 4);
  const instagramUrl = (req.body.instagramUrl || '').trim();
  const baseTitle = (req.body.title || 'Electro Minds Club Photo').trim();
  const caption = (req.body.caption || 'Electro Minds Club — Universite BBA').trim();
  const credit = (req.body.credit || 'Electro Minds Media Team').trim();

  const created = files.map((file, idx) => {
    const photo = {
      id: `ph-${Date.now()}-${idx}`,
      title: files.length > 1 ? `${baseTitle} (${idx + 1})` : baseTitle,
      album: cat,
      albumLabel: catMeta.label.fr,
      pathTag: `/uploads/${catMeta.folder}/`,
      year,
      date: dateStr,
      url: `/uploads/${catMeta.folder}/${file.filename}`,
      instagramUrl,
      caption,
      credit
    };
    db.photos.unshift(photo);
    return photo;
  });

  // Optionally also attach as a structured record in the matching server section!
  if (req.body.createPost === 'true') {
    const urls = created.map((c) => c.url);
    if (cat === 'weekly-workshops') {
      db.weeklyWorkshops.unshift({
        id: `ww-${Date.now()}`,
        year,
        season: `${Number(year) - 1}/${year}`,
        episode: `WW-${String(db.weeklyWorkshops.length + 1).padStart(2, '0')}`,
        date: dateStr,
        topic: req.body.topic || 'Workshop',
        mentor: credit,
        location: req.body.location || 'Electronics Faculty Top Floor, Univ-BBA',
        instagramUrl,
        title: { fr: baseTitle, en: baseTitle, ar: baseTitle },
        summary: { fr: caption, en: caption, ar: caption },
        cover: urls[0],
        photos: urls
      });
    } else if (cat === 'events') {
      db.events.unshift({
        id: `ev-${Date.now()}`,
        year,
        date: dateStr,
        location: req.body.location || 'Universite BBA',
        category: req.body.topic || 'Event',
        participants: Number(req.body.participants) || 80,
        instagramUrl,
        title: { fr: baseTitle, en: baseTitle, ar: baseTitle },
        summary: { fr: caption, en: caption, ar: caption },
        cover: urls[0],
        photos: urls,
        highlights: []
      });
    } else if (cat === 'outings') {
      db.outings.unshift({
        id: `out-${Date.now()}`,
        year,
        date: dateStr,
        destination: req.body.location || 'Scientific Outing',
        city: req.body.topic || 'Bordj Bou Arreridj',
        participants: Number(req.body.participants) || 40,
        instagramUrl,
        title: { fr: baseTitle, en: baseTitle, ar: baseTitle },
        summary: { fr: caption, en: caption, ar: caption },
        cover: urls[0],
        photos: urls,
        highlights: []
      });
    } else if (cat === 'bootcamps') {
      db.bootcamps.unshift({
        id: `bc-${Date.now()}`,
        year,
        date: dateStr,
        duration: req.body.topic || '3 Days',
        location: req.body.location || 'Labo Electro Minds, Univ-BBA',
        category: 'Bootcamp',
        level: 'All Levels',
        participants: Number(req.body.participants) || 40,
        instagramUrl,
        title: { fr: baseTitle, en: baseTitle, ar: baseTitle },
        summary: { fr: caption, en: caption, ar: caption },
        cover: urls[0],
        photos: urls,
        highlights: []
      });
    } else if (cat === 'members-of-month') {
      db.membersOfMonth.unshift({
        id: `mom-${Date.now()}`,
        name: baseTitle,
        month: dateStr,
        year,
        department: req.body.topic || 'Technical Cell',
        role: req.body.location || 'Member of the Month',
        achievement: { fr: caption, en: caption, ar: caption },
        photo: urls[0],
        instagramUrl
      });
    }
  }

  writeDB(db);
  res.status(201).json({ count: created.length, folder: `/uploads/${catMeta.folder}/`, photos: created });
});

router.delete('/photos/:id', requireAdminPin, (req, res) => {
  const db = readDB();
  const target = db.photos.find((p) => p.id === req.params.id);
  if (!target) return res.status(404).json({ error: 'Photo not found.' });

  if (target.url && target.url.startsWith('/uploads/')) {
    const filePath = path.join(PUBLIC_DIR, target.url);
    if (fs.existsSync(filePath)) {
      try { fs.unlinkSync(filePath); } catch (_) {}
    }
  }
  db.photos = db.photos.filter((p) => p.id !== req.params.id);
  writeDB(db);
  res.json({ deleted: true, id: req.params.id });
});

module.exports = router;
