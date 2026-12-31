const fs = require('fs');
const { DATA_FILE } = require('../config/paths');
const { pushFileToCloud } = require('../services/cloudStore.service');

function readDB() {
  const raw = fs.readFileSync(DATA_FILE, 'utf8');
  return JSON.parse(raw);
}

function writeDB(data) {
  const serialized = JSON.stringify(data, null, 2);
  fs.writeFileSync(DATA_FILE, serialized, 'utf8');
  // Persist immediately to private Cloud Gist so Manual Deploy / code pushes never erase Admin work
  pushFileToCloud('club-data.json', serialized);
}

function computeLiveStats(db) {
  const eventsCount = Math.max(db.statistics.kpis.eventsHosted, (db.events || []).length);
  const bootcampsCount = Math.max(db.statistics.kpis.bootcampsRun, (db.bootcamps || []).length);
  const workshopsCount = Math.max(db.statistics.kpis.workshopsDelivered, (db.weeklyWorkshops || []).length);
  const outingsCount = Math.max(db.statistics.kpis.outingsOrganized || 8, (db.outings || []).length);
  const projectsCount = Math.max(db.statistics.kpis.hardwareProjects, (db.projects || []).length);

  const albumCounts = (db.photos || []).reduce((acc, p) => {
    acc[p.album] = (acc[p.album] || 0) + 1;
    return acc;
  }, {});

  const yearsCounts = (db.events || []).reduce((acc, ev) => {
    const y = String(ev.year || (ev.date || '').slice(0, 4));
    if (y) acc[y] = (acc[y] || 0) + 1;
    return acc;
  }, {});

  return {
    ...db.statistics,
    liveSummary: {
      eventsCount,
      bootcampsCount,
      workshopsCount,
      outingsCount,
      projectsCount,
      membersOfMonthCount: (db.membersOfMonth || []).length,
      photosCount: (db.photos || []).length,
      socialsCount: (db.socials || []).filter((s) => s.active !== false).length
    },
    albumCounts,
    yearsCounts
  };
}

module.exports = {
  readDB,
  writeDB,
  computeLiveStats
};
