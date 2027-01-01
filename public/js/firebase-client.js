// Firebase Web SDK (v11 Modular) — Electro Minds Club (electro-minds-club-bba)
import { initializeApp } from 'https://www.gstatic.com/firebasejs/11.1.0/firebase-app.js';
import {
  getFirestore,
  doc,
  getDoc,
  setDoc,
  collection,
  addDoc,
  getDocs,
  deleteDoc
} from 'https://www.gstatic.com/firebasejs/11.1.0/firebase-firestore.js';
import {
  getAuth,
  signInWithEmailAndPassword,
  signOut,
  onAuthStateChanged
} from 'https://www.gstatic.com/firebasejs/11.1.0/firebase-auth.js';

const firebaseConfig = {
  projectId: 'electro-minds-club-bba',
  appId: '1:337441105646:web:420afeef7a9907dd9c35ff',
  storageBucket: 'electro-minds-club-bba.firebasestorage.app',
  apiKey: 'AIzaSyCD8iwMDIS2TcYoee7ynYrjY6FzaqPWT4U',
  authDomain: 'electro-minds-club-bba.firebaseapp.com',
  messagingSenderId: '337441105646'
};

const ADMIN_EMAIL = 'electro.minds@univ-bba.dz';

const app = initializeApp(firebaseConfig);
const db = getFirestore(app);
const auth = getAuth(app);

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

export function sortRegistrations(list) {
  return [...list].sort((a, b) => {
    const yr = yearRank(a.studyYear) - yearRank(b.studyYear);
    if (yr !== 0) return yr;
    const sp = String(a.specialty || '').localeCompare(String(b.specialty || ''), 'en', { sensitivity: 'base' });
    if (sp !== 0) return sp;
    return String(a.fullName || '').localeCompare(String(b.fullName || ''), 'en', { sensitivity: 'base' });
  });
}

function computeLiveStats(data) {
  const stats = data.statistics || { kpis: {}, yearlyGrowth: [], departmentBreakdown: [], activityDistribution: [], socialMetrics: [] };
  const k = stats.kpis || {};
  return {
    ...stats,
    liveSummary: {
      eventsCount: Math.max(Number(k.eventsHosted || 0), (data.events || []).length),
      bootcampsCount: Math.max(Number(k.bootcampsRun || 0), (data.bootcamps || []).length),
      workshopsCount: Math.max(Number(k.workshopsDelivered || 0), (data.weeklyWorkshops || []).length),
      outingsCount: Math.max(Number(k.outingsOrganized || 6), (data.outings || []).length),
      projectsCount: Math.max(Number(k.hardwareProjects || 0), (data.projects || []).length),
      photosCount: (data.photos || []).length,
      socialsCount: (data.socials || []).filter((s) => s.active !== false).length
    }
  };
}

function normalizePortalData(raw) {
  const clone = JSON.parse(JSON.stringify(raw || {}));
  if (clone.club && 'adminPin' in clone.club) delete clone.club.adminPin;
  clone.boardMembers = clone.boardMembers || [];
  clone.vipMembers = clone.vipMembers || [];
  clone.presidentsHistory = clone.presidentsHistory || [];
  clone.membersOfMonth = clone.membersOfMonth || [];
  clone.socials = clone.socials || [];
  clone.events = clone.events || [];
  clone.bootcamps = clone.bootcamps || [];
  clone.outings = clone.outings || [];
  clone.competitions = clone.competitions || [];
  clone.portalLinks = clone.portalLinks || {
    registrationsDescription: 'Fill in your details below to join Electro Minds Club. Your registration is securely recorded and organized for the club administration.',
    recruitmentsDescription: 'Learn about our recruited Soft Skills Staff and the official procedure to upgrade from Active Member to VIP Member.',
    registrationsLinks: [],
    recruitmentsLinks: []
  };
  clone.statistics = computeLiveStats(clone);
  return clone;
}

export async function fetchPortalData() {
  try {
    const snap = await getDoc(doc(db, 'portal', 'club-data'));
    if (snap.exists()) {
      return { source: 'firestore', data: normalizePortalData(snap.data()) };
    }
  } catch (err) {
    console.warn('[Firebase] Falling back to static seed:', err.message);
  }
  const res = await fetch('/data/club-data.json');
  const seed = await res.json();
  return { source: 'seed', data: normalizePortalData(seed) };
}

export async function savePortalData(fullData) {
  const clean = normalizePortalData(fullData);
  // Strip derived liveSummary before saving so Firestore stores clean canonical JSON
  if (clean.statistics && clean.statistics.liveSummary) {
    const { liveSummary, ...restStats } = clean.statistics;
    clean.statistics = restStats;
  }
  await setDoc(doc(db, 'portal', 'club-data'), clean);
  return normalizePortalData(clean);
}

export async function submitStudentRegistration({ fullName, studyYear, specialty, softSkills, email, phone }) {
  const skills = Array.isArray(softSkills)
    ? softSkills.map((s) => String(s).trim()).filter(Boolean).slice(0, 15)
    : [];

  const payload = {
    fullName: String(fullName || '').trim().slice(0, 120),
    studyYear: String(studyYear || '').trim().slice(0, 60),
    specialty: String(specialty || '').trim().slice(0, 100),
    softSkills: skills.map((s) => s.slice(0, 80)),
    email: String(email || '').trim().slice(0, 120),
    phone: String(phone || '').trim().slice(0, 40),
    createdAt: new Date().toISOString().slice(0, 19).replace('T', ' ')
  };

  const ref = await addDoc(collection(db, 'registrations'), payload);
  return { id: ref.id, ...payload };
}

export async function fetchRegistrationsAdmin() {
  const snap = await getDocs(collection(db, 'registrations'));
  const raw = [];
  snap.forEach((d) => raw.push({ id: d.id, ...d.data() }));
  const items = sortRegistrations(raw);
  const byYear = {};
  const bySpecialty = {};
  items.forEach((r) => {
    byYear[r.studyYear] = (byYear[r.studyYear] || 0) + 1;
    bySpecialty[r.specialty] = (bySpecialty[r.specialty] || 0) + 1;
  });
  return { total: items.length, byYear, bySpecialty, items };
}

export async function deleteRegistrationAdmin(id) {
  await deleteDoc(doc(db, 'registrations', id));
}

export function buildOrganizedCsv(items) {
  const sorted = sortRegistrations(items || []);
  const escCell = (val) => {
    const s = String(val == null ? '' : val).replace(/\r?\n/g, ' ').trim();
    return /[",]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
  };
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
  return '\uFEFF' + [header, ...rows].map((row) => row.map(escCell).join(',')).join('\r\n') + '\r\n';
}

export async function signInAdmin(password) {
  const cred = await signInWithEmailAndPassword(auth, ADMIN_EMAIL, String(password || '').trim());
  return cred.user;
}

export async function signOutAdmin() {
  await signOut(auth);
}

export function watchAdminAuth(callback) {
  return onAuthStateChanged(auth, (user) => {
    const isAdmin = Boolean(user && user.email && user.email.toLowerCase() === ADMIN_EMAIL);
    callback(isAdmin, user);
  });
}
