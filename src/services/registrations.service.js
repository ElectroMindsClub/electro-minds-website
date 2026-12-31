const fs = require('fs');
const path = require('path');
const { ROOT_DIR } = require('../config/paths');
const { pushFileToCloud } = require('./cloudStore.service');
const DATA_DIR = path.join(ROOT_DIR, 'data');

const REG_JSON_PATH = path.join(DATA_DIR, 'registrations.json');
const REG_CSV_PATH = path.join(DATA_DIR, 'electro-minds-registrations.csv');

const YEAR_ORDER = [
  '1st Year (L1)',
  '2nd Year (L2)',
  '3rd Year (L3)',
  'Master 1 (M1)',
  'Master 2 (M2)',
  '1st Year Engineer',
  '2nd Year Engineer',
  '3rd Year Engineer',
  '4th Year Engineer',
  '5th Year Engineer',
  'PhD / Doctorate'
];

function yearRank(y) {
  const idx = YEAR_ORDER.findIndex((x) => x.toLowerCase() === String(y || '').toLowerCase());
  return idx === -1 ? 99 : idx;
}

function sortRegistrations(list) {
  return [...list].sort((a, b) => {
    const yr = yearRank(a.studyYear) - yearRank(b.studyYear);
    if (yr !== 0) return yr;
    const sp = String(a.specialty || '').localeCompare(String(b.specialty || ''), 'en', { sensitivity: 'base' });
    if (sp !== 0) return sp;
    return String(a.fullName || '').localeCompare(String(b.fullName || ''), 'en', { sensitivity: 'base' });
  });
}

function csvCell(val) {
  const s = String(val == null ? '' : val).replace(/\r?\n/g, ' ').trim();
  if (/[",]/.test(s)) return `"${s.replace(/"/g, '""')}"`;
  return s;
}

function writeOrganizedCsv(list) {
  const sorted = sortRegistrations(list);
  const header = ['No', 'Registered At', 'Full Name', 'Year of Study', 'Specialty', 'Soft Skills', 'Email', 'Phone'];
  const rows = sorted.map((r, i) => [
    i + 1,
    r.createdAt || '',
    r.fullName || '',
    r.studyYear || '',
    r.specialty || '',
    Array.isArray(r.softSkills) ? r.softSkills.join(' | ') : String(r.softSkills || ''),
    r.email || '',
    r.phone || ''
  ]);
  const csvBody = [header, ...rows].map((row) => row.map(csvCell).join(',')).join('\r\n') + '\r\n';
  fs.mkdirSync(DATA_DIR, { recursive: true });
  // UTF-8 BOM so Microsoft Excel & Google Sheets open columns cleanly
  fs.writeFileSync(REG_CSV_PATH, '\uFEFF' + csvBody, 'utf8');
  return REG_CSV_PATH;
}

function readRegistrations() {
  if (!fs.existsSync(REG_JSON_PATH)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
    fs.writeFileSync(REG_JSON_PATH, '[]', 'utf8');
    writeOrganizedCsv([]);
    return [];
  }
  try {
    const parsed = JSON.parse(fs.readFileSync(REG_JSON_PATH, 'utf8'));
    return sortRegistrations(Array.isArray(parsed) ? parsed : []);
  } catch (_) {
    return [];
  }
}

function saveRegistrations(list) {
  const sorted = sortRegistrations(list);
  fs.mkdirSync(DATA_DIR, { recursive: true });
  const serialized = JSON.stringify(sorted, null, 2);
  fs.writeFileSync(REG_JSON_PATH, serialized, 'utf8');
  writeOrganizedCsv(sorted);
  // Persist immediately to private Cloud Gist so registrations survive every Render redeploy
  pushFileToCloud('registrations.json', serialized);
  return sorted;
}

function addRegistration({ fullName, studyYear, specialty, softSkills, email, phone }) {
  const list = readRegistrations();
  const skillsArr = Array.isArray(softSkills)
    ? softSkills.map((s) => String(s).trim()).filter(Boolean)
    : String(softSkills || '')
        .split(/[,|;]/)
        .map((s) => s.trim())
        .filter(Boolean);

  const entry = {
    id: `reg-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
    fullName: String(fullName).trim(),
    studyYear: String(studyYear).trim(),
    specialty: String(specialty).trim(),
    softSkills: skillsArr,
    email: String(email || '').trim(),
    phone: String(phone || '').trim(),
    createdAt: new Date().toISOString().slice(0, 19).replace('T', ' ')
  };

  list.push(entry);
  const sorted = saveRegistrations(list);
  return { entry, total: sorted.length, csvFile: 'data/electro-minds-registrations.csv' };
}

function deleteRegistration(id) {
  const list = readRegistrations();
  const next = list.filter((r) => r.id !== id);
  if (next.length === list.length) return false;
  saveRegistrations(next);
  return true;
}

module.exports = {
  REG_CSV_PATH,
  readRegistrations,
  addRegistration,
  deleteRegistration,
  writeOrganizedCsv
};
