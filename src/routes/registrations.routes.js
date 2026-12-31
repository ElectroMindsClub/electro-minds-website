const express = require('express');
const fs = require('fs');
const { requireAdminPin } = require('../middleware/auth');
const { pullFromCloud } = require('../services/cloudStore.service');
const {
  REG_CSV_PATH,
  readRegistrations,
  addRegistration,
  deleteRegistration,
  writeOrganizedCsv
} = require('../services/registrations.service');

const router = express.Router();

// Admin-only: Get organized registration list + summary by year & specialty
router.get('/', requireAdminPin, async (_req, res) => {
  await pullFromCloud(false, writeOrganizedCsv);
  const items = readRegistrations();
  const byYear = {};
  const bySpecialty = {};
  items.forEach((r) => {
    byYear[r.studyYear] = (byYear[r.studyYear] || 0) + 1;
    bySpecialty[r.specialty] = (bySpecialty[r.specialty] || 0) + 1;
  });
  res.json({
    total: items.length,
    csvPath: '/api/registrations/export.csv',
    serverCsvFile: 'data/electro-minds-registrations.csv',
    byYear,
    bySpecialty,
    items
  });
});

// Public: Submit a new member registration -> automatically saves & organizes CSV sheet
router.post('/', (req, res) => {
  const { fullName, studyYear, specialty, softSkills, email, phone } = req.body || {};
  if (!fullName || !studyYear || !specialty) {
    return res.status(400).json({ error: 'Full Name, Year of Study, and Specialty are required.' });
  }
  const result = addRegistration({ fullName, studyYear, specialty, softSkills, email, phone });
  res.status(201).json({
    saved: true,
    id: result.entry.id,
    fullName: result.entry.fullName
  });
});

// Admin-only: Download the automatically organized CSV sheet (header auth only — no password in URLs)
router.get('/export.csv', requireAdminPin, async (_req, res) => {
  await pullFromCloud(false, writeOrganizedCsv);
  const items = readRegistrations();
  if (!fs.existsSync(REG_CSV_PATH)) writeOrganizedCsv(items);
  res.setHeader('Content-Type', 'text/csv; charset=utf-8');
  res.setHeader('Content-Disposition', 'attachment; filename="electro-minds-registrations.csv"');
  res.sendFile(REG_CSV_PATH);
});

// Admin-only: Delete registration -> automatically updates CSV sheet
router.delete('/:id', requireAdminPin, (req, res) => {
  const ok = deleteRegistration(req.params.id);
  if (!ok) return res.status(404).json({ error: 'Registration not found.' });
  res.json({ deleted: true, id: req.params.id });
});

module.exports = router;
