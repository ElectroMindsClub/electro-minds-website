const path = require('path');

const ROOT_DIR = path.resolve(__dirname, '..', '..');
const DATA_FILE = path.join(ROOT_DIR, 'data', 'club-data.json');
const SOCIAL_DATA_FILE = path.join(ROOT_DIR, 'data', 'social_events.json');
const SOCIAL_EXPORT_DIR = path.join(ROOT_DIR, 'data', 'social-export');
const PUBLIC_DIR = path.join(ROOT_DIR, 'public');
const UPLOADS_DIR = path.join(PUBLIC_DIR, 'uploads');
const SOCIAL_UPLOADS_DIR = path.join(UPLOADS_DIR, 'social');

const MEDIA_CATEGORIES = {
  events: {
    folder: 'events',
    label: { fr: 'Evenements', en: 'Events', ar: 'الفعاليات' }
  },
  bootcamps: {
    folder: 'bootcamps',
    label: { fr: 'Bootcamps', en: 'Bootcamps', ar: 'المعسكرات' }
  },
  'weekly-workshops': {
    folder: 'weekly-workshops',
    label: { fr: 'Weekly Workshops', en: 'Weekly Workshops', ar: 'الورشات الاسبوعية' }
  },
  outings: {
    folder: 'outings',
    label: { fr: 'Outings & Sorties', en: 'Outings & Field Trips', ar: 'الخرجات العلمية' }
  },
  'members-of-month': {
    folder: 'members-of-month',
    label: { fr: 'Members of the Month', en: 'Members of the Month', ar: 'اعضاء الشهر' }
  },
  projects: {
    folder: 'projects',
    label: { fr: 'Projets GitHub', en: 'GitHub Projects', ar: 'مشاريع GitHub' }
  }
};

module.exports = {
  ROOT_DIR,
  DATA_FILE,
  SOCIAL_DATA_FILE,
  SOCIAL_EXPORT_DIR,
  PUBLIC_DIR,
  UPLOADS_DIR,
  SOCIAL_UPLOADS_DIR,
  MEDIA_CATEGORIES
};
