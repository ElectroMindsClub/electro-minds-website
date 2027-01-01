/* ==========================================================================
   ELECTRO MINDS CLUB — FIREBASE HOSTING + CLOUD FIRESTORE + FIREBASE AUTH
   Zero emojis — Crisp SVG icons only
   ========================================================================== */

import {
  fetchPortalData,
  subscribePortalData,
  savePortalData,
  submitStudentRegistration,
  fetchRegistrationsAdmin,
  deleteRegistrationAdmin,
  buildOrganizedCsv,
  signInAdmin,
  signOutAdmin,
  watchAdminAuth
} from './firebase-client.js?v=21';

const APP_VERSION = '22';

const state = {
  env: 'welcome',
  currentAnchor: null,
  stepStack: [],
  suppressNextPop: false,
  isAdmin: false,
  data: null,
  dataSource: 'firestore',
  registrations: null,
  charts: {},
  lightboxList: [],
  lightboxIndex: 0
};

const ICON = {
  calendar: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" width="14" height="14"><rect x="3" y="4" width="18" height="18" rx="2"/><path d="M16 2v4M8 2v4M3 10h18"/></svg>',
  pin: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" width="14" height="14"><path d="M20 10c0 6-8 12-8 12s-8-6-8-12a8 8 0 0 1 16 0Z"/><circle cx="12" cy="10" r="3"/></svg>',
  users: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" width="14" height="14"><path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M22 21v-2a4 4 0 0 0-3-3.87M16 3.13a4 4 0 0 1 0 7.75"/></svg>',
  clock: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" width="14" height="14"><circle cx="12" cy="12" r="10"/><path d="M12 6v6l4 2"/></svg>',
  cpu: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" width="14" height="14"><rect x="4" y="4" width="16" height="16" rx="2"/><rect x="9" y="9" width="6" height="6"/><path d="M9 1v3M15 1v3M9 20v3M15 20v3M20 9h3M20 14h3M1 9h3M1 14h3"/></svg>',
  award: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" width="14" height="14"><circle cx="12" cy="8" r="6"/><path d="M15.477 12.89 17 22l-5-3-5 3 1.523-9.11"/></svg>',
  compass: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" width="14" height="14"><circle cx="12" cy="12" r="10"/><polygon points="16.24 7.76 14.12 14.12 7.76 16.24 9.88 9.88 16.24 7.76"/></svg>',
  layers: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" width="14" height="14"><polygon points="12 2 2 7 12 12 22 7 12 2"/><polyline points="2 17 12 22 22 17"/><polyline points="2 12 12 17 22 12"/></svg>',
  wrench: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" width="14" height="14"><path d="M14.7 6.3a1 1 0 0 0 0 1.4l1.6 1.6a1 1 0 0 0 1.4 0l3.77-3.77a6 6 0 0 1-7.94 7.94l-6.91 6.91a2.12 2.12 0 0 1-3-3l6.91-6.91a6 6 0 0 1 7.94-7.94l-3.76 3.76z"/></svg>'
};

const SOCIAL_ICONS = {
  facebook: '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M13.5 22v-8.2h2.8l.4-3.2h-3.2V8.6c0-.9.3-1.6 1.6-1.6h1.7V4.1c-.3 0-1.3-.1-2.5-.1-2.5 0-4.1 1.5-4.1 4.2v2.4H7.5v3.2h2.7V22h3.3z"/></svg>',
  instagram: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="3" y="3" width="18" height="18" rx="5"/><circle cx="12" cy="12" r="4"/><circle cx="17.5" cy="6.5" r="1" fill="currentColor" stroke="none"/></svg>',
  linkedin: '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M6.9 8.5v10H3.6v-10h3.3zM5.2 3.5a1.9 1.9 0 1 1 0 3.8 1.9 1.9 0 0 1 0-3.8zM20.4 12.8v5.7h-3.3v-5.3c0-1.3-.5-2.2-1.7-2.2-.9 0-1.5.6-1.7 1.2-.1.2-.1.5-.1.8v5.5h-3.3s.1-9 0-10h3.3v1.4c.4-.7 1.2-1.7 3-1.7 2.2 0 3.8 1.4 3.8 4.6z"/></svg>',
  github: '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M12 2a10 10 0 0 0-3.16 19.49c.5.09.68-.22.68-.48v-1.7c-2.78.6-3.37-1.34-3.37-1.34-.45-1.16-1.11-1.47-1.11-1.47-.91-.62.07-.61.07-.61 1 .07 1.53 1.03 1.53 1.03.89 1.53 2.34 1.09 2.91.83.09-.65.35-1.09.63-1.34-2.22-.25-4.56-1.11-4.56-4.95 0-1.09.39-1.98 1.03-2.68-.1-.25-.45-1.27.1-2.65 0 0 .84-.27 2.75 1.02a9.6 9.6 0 0 1 5 0c1.91-1.29 2.75-1.02 2.75-1.02.55 1.38.2 2.4.1 2.65.64.7 1.03 1.59 1.03 2.68 0 3.85-2.34 4.7-4.57 4.95.36.31.68.92.68 1.85v2.75c0 .27.18.58.69.48A10 10 0 0 0 12 2z"/></svg>',
  youtube: '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M21.6 7.2a2.7 2.7 0 0 0-1.9-1.9C18 4.8 12 4.8 12 4.8s-6 0-7.7.5a2.7 2.7 0 0 0-1.9 1.9C2 8.9 2 12 2 12s0 3.1.4 4.8a2.7 2.7 0 0 0 1.9 1.9c1.7.5 7.7.5 7.7.5s6 0 7.7-.5a2.7 2.7 0 0 0 1.9-1.9c.4-1.7.4-4.8.4-4.8s0-3.1-.4-4.8zM10 15.2V8.8l5.2 3.2-5.2 3.2z"/></svg>',
  tiktok: '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M16.6 5.8A4.3 4.3 0 0 1 15 2.5h-3v12.4a2.4 2.4 0 1 1-2.4-2.4c.3 0 .5 0 .8.1V9.5a5.5 5.5 0 1 0 4.6 5.4V8.5a7.3 7.3 0 0 0 4.3 1.4v-3a4.3 4.3 0 0 1-2.7-1.1z"/></svg>',
  discord: '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M19.3 5.4A16.5 16.5 0 0 0 15.2 4l-.2.4a12 12 0 0 1 3.1 1.5 13 13 0 0 0-12.2 0A12 12 0 0 1 9 4.4L8.8 4a16.5 16.5 0 0 0-4.1 1.4C2.1 9.3 1.4 13.1 1.7 16.8a16.7 16.7 0 0 0 5 2.6l1.1-1.8a11 11 0 0 1-1.7-.8l.4-.3a11.7 11.7 0 0 0 11 0l.4.3a11 11 0 0 1-1.7.8l1.1 1.8a16.7 16.7 0 0 0 5-2.6c.4-4.3-.7-8.1-3-11.4zM8.7 14.5c-1 0-1.8-.9-1.8-2s.8-2 1.8-2 1.8.9 1.8 2-.8 2-1.8 2zm6.6 0c-1 0-1.8-.9-1.8-2s.8-2 1.8-2 1.8.9 1.8 2-.8 2-1.8 2z"/></svg>',
  whatsapp: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M21 11.5a8.4 8.4 0 0 1-9 8.4 8.5 8.5 0 0 1-3.8-.9L3 20.5l1.5-5a8.5 8.5 0 1 1 16.5-4z"/><path d="M9.5 9.5c.3 1.5 2 3.2 3.5 3.5l1.2-1.2 2 .8-.5 1.8c-.5.3-2.5.4-4.8-1.9s-2.2-4.3-1.9-4.8l1.8-.5.8 2-1.1 1.3z"/></svg>',
  default: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3a14 14 0 0 1 0 18M12 3a14 14 0 0 0 0 18"/></svg>'
};

const tText = (obj) => {
  if (!obj) return '';
  if (typeof obj === 'string') return obj;
  return obj.en || obj.fr || obj.ar || '';
};

const esc = (s) =>
  String(s || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');

function showToast(msg) {
  const c = document.getElementById('toastContainer');
  if (!c) return;
  const el = document.createElement('div');
  el.className = 'toast';
  el.textContent = msg;
  c.appendChild(el);
  setTimeout(() => {
    el.style.opacity = '0';
    el.style.transform = 'translateY(8px)';
    el.style.transition = 'all 0.25s';
    setTimeout(() => el.remove(), 260);
  }, 3200);
}

// ==========================================================================
// ENVIRONMENT ROUTER (WELCOME / ABOUT / REGISTRATIONS / RECRUITMENTS)
// ==========================================================================
const ABOUT_ANCHORS = new Set([
  '#who-we-are',
  '#presidents-history',
  '#statistics',
  '#members',
  '#members-of-month',
  '#socials',
  '#scientific-trips',
  '#bootcamps',
  '#competitions',
  '#events'
]);

function applyViewStep(envName, anchorSelector = null) {
  const valid = ['welcome', 'about', 'registrations', 'recruitments'];
  const next = valid.includes(envName) ? envName : 'welcome';
  state.env = next;
  state.currentAnchor = next === 'about' ? (anchorSelector || '#who-we-are') : null;
  document.body.setAttribute('data-env', next);

  valid.forEach((name) => {
    const el = document.getElementById(`env-${name}`);
    if (el) el.classList.toggle('active', name === next);
  });

  const navbar = document.getElementById('navbar');
  if (navbar) navbar.classList.toggle('hidden', next === 'welcome');

  document.querySelectorAll('.nav-env-btn').forEach((btn) => {
    btn.classList.toggle('active', btn.dataset.switchEnv === next);
  });

  const navLinks = document.getElementById('navLinks');
  if (navLinks) navLinks.classList.remove('open');

  if (next === 'about') {
    if (state.data) {
      setTimeout(() => renderCharts(state.data.statistics), 60);
    }
    if (anchorSelector && anchorSelector !== '#who-we-are') {
      setTimeout(() => {
        const target = document.querySelector(anchorSelector);
        if (target) target.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }, 60);
    } else {
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  } else {
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }
}

function navigateToStep(envName, anchorSelector = null, pushBrowser = true) {
  const valid = ['welcome', 'about', 'registrations', 'recruitments'];
  const nextEnv = valid.includes(envName) ? envName : 'welcome';
  const nextAnchor = nextEnv === 'about' ? (anchorSelector || '#who-we-are') : null;

  // Record current step before moving so Back always returns to the previous step ONLY
  const last = state.stepStack[state.stepStack.length - 1];
  const isSame = last && last.env === nextEnv && last.anchor === nextAnchor;
  if (!isSame) {
    state.stepStack.push({ env: nextEnv, anchor: nextAnchor });
  }

  applyViewStep(nextEnv, nextAnchor);

  if (pushBrowser) {
    const hash = nextEnv === 'about'
      ? (nextAnchor && nextAnchor !== '#who-we-are' ? nextAnchor : '#about')
      : (nextEnv === 'welcome' ? '#welcome' : `#${nextEnv}`);
    history.pushState({ emcStep: true, env: nextEnv, anchor: nextAnchor }, '', hash);
  }
}

function closeTopOverlayOnly() {
  const lb = document.getElementById('lightboxModal');
  if (lb && lb.classList.contains('open')) {
    lb.classList.remove('open');
    return true;
  }
  const detail = document.getElementById('detailModal');
  if (detail && detail.classList.contains('open')) {
    detail.classList.remove('open');
    return true;
  }
  const admin = document.getElementById('adminModal');
  if (admin && admin.classList.contains('open')) {
    admin.classList.remove('open');
    return true;
  }
  return false;
}

function goBackOneStep() {
  // 1. If a photo Lightbox or Gallery/Admin modal is open, Back closes ONLY that overlay
  if (closeTopOverlayOnly()) {
    if (history.state && history.state.emcOverlay) {
      state.suppressNextPop = true;
      history.back();
    }
    return;
  }

  // 2. Step back cleanly ONE step in browser + app history
  if (state.stepStack.length > 1) {
    history.back();
    return;
  }

  // 3. If user landed directly on an About sub-section, step back to top of About first
  if (state.env === 'about' && state.currentAnchor && state.currentAnchor !== '#who-we-are') {
    state.stepStack = [{ env: 'about', anchor: '#who-we-are' }];
    applyViewStep('about', '#who-we-are');
    history.replaceState({ emcStep: true, env: 'about', anchor: '#who-we-are' }, '', '#about');
    return;
  }

  // 4. Otherwise step back to Welcome
  if (state.env !== 'welcome') {
    state.stepStack = [{ env: 'welcome', anchor: null }];
    applyViewStep('welcome', null);
    history.replaceState({ emcStep: true, env: 'welcome', anchor: null }, '', '#welcome');
  }
}

function handleInitialRoute() {
  const h = window.location.hash;
  let env = 'welcome';
  let anchor = null;
  if (h === '#registrations') env = 'registrations';
  else if (h === '#recruitments') env = 'recruitments';
  else if (h === '#about') { env = 'about'; anchor = '#who-we-are'; }
  else if (ABOUT_ANCHORS.has(h)) { env = 'about'; anchor = h; }

  state.stepStack = [{ env, anchor }];
  applyViewStep(env, anchor);
  history.replaceState({ emcStep: true, env, anchor }, '', h || '#welcome');
}

// ==========================================================================
// DATA FETCHING (CLOUD FIRESTORE)
// ==========================================================================
async function loadOverview() {
  try {
    const { source, data } = await fetchPortalData();
    state.data = data;
    state.dataSource = source;
    renderAll();
  } catch (err) {
    console.error(err);
    showToast('Error loading Electro Minds Club cloud data.');
  }
}

async function loadRegistrations() {
  if (!state.isAdmin) return;
  try {
    state.registrations = await fetchRegistrationsAdmin();
    renderAdminPanels();
  } catch (err) {
    console.error(err);
    showToast('Error loading registrations from Firestore.');
  }
}

async function commitPortalUpdate(mutator, successMsg) {
  if (!state.isAdmin || !state.data) {
    showToast('Please unlock Admin first.');
    return false;
  }
  try {
    const draft = JSON.parse(JSON.stringify(state.data));
    mutator(draft);
    state.data = await savePortalData(draft);
    state.dataSource = 'firestore';
    renderAll();
    if (successMsg) showToast(successMsg);
    return true;
  } catch (err) {
    console.error(err);
    showToast(err.message || 'Error saving changes to Firestore.');
    return false;
  }
}

function fileToCompressedDataUrl(file, maxDim = 1000, quality = 0.78) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('Failed to read image file.'));
    reader.onload = () => {
      const img = new Image();
      img.onerror = () => reject(new Error('Invalid image file.'));
      img.onload = () => {
        let { width, height } = img;
        if (width > maxDim || height > maxDim) {
          const ratio = Math.min(maxDim / width, maxDim / height);
          width = Math.round(width * ratio);
          height = Math.round(height * ratio);
        }
        const canvas = document.createElement('canvas');
        canvas.width = width;
        canvas.height = height;
        canvas.getContext('2d').drawImage(img, 0, 0, width, height);
        resolve(canvas.toDataURL('image/jpeg', quality));
      };
      img.src = reader.result;
    };
    reader.readAsDataURL(file);
  });
}

function renderAll() {
  if (!state.data) return;
  renderHero();
  renderPresidentsHistory();
  renderStatistics();
  renderMembers();
  renderMembersOfMonth();
  renderSocials();
  renderOutings();
  renderBootcamps();
  renderCompetitions();
  renderEvents();
  renderPortalLinks();
  refreshMobileSwipePanels();
  if (state.isAdmin) renderAdminPanels();
}

// ==========================================================================
// SMARTPHONE BLUE SWIPE INDICATOR PANELS FOR HORIZONTAL LISTS
// ==========================================================================
function attachMobileSwipePanel(container, labelText) {
  if (!container || !container.parentNode) return;
  const existing = container.nextElementSibling;
  if (existing && existing.classList.contains('mobile-swipe-panel')) {
    existing.remove();
  }

  const cards = Array.from(container.children).filter((el) => !el.classList.contains('spotlight-empty') && !el.classList.contains('empty-state'));
  if (cards.length < 2) return;

  const panel = document.createElement('div');
  panel.className = 'mobile-swipe-panel';
  panel.innerHTML = `
    <button type="button" class="msp-arrow msp-prev" aria-label="Previous item">
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" width="15" height="15"><path d="m15 18-6-6 6-6"/></svg>
    </button>
    <div class="msp-center">
      <div class="msp-top-row">
        <span class="msp-label">${esc(labelText)}</span>
        <span class="msp-counter mono">1 / ${cards.length}</span>
      </div>
      <div class="msp-dots">
        ${cards.map((_, i) => `<button type="button" class="msp-dot ${i === 0 ? 'active' : ''}" data-msp-idx="${i}" aria-label="Go to item ${i + 1}"></button>`).join('')}
      </div>
    </div>
    <button type="button" class="msp-arrow msp-next" aria-label="Next item">
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" width="15" height="15"><path d="m9 18 6-6-6-6"/></svg>
    </button>
  `;

  container.insertAdjacentElement('afterend', panel);

  const counterEl = panel.querySelector('.msp-counter');
  const dots = Array.from(panel.querySelectorAll('.msp-dot'));
  const prevBtn = panel.querySelector('.msp-prev');
  const nextBtn = panel.querySelector('.msp-next');

  const getCurrentIndex = () => {
    const scrollLeft = container.scrollLeft;
    let bestIdx = 0;
    let bestDist = Infinity;
    cards.forEach((card, i) => {
      const dist = Math.abs(card.offsetLeft - container.offsetLeft - scrollLeft);
      if (dist < bestDist) {
        bestDist = dist;
        bestIdx = i;
      }
    });
    return bestIdx;
  };

  const scrollToIndex = (idx) => {
    const clamped = Math.max(0, Math.min(cards.length - 1, idx));
    const target = cards[clamped];
    if (!target) return;
    container.scrollTo({ left: target.offsetLeft - container.offsetLeft, behavior: 'smooth' });
  };

  const syncIndicator = () => {
    const idx = getCurrentIndex();
    if (counterEl) counterEl.textContent = `${idx + 1} / ${cards.length}`;
    dots.forEach((d, i) => d.classList.toggle('active', i === idx));
    if (prevBtn) prevBtn.disabled = idx === 0;
    if (nextBtn) nextBtn.disabled = idx === cards.length - 1;
  };

  if (container._mspScrollHandler) {
    container.removeEventListener('scroll', container._mspScrollHandler);
  }
  let rafId = null;
  container._mspScrollHandler = () => {
    if (rafId) return;
    rafId = requestAnimationFrame(() => {
      rafId = null;
      syncIndicator();
    });
  };
  container.addEventListener('scroll', container._mspScrollHandler, { passive: true });

  prevBtn?.addEventListener('click', () => scrollToIndex(getCurrentIndex() - 1));
  nextBtn?.addEventListener('click', () => scrollToIndex(getCurrentIndex() + 1));
  dots.forEach((dot) => {
    dot.addEventListener('click', () => scrollToIndex(Number(dot.dataset.mspIdx)));
  });

  syncIndicator();
}

function refreshMobileSwipePanels() {
  const targets = [
    ['.charts-grid', 'Swipe charts'],
    ['#presidentsHistoryGrid', 'Swipe rotations'],
    ['#bootcampsGrid', 'Swipe bootcamps'],
    ['#competitionsFeaturedGrid', 'Swipe competitions'],
    ['#scientificTripsGrid', 'Swipe trips']
  ];
  targets.forEach(([sel, label]) => {
    const el = document.querySelector(sel);
    if (el) attachMobileSwipePanel(el, label);
  });
}

function getInitials(name) {
  return String(name || 'EM')
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((w) => w[0] || '')
    .join('')
    .toUpperCase() || 'EM';
}

function renderPresidentsHistory() {
  const list = state.data?.presidentsHistory || [];
  const badge = document.getElementById('presidentsCountBadge');
  const grid = document.getElementById('presidentsHistoryGrid');
  if (!grid) return;

  if (!list.length) {
    if (badge) badge.textContent = 'Leadership Archive';
    grid.innerHTML = `
      <div class="spotlight-empty">
        <strong>History of Presidents &amp; Vice Presidents</strong>
        Presidential rotations, President &amp; Vice President pairs, and portraits are managed from the Electro Minds Administration panel.
      </div>`;
    return;
  }

  // Group entries by Rotation / Mandate into unified category cards
  const groupsMap = new Map();
  list.forEach((entry, rawIdx) => {
    const rotLabel = String(entry.rotation || 'Rotation').trim();
    const rotKey = rotLabel.toLowerCase();
    if (!groupsMap.has(rotKey)) {
      groupsMap.set(rotKey, { rotation: rotLabel, members: [] });
    }
    groupsMap.get(rotKey).members.push({
      ...entry,
      role: entry.role || 'President',
      _rawIdx: rawIdx
    });
  });

  const groups = Array.from(groupsMap.values());
  if (badge) {
    badge.textContent = `${groups.length} Rotation${groups.length > 1 ? 's' : ''}`;
  }

  const lightboxItems = list
    .filter((p) => p.photo)
    .map((p) => ({
      url: p.photo,
      title: `${p.name} — ${p.role || 'President'}`,
      albumLabel: 'History of Presidents',
      date: p.rotation || '',
      caption: p.note || `${p.role || 'President'} (${p.rotation || ''})`,
      credit: 'Electro Minds Club'
    }));

  grid.innerHTML = groups
    .map((grp) => {
      // President always appears before Vice President inside the same rotation category
      const sorted = [...grp.members].sort((a, b) => {
        const ra = (a.role || '').toLowerCase().includes('vice') ? 1 : 0;
        const rb = (b.role || '').toLowerCase().includes('vice') ? 1 : 0;
        return ra - rb;
      });
      const singleCls = sorted.length === 1 ? ' single' : '';
      const hasVice = sorted.some((m) => (m.role || '').toLowerCase().includes('vice'));
      const subTag = hasVice && sorted.length > 1 ? 'President & Vice President' : (sorted[0]?.role || 'Leadership');

      return `
        <article class="pres-rotation-card">
          <div class="pres-rotation-head">
            <span class="pres-rotation-pill mono">${esc(grp.rotation)}</span>
            <span class="pres-rotation-sub mono">${esc(subTag)}</span>
          </div>
          <div class="pres-pair-grid${singleCls}">
            ${sorted
              .map((m) => {
                const isVice = (m.role || '').toLowerCase().includes('vice');
                return `
                  <div class="pres-member-tile">
                    <div class="pres-member-photo">
                      ${m.photo
                        ? `<img src="${esc(m.photo)}" alt="${esc(m.name)}" loading="lazy" data-pres-id="${esc(m.id || String(m._rawIdx))}" />`
                        : `<div class="spotlight-avatar-fallback">${esc(getInitials(m.name))}</div>`
                      }
                    </div>
                    <div class="pres-member-info">
                      <span class="pres-role-badge ${isVice ? 'is-vice' : 'is-pres'} mono">${esc(m.role || 'President')}</span>
                      <h3 class="pres-member-name">${esc(m.name)}</h3>
                      ${m.note ? `<p class="pres-member-note">${esc(m.note)}</p>` : ''}
                    </div>
                  </div>`;
              })
              .join('')}
          </div>
        </article>`;
    })
    .join('');

  grid.querySelectorAll('[data-pres-id]').forEach((img) => {
    img.addEventListener('click', () => {
      const target = list.find((p, i) => (p.id || String(i)) === img.dataset.presId);
      if (!target || !target.photo) return;
      const lbIdx = lightboxItems.findIndex((item) => item.url === target.photo && item.title.startsWith(target.name));
      if (lbIdx !== -1) openLightboxFromList(lightboxItems, lbIdx);
    });
  });
}

function parseMomRotation(raw) {
  const s = String(raw || '').trim();
  if (!s) return { folder: 'General Rotation', month: '' };
  const rangeMatch = s.match(/(\d{4})\s*[-/]\s*(\d{4})/);
  if (rangeMatch) {
    const folder = `${rangeMatch[1]}-${rangeMatch[2]}`;
    const month = s
      .replace(rangeMatch[0], '')
      .replace(/^[\s\-–—/,]+|[\s\-–—/,]+$/g, '')
      .trim();
    return { folder, month };
  }
  const yearMatch = s.match(/\b(20\d{2})\b/);
  if (yearMatch) {
    const folder = yearMatch[1];
    const month = s
      .replace(yearMatch[0], '')
      .replace(/^[\s\-–—/,]+|[\s\-–—/,]+$/g, '')
      .trim();
    return { folder, month };
  }
  return { folder: s, month: '' };
}

const ACADEMIC_MONTH_RANK = {
  september: 1, septembre: 1, sep: 1, sept: 1,
  october: 2, octobre: 2, oct: 2,
  november: 3, novembre: 3, nov: 3,
  december: 4, decembre: 4, décembre: 4, dec: 4, déc: 4,
  january: 5, janvier: 5, jan: 5, janv: 5,
  february: 6, fevrier: 6, février: 6, feb: 6, fev: 6, fév: 6,
  march: 7, mars: 7, mar: 7,
  april: 8, avril: 8, apr: 8, avr: 8,
  may: 9, mai: 9,
  june: 10, juin: 10, jun: 10,
  july: 11, juillet: 11, jul: 11, juil: 11,
  august: 12, aout: 12, août: 12, aug: 12
};

function monthOrderScore(monthLabel) {
  const firstWord = String(monthLabel || '').trim().toLowerCase().split(/\s+/)[0];
  return ACADEMIC_MONTH_RANK[firstWord] || 99;
}

function renderMembersOfMonth() {
  const list = state.data?.membersOfMonth || [];
  const container = document.getElementById('membersOfMonthGrid');
  if (!container) return;

  if (!list.length) {
    container.innerHTML = `
      <div class="spotlight-empty">
        <strong>Members of the Month</strong>
        Monthly recognized members, rotations, and portraits are published directly from Electro Minds Administration.
      </div>`;
    return;
  }

  // Group by Rotation automatically, synchronized directly by Month (clean, no bulky folder header bar)
  const foldersMap = new Map();
  list.forEach((m, rawIdx) => {
    const parsed = parseMomRotation(m.rotation);
    const key = parsed.folder.toLowerCase();
    const monthLabel = parsed.month || 'General';
    if (!foldersMap.has(key)) {
      foldersMap.set(key, {
        key,
        folder: parsed.folder,
        members: [],
        monthsMap: new Map()
      });
    }
    const f = foldersMap.get(key);
    const mKey = monthLabel.toLowerCase();
    if (!f.monthsMap.has(mKey)) {
      f.monthsMap.set(mKey, monthLabel);
    }
    const canonicalMonth = f.monthsMap.get(mKey);
    f.members.push({ ...m, _month: canonicalMonth, _folder: parsed.folder, _rawIdx: rawIdx });
  });

  const folders = Array.from(foldersMap.values()).map((f) => {
    const months = Array.from(f.monthsMap.values()).sort((a, b) => monthOrderScore(a) - monthOrderScore(b));
    return { ...f, months };
  });

  const lightboxItems = list
    .filter((m) => m.photo)
    .map((m) => ({
      url: m.photo,
      title: m.name,
      albumLabel: 'Members of the Month',
      date: m.rotation || '',
      caption: [m.role, m.note].filter(Boolean).join(' — ') || 'Member of the Month',
      credit: 'Electro Minds Club'
    }));

  let activeFolderIdx = 0;

  const paintActiveRotation = () => {
    const f = folders[activeFolderIdx] || folders[0];
    const defaultMonth = f.months[0] || 'General';

    const rotationTabsHtml = folders.length > 1
      ? `<div class="mom-rotation-switcher">
           ${folders
             .map(
               (rot, idx) =>
                 `<button type="button" class="mom-rot-pill ${idx === activeFolderIdx ? 'active' : ''}" data-mom-rot-idx="${idx}">${esc(rot.folder)}</button>`
             )
             .join('')}
         </div>`
      : '';

    const monthFiltersHtml = `<div class="mom-month-tabs">
      ${f.months
        .map((mo, mIdx) => {
          const cnt = f.members.filter((x) => x._month === mo).length;
          return `<button type="button" class="mom-month-pill ${mIdx === 0 ? 'active' : ''}" data-mom-month="${esc(mo)}">${esc(mo)} (${cnt})</button>`;
        })
        .join('')}
    </div>`;

    const cardsHtml = f.members
      .map((m) => {
        const isVisible = m._month === defaultMonth;
        return `
        <article class="mom-member-card ${isVisible ? '' : 'hidden'}" data-card-month="${esc(m._month)}">
          <div class="mom-member-photo">
            ${m.photo
              ? `<img src="${esc(m.photo)}" alt="${esc(m.name)}" loading="lazy" data-mom-id="${esc(m.id || String(m._rawIdx))}" />`
              : `<div class="spotlight-avatar-fallback">${esc(getInitials(m.name))}</div>`
            }
          </div>
          <div class="mom-member-body">
            <span class="spotlight-role">${esc(m.role || 'Member of the Month')}</span>
            <h4 class="mom-member-name">${esc(m.name)}</h4>
            ${m.note ? `<p class="mom-member-note">${esc(m.note)}</p>` : ''}
          </div>
        </article>`;
      })
      .join('');

    container.innerHTML = `
      <div class="mom-clean-shell">
        ${rotationTabsHtml}
        ${monthFiltersHtml}
        <div class="mom-members-grid">${cardsHtml}</div>
      </div>`;

    container.querySelectorAll('[data-mom-rot-idx]').forEach((btn) => {
      btn.addEventListener('click', () => {
        activeFolderIdx = Number(btn.dataset.momRotIdx);
        paintActiveRotation();
      });
    });

    container.querySelectorAll('.mom-month-pill').forEach((pill) => {
      pill.addEventListener('click', () => {
        container.querySelectorAll('.mom-month-pill').forEach((p) => p.classList.remove('active'));
        pill.classList.add('active');
        const target = pill.dataset.momMonth;
        container.querySelectorAll('.mom-member-card').forEach((card) => {
          card.classList.toggle('hidden', card.dataset.cardMonth !== target);
        });
      });
    });

    container.querySelectorAll('[data-mom-id]').forEach((img) => {
      img.addEventListener('click', () => {
        const target = list.find((m, i) => (m.id || String(i)) === img.dataset.momId);
        if (!target || !target.photo) return;
        const lbIdx = lightboxItems.findIndex((item) => item.url === target.photo && item.title === target.name);
        if (lbIdx !== -1) openLightboxFromList(lightboxItems, lbIdx);
      });
    });
  };

  paintActiveRotation();
}

// ==========================================================================
// ADMIN-MANAGED LINKS & DESCRIPTIONS FOR REGISTRATIONS & RECRUITMENTS
// ==========================================================================
function renderPortalLinks() {
  const pl = state.data?.portalLinks || {};
  const regDesc = document.getElementById('regDynamicDesc');
  if (regDesc && pl.registrationsDescription) regDesc.textContent = pl.registrationsDescription;
  const recDesc = document.getElementById('recruitDynamicDesc');
  if (recDesc && pl.recruitmentsDescription) recDesc.textContent = pl.recruitmentsDescription;

  const fillBox = (boxId, heading, links) => {
    const box = document.getElementById(boxId);
    if (!box) return;
    if (!links || !links.length) {
      box.classList.add('hidden');
      box.innerHTML = '';
      return;
    }
    box.classList.remove('hidden');
    box.innerHTML = `
      <div class="portal-links-head">${esc(heading)}</div>
      <div class="portal-links-grid">
        ${links
          .map(
            (l) => `
          <a href="${esc(l.url)}" target="_blank" rel="noopener noreferrer" class="portal-link-card">
            <div>
              <strong>${esc(l.title)}</strong>
              ${l.description ? `<p>${esc(l.description)}</p>` : ''}
            </div>
            <span class="portal-link-open">Open Link &rarr;</span>
          </a>`
          )
          .join('')}
      </div>
    `;
  };

  fillBox('regPortalLinksBox', 'Official Registration Links & Resources', pl.registrationsLinks || []);
  fillBox('recruitPortalLinksBox', 'Official Recruitment Links & Resources', pl.recruitmentsLinks || []);
}

// ==========================================================================
// 01: WHO WE ARE (FOUNDING DUAL PHOTOS + FAMILY GRID)
// ==========================================================================
function renderHero() {
  const { club } = state.data;
  const setText = (id, val) => { const el = document.getElementById(id); if (el) el.textContent = val; };
  setText('heroUniversity', club.university);
  setText('heroMotto', club.motto);
  setText('clubLocation', club.location);
  setText('clubEmail', club.email);
  setText('clubPhone', club.phone);
  const emailEl = document.getElementById('clubEmail');
  if (emailEl) emailEl.href = `mailto:${club.email}`;
  const phoneEl = document.getElementById('clubPhone');
  if (phoneEl) phoneEl.href = `tel:${club.phone.replace(/\s+/g, '')}`;

  const foundingTiles = document.querySelectorAll('#foundingDualGrid [data-founding-idx]');
  if (foundingTiles.length) {
    const foundingList = [
      {
        url: '/images/who-we-are/first-meeting.jpg',
        title: 'First Meeting of Electro Minds Club (2021/2022)',
        albumLabel: 'Who We Are',
        date: '2021/2022',
        caption: 'Founding team meeting at University of Bordj Bou Arreridj.',
        credit: 'Electro Minds Club'
      },
      {
        url: '/images/who-we-are/official-creation.jpg',
        title: 'Official Creation Ceremony (2021/2022)',
        albumLabel: 'Who We Are',
        date: '2021/2022',
        caption: 'Official creation launch of Electro Minds Club at University of Bordj Bou Arreridj.',
        credit: 'Electro Minds Club'
      }
    ];
    foundingTiles.forEach((tile) => {
      tile.onclick = () => openLightboxFromList(foundingList, Number(tile.dataset.foundingIdx));
    });
  }

  const familyItems = document.querySelectorAll('#heroFamilyGrid [data-family-idx]');
  if (familyItems.length) {
    const familyList = [
      { url: '/images/who-we-are/family-1.jpg', title: 'Our New Electro Minds Family', albumLabel: 'Electro Minds Family', date: 'University of BBA', caption: 'Our New Electro Minds Family at University of Bordj Bou Arreridj.', credit: 'Electro Minds Club' },
      { url: '/images/who-we-are/family-2.jpg', title: 'Our New Electro Minds Family', albumLabel: 'Electro Minds Family', date: 'University of BBA', caption: 'Electro Minds Club exhibition booth, hardware projects, awards, and certificates.', credit: 'Electro Minds Club' },
      { url: '/images/who-we-are/family-3.jpg', title: 'Our New Electro Minds Family', albumLabel: 'Electro Minds Family', date: 'University of BBA', caption: 'Electro Minds Club members during campus electronics sessions.', credit: 'Electro Minds Club' },
      { url: '/images/who-we-are/family-4.jpg', title: 'Our New Electro Minds Family', albumLabel: 'Electro Minds Family', date: 'University of BBA', caption: 'Electro Minds Club Arduino Bootcamp & community group portrait.', credit: 'Electro Minds Club' }
    ];
    familyItems.forEach((el) => {
      el.onclick = () => openLightboxFromList(familyList, Number(el.dataset.familyIdx));
    });
  }
}

// ==========================================================================
// 02: CLUB STATISTICS & CHARTS
// ==========================================================================
function renderStatistics() {
  const { statistics } = state.data;
  const k = statistics.kpis;
  const live = statistics.liveSummary;
  const compCount = (state.data.competitions || []).length || 11;

  const kpiCards = [
    { icon: ICON.users, val: `+${k.activeMembers}`, label: 'Active Members', sub: 'Electro Minds Community' },
    { icon: ICON.award, val: `+${k.vipMembers || 23}`, label: 'VIP Members', sub: 'Core & Senior Contributors', href: '#members' },
    { icon: ICON.award, val: `${k.clubOfTheYearAwards || 3}x`, label: 'Club of the Year', sub: 'University of BBA Distinction' },
    { icon: ICON.layers, val: live.bootcampsCount, label: 'Bootcamps Run', sub: 'Multi-day Intensive Sprints' },
    { icon: ICON.wrench, val: `+${live.workshopsCount}`, label: 'Weekly Workshops', sub: 'Hands-on Lab Sessions' },
    { icon: ICON.compass, val: live.outingsCount, label: 'Scientific Trips', sub: 'Industrial & Academic' },
    { icon: ICON.award, val: compCount, label: 'Competitions', sub: 'National Participation' },
    { icon: ICON.cpu, val: live.projectsCount, label: 'Hardware Projects', sub: 'Student Engineering Builds' }
  ];

  const kpiGrid = document.getElementById('statsKpiGrid');
  if (kpiGrid) {
    kpiGrid.innerHTML = kpiCards
      .map((c) => {
        const inner = `
          <div class="kpi-icon-box">${c.icon}</div>
          <div class="kpi-value">${c.val}</div>
          <div class="kpi-label">${c.label}</div>
          <div class="kpi-sub">${c.sub}</div>`;
        return c.href ? `<a class="kpi-card" href="${c.href}">${inner}</a>` : `<div class="kpi-card">${inner}</div>`;
      })
      .join('');
  }

  const maxVal = Math.max(...statistics.socialMetrics.map((m) => m.value), 1);
  const sumSocial = statistics.socialMetrics.reduce((s, m) => s + m.value, 0);
  const chip = document.getElementById('socialReachTotalChip');
  if (chip) chip.textContent = `${sumSocial.toLocaleString()} followers`;

  const bars = document.getElementById('socialMetricsBars');
  if (bars) {
    bars.innerHTML = statistics.socialMetrics
      .map((m) => {
        const w = Math.round((m.value / maxVal) * 100);
        return `
          <div class="s-bar-row">
            <div class="s-bar-head">
              <span class="s-bar-name">${esc(m.platform)}</span>
              <span class="s-bar-stats"><strong>${m.value.toLocaleString()}</strong><span class="s-bar-growth">${esc(m.growth)}</span></span>
            </div>
            <div class="progress-track"><div class="progress-fill" style="width:${w}%"></div></div>
          </div>`;
      })
      .join('');
  }

  if (state.env === 'about') renderCharts(statistics);
}

function renderCharts(statistics) {
  if (typeof Chart === 'undefined' || !statistics) return;
  const isLight = document.documentElement.getAttribute('data-theme') === 'light';
  const textColor = isLight ? '#425a75' : '#93b0ce';
  const gridColor = isLight ? 'rgba(13,78,150,0.08)' : 'rgba(56,189,248,0.1)';

  Object.values(state.charts).forEach((ch) => ch && ch.destroy());
  state.charts = {};

  const growthCtx = document.getElementById('growthChart');
  if (growthCtx) {
    state.charts.growth = new Chart(growthCtx, {
      type: 'line',
      data: {
        labels: statistics.yearlyGrowth.map((g) => g.year),
        datasets: [
          { label: 'Cumulative Participants', data: statistics.yearlyGrowth.map((g) => g.participants), borderColor: '#22d3ee', backgroundColor: 'rgba(34,211,238,0.14)', fill: true, tension: 0.35, borderWidth: 2.5, yAxisID: 'y' },
          { label: 'Active Members', data: statistics.yearlyGrowth.map((g) => g.members), borderColor: '#f59e0b', fill: false, tension: 0.35, borderWidth: 2.5, yAxisID: 'y1' }
        ]
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        plugins: { legend: { labels: { color: textColor } } },
        scales: {
          x: { ticks: { color: textColor }, grid: { color: gridColor } },
          y: { position: 'left', ticks: { color: textColor }, grid: { color: gridColor } },
          y1: { position: 'right', ticks: { color: '#f59e0b' }, grid: { drawOnChartArea: false } }
        }
      }
    });
  }

  const actCtx = document.getElementById('activitiesChart');
  if (actCtx) {
    state.charts.activities = new Chart(actCtx, {
      type: 'bar',
      data: {
        labels: statistics.activityDistribution.map((a) => a.label),
        datasets: [{ data: statistics.activityDistribution.map((a) => a.count), backgroundColor: statistics.activityDistribution.map((a) => a.color), borderRadius: 8 }]
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        plugins: { legend: { display: false } },
        scales: {
          x: { ticks: { color: textColor }, grid: { display: false } },
          y: { ticks: { color: textColor }, grid: { color: gridColor } }
        }
      }
    });
  }

  const deptCtx = document.getElementById('departmentsChart');
  if (deptCtx) {
    state.charts.departments = new Chart(deptCtx, {
      type: 'doughnut',
      data: {
        labels: statistics.departmentBreakdown.map((d) => d.label),
        datasets: [{ data: statistics.departmentBreakdown.map((d) => d.count), backgroundColor: statistics.departmentBreakdown.map((d) => d.color), borderWidth: 0 }]
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        cutout: '66%',
        plugins: { legend: { position: 'bottom', labels: { color: textColor, boxWidth: 11, padding: 10 } } }
      }
    });
  }
}

// ==========================================================================
// 03: STAFF & VIP MEMBERS
// ==========================================================================
function renderMembers() {
  const board = state.data.boardMembers || [];
  const vips = state.data.vipMembers || [];
  const vipStat = state.data.statistics?.kpis?.vipMembers || 23;

  const vipCountEl = document.getElementById('vipRosterCount');
  if (vipCountEl) vipCountEl.textContent = `+${vipStat} VIP Members`;

  const boardGrid = document.getElementById('boardMembersGrid');
  if (boardGrid) {
    boardGrid.innerHTML = board
      .map((b) => `
        <div class="board-item">
          <div class="board-role">${esc(b.role)}</div>
          <div class="board-name">${esc(b.name)}</div>
          <div class="board-dept">${esc(b.department)}</div>
        </div>
      `)
      .join('');
  }

  const vipGrid = document.getElementById('vipMembersGrid');
  if (vipGrid) {
    vipGrid.innerHTML = vips
      .map((v, idx) => `
        <div class="vip-item">
          <span class="vip-index">VIP ${String(idx + 1).padStart(2, '0')}</span>
          <span class="vip-name">${esc(v.name)}</span>
        </div>
      `)
      .join('');
  }
}

// ==========================================================================
// 04: OFFICIAL NETWORKS & CHANNELS
// ==========================================================================
function renderSocials() {
  const { socials, statistics } = state.data;
  const reachEl = document.getElementById('socialsTotalReach');
  if (reachEl) reachEl.textContent = `${(statistics.kpis.totalSocialReach / 1000).toFixed(1)}K+ Community`;

  const grid = document.getElementById('socialsGrid');
  if (!grid) return;

  grid.innerHTML = socials
    .filter((s) => s.active !== false)
    .map((s) => {
      const iconSvg = SOCIAL_ICONS[s.icon] || SOCIAL_ICONS.default;
      return `
        <article class="social-card" style="--accent:${esc(s.accent || '#38bdf8')}">
          <div class="social-top">
            <div class="social-icon-wrap">${iconSvg}</div>
            <div class="social-metric">
              <strong>${esc(s.followers)}</strong>
              <span>${esc(tText(s.metricLabel))}</span>
            </div>
          </div>
          <div>
            <div class="social-name">${esc(s.platform)}</div>
            <div class="social-handle">${esc(s.handle)}</div>
          </div>
          <p class="social-desc">${esc(tText(s.description))}</p>
          <div class="social-actions">
            <a href="${esc(s.url)}" target="_blank" rel="noopener noreferrer" class="btn btn-primary btn-sm">Open</a>
            <button type="button" class="btn btn-secondary btn-sm copy-link-btn" data-url="${esc(s.url)}">Copy Link</button>
          </div>
        </article>
      `;
    })
    .join('');

  grid.querySelectorAll('.copy-link-btn').forEach((btn) => {
    btn.addEventListener('click', () => {
      navigator.clipboard?.writeText(btn.dataset.url);
      showToast('Link copied to clipboard.');
    });
  });
}

// ==========================================================================
// 05: SCIENTIFIC TRIPS
// ==========================================================================
function renderOutings() {
  const items = state.data.outings || [];
  const grid = document.getElementById('scientificTripsGrid');
  if (!grid) return;

  grid.innerHTML = items
    .map((o) => {
      const photos = o.photos || [];
      let mediaHtml = '';
      if (photos.length > 1) {
        mediaHtml = `
          <div class="sf-media" style="aspect-ratio:16/10;">
            ${photos
              .map((src, i) => `<div class="sf-slide ${i === 0 ? 'active' : ''}" data-trip-zoom="${esc(o.id)}" data-zoom-start="${i}" style="cursor:pointer;"><img src="${esc(src)}" alt="${esc(o.company)}" loading="lazy" /></div>`)
              .join('')}
            <button type="button" class="sf-carousel-btn sf-carousel-prev" data-slide-dir="-1" aria-label="Previous">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" width="15" height="15"><path d="m15 18-6-6 6-6"/></svg>
            </button>
            <button type="button" class="sf-carousel-btn sf-carousel-next" data-slide-dir="1" aria-label="Next">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" width="15" height="15"><path d="m9 18 6-6-6-6"/></svg>
            </button>
            <div class="sf-carousel-dots">${photos.map((_, i) => `<span class="sf-dot ${i === 0 ? 'active' : ''}" data-slide-to="${i}"></span>`).join('')}</div>
          </div>`;
      } else if (photos.length === 1) {
        mediaHtml = `
          <div class="activity-media" style="aspect-ratio:16/10;" data-trip-zoom="${esc(o.id)}" data-zoom-start="0">
            <img src="${esc(photos[0])}" alt="${esc(o.company)}" loading="lazy" />
          </div>`;
      } else {
        mediaHtml = `<div class="trip-no-photo-banner"><div class="trip-monogram">${esc(o.company || tText(o.title))}</div></div>`;
      }

      return `
        <article class="activity-card trip-card">
          ${mediaHtml}
          <div class="activity-body" style="padding:1.1rem 1.2rem; gap:0.5rem;">
            <div class="activity-meta-row">
              <span class="meta-chip">${ICON.pin} ${esc(o.location || o.city || '')}</span>
            </div>
            <h3 class="activity-title">${esc(tText(o.title) || o.company)}</h3>
            ${o.highlights?.length ? `<ul class="highlights-list">${o.highlights.map((h) => `<li>${esc(h)}</li>`).join('')}</ul>` : `<p class="activity-summary">${esc(tText(o.summary))}</p>`}
          </div>
        </article>
      `;
    })
    .join('');

  bindCardCarousels(grid, '.trip-card');
  grid.querySelectorAll('[data-trip-zoom]').forEach((el) => {
    el.addEventListener('click', () => {
      const trip = items.find((x) => x.id === el.dataset.tripZoom);
      if (!trip || !trip.photos?.length) return;
      const list = trip.photos.map((url) => ({
        url,
        title: trip.company || tText(trip.title),
        albumLabel: 'Scientific Trips',
        date: trip.location || '',
        caption: tText(trip.summary),
        credit: 'Electro Minds Club'
      }));
      openLightboxFromList(list, Number(el.dataset.zoomStart || 0));
    });
  });
}

// ==========================================================================
// 06: BOOTCAMPS
// ==========================================================================
function renderBootcamps() {
  const items = state.data.bootcamps || [];
  const badge = document.getElementById('bootcampsCountBadge');
  if (badge) badge.textContent = `${items.length} Bootcamps`;
  const grid = document.getElementById('bootcampsGrid');
  if (!grid) return;

  grid.innerHTML = items
    .map((b) => {
      const photos = b.photos || [];
      let mediaHtml = '';
      if (photos.length > 1) {
        mediaHtml = `
          <div class="sf-media" style="aspect-ratio:16/10;">
            ${photos
              .map((src, i) => `<div class="sf-slide ${i === 0 ? 'active' : ''}" data-bc-zoom="${esc(b.id)}" data-zoom-start="${i}" style="cursor:pointer;"><img src="${esc(src)}" alt="${esc(tText(b.title))}" loading="lazy" /></div>`)
              .join('')}
            <button type="button" class="sf-carousel-btn sf-carousel-prev" data-slide-dir="-1" aria-label="Previous">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" width="15" height="15"><path d="m15 18-6-6 6-6"/></svg>
            </button>
            <button type="button" class="sf-carousel-btn sf-carousel-next" data-slide-dir="1" aria-label="Next">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" width="15" height="15"><path d="m9 18 6-6-6-6"/></svg>
            </button>
          </div>`;
      } else if (photos.length === 1) {
        mediaHtml = `
          <div class="activity-media" style="aspect-ratio:16/10;" data-bc-zoom="${esc(b.id)}" data-zoom-start="0">
            <img src="${esc(photos[0])}" alt="${esc(tText(b.title))}" loading="lazy" />
          </div>`;
      } else {
        mediaHtml = `<div class="trip-no-photo-banner"><div class="trip-monogram">${esc(b.edition || tText(b.title))}</div></div>`;
      }

      return `
        <article class="activity-card bc-card">
          ${mediaHtml}
          <div class="activity-body" style="padding:1.15rem 1.25rem; gap:0.55rem;">
            <div class="activity-meta-row">
              <span class="meta-chip">${ICON.pin} ${esc(b.location)}</span>
              ${b.duration ? `<span class="meta-chip">${ICON.clock} ${esc(b.duration)}</span>` : ''}
            </div>
            <h3 class="activity-title">${esc(tText(b.title))}</h3>
            ${b.highlights?.length ? `<ul class="highlights-list">${b.highlights.map((h) => `<li>${esc(h)}</li>`).join('')}</ul>` : ''}
            ${photos.length ? `<div class="activity-footer"><button type="button" class="btn btn-secondary btn-sm" data-detail-type="bootcamps" data-detail-id="${esc(b.id)}">Gallery</button></div>` : ''}
          </div>
        </article>
      `;
    })
    .join('');

  bindCardCarousels(grid, '.bc-card');
  grid.querySelectorAll('[data-bc-zoom]').forEach((el) => {
    el.addEventListener('click', () => {
      const bc = items.find((x) => x.id === el.dataset.bcZoom);
      if (!bc || !bc.photos?.length) return;
      const list = bc.photos.map((url) => ({
        url,
        title: tText(bc.title),
        albumLabel: 'Bootcamps',
        date: bc.location,
        caption: tText(bc.summary),
        credit: 'Electro Minds Club'
      }));
      openLightboxFromList(list, Number(el.dataset.zoomStart || 0));
    });
  });
  bindDetailTriggers(grid);
}

// ==========================================================================
// 07: NATIONAL COMPETITIONS
// ==========================================================================
function renderCompetitions() {
  const items = state.data.competitions || [];
  const badge = document.getElementById('competitionsCountBadge');
  if (badge) badge.textContent = `${items.length} National Competitions`;

  const roster = document.getElementById('competitionsRoster');
  if (roster) {
    roster.innerHTML = items
      .map((c) => {
        const hasPhotos = (c.photos || []).length > 0;
        return `
          <div class="comp-row ${hasPhotos ? 'has-photos' : ''}" ${hasPhotos ? `data-detail-type="competitions" data-detail-id="${esc(c.id)}"` : ''}>
            <span class="comp-num">${esc(c.number)}</span>
            <span class="comp-wilaya">${esc(c.wilaya)}</span>
            <span class="comp-thematic">${esc(c.thematic)}</span>
          </div>
        `;
      })
      .join('');
    bindDetailTriggers(roster);
  }

  const featuredGrid = document.getElementById('competitionsFeaturedGrid');
  if (!featuredGrid) return;
  const featured = items.filter((c) => (c.photos || []).length > 0);

  featuredGrid.innerHTML = featured
    .map((c) => {
      const photos = c.photos || [];
      return `
        <article class="activity-card comp-card">
          <div class="sf-media" style="aspect-ratio:16/10;">
            ${photos
              .map((src, i) => `<div class="sf-slide ${i === 0 ? 'active' : ''}" data-comp-zoom="${esc(c.id)}" data-zoom-start="${i}" style="cursor:pointer;"><img src="${esc(src)}" alt="${esc(c.thematic)}" loading="lazy" /></div>`)
              .join('')}
            <button type="button" class="sf-carousel-btn sf-carousel-prev" data-slide-dir="-1" aria-label="Previous">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" width="15" height="15"><path d="m15 18-6-6 6-6"/></svg>
            </button>
            <button type="button" class="sf-carousel-btn sf-carousel-next" data-slide-dir="1" aria-label="Next">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" width="15" height="15"><path d="m9 18 6-6-6-6"/></svg>
            </button>
          </div>
          <div class="activity-body" style="padding:1.15rem 1.25rem; gap:0.55rem;">
            <div class="activity-meta-row">
              <span class="meta-chip">${ICON.pin} ${esc(c.wilaya)}</span>
              ${c.date ? `<span class="meta-chip">${ICON.calendar} ${esc(c.date)}</span>` : ''}
            </div>
            <h3 class="activity-title">${esc(c.number)} — ${esc(c.thematic)}</h3>
            <p class="activity-summary">${esc(tText(c.summary))}</p>
            <div class="activity-footer">
              <button type="button" class="btn btn-secondary btn-sm" data-detail-type="competitions" data-detail-id="${esc(c.id)}">Gallery</button>
            </div>
          </div>
        </article>
      `;
    })
    .join('');

  bindCardCarousels(featuredGrid, '.comp-card');
  featuredGrid.querySelectorAll('[data-comp-zoom]').forEach((el) => {
    el.addEventListener('click', () => {
      const comp = featured.find((x) => x.id === el.dataset.compZoom);
      if (!comp || !comp.photos?.length) return;
      const list = comp.photos.map((url) => ({
        url,
        title: `${comp.thematic} — ${comp.wilaya}`,
        albumLabel: 'Competitions',
        date: comp.date || '',
        caption: tText(comp.summary),
        credit: 'Electro Minds Club'
      }));
      openLightboxFromList(list, Number(el.dataset.zoomStart || 0));
    });
  });
  bindDetailTriggers(featuredGrid);
}

// ==========================================================================
// 08: EVENTS (FRAMED PHOTO GALLERY + EXPANDABLE VIEW + FULLSCREEN LIGHTBOX)
// ==========================================================================
function renderEvents() {
  const groups = state.data.events || [];
  const allPhotos = [];
  groups.forEach((g) => {
    const photos = g.photos && g.photos.length ? g.photos : (g.cover ? [g.cover] : []);
    photos.forEach((url) => {
      allPhotos.push({
        url,
        albumLabel: 'Events Gallery',
        date: g.year || '2026',
        title: '',
        caption: '',
        credit: 'Electro Minds Club'
      });
    });
  });

  const grid = document.getElementById('eventsGrid');
  if (!grid) return;
  if (!allPhotos.length) {
    grid.innerHTML = `<div class="empty-state">No event photos yet.</div>`;
    return;
  }

  const initialLimit = window.innerWidth <= 640 ? 6 : 8;
  let expanded = false;

  const paintGallery = () => {
    const visible = expanded ? allPhotos : allPhotos.slice(0, initialLimit);
    const remaining = allPhotos.length - visible.length;

    grid.innerHTML = `
      <div class="ev-gallery-frame">
        <div class="ev-gallery-topbar">
          <div class="ev-gallery-topbar-left">
            <span class="ev-gallery-kicker mono">PHOTO GALLERY</span>
            <h3>Electro Minds Events Album</h3>
          </div>
          <div class="ev-gallery-topbar-right">
            <span class="pill-count mono">${allPhotos.length} Photos</span>
            <button type="button" class="btn btn-secondary btn-sm" id="evOpenSlideshowBtn">View Slideshow</button>
          </div>
        </div>

        <div class="ev-photo-gallery">
          ${visible
            .map((p, idx) => {
              const isLastCollapsed = !expanded && remaining > 0 && idx === visible.length - 1;
              return `
                <button type="button" class="ev-gallery-tile" data-ev-idx="${idx}" ${isLastCollapsed ? 'data-ev-expand-tile="1"' : ''} aria-label="View event photo ${idx + 1}">
                  <img src="${esc(p.url)}" alt="Electro Minds Club Event" loading="lazy" />
                  ${isLastCollapsed ? `<span class="ev-more-overlay">+${remaining} Photos</span>` : ''}
                </button>`;
            })
            .join('')}
        </div>

        ${allPhotos.length > initialLimit
          ? `<div class="ev-gallery-footer">
               <button type="button" class="btn btn-secondary btn-sm" id="evToggleGalleryBtn">
                 ${expanded ? 'Show Fewer Photos' : `Open Full Gallery (${allPhotos.length} Photos)`}
               </button>
             </div>`
          : ''
        }
      </div>
    `;

    document.getElementById('evOpenSlideshowBtn')?.addEventListener('click', () => {
      openLightboxFromList(allPhotos, 0);
    });

    document.getElementById('evToggleGalleryBtn')?.addEventListener('click', () => {
      expanded = !expanded;
      paintGallery();
    });

    grid.querySelectorAll('[data-ev-idx]').forEach((tile) => {
      tile.addEventListener('click', () => {
        if (tile.dataset.evExpandTile === '1') {
          expanded = true;
          paintGallery();
          return;
        }
        openLightboxFromList(allPhotos, Number(tile.dataset.evIdx));
      });
    });
  };

  paintGallery();
}

// ==========================================================================
// SHARED CAROUSEL, DETAIL MODAL & LIGHTBOX
// ==========================================================================
function bindCardCarousels(container, cardSelector) {
  container.querySelectorAll(cardSelector).forEach((card) => {
    const slides = card.querySelectorAll('.sf-slide');
    if (slides.length <= 1) return;
    let idx = 0;
    const dots = card.querySelectorAll('.sf-dot');
    const show = (next) => {
      idx = (next + slides.length) % slides.length;
      slides.forEach((s, i) => s.classList.toggle('active', i === idx));
      dots.forEach((d, i) => d.classList.toggle('active', i === idx));
    };
    card.querySelectorAll('[data-slide-dir]').forEach((btn) => {
      btn.addEventListener('click', (e) => { e.stopPropagation(); show(idx + Number(btn.dataset.slideDir)); });
    });
    dots.forEach((d) => {
      d.addEventListener('click', (e) => { e.stopPropagation(); show(Number(d.dataset.slideTo)); });
    });
  });
}

function bindDetailTriggers(container) {
  container.querySelectorAll('[data-detail-id]').forEach((el) => {
    el.addEventListener('click', () => openDetailModal(el.dataset.detailType, el.dataset.detailId));
  });
}

function openDetailModal(collection, id) {
  const list = state.data[collection] || [];
  const item = list.find((x) => x.id === id);
  if (!item) return;

  const title = item.name || tText(item.title);
  const desc = tText(item.description || item.summary);
  const photos = item.photos && item.photos.length ? item.photos : [item.cover || item.photo].filter(Boolean);

  const box = document.getElementById('detailModalContent');
  box.innerHTML = `
    <div style="display:grid; gap:1.15rem;">
      <div>
        <h3 style="font-family:var(--font-serif); font-size:1.5rem; line-height:1.2;">${esc(title)}</h3>
        <div class="activity-meta-row" style="margin-top:0.5rem;">
          ${item.date ? `<span class="meta-chip">${ICON.calendar} ${esc(item.date)}</span>` : ''}
          ${item.location || item.wilaya ? `<span class="meta-chip">${ICON.pin} ${esc(item.location || item.wilaya)}</span>` : ''}
        </div>
      </div>
      ${desc ? `<p style="color:var(--text-muted); font-size:0.92rem;">${esc(desc)}</p>` : ''}
      ${
        item.highlights?.length
          ? `<div style="background:var(--bg); border:1px solid var(--border); border-radius:14px; padding:0.95rem;">
               <ul class="highlights-list">${item.highlights.map((h) => `<li>${esc(h)}</li>`).join('')}</ul>
             </div>`
          : ''
      }
      <div class="detail-gallery">
        ${photos.map((url, idx) => `<img src="${esc(url)}" alt="${esc(title)}" data-zoom-idx="${idx}" />`).join('')}
      </div>
    </div>
  `;

  box.querySelectorAll('[data-zoom-idx]').forEach((img) => {
    img.addEventListener('click', () => {
      const photoObjects = photos.map((url) => ({
        url,
        title,
        albumLabel: collection,
        date: item.date || '',
        caption: desc,
        credit: 'Electro Minds Club'
      }));
      openLightboxFromList(photoObjects, Number(img.dataset.zoomIdx));
    });
  });

  openModal('detailModal');
}

function openLightboxFromList(list, index) {
  if (!list.length) return;
  state.lightboxList = list;
  state.lightboxIndex = (index + list.length) % list.length;
  renderLightboxCurrent();
  const lb = document.getElementById('lightboxModal');
  if (lb && !lb.classList.contains('open')) {
    lb.classList.add('open');
    history.pushState({ emcOverlay: 'lightboxModal', env: state.env, anchor: state.currentAnchor }, '');
  }
}

function renderLightboxCurrent() {
  const p = state.lightboxList[state.lightboxIndex];
  if (!p) return;
  document.getElementById('lightboxImg').src = p.url;
  document.getElementById('lightboxImg').alt = p.title || 'Electro Minds Club';
  document.getElementById('lightboxAlbum').textContent = p.albumLabel || '';
  document.getElementById('lightboxDate').textContent = p.date || '';
  document.getElementById('lightboxPath').textContent = '';
  document.getElementById('lightboxTitle').textContent = p.title || '';
  document.getElementById('lightboxCaption').textContent = p.caption || '';
  document.getElementById('lightboxCredit').textContent = `Source: ${p.credit || 'Electro Minds Club'}`;
}

function stepLightbox(delta) {
  if (!state.lightboxList.length) return;
  state.lightboxIndex = (state.lightboxIndex + delta + state.lightboxList.length) % state.lightboxList.length;
  renderLightboxCurrent();
}

function closeLightbox() {
  const lb = document.getElementById('lightboxModal');
  if (!lb || !lb.classList.contains('open')) return;
  lb.classList.remove('open');
  if (history.state && history.state.emcOverlay === 'lightboxModal') {
    state.suppressNextPop = true;
    history.back();
  }
}

// ==========================================================================
// ENVIRONMENT 2: REGISTRATIONS (AUTO-ORGANIZED CSV SHEET)
// ==========================================================================
function renderRegistrationsSheet() {
  const data = state.registrations;
  if (!data) return;

  const badge = document.getElementById('regTotalBadge');
  if (badge) badge.textContent = `${data.total} Registered`;

  const pills = document.getElementById('regSummaryPills');
  if (pills) {
    const entries = Object.entries(data.byYear || {});
    pills.innerHTML = entries
      .map(([yr, cnt]) => `<span class="meta-chip">${esc(yr)}: ${cnt}</span>`)
      .join('');
  }

  const tbody = document.getElementById('regSheetBody');
  if (!tbody) return;
  if (!data.items?.length) {
    tbody.innerHTML = `<tr><td colspan="5" style="text-align:center; padding:1.5rem; color:var(--text-muted);">No registrations yet. Submit the form to populate the organized CSV sheet.</td></tr>`;
    return;
  }

  tbody.innerHTML = data.items
    .map(
      (r, idx) => `
      <tr>
        <td class="mono">${idx + 1}</td>
        <td>${esc(r.fullName)}</td>
        <td>${esc(r.studyYear)}</td>
        <td>${esc(r.specialty)}</td>
        <td>${esc((r.softSkills || []).join(', ') || '—')}</td>
      </tr>
    `
    )
    .join('');
}

// ==========================================================================
// ADMIN CONTENT MANAGER (FULL TABLE OF CONTENTS)
// ==========================================================================
function openModal(id) {
  const el = document.getElementById(id);
  if (el && !el.classList.contains('open')) {
    el.classList.add('open');
    history.pushState({ emcOverlay: id, env: state.env, anchor: state.currentAnchor }, '');
  }
}
function closeModal(id) {
  const el = document.getElementById(id);
  if (!el || !el.classList.contains('open')) return;
  el.classList.remove('open');
  if (history.state && history.state.emcOverlay === id) {
    state.suppressNextPop = true;
    history.back();
  }
}

function adminHeaders(isJson = true) {
  const h = { 'x-admin-pin': state.adminPin || '' };
  if (isJson) h['Content-Type'] = 'application/json';
  return h;
}

function renderAdminPanels() {
  if (!state.isAdmin || !state.data) return;

  // Live Cloud Firestore Persistence Badge
  const pill = document.getElementById('adminCloudStatusPill');
  if (pill) {
    pill.textContent = 'Firebase Cloud Firestore: LIVE (Permanent 24/7 Storage)';
    pill.style.borderColor = 'rgba(16, 185, 129, 0.5)';
    pill.style.color = '#10b981';
  }

  // 1. Who We Are
  const c = state.data.club || {};
  const setVal = (id, v) => { const el = document.getElementById(id); if (el) el.value = v || ''; };
  setVal('adminClubName', c.name);
  setVal('adminClubMotto', c.motto);
  setVal('adminClubUniversity', c.university);
  setVal('adminClubLocation', c.location);
  setVal('adminClubEmail', c.email);
  setVal('adminClubPhone', c.phone);

  // 2. Stats
  const k = state.data.statistics?.kpis || {};
  const statFields = [
    ['activeMembers', 'Active Members'],
    ['vipMembers', 'VIP Members'],
    ['clubOfTheYearAwards', 'Club of the Year Awards'],
    ['bootcampsRun', 'Bootcamps Run'],
    ['workshopsDelivered', 'Weekly Workshops'],
    ['outingsOrganized', 'Scientific Trips'],
    ['hardwareProjects', 'Hardware Projects'],
    ['totalSocialReach', 'Total Social Reach']
  ];
  document.getElementById('adminStatsInputs').innerHTML = statFields
    .map(
      ([key, label]) => `
      <div class="form-group">
        <label>${label}</label>
        <input type="number" name="${key}" value="${k[key] ?? 0}" required />
      </div>`
    )
    .join('');

  // Helper: Drag-and-Drop + Arrow Move Controls for Admin Lists
  const DRAG_SVG = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" width="14" height="14"><circle cx="9" cy="6" r="1"/><circle cx="15" cy="6" r="1"/><circle cx="9" cy="12" r="1"/><circle cx="15" cy="12" r="1"/><circle cx="9" cy="18" r="1"/><circle cx="15" cy="18" r="1"/></svg>';
  const UP_SVG = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" width="13" height="13"><path d="m18 15-6-6-6 6"/></svg>';
  const DOWN_SVG = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" width="13" height="13"><path d="m6 9 6 6 6-6"/></svg>';

  const moveArrayItem = (arr, fromIdx, toIdx) => {
    if (!Array.isArray(arr) || fromIdx === toIdx || fromIdx < 0 || toIdx < 0 || fromIdx >= arr.length || toIdx >= arr.length) return false;
    const [moved] = arr.splice(fromIdx, 1);
    arr.splice(toIdx, 0, moved);
    return true;
  };

  const attachDragReorder = (container, onReorder) => {
    let dragFrom = null;
    container.querySelectorAll('.admin-row[data-idx]').forEach((row) => {
      row.addEventListener('dragstart', (e) => {
        dragFrom = Number(row.dataset.idx);
        row.classList.add('dragging');
        if (e.dataTransfer) e.dataTransfer.effectAllowed = 'move';
      });
      row.addEventListener('dragend', () => {
        row.classList.remove('dragging');
        container.querySelectorAll('.admin-row').forEach((r) => r.classList.remove('drag-over'));
      });
      row.addEventListener('dragover', (e) => {
        e.preventDefault();
        if (dragFrom !== null && Number(row.dataset.idx) !== dragFrom) {
          row.classList.add('drag-over');
        }
      });
      row.addEventListener('dragleave', () => row.classList.remove('drag-over'));
      row.addEventListener('drop', (e) => {
        e.preventDefault();
        row.classList.remove('drag-over');
        const dropTo = Number(row.dataset.idx);
        if (dragFrom !== null && dropTo !== dragFrom) {
          onReorder(dragFrom, dropTo);
        }
        dragFrom = null;
      });
    });
  };

  // 1B. History of Presidents & Vice Presidents (Admin Managed)
  const presList = document.getElementById('adminPresidentsList');
  if (presList) {
    const presidents = state.data.presidentsHistory || [];
    const rotDatalist = document.getElementById('presRotationSuggestions');
    if (rotDatalist) {
      const uniqueRots = Array.from(new Set(presidents.map((p) => String(p.rotation || '').trim()).filter(Boolean)));
      rotDatalist.innerHTML = uniqueRots.map((r) => `<option value="${esc(r)}"></option>`).join('');
    }
    presList.innerHTML = presidents.length
      ? presidents
          .map(
            (p, i) => `
          <div class="admin-row" draggable="true" data-idx="${i}">
            <div class="admin-row-main">
              <span class="admin-drag-handle" title="Drag to reorder">${DRAG_SVG}</span>
              ${p.photo
                ? `<img class="admin-thumb" src="${esc(p.photo)}" alt="${esc(p.name)}" />`
                : `<span class="admin-thumb-fallback">${esc(getInitials(p.name))}</span>`
              }
              <div style="min-width:0;">
                <span class="mono" style="color:${(p.role || '').toLowerCase().includes('vice') ? '#d97706' : 'var(--cyan)'}; font-size:0.7rem; font-weight:700; text-transform:uppercase;">${esc(p.role || 'President')}</span>
                <div><strong>${esc(p.name)}</strong> <span class="mono" style="color:var(--text-dim); font-size:0.74rem;">(${esc(p.rotation || 'Rotation')})</span></div>
                ${p.note ? `<div style="font-size:0.74rem; color:var(--text-muted);">${esc(p.note)}</div>` : ''}
              </div>
            </div>
            <div class="admin-row-actions">
              <button type="button" class="admin-move-btn" title="Move Up" data-move-pres-up="${i}" ${i === 0 ? 'disabled' : ''}>${UP_SVG}</button>
              <button type="button" class="admin-move-btn" title="Move Down" data-move-pres-down="${i}" ${i === presidents.length - 1 ? 'disabled' : ''}>${DOWN_SVG}</button>
              <button type="button" class="admin-edit-btn" data-edit-pres="${esc(p.id)}">Edit</button>
              <button type="button" class="btn-danger-sm" data-del-pres="${esc(p.id)}">Delete</button>
            </div>
          </div>`
          )
          .join('')
      : `<div class="empty-state" style="padding:0.95rem;">No presidents or vice presidents added yet. Use the form below to add them by rotation.</div>`;

    attachDragReorder(presList, (from, to) => {
      commitPortalUpdate((d) => { moveArrayItem(d.presidentsHistory, from, to); }, 'Presidents order saved.');
    });
    presList.querySelectorAll('[data-move-pres-up]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const idx = Number(btn.dataset.movePresUp);
        commitPortalUpdate((d) => { moveArrayItem(d.presidentsHistory, idx, idx - 1); }, 'Presidents order saved.');
      });
    });
    presList.querySelectorAll('[data-move-pres-down]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const idx = Number(btn.dataset.movePresDown);
        commitPortalUpdate((d) => { moveArrayItem(d.presidentsHistory, idx, idx + 1); }, 'Presidents order saved.');
      });
    });
    presList.querySelectorAll('[data-edit-pres]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const item = (state.data.presidentsHistory || []).find((p) => p.id === btn.dataset.editPres);
        if (!item) return;
        document.getElementById('adminPresEditId').value = item.id;
        document.getElementById('adminPresRole').value = item.role || 'President';
        document.getElementById('adminPresName').value = item.name || '';
        document.getElementById('adminPresRotation').value = item.rotation || '';
        document.getElementById('adminPresNote').value = item.note || '';
        document.getElementById('adminPresPhotoFile').value = '';
        document.getElementById('adminPresidentFormTitle').textContent = 'EDIT PRESIDENT / VICE PRESIDENT';
        document.getElementById('adminPresSubmitBtn').textContent = 'Save Changes';
        document.getElementById('adminPresCancelBtn').classList.remove('hidden');
        document.getElementById('adminPresName').focus();
      });
    });
    presList.querySelectorAll('[data-del-pres]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const id = btn.dataset.delPres;
        commitPortalUpdate((d) => { d.presidentsHistory = (d.presidentsHistory || []).filter((p) => p.id !== id); }, 'Entry removed.');
      });
    });
  }

  // 3. Members (Board + VIP — Reorderable + Editable)
  const boardArr = state.data.boardMembers || [];
  const boardList = document.getElementById('adminBoardList');
  boardList.innerHTML = boardArr
    .map(
      (b, i) => `
      <div class="admin-row" draggable="true" data-idx="${i}">
        <div class="admin-row-main">
          <span class="admin-drag-handle" title="Drag to reorder">${DRAG_SVG}</span>
          <div><strong>${esc(b.role)}:</strong> ${esc(b.name)} <span class="mono" style="color:var(--text-dim);">(${esc(b.department)})</span></div>
        </div>
        <div class="admin-row-actions">
          <button type="button" class="admin-move-btn" title="Move Up" data-move-board-up="${i}" ${i === 0 ? 'disabled' : ''}>${UP_SVG}</button>
          <button type="button" class="admin-move-btn" title="Move Down" data-move-board-down="${i}" ${i === boardArr.length - 1 ? 'disabled' : ''}>${DOWN_SVG}</button>
          <button type="button" class="admin-edit-btn" data-edit-board="${i}">Edit</button>
          <button type="button" class="btn-danger-sm" data-del-board="${i}">Delete</button>
        </div>
      </div>`
    )
    .join('');

  attachDragReorder(boardList, (from, to) => {
    commitPortalUpdate((d) => { moveArrayItem(d.boardMembers, from, to); }, 'Executive Board order saved.');
  });
  boardList.querySelectorAll('[data-move-board-up]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const idx = Number(btn.dataset.moveBoardUp);
      commitPortalUpdate((d) => { moveArrayItem(d.boardMembers, idx, idx - 1); }, 'Executive Board order saved.');
    });
  });
  boardList.querySelectorAll('[data-move-board-down]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const idx = Number(btn.dataset.moveBoardDown);
      commitPortalUpdate((d) => { moveArrayItem(d.boardMembers, idx, idx + 1); }, 'Executive Board order saved.');
    });
  });
  boardList.querySelectorAll('[data-edit-board]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const idx = Number(btn.dataset.editBoard);
      const item = boardArr[idx];
      if (!item) return;
      document.getElementById('adminBoardEditIdx').value = String(idx);
      document.getElementById('adminBoardRole').value = item.role || '';
      document.getElementById('adminBoardName').value = item.name || '';
      document.getElementById('adminBoardDept').value = item.department || '';
      document.getElementById('adminBoardSubmitBtn').textContent = 'Save Board Member';
      document.getElementById('adminBoardCancelBtn').classList.remove('hidden');
      document.getElementById('adminBoardName').focus();
    });
  });
  boardList.querySelectorAll('[data-del-board]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const idx = Number(btn.dataset.delBoard);
      commitPortalUpdate((d) => { d.boardMembers.splice(idx, 1); }, 'Board member removed.');
    });
  });

  const vipArr = state.data.vipMembers || [];
  const vipList = document.getElementById('adminVipList');
  vipList.innerHTML = vipArr
    .map(
      (v, i) => `
      <div class="admin-row" draggable="true" data-idx="${i}">
        <div class="admin-row-main">
          <span class="admin-drag-handle" title="Drag to reorder">${DRAG_SVG}</span>
          <div><span class="mono" style="color:var(--cyan);">VIP ${String(i + 1).padStart(2, '0')}</span> ${esc(v.name)}</div>
        </div>
        <div class="admin-row-actions">
          <button type="button" class="admin-move-btn" title="Move Up" data-move-vip-up="${i}" ${i === 0 ? 'disabled' : ''}>${UP_SVG}</button>
          <button type="button" class="admin-move-btn" title="Move Down" data-move-vip-down="${i}" ${i === vipArr.length - 1 ? 'disabled' : ''}>${DOWN_SVG}</button>
          <button type="button" class="admin-edit-btn" data-edit-vip="${i}">Edit</button>
          <button type="button" class="btn-danger-sm" data-del-vip="${i}">Delete</button>
        </div>
      </div>`
    )
    .join('');

  attachDragReorder(vipList, (from, to) => {
    commitPortalUpdate((d) => { moveArrayItem(d.vipMembers, from, to); }, 'VIP Members order saved.');
  });
  vipList.querySelectorAll('[data-move-vip-up]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const idx = Number(btn.dataset.moveVipUp);
      commitPortalUpdate((d) => { moveArrayItem(d.vipMembers, idx, idx - 1); }, 'VIP Members order saved.');
    });
  });
  vipList.querySelectorAll('[data-move-vip-down]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const idx = Number(btn.dataset.moveVipDown);
      commitPortalUpdate((d) => { moveArrayItem(d.vipMembers, idx, idx + 1); }, 'VIP Members order saved.');
    });
  });
  vipList.querySelectorAll('[data-edit-vip]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const idx = Number(btn.dataset.editVip);
      const item = vipArr[idx];
      if (!item) return;
      document.getElementById('adminVipEditIdx').value = String(idx);
      document.getElementById('adminVipName').value = item.name || '';
      document.getElementById('adminVipSubmitBtn').textContent = 'Save Name';
      document.getElementById('adminVipCancelBtn').classList.remove('hidden');
      document.getElementById('adminVipName').focus();
    });
  });
  vipList.querySelectorAll('[data-del-vip]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const idx = Number(btn.dataset.delVip);
      commitPortalUpdate((d) => { d.vipMembers.splice(idx, 1); }, 'VIP member removed.');
    });
  });

  // 3B. Members of the Month (Admin Managed — Auto-Grouped by Rotation Folder)
  const momList = document.getElementById('adminMomList');
  if (momList) {
    const moms = state.data.membersOfMonth || [];
    const momRotDatalist = document.getElementById('momRotationSuggestions');
    if (momRotDatalist) {
      const uniqueMomRots = Array.from(new Set(moms.map((m) => String(m.rotation || '').trim()).filter(Boolean)));
      momRotDatalist.innerHTML = uniqueMomRots.map((r) => `<option value="${esc(r)}"></option>`).join('');
    }
    momList.innerHTML = moms.length
      ? moms
          .map((m, i) => {
            const parsed = parseMomRotation(m.rotation);
            return `
          <div class="admin-row" draggable="true" data-idx="${i}">
            <div class="admin-row-main">
              <span class="admin-drag-handle" title="Drag to reorder">${DRAG_SVG}</span>
              ${m.photo
                ? `<img class="admin-thumb" src="${esc(m.photo)}" alt="${esc(m.name)}" />`
                : `<span class="admin-thumb-fallback">${esc(getInitials(m.name))}</span>`
              }
              <div style="min-width:0;">
                <span class="mono" style="color:#0284c7; font-size:0.68rem; font-weight:700;">FOLDER ${esc(parsed.folder)}</span>
                <div><strong>${esc(m.name)}</strong> <span class="mono" style="color:var(--cyan); font-size:0.74rem;">(${esc(m.rotation || 'Month')})</span></div>
                ${m.role ? `<div class="mono" style="color:var(--text-dim); font-size:0.72rem;">${esc(m.role)}</div>` : ''}
                ${m.note ? `<div style="font-size:0.74rem; color:var(--text-muted);">${esc(m.note)}</div>` : ''}
              </div>
            </div>
            <div class="admin-row-actions">
              <button type="button" class="admin-move-btn" title="Move Up" data-move-mom-up="${i}" ${i === 0 ? 'disabled' : ''}>${UP_SVG}</button>
              <button type="button" class="admin-move-btn" title="Move Down" data-move-mom-down="${i}" ${i === moms.length - 1 ? 'disabled' : ''}>${DOWN_SVG}</button>
              <button type="button" class="admin-edit-btn" data-edit-mom="${esc(m.id)}">Edit</button>
              <button type="button" class="btn-danger-sm" data-del-mom="${esc(m.id)}">Delete</button>
            </div>
          </div>`;
          })
          .join('')
      : `<div class="empty-state" style="padding:0.95rem;">No Members of the Month added yet. Use the form below to publish one.</div>`;

    attachDragReorder(momList, (from, to) => {
      commitPortalUpdate((d) => { moveArrayItem(d.membersOfMonth, from, to); }, 'Members of the Month order saved.');
    });
    momList.querySelectorAll('[data-move-mom-up]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const idx = Number(btn.dataset.moveMomUp);
        commitPortalUpdate((d) => { moveArrayItem(d.membersOfMonth, idx, idx - 1); }, 'Members of the Month order saved.');
      });
    });
    momList.querySelectorAll('[data-move-mom-down]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const idx = Number(btn.dataset.moveMomDown);
        commitPortalUpdate((d) => { moveArrayItem(d.membersOfMonth, idx, idx + 1); }, 'Members of the Month order saved.');
      });
    });
    momList.querySelectorAll('[data-edit-mom]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const item = (state.data.membersOfMonth || []).find((m) => m.id === btn.dataset.editMom);
        if (!item) return;
        document.getElementById('adminMomEditId').value = item.id;
        document.getElementById('adminMomName').value = item.name || '';
        document.getElementById('adminMomRotation').value = item.rotation || '';
        document.getElementById('adminMomRole').value = item.role || '';
        document.getElementById('adminMomNote').value = item.note || '';
        document.getElementById('adminMomPhotoFile').value = '';
        document.getElementById('adminMomFormTitle').textContent = 'EDIT MEMBER OF THE MONTH';
        document.getElementById('adminMomSubmitBtn').textContent = 'Save Changes';
        document.getElementById('adminMomCancelBtn').classList.remove('hidden');
        document.getElementById('adminMomName').focus();
      });
    });
    momList.querySelectorAll('[data-del-mom]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const id = btn.dataset.delMom;
        commitPortalUpdate((d) => { d.membersOfMonth = (d.membersOfMonth || []).filter((m) => m.id !== id); }, 'Member of the Month removed.');
      });
    });
  }

  // 4. Socials
  const socList = document.getElementById('adminSocialsList');
  socList.innerHTML = (state.data.socials || [])
    .map(
      (s) => `
      <div class="admin-row">
        <div><strong>${esc(s.platform)}</strong> — ${esc(s.handle)} (${esc(s.followers)})</div>
        <button type="button" class="btn-danger-sm" data-del-social="${esc(s.id)}">Delete</button>
      </div>`
    )
    .join('');
  socList.querySelectorAll('[data-del-social]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const id = btn.dataset.delSocial;
      commitPortalUpdate((d) => { d.socials = (d.socials || []).filter((s) => s.id !== id); }, 'Network removed.');
    });
  });

  // 5. Trips
  const tripsList = document.getElementById('adminTripsList');
  tripsList.innerHTML = (state.data.outings || [])
    .map(
      (o) => `
      <div class="admin-row">
        <div><strong>${esc(o.company || tText(o.title))}</strong> — ${esc(o.location || o.city || '')}</div>
        <button type="button" class="btn-danger-sm" data-del-trip="${esc(o.id)}">Delete</button>
      </div>`
    )
    .join('');
  tripsList.querySelectorAll('[data-del-trip]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const id = btn.dataset.delTrip;
      commitPortalUpdate((d) => { d.outings = (d.outings || []).filter((o) => o.id !== id); }, 'Trip removed.');
    });
  });

  // 6. Bootcamps
  const bcList = document.getElementById('adminBootcampsList');
  bcList.innerHTML = (state.data.bootcamps || [])
    .map(
      (b) => `
      <div class="admin-row">
        <div><strong>${esc(tText(b.title))}</strong> — ${esc(b.location)}</div>
        <button type="button" class="btn-danger-sm" data-del-bc="${esc(b.id)}">Delete</button>
      </div>`
    )
    .join('');
  bcList.querySelectorAll('[data-del-bc]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const id = btn.dataset.delBc;
      commitPortalUpdate((d) => { d.bootcamps = (d.bootcamps || []).filter((b) => b.id !== id); }, 'Bootcamp removed.');
    });
  });

  // 7. Competitions
  const compList = document.getElementById('adminCompetitionsList');
  compList.innerHTML = (state.data.competitions || [])
    .map(
      (c) => `
      <div class="admin-row">
        <div><span class="mono" style="color:var(--cyan);">${esc(c.number)}</span> <strong>${esc(c.wilaya)}</strong> — ${esc(c.thematic)}</div>
        <button type="button" class="btn-danger-sm" data-del-comp="${esc(c.id)}">Delete</button>
      </div>`
    )
    .join('');
  compList.querySelectorAll('[data-del-comp]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const id = btn.dataset.delComp;
      commitPortalUpdate((d) => { d.competitions = (d.competitions || []).filter((c) => c.id !== id); }, 'Competition removed.');
    });
  });

  // 8. Events
  const evList = document.getElementById('adminEventsList');
  evList.innerHTML = (state.data.events || [])
    .map(
      (e) => `
      <div class="admin-row">
        <div><strong>${esc(tText(e.title))}</strong> <span class="mono" style="color:var(--text-dim);">(${(e.photos || []).length} items)</span></div>
        <button type="button" class="btn-danger-sm" data-del-ev="${esc(e.id)}">Delete</button>
      </div>`
    )
    .join('');
  evList.querySelectorAll('[data-del-ev]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const id = btn.dataset.delEv;
      commitPortalUpdate((d) => { d.events = (d.events || []).filter((e) => e.id !== id); }, 'Event group removed.');
    });
  });

  // 8B. Links & Descriptions (Registrations & Recruitments — Admin Only)
  const pl = state.data.portalLinks || {};
  const regDescIn = document.getElementById('adminRegDescInput');
  if (regDescIn) regDescIn.value = pl.registrationsDescription || '';
  const recDescIn = document.getElementById('adminRecruitDescInput');
  if (recDescIn) recDescIn.value = pl.recruitmentsDescription || '';

  const renderAdminLinkList = (elId, section, links) => {
    const el = document.getElementById(elId);
    if (!el) return;
    el.innerHTML = links.length
      ? links
          .map(
            (l) => `
          <div class="admin-row">
            <div>
              <strong>${esc(l.title)}</strong>
              ${l.description ? `<div style="font-size:0.74rem; color:var(--text-muted);">${esc(l.description)}</div>` : ''}
              <div class="mono" style="font-size:0.68rem; color:var(--cyan); word-break:break-all;">${esc(l.url)}</div>
            </div>
            <button type="button" class="btn-danger-sm" data-del-plink-sec="${section}" data-del-plink-id="${esc(l.id)}">Delete</button>
          </div>`
          )
          .join('')
      : `<div class="empty-state" style="padding:0.9rem;">No links added yet.</div>`;

    el.querySelectorAll('[data-del-plink-id]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const key = btn.dataset.delPlinkSec === 'recruitments' ? 'recruitmentsLinks' : 'registrationsLinks';
        const id = btn.dataset.delPlinkId;
        commitPortalUpdate((d) => {
          d.portalLinks = d.portalLinks || {};
          d.portalLinks[key] = (d.portalLinks[key] || []).filter((l) => l.id !== id);
        }, 'Link deleted for everyone.');
      });
    });
  };

  renderAdminLinkList('adminRegLinksList', 'registrations', pl.registrationsLinks || []);
  renderAdminLinkList('adminRecruitLinksList', 'recruitments', pl.recruitmentsLinks || []);

  // 9. Registrations CSV (Admin Only — Full Organized Club Sheet)
  const regs = state.registrations?.items || [];
  const byYear = state.registrations?.byYear || {};
  const regSum = document.getElementById('adminRegSummary');
  if (regSum) regSum.textContent = `${regs.length} Registered — Auto-sorted by Year of Study -> Specialty -> Full Name`;

  const pills = document.getElementById('adminRegSummaryPills');
  if (pills) {
    pills.innerHTML = Object.entries(byYear)
      .map(([yr, cnt]) => `<span class="meta-chip">${esc(yr)}: ${cnt}</span>`)
      .join('');
  }

  const tbody = document.getElementById('adminRegistrationsBody');
  if (tbody) {
    tbody.innerHTML = regs.length
      ? regs
          .map(
            (r, idx) => `
            <tr>
              <td class="mono">${idx + 1}</td>
              <td>${esc(r.fullName)}</td>
              <td class="mono" style="font-size:0.74rem;">${esc(r.serialNumber || '—')}</td>
              <td>${esc(r.studyYear)}</td>
              <td>${esc(r.specialty)}</td>
              <td>${esc((r.softSkills || []).join(', ') || '—')}</td>
              <td class="mono" style="font-size:0.72rem;">${esc([r.email, r.phone].filter(Boolean).join(' / ') || '—')}</td>
              <td><button type="button" class="btn-danger-sm" data-del-reg="${esc(r.id)}">Delete</button></td>
            </tr>`
          )
          .join('')
      : `<tr><td colspan="8" style="text-align:center; padding:1.2rem; color:var(--text-muted);">No registrations yet.</td></tr>`;

    tbody.querySelectorAll('[data-del-reg]').forEach((btn) => {
      btn.addEventListener('click', async () => {
        try {
          await deleteRegistrationAdmin(btn.dataset.delReg);
          showToast('Registration deleted from Firestore.');
          await loadRegistrations();
        } catch (err) {
          showToast(err.message || 'Error deleting registration.');
        }
      });
    });
  }
}

// ==========================================================================
// ANIMATED CIRCUIT CANVAS (FOR BOTH WELCOME & HERO)
// ==========================================================================
function initCircuitCanvas(canvasId) {
  const canvas = document.getElementById(canvasId);
  if (!canvas) return;
  const ctx = canvas.getContext('2d');
  let w = 0, h = 0, nodes = [];

  function resize() {
    w = canvas.width = canvas.offsetWidth || window.innerWidth;
    h = canvas.height = canvas.offsetHeight || window.innerHeight;
    nodes = Array.from({ length: Math.min(44, Math.floor((w * h) / 26000) + 18) }, () => ({
      x: Math.random() * w,
      y: Math.random() * h,
      vx: (Math.random() - 0.5) * 0.4,
      vy: (Math.random() - 0.5) * 0.4,
      r: Math.random() * 1.9 + 1.1
    }));
  }

  function frame() {
    if (canvas.offsetWidth > 0 && canvas.offsetHeight > 0) {
      if (canvas.width !== canvas.offsetWidth || canvas.height !== canvas.offsetHeight) resize();
      ctx.clearRect(0, 0, w, h);
      for (let i = 0; i < nodes.length; i++) {
        const n = nodes[i];
        n.x += n.vx; n.y += n.vy;
        if (n.x < 0 || n.x > w) n.vx *= -1;
        if (n.y < 0 || n.y > h) n.vy *= -1;
        for (let j = i + 1; j < nodes.length; j++) {
          const m = nodes[j];
          const dist = Math.hypot(n.x - m.x, n.y - m.y);
          if (dist < 155) {
            ctx.strokeStyle = `rgba(56, 189, 248, ${(1 - dist / 155) * 0.22})`;
            ctx.lineWidth = 1;
            ctx.beginPath(); ctx.moveTo(n.x, n.y); ctx.lineTo(m.x, n.y); ctx.lineTo(m.x, m.y); ctx.stroke();
          }
        }
        ctx.fillStyle = 'rgba(34, 211, 238, 0.55)';
        ctx.beginPath(); ctx.arc(n.x, n.y, n.r, 0, Math.PI * 2); ctx.fill();
      }
    }
    requestAnimationFrame(frame);
  }

  resize();
  window.addEventListener('resize', resize);
  frame();
}

// ==========================================================================
// LIGHT & GENTLE BLUE WINTER SNOWFALL OVERLAY
// ==========================================================================
function initWinterBlueSnow() {
  const canvas = document.getElementById('winterSnowCanvas');
  if (!canvas) return;
  if (window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

  const ctx = canvas.getContext('2d');
  let w = 0;
  let h = 0;
  let flakes = [];

  const PALETTE = [
    'rgba(56, 189, 248, ',
    'rgba(125, 211, 252, ',
    'rgba(96, 165, 250, '
  ];

  function createFlake(randomY = false) {
    const isCrystal = Math.random() < 0.28;
    const radius = isCrystal ? Math.random() * 2.1 + 2.2 : Math.random() * 1.4 + 1.0;
    return {
      x: Math.random() * w,
      y: randomY ? Math.random() * h : -radius * 3,
      r: radius,
      vy: Math.random() * 0.55 + 0.28,
      vx: (Math.random() - 0.5) * 0.24,
      swayAmp: Math.random() * 0.38 + 0.12,
      swaySpeed: Math.random() * 0.012 + 0.006,
      phase: Math.random() * Math.PI * 2,
      rot: Math.random() * Math.PI * 2,
      rotSpeed: (Math.random() - 0.5) * 0.014,
      alpha: isCrystal ? Math.random() * 0.18 + 0.16 : Math.random() * 0.18 + 0.12,
      color: PALETTE[Math.floor(Math.random() * PALETTE.length)],
      isCrystal
    };
  }

  function resize() {
    w = canvas.width = window.innerWidth;
    h = canvas.height = window.innerHeight;
    const targetCount = w <= 640 ? 16 : 28;
    if (flakes.length !== targetCount) {
      flakes = Array.from({ length: targetCount }, () => createFlake(true));
    }
  }

  function drawCrystal(x, y, r, rot, color, alpha) {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(rot);
    ctx.strokeStyle = `${color}${alpha.toFixed(2)})`;
    ctx.lineWidth = 0.85;
    ctx.lineCap = 'round';
    for (let i = 0; i < 6; i++) {
      ctx.rotate(Math.PI / 3);
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.lineTo(0, -r);
      ctx.moveTo(0, -r * 0.58);
      ctx.lineTo(-r * 0.25, -r * 0.8);
      ctx.moveTo(0, -r * 0.58);
      ctx.lineTo(r * 0.25, -r * 0.8);
      ctx.stroke();
    }
    ctx.restore();
  }

  function tick() {
    ctx.clearRect(0, 0, w, h);
    for (let i = 0; i < flakes.length; i++) {
      const f = flakes[i];
      f.phase += f.swaySpeed;
      f.y += f.vy;
      f.x += f.vx + Math.sin(f.phase) * f.swayAmp;
      f.rot += f.rotSpeed;

      if (f.y > h + 14) {
        flakes[i] = createFlake(false);
        continue;
      }
      if (f.x < -14) f.x = w + 10;
      if (f.x > w + 14) f.x = -10;

      if (f.isCrystal) {
        drawCrystal(f.x, f.y, f.r, f.rot, f.color, f.alpha);
      } else {
        const grad = ctx.createRadialGradient(f.x, f.y, 0, f.x, f.y, f.r * 1.6);
        grad.addColorStop(0, `${f.color}${(f.alpha + 0.08).toFixed(2)})`);
        grad.addColorStop(1, `${f.color}0)`);
        ctx.fillStyle = grad;
        ctx.beginPath();
        ctx.arc(f.x, f.y, f.r * 1.6, 0, Math.PI * 2);
        ctx.fill();
      }
    }
    requestAnimationFrame(tick);
  }

  resize();
  window.addEventListener('resize', resize);
  tick();
}

// ==========================================================================
// INIT & EVENT LISTENERS
// ==========================================================================
document.addEventListener('DOMContentLoaded', () => {
  initWinterBlueSnow();
  initCircuitCanvas('welcomeCanvas');
  initCircuitCanvas('circuitCanvas');
  handleInitialRoute();
  loadOverview();

  // Real-time Cloud Firestore auto-sync: any Admin update reflects automatically for everyone
  let lastDataFingerprint = '';
  const applyIncomingPortalData = (liveData) => {
    const fp = JSON.stringify(liveData);
    if (fp === lastDataFingerprint) return;
    lastDataFingerprint = fp;
    state.data = liveData;
    state.dataSource = 'firestore';

    // Avoid resetting inputs if Admin is actively typing inside the Admin modal
    const activeEl = document.activeElement;
    const typingInAdmin = Boolean(
      activeEl &&
      activeEl.closest &&
      activeEl.closest('#adminModal') &&
      /INPUT|TEXTAREA|SELECT/.test(activeEl.tagName)
    );
    if (typingInAdmin) {
      renderHero();
      renderPresidentsHistory();
      renderStatistics();
      renderMembers();
      renderMembersOfMonth();
      renderSocials();
      renderOutings();
      renderBootcamps();
      renderCompetitions();
      renderEvents();
      renderPortalLinks();
      refreshMobileSwipePanels();
    } else {
      renderAll();
    }
  };

  subscribePortalData(applyIncomingPortalData);

  // Automatic mobile/desktop live update watcher (auto-actualizes without clicking Refresh)
  let pendingReload = false;
  const isUserBusyTyping = () => {
    const el = document.activeElement;
    if (el && /INPUT|TEXTAREA|SELECT/.test(el.tagName)) return true;
    const adminOpen = document.getElementById('adminModal')?.classList.contains('open');
    return Boolean(adminOpen);
  };

  const checkLiveAppVersion = async () => {
    if (document.visibilityState === 'hidden') return;
    try {
      const res = await fetch(`/version.json?t=${Date.now()}`, { cache: 'no-store' });
      if (!res.ok) return;
      const meta = await res.json();
      if (meta && meta.version && String(meta.version) !== APP_VERSION) {
        if (isUserBusyTyping()) {
          pendingReload = true;
        } else {
          window.location.reload();
        }
      }
    } catch (_) {
      // Ignore offline transient errors
    }
  };

  const syncOnResume = async () => {
    if (document.visibilityState === 'hidden') return;
    await checkLiveAppVersion();
    try {
      const { data } = await fetchPortalData();
      if (data) applyIncomingPortalData(data);
    } catch (_) {}
  };

  setInterval(() => {
    if (pendingReload && !isUserBusyTyping()) {
      window.location.reload();
      return;
    }
    checkLiveAppVersion();
  }, 12000);

  document.addEventListener('visibilitychange', syncOnResume);
  window.addEventListener('focus', syncOnResume);
  window.addEventListener('pageshow', (e) => {
    if (e.persisted) window.location.reload();
    else syncOnResume();
  });

  // Environment switchers & Step-by-Step Back
  document.querySelectorAll('[data-switch-env]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const target = btn.dataset.switchEnv;
      navigateToStep(target, target === 'about' ? '#who-we-are' : null, true);
    });
  });

  // Track section anchor jumps as individual navigation steps (for Back -> previous step only)
  document.querySelectorAll('a[href^="#"]').forEach((link) => {
    const href = link.getAttribute('href');
    if (!href || !ABOUT_ANCHORS.has(href)) return;
    link.addEventListener('click', (e) => {
      e.preventDefault();
      navigateToStep('about', href, true);
    });
  });

  document.getElementById('navBackBtn')?.addEventListener('click', goBackOneStep);

  window.addEventListener('popstate', (e) => {
    if (state.suppressNextPop) {
      state.suppressNextPop = false;
      return;
    }
    // If an overlay (Lightbox or Modal) was open and browser Back popped it, close ONLY the overlay
    if (closeTopOverlayOnly()) {
      return;
    }

    const st = e.state;
    if (st && st.emcStep) {
      if (state.stepStack.length > 1) state.stepStack.pop();
      applyViewStep(st.env, st.anchor);
      return;
    }

    const h = window.location.hash;
    if (h === '#registrations') applyViewStep('registrations', null);
    else if (h === '#recruitments') applyViewStep('recruitments', null);
    else if (h === '#about') applyViewStep('about', '#who-we-are');
    else if (ABOUT_ANCHORS.has(h)) applyViewStep('about', h);
    else applyViewStep('welcome', null);
  });

  // Theme toggles (welcome + navbar)
  const toggleTheme = () => {
    const next = document.documentElement.getAttribute('data-theme') === 'dark' ? 'light' : 'dark';
    document.documentElement.setAttribute('data-theme', next);
    if (state.data && state.env === 'about') renderCharts(state.data.statistics);
  };
  document.getElementById('themeToggle')?.addEventListener('click', toggleTheme);
  document.getElementById('welcomeThemeToggle')?.addEventListener('click', toggleTheme);

  // Mobile nav + Structured Dropdown Menus
  const closeAllDropdowns = () => {
    document.querySelectorAll('.nav-dropdown.open').forEach((dd) => {
      dd.classList.remove('open');
      dd.querySelector('.nav-dropdown-trigger')?.setAttribute('aria-expanded', 'false');
    });
  };

  document.getElementById('mobileMenuBtn')?.addEventListener('click', (e) => {
    e.stopPropagation();
    const navLinks = document.getElementById('navLinks');
    if (!navLinks) return;
    const isNowOpen = navLinks.classList.toggle('open');
    if (!isNowOpen) closeAllDropdowns();
  });

  document.querySelectorAll('.nav-dropdown-trigger').forEach((trigger) => {
    trigger.addEventListener('click', (e) => {
      e.stopPropagation();
      const dd = trigger.closest('.nav-dropdown');
      const wasOpen = dd.classList.contains('open');
      closeAllDropdowns();
      if (!wasOpen) {
        dd.classList.add('open');
        trigger.setAttribute('aria-expanded', 'true');
      }
    });
  });

  document.addEventListener('click', (e) => {
    if (!e.target.closest('.nav-dropdown')) closeAllDropdowns();
    if (!e.target.closest('#navbar')) {
      document.getElementById('navLinks')?.classList.remove('open');
    }
  });

  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') {
      closeAllDropdowns();
      document.getElementById('navLinks')?.classList.remove('open');
    }
  });

  document.querySelectorAll('#navLinks a').forEach((a) => {
    a.addEventListener('click', () => {
      closeAllDropdowns();
      document.getElementById('navLinks')?.classList.remove('open');
    });
  });

  // Lightbox
  document.getElementById('lightboxClose')?.addEventListener('click', closeLightbox);
  document.getElementById('lightboxPrev')?.addEventListener('click', () => stepLightbox(-1));
  document.getElementById('lightboxNext')?.addEventListener('click', () => stepLightbox(1));
  document.getElementById('lightboxModal')?.addEventListener('click', (e) => { if (e.target.id === 'lightboxModal') closeLightbox(); });
  document.addEventListener('keydown', (e) => {
    if (!document.getElementById('lightboxModal')?.classList.contains('open')) return;
    if (e.key === 'Escape') closeLightbox();
    if (e.key === 'ArrowLeft') stepLightbox(-1);
    if (e.key === 'ArrowRight') stepLightbox(1);
  });

  // Modals close
  document.querySelectorAll('[data-close-modal]').forEach((btn) => {
    btn.addEventListener('click', () => closeModal(btn.dataset.closeModal));
  });
  document.querySelectorAll('.modal-backdrop').forEach((bd) => {
    bd.addEventListener('click', (e) => { if (e.target === bd) closeModal(bd.id); });
  });

  // Soft Skills toggle chips in Registration Form
  document.querySelectorAll('#regSoftSkillChips .skill-chip').forEach((chip) => {
    chip.addEventListener('click', () => chip.classList.toggle('selected'));
  });

  // Member Registration Form Submit -> Cloud Firestore (public create only)
  document.getElementById('memberRegistrationForm')?.addEventListener('submit', async (e) => {
    e.preventDefault();
    const form = e.target;
    const selectedSkills = Array.from(document.querySelectorAll('#regSoftSkillChips .skill-chip.selected')).map((c) => c.dataset.skill);
    const customRaw = (document.getElementById('regCustomSkills')?.value || '').trim();
    if (customRaw) {
      customRaw.split(',').map((s) => s.trim()).filter(Boolean).forEach((s) => selectedSkills.push(s));
    }

    try {
      await submitStudentRegistration({
        fullName: form.fullName.value.trim(),
        serialNumber: form.serialNumber.value.trim(),
        studyYear: form.studyYear.value.trim(),
        specialty: form.specialty.value.trim(),
        softSkills: selectedSkills,
        email: form.email.value.trim(),
        phone: form.phone.value.trim()
      });
      showToast('Registration submitted successfully.');
      form.reset();
      document.querySelectorAll('#regSoftSkillChips .skill-chip.selected').forEach((c) => c.classList.remove('selected'));
      const banner = document.getElementById('regSuccessBanner');
      if (banner) banner.classList.remove('hidden');
      if (state.isAdmin) await loadRegistrations();
    } catch (err) {
      showToast(err.message || 'Registration error.');
    }
  });

  // Sync Admin UI with Firebase Auth session state
  watchAdminAuth(async (isAdmin) => {
    state.isAdmin = isAdmin;
    document.getElementById('adminAuthGate')?.classList.toggle('hidden', isAdmin);
    document.getElementById('adminWorkspace')?.classList.toggle('hidden', !isAdmin);
    if (isAdmin) {
      await loadRegistrations();
      renderAdminPanels();
    }
  });

  // Admin Content Manager open buttons
  document.querySelectorAll('[data-open-admin]').forEach((btn) => {
    btn.addEventListener('click', () => {
      openModal('adminModal');
      if (state.isAdmin) {
        loadRegistrations();
        renderAdminPanels();
      }
    });
  });

  // Admin password unlock (Firebase Auth Email/Password)
  document.getElementById('adminPinForm')?.addEventListener('submit', async (e) => {
    e.preventDefault();
    const inputEl = document.getElementById('adminPinInput');
    const password = inputEl.value.trim();
    try {
      await signInAdmin(password);
      inputEl.value = '';
      state.isAdmin = true;
      document.getElementById('adminAuthGate').classList.add('hidden');
      document.getElementById('adminWorkspace').classList.remove('hidden');
      await loadRegistrations();
      renderAdminPanels();
      showToast('Electro Minds Administration unlocked.');
    } catch (_) {
      showToast('Incorrect administrator password.');
    }
  });

  // Admin Lock / Sign Out
  document.getElementById('adminLockBtn')?.addEventListener('click', async () => {
    await signOutAdmin();
    state.isAdmin = false;
    state.registrations = null;
    document.getElementById('adminWorkspace').classList.add('hidden');
    document.getElementById('adminAuthGate').classList.remove('hidden');
    showToast('Admin panel locked.');
  });

  // Admin CSV Download (generated directly from live Firestore registrations)
  document.getElementById('adminCsvDownloadBtn')?.addEventListener('click', async () => {
    if (!state.isAdmin) return showToast('Please unlock Admin first.');
    try {
      const latest = await fetchRegistrationsAdmin();
      state.registrations = latest;
      renderAdminPanels();
      const csvText = buildOrganizedCsv(latest.items);
      const blob = new Blob([csvText], { type: 'text/csv;charset=utf-8;' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = 'electro-minds-registrations.csv';
      document.body.appendChild(a);
      a.click();
      a.remove();
      URL.revokeObjectURL(url);
      showToast('Organized CSV sheet downloaded.');
    } catch (err) {
      showToast(err.message || 'CSV export failed.');
    }
  });

  // Admin Tabs
  document.querySelectorAll('.admin-tab').forEach((tab) => {
    tab.addEventListener('click', () => {
      document.querySelectorAll('.admin-tab').forEach((t) => t.classList.remove('active'));
      document.querySelectorAll('.admin-panel').forEach((p) => p.classList.remove('active'));
      tab.classList.add('active');
      const map = {
        club: 'adminPanelClub',
        presidents: 'adminPanelPresidents',
        stats: 'adminPanelStats',
        members: 'adminPanelMembers',
        membersOfMonth: 'adminPanelMembersOfMonth',
        socials: 'adminPanelSocials',
        trips: 'adminPanelTrips',
        bootcamps: 'adminPanelBootcamps',
        competitions: 'adminPanelCompetitions',
        events: 'adminPanelEvents',
        portalLinks: 'adminPanelPortalLinks',
        registrations: 'adminPanelRegistrations'
      };
      document.getElementById(map[tab.dataset.adminTab])?.classList.add('active');
    });
  });

  // Admin Form 1: Who We Are
  document.getElementById('adminClubForm')?.addEventListener('submit', async (e) => {
    e.preventDefault();
    const body = Object.fromEntries(new FormData(e.target).entries());
    await commitPortalUpdate((d) => {
      ['name', 'motto', 'university', 'location', 'email', 'phone'].forEach((f) => {
        if (body[f] !== undefined) d.club[f] = String(body[f]).trim();
      });
    }, 'Who We Are info saved to Cloud Firestore.');
  });

  // Admin Form 2: Stats
  document.getElementById('adminStatsForm')?.addEventListener('submit', async (e) => {
    e.preventDefault();
    const kpis = Object.fromEntries(new FormData(e.target).entries());
    await commitPortalUpdate((d) => {
      d.statistics = d.statistics || { kpis: {} };
      d.statistics.kpis = d.statistics.kpis || {};
      Object.entries(kpis).forEach(([k, v]) => {
        if (!Number.isNaN(Number(v))) d.statistics.kpis[k] = Number(v);
      });
    }, 'Club statistics saved to Cloud Firestore.');
  });

  // Admin Form 1B: Add / Edit President or Vice President (History of Presidents)
  const resetPresidentForm = () => {
    const form = document.getElementById('adminPresidentForm');
    if (form) form.reset();
    const idEl = document.getElementById('adminPresEditId');
    if (idEl) idEl.value = '';
    const roleEl = document.getElementById('adminPresRole');
    if (roleEl) roleEl.value = 'President';
    const titleEl = document.getElementById('adminPresidentFormTitle');
    if (titleEl) titleEl.textContent = 'ADD PRESIDENT / VICE PRESIDENT';
    const subBtn = document.getElementById('adminPresSubmitBtn');
    if (subBtn) subBtn.textContent = 'Add to History';
    document.getElementById('adminPresCancelBtn')?.classList.add('hidden');
  };
  document.getElementById('adminPresCancelBtn')?.addEventListener('click', resetPresidentForm);

  document.getElementById('adminPresidentForm')?.addEventListener('submit', async (e) => {
    e.preventDefault();
    const form = e.target;
    const editId = String(document.getElementById('adminPresEditId')?.value || '').trim();
    const role = String(form.role?.value || 'President').trim();
    const name = String(form.name.value || '').trim();
    const rotation = String(form.rotation.value || '').trim();
    const note = String(form.note.value || '').trim();
    const file = form.photoFile?.files?.[0] || null;
    if (!name || !rotation) return showToast('Name and rotation are required.');
    try {
      const photoUrl = file ? await fileToCompressedDataUrl(file, 720, 0.78) : null;
      const ok = await commitPortalUpdate((d) => {
        d.presidentsHistory = d.presidentsHistory || [];
        if (editId) {
          const existing = d.presidentsHistory.find((p) => p.id === editId);
          if (existing) {
            existing.role = role;
            existing.name = name;
            existing.rotation = rotation;
            existing.note = note;
            if (photoUrl) existing.photo = photoUrl;
          }
        } else {
          d.presidentsHistory.push({
            id: `pres-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
            role,
            name,
            rotation,
            note,
            photo: photoUrl || ''
          });
        }
      }, editId ? `${role} updated live.` : `${role} added to History of Presidents.`);
      if (ok) resetPresidentForm();
    } catch (err) {
      showToast(err.message || 'Error processing photo.');
    }
  });

  // Admin Form 3A: Add / Edit Board Member
  const resetBoardForm = () => {
    document.getElementById('adminBoardForm')?.reset();
    const idxEl = document.getElementById('adminBoardEditIdx');
    if (idxEl) idxEl.value = '';
    const btn = document.getElementById('adminBoardSubmitBtn');
    if (btn) btn.textContent = 'Add Board Member';
    document.getElementById('adminBoardCancelBtn')?.classList.add('hidden');
  };
  document.getElementById('adminBoardCancelBtn')?.addEventListener('click', resetBoardForm);

  document.getElementById('adminBoardForm')?.addEventListener('submit', async (e) => {
    e.preventDefault();
    const body = Object.fromEntries(new FormData(e.target).entries());
    const editIdxRaw = String(document.getElementById('adminBoardEditIdx')?.value || '').trim();
    const isEdit = editIdxRaw !== '';
    const ok = await commitPortalUpdate((d) => {
      d.boardMembers = d.boardMembers || [];
      const payload = {
        role: String(body.role || '').trim(),
        name: String(body.name || '').trim(),
        department: String(body.department || 'Executive Board').trim()
      };
      if (isEdit && d.boardMembers[Number(editIdxRaw)]) {
        d.boardMembers[Number(editIdxRaw)] = payload;
      } else {
        d.boardMembers.push(payload);
      }
    }, isEdit ? 'Board member updated.' : 'Board member added.');
    if (ok) resetBoardForm();
  });

  // Admin Form 3B: Add / Edit VIP Member
  const resetVipForm = () => {
    document.getElementById('adminVipForm')?.reset();
    const idxEl = document.getElementById('adminVipEditIdx');
    if (idxEl) idxEl.value = '';
    const btn = document.getElementById('adminVipSubmitBtn');
    if (btn) btn.textContent = 'Add VIP Member';
    document.getElementById('adminVipCancelBtn')?.classList.add('hidden');
  };
  document.getElementById('adminVipCancelBtn')?.addEventListener('click', resetVipForm);

  document.getElementById('adminVipForm')?.addEventListener('submit', async (e) => {
    e.preventDefault();
    const body = Object.fromEntries(new FormData(e.target).entries());
    const editIdxRaw = String(document.getElementById('adminVipEditIdx')?.value || '').trim();
    const isEdit = editIdxRaw !== '';
    const ok = await commitPortalUpdate((d) => {
      d.vipMembers = d.vipMembers || [];
      const cleanName = String(body.name || '').trim();
      if (isEdit && d.vipMembers[Number(editIdxRaw)]) {
        d.vipMembers[Number(editIdxRaw)].name = cleanName;
      } else {
        d.vipMembers.push({ id: `vip-${Date.now()}`, name: cleanName });
      }
    }, isEdit ? 'VIP member updated.' : 'VIP member added.');
    if (ok) resetVipForm();
  });

  // Admin Form 3C: Add / Edit Member of the Month
  const resetMomForm = () => {
    document.getElementById('adminMomForm')?.reset();
    const idEl = document.getElementById('adminMomEditId');
    if (idEl) idEl.value = '';
    const titleEl = document.getElementById('adminMomFormTitle');
    if (titleEl) titleEl.textContent = 'ADD MEMBER OF THE MONTH';
    const btn = document.getElementById('adminMomSubmitBtn');
    if (btn) btn.textContent = 'Add Member of Month';
    document.getElementById('adminMomCancelBtn')?.classList.add('hidden');
  };
  document.getElementById('adminMomCancelBtn')?.addEventListener('click', resetMomForm);

  document.getElementById('adminMomForm')?.addEventListener('submit', async (e) => {
    e.preventDefault();
    const form = e.target;
    const editId = String(document.getElementById('adminMomEditId')?.value || '').trim();
    const name = String(form.name.value || '').trim();
    const rotation = String(form.rotation.value || '').trim();
    const role = String(form.role.value || '').trim();
    const note = String(form.note.value || '').trim();
    const file = form.photoFile?.files?.[0] || null;
    if (!name || !rotation) return showToast('Name and month / rotation are required.');
    try {
      const photoUrl = file ? await fileToCompressedDataUrl(file, 720, 0.78) : null;
      const ok = await commitPortalUpdate((d) => {
        d.membersOfMonth = d.membersOfMonth || [];
        if (editId) {
          const existing = d.membersOfMonth.find((m) => m.id === editId);
          if (existing) {
            existing.name = name;
            existing.rotation = rotation;
            existing.role = role;
            existing.note = note;
            if (photoUrl) existing.photo = photoUrl;
          }
        } else {
          d.membersOfMonth.push({
            id: `mom-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
            name,
            rotation,
            role,
            note,
            photo: photoUrl || ''
          });
        }
      }, editId ? 'Member of the Month updated live.' : 'Member of the Month published.');
      if (ok) resetMomForm();
    } catch (err) {
      showToast(err.message || 'Error processing photo.');
    }
  });

  // Admin Form 4: Add Social
  document.getElementById('adminSocialForm')?.addEventListener('submit', async (e) => {
    e.preventDefault();
    const body = Object.fromEntries(new FormData(e.target).entries());
    const ok = await commitPortalUpdate((d) => {
      d.socials = d.socials || [];
      d.socials.push({
        id: `soc-${Date.now()}`,
        platform: String(body.platform || '').trim(),
        handle: String(body.handle || body.platform || '').trim(),
        url: String(body.url || '').trim(),
        followers: String(body.followers || 'Active').trim(),
        metricLabel: { en: 'Community' },
        description: { en: `Follow Electro Minds Club on ${body.platform}.` },
        accent: '#38BDF8',
        icon: String(body.platform || 'default').toLowerCase(),
        active: true
      });
    }, 'Official network added.');
    if (ok) e.target.reset();
  });

  // Admin Form 5: Add Trip
  document.getElementById('adminTripForm')?.addEventListener('submit', async (e) => {
    e.preventDefault();
    const body = Object.fromEntries(new FormData(e.target).entries());
    const ok = await commitPortalUpdate((d) => {
      d.outings = d.outings || [];
      const company = String(body.title || '').trim();
      d.outings.unshift({
        id: `trip-${Date.now()}`,
        company,
        location: String(body.city || 'Algeria').trim(),
        date: String(body.date || '2026').trim(),
        title: { en: company },
        summary: { en: '' },
        cover: '',
        photos: [],
        highlights: String(body.highlights || '').split(',').map((s) => s.trim()).filter(Boolean)
      });
    }, 'Scientific trip added.');
    if (ok) e.target.reset();
  });

  // Admin Form 6: Add Bootcamp
  document.getElementById('adminBootcampForm')?.addEventListener('submit', async (e) => {
    e.preventDefault();
    const body = Object.fromEntries(new FormData(e.target).entries());
    const ok = await commitPortalUpdate((d) => {
      d.bootcamps = d.bootcamps || [];
      const title = String(body.title || '').trim();
      d.bootcamps.push({
        id: `bc-${Date.now()}`,
        edition: title,
        duration: String(body.duration || '3 Days').trim(),
        location: String(body.location || 'University of BBA').trim(),
        title: { en: title },
        summary: { en: '' },
        cover: '',
        photos: [],
        highlights: String(body.highlights || '').split(',').map((s) => s.trim()).filter(Boolean)
      });
    }, 'Bootcamp added.');
    if (ok) e.target.reset();
  });

  // Admin Form 7: Add Competition
  document.getElementById('adminCompetitionForm')?.addEventListener('submit', async (e) => {
    e.preventDefault();
    const body = Object.fromEntries(new FormData(e.target).entries());
    const ok = await commitPortalUpdate((d) => {
      d.competitions = d.competitions || [];
      const num = String(body.number || String(d.competitions.length + 1).padStart(2, '0')).trim();
      const wilaya = String(body.wilaya || '').trim();
      const thematic = String(body.thematic || '').trim();
      d.competitions.push({
        id: `comp-${Date.now()}`,
        number: num,
        wilaya,
        thematic,
        date: '',
        location: wilaya,
        category: 'National Competition',
        title: { en: `${num} — ${thematic} (${wilaya})` },
        summary: { en: String(body.summary || '').trim() },
        cover: '',
        photos: []
      });
    }, 'Competition added.');
    if (ok) e.target.reset();
  });

  // Admin Form 8: Upload Event Photos (Compressed directly into Firestore)
  document.getElementById('adminEventUploadForm')?.addEventListener('submit', async (e) => {
    e.preventDefault();
    const title = String(e.target.title.value || 'Club Event').trim();
    const files = Array.from(e.target.photos.files || []).slice(0, 4);
    if (!files.length) return showToast('Select at least 1 photo.');
    try {
      const dataUrls = await Promise.all(files.map((f) => fileToCompressedDataUrl(f, 900, 0.72)));
      const ok = await commitPortalUpdate((d) => {
        d.events = d.events || [];
        d.events.unshift({
          id: `ev-${Date.now()}`,
          group: 'events',
          year: '2026',
          date: '2026',
          category: title,
          location: 'University of Bordj Bou Arreridj',
          title: { en: title },
          summary: { en: '' },
          cover: dataUrls[0],
          photos: dataUrls
        });
      }, 'Event photos saved to Cloud Firestore.');
      if (ok) e.target.reset();
    } catch (err) {
      showToast(err.message || 'Error processing photos.');
    }
  });

  // Admin Form 8B-1: Save Registrations & Recruitments Descriptions
  document.getElementById('adminPortalDescForm')?.addEventListener('submit', async (e) => {
    e.preventDefault();
    const body = Object.fromEntries(new FormData(e.target).entries());
    await commitPortalUpdate((d) => {
      d.portalLinks = d.portalLinks || { registrationsLinks: [], recruitmentsLinks: [] };
      d.portalLinks.registrationsDescription = String(body.registrationsDescription || '').trim();
      d.portalLinks.recruitmentsDescription = String(body.recruitmentsDescription || '').trim();
    }, 'Descriptions saved live for everyone.');
  });

  // Admin Form 8B-2: Add Link to Registrations or Recruitments
  document.getElementById('adminPortalLinkForm')?.addEventListener('submit', async (e) => {
    e.preventDefault();
    const body = Object.fromEntries(new FormData(e.target).entries());
    const ok = await commitPortalUpdate((d) => {
      d.portalLinks = d.portalLinks || { registrationsLinks: [], recruitmentsLinks: [] };
      const key = body.section === 'recruitments' ? 'recruitmentsLinks' : 'registrationsLinks';
      d.portalLinks[key] = d.portalLinks[key] || [];
      d.portalLinks[key].push({
        id: `lnk-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
        title: String(body.title || '').trim(),
        url: String(body.url || '').trim(),
        description: String(body.description || '').trim()
      });
    }, 'Link published live for everyone.');
    if (ok) e.target.reset();
  });
});
