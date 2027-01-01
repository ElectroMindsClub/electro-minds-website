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
  deleteDoc,
  onSnapshot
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

const MEDIA_REF_PREFIX = 'fs-media:';
const mediaUrlCache = new Map();
const dataUrlToRef = new Map();

function isMediaRef(val) {
  return typeof val === 'string' && val.startsWith(MEDIA_REF_PREFIX);
}

function isInlineImage(val) {
  return typeof val === 'string' && val.startsWith('data:image/');
}

export async function uploadMediaPhoto(dataUrl, category = 'general') {
  if (!isInlineImage(dataUrl)) return dataUrl;
  const existing = dataUrlToRef.get(dataUrl);
  if (existing) return existing;

  const mediaId = `img-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
  const match = dataUrl.match(/^data:(image\/[a-zA-Z0-9.+-]+);base64,/);
  const contentType = match ? match[1].slice(0, 40) : 'image/jpeg';

  await setDoc(doc(db, 'media', mediaId), {
    dataUrl,
    contentType,
    category: String(category || 'general').slice(0, 40),
    createdAt: new Date().toISOString().slice(0, 19).replace('T', ' ')
  });

  const ref = `${MEDIA_REF_PREFIX}${mediaId}`;
  mediaUrlCache.set(mediaId, dataUrl);
  dataUrlToRef.set(dataUrl, ref);
  return ref;
}

const IMAGE_SECTIONS = [
  'presidentsHistory',
  'membersOfMonth',
  'events',
  'bootcamps',
  'outings',
  'competitions'
];

async function dehydrateMediaInData(data) {
  for (const sec of IMAGE_SECTIONS) {
    const arr = data[sec];
    if (!Array.isArray(arr)) continue;
    for (const item of arr) {
      if (!item || typeof item !== 'object') continue;
      if (isInlineImage(item.photo)) {
        item.photo = await uploadMediaPhoto(item.photo, sec);
      }
      if (isInlineImage(item.cover)) {
        item.cover = await uploadMediaPhoto(item.cover, sec);
      }
      if (Array.isArray(item.photos)) {
        for (let i = 0; i < item.photos.length; i++) {
          if (isInlineImage(item.photos[i])) {
            item.photos[i] = await uploadMediaPhoto(item.photos[i], sec);
          }
        }
      }
    }
  }
  return data;
}

function collectMediaIds(data) {
  const ids = new Set();
  for (const sec of IMAGE_SECTIONS) {
    const arr = data[sec];
    if (!Array.isArray(arr)) continue;
    for (const item of arr) {
      if (!item || typeof item !== 'object') continue;
      if (isMediaRef(item.photo)) ids.add(item.photo.slice(MEDIA_REF_PREFIX.length));
      if (isMediaRef(item.cover)) ids.add(item.cover.slice(MEDIA_REF_PREFIX.length));
      if (Array.isArray(item.photos)) {
        for (const p of item.photos) {
          if (isMediaRef(p)) ids.add(p.slice(MEDIA_REF_PREFIX.length));
        }
      }
    }
  }
  return Array.from(ids);
}

function applyHydratedMedia(data) {
  const resolveVal = (v) => {
    if (!isMediaRef(v)) return v;
    const id = v.slice(MEDIA_REF_PREFIX.length);
    return mediaUrlCache.get(id) || '';
  };
  for (const sec of IMAGE_SECTIONS) {
    const arr = data[sec];
    if (!Array.isArray(arr)) continue;
    for (const item of arr) {
      if (!item || typeof item !== 'object') continue;
      if (isMediaRef(item.photo)) item.photo = resolveVal(item.photo);
      if (isMediaRef(item.cover)) item.cover = resolveVal(item.cover);
      if (Array.isArray(item.photos)) {
        item.photos = item.photos.map(resolveVal).filter(Boolean);
      }
    }
  }
  return data;
}

async function hydrateMediaInData(data) {
  const ids = collectMediaIds(data);
  const missing = ids.filter((id) => !mediaUrlCache.has(id));
  if (missing.length) {
    await Promise.all(
      missing.map(async (id) => {
        try {
          const snap = await getDoc(doc(db, 'media', id));
          if (snap.exists()) {
            const url = snap.data()?.dataUrl;
            if (url) {
              mediaUrlCache.set(id, url);
              dataUrlToRef.set(url, `${MEDIA_REF_PREFIX}${id}`);
            }
          }
        } catch (err) {
          console.warn('[Firebase Media] Failed to load', id, err.message);
        }
      })
    );
  }
  return applyHydratedMedia(data);
}

export async function fetchPortalData() {
  try {
    const snap = await getDoc(doc(db, 'portal', 'club-data'));
    if (snap.exists()) {
      const normalized = normalizePortalData(snap.data());
      await hydrateMediaInData(normalized);
      return { source: 'firestore', data: normalized };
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
  // Extract any inline base64 photos into dedicated Firestore media/{id} docs
  // so portal/club-data stays tiny (< 100 KB) and never hits Firestore's 1 MiB doc limit.
  await dehydrateMediaInData(clean);

  // Strip derived liveSummary before saving so Firestore stores clean canonical JSON
  if (clean.statistics && clean.statistics.liveSummary) {
    const { liveSummary, ...restStats } = clean.statistics;
    clean.statistics = restStats;
  }
  await setDoc(doc(db, 'portal', 'club-data'), clean);

  const hydrated = normalizePortalData(clean);
  applyHydratedMedia(hydrated);
  return hydrated;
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

// ==========================================================================
// ANONYMOUS LIVE WEBSITE VISITOR ANALYTICS (ADMIN-ONLY READS, REAL-TIME)
// ==========================================================================
function detectTrafficSource() {
  try {
    const params = new URLSearchParams(window.location.search);
    const utm = (params.get('utm_source') || '').trim().toLowerCase();
    const ref = (document.referrer || '').toLowerCase();
    const combined = `${utm} ${ref}`;
    if (combined.includes('instagram') || combined.includes('l.instagram')) return 'Instagram';
    if (combined.includes('facebook') || combined.includes('fb.') || combined.includes('m.facebook')) return 'Facebook';
    if (combined.includes('whatsapp') || combined.includes('wa.me')) return 'WhatsApp';
    if (combined.includes('linkedin')) return 'LinkedIn';
    if (combined.includes('tiktok')) return 'TikTok';
    if (combined.includes('youtube') || combined.includes('youtu.be')) return 'YouTube';
    if (combined.includes('google.')) return 'Google';
    if (combined.includes('t.me') || combined.includes('telegram')) return 'Telegram';
    if (ref && !ref.includes(window.location.hostname.toLowerCase())) {
      try {
        return new URL(document.referrer).hostname.replace(/^www\./, '').slice(0, 50) || 'External Link';
      } catch (_) {
        return 'External Link';
      }
    }
    return 'Direct Link';
  } catch (_) {
    return 'Direct Link';
  }
}

export async function recordWebsiteVisit() {
  try {
    if (sessionStorage.getItem('emc_visit_logged') === '1') return;
    sessionStorage.setItem('emc_visit_logged', '1');

    let visitorId = localStorage.getItem('emc_visitor_id');
    if (!visitorId) {
      visitorId = `v-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`;
      localStorage.setItem('emc_visitor_id', visitorId);
    }

    const now = new Date();
    const day = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`;
    const isMobile = /Mobi|Android|iPhone|iPad|iPod/i.test(navigator.userAgent || '') || window.innerWidth <= 768;

    await addDoc(collection(db, 'visits'), {
      visitorId: String(visitorId).slice(0, 64),
      day,
      device: isMobile ? 'Mobile' : 'Desktop',
      referrer: detectTrafficSource().slice(0, 60),
      createdAt: now.toISOString().slice(0, 19).replace('T', ' ')
    });
  } catch (err) {
    console.warn('[Analytics] Visit log skipped:', err.message);
  }
}

function summarizeVisits(docs) {
  const uniqueSet = new Set();
  const byDay = {};
  const bySource = {};
  let mobile = 0;
  let desktop = 0;

  const now = new Date();
  const todayStr = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`;
  let todayCount = 0;

  docs.forEach((v) => {
    if (v.visitorId) uniqueSet.add(v.visitorId);
    const d = v.day || '';
    if (d) byDay[d] = (byDay[d] || 0) + 1;
    if (d === todayStr) todayCount++;
    if (v.device === 'Mobile') mobile++;
    else desktop++;
    const src = v.referrer || 'Direct Link';
    bySource[src] = (bySource[src] || 0) + 1;
  });

  // Build last 7 days timeline
  const last7Days = [];
  for (let i = 6; i >= 0; i--) {
    const dt = new Date(now.getTime() - i * 86400000);
    const key = `${dt.getFullYear()}-${String(dt.getMonth() + 1).padStart(2, '0')}-${String(dt.getDate()).padStart(2, '0')}`;
    last7Days.push({ day: key, count: byDay[key] || 0 });
  }

  const sources = Object.entries(bySource)
    .map(([label, count]) => ({ label, count }))
    .sort((a, b) => b.count - a.count);

  const recent = [...docs]
    .sort((a, b) => String(b.createdAt || '').localeCompare(String(a.createdAt || '')))
    .slice(0, 12);

  return {
    totalVisits: docs.length,
    uniqueVisitors: uniqueSet.size,
    todayVisits: todayCount,
    mobile,
    desktop,
    sources,
    last7Days,
    recent
  };
}

export function subscribeVisitsAdmin(onUpdate, onError) {
  return onSnapshot(
    collection(db, 'visits'),
    (snap) => {
      const items = [];
      snap.forEach((d) => items.push({ id: d.id, ...d.data() }));
      onUpdate(summarizeVisits(items));
    },
    (err) => {
      if (onError) onError(err);
    }
  );
}
