/**
 * Official Instagram Export Auto-Organizer for @electro_minds_club
 *
 * Usage:
 * 1. Download your Instagram account data in JSON format from Meta Accounts Center.
 * 2. Extract the ZIP into: data/instagram-export/
 *    (so posts_1.json and the media/posts/ folder are inside data/instagram-export/)
 * 3. Run: npm run import:instagram
 *
 * Every post caption is classified into the exact server path:
 * - weekly-workshops  (/uploads/weekly-workshops/)
 * - bootcamps         (/uploads/bootcamps/)
 * - outings           (/uploads/outings/)
 * - members-of-month  (/uploads/members-of-month/)
 * - projects          (/uploads/projects/)
 * - events            (/uploads/events/)
 */

const fs = require('fs');
const path = require('path');
const { ROOT_DIR, UPLOADS_DIR, MEDIA_CATEGORIES } = require('../src/config/paths');
const { readDB, writeDB } = require('../src/db/store');

const EXPORT_DIR = path.join(ROOT_DIR, 'data', 'instagram-export');

function findJsonFiles(dir, matchName) {
  const results = [];
  if (!fs.existsSync(dir)) return results;
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) results.push(...findJsonFiles(full, matchName));
    else if (entry.name.toLowerCase().includes(matchName) && entry.name.endsWith('.json')) results.push(full);
  }
  return results;
}

function classifyCaption(caption = '') {
  const text = caption.toLowerCase();
  if (/member of the month|membre du mois|hall of fame|best member/.test(text)) return 'members-of-month';
  if (/weekly\s*workshop|atelier hebdomadaire|workshop/.test(text)) return 'weekly-workshops';
  if (/bootcamp|boot\s*camp|formation intensive/.test(text)) return 'bootcamps';
  if (/outing|sortie|trip|visite industrielle|excursion|field visit/.test(text)) return 'outings';
  if (/github|prototype|robotic arm|tesla coil|smart home|smart farm|pov display|pcb|arduino|esp32/.test(text)) return 'projects';
  return 'events';
}

function decodeMetaUtf8(str = '') {
  try {
    return Buffer.from(str, 'latin1').toString('utf8');
  } catch {
    return str;
  }
}

function runImport() {
  if (!fs.existsSync(EXPORT_DIR)) {
    fs.mkdirSync(EXPORT_DIR, { recursive: true });
    console.log(`Created ${EXPORT_DIR}`);
    console.log('Place your official Instagram JSON export inside data/instagram-export/ and re-run: npm run import:instagram');
    return { importedPosts: 0, importedPhotos: 0 };
  }

  const postJsonFiles = findJsonFiles(EXPORT_DIR, 'posts_');
  if (!postJsonFiles.length) {
    console.log('No posts_*.json found inside data/instagram-export/.');
    return { importedPosts: 0, importedPhotos: 0 };
  }

  const db = readDB();
  let importedPosts = 0;
  let importedPhotos = 0;

  for (const jsonPath of postJsonFiles) {
    const raw = JSON.parse(fs.readFileSync(jsonPath, 'utf8'));
    const posts = Array.isArray(raw) ? raw : raw.ig_other_media || [];

    for (const post of posts) {
      const mediaItems = post.media || [post];
      const rawTitle = post.title || mediaItems[0]?.title || '';
      const caption = decodeMetaUtf8(rawTitle).trim();
      const ts = post.creation_timestamp || mediaItems[0]?.creation_timestamp;
      const dateObj = ts ? new Date(ts * 1000) : new Date();
      const dateStr = dateObj.toISOString().slice(0, 10);
      const year = dateStr.slice(0, 4);

      // Skip future dates beyond 2026
      if (Number(year) > 2026 || Number(year) < 2022) continue;

      const category = classifyCaption(caption);
      const catMeta = MEDIA_CATEGORIES[category];
      const targetDir = path.join(UPLOADS_DIR, catMeta.folder);
      if (!fs.existsSync(targetDir)) fs.mkdirSync(targetDir, { recursive: true });

      const copiedUrls = [];
      for (const m of mediaItems) {
        if (!m.uri) continue;
        const srcPath = path.join(EXPORT_DIR, m.uri);
        if (!fs.existsSync(srcPath)) continue;
        const ext = path.extname(srcPath).toLowerCase();
        if (!['.jpg', '.jpeg', '.png', '.webp', '.gif'].includes(ext)) continue;

        const destName = `ig-${dateStr}-${path.basename(srcPath)}`;
        const destPath = path.join(targetDir, destName);
        if (!fs.existsSync(destPath)) {
          fs.copyFileSync(srcPath, destPath);
        }
        const publicUrl = `/uploads/${catMeta.folder}/${destName}`;
        copiedUrls.push(publicUrl);

        if (!db.photos.some((p) => p.url === publicUrl)) {
          db.photos.unshift({
            id: `ph-ig-${Date.now()}-${importedPhotos}`,
            title: caption.split('\n')[0].slice(0, 80) || `${catMeta.label.en} (${dateStr})`,
            album: category,
            albumLabel: catMeta.label.fr,
            pathTag: `/uploads/${catMeta.folder}/`,
            year,
            date: dateStr,
            url: publicUrl,
            instagramUrl: 'https://www.instagram.com/electro_minds_club/',
            caption: caption.slice(0, 260) || 'Electro Minds Club (@electro_minds_club)',
            credit: 'Instagram @electro_minds_club'
          });
          importedPhotos += 1;
        }
      }

      if (!copiedUrls.length) continue;
      const shortTitle = caption.split('\n')[0].slice(0, 90) || `${catMeta.label.en} — ${dateStr}`;
      const recordId = `ig-${category}-${dateStr}-${importedPosts}`;

      if (category === 'weekly-workshops' && !db.weeklyWorkshops.some((x) => x.cover === copiedUrls[0])) {
        db.weeklyWorkshops.unshift({
          id: recordId,
          year,
          season: `${Number(year) - 1}/${year}`,
          episode: `WW-${String(db.weeklyWorkshops.length + 1).padStart(2, '0')}`,
          date: dateStr,
          topic: 'Instagram Workshop',
          mentor: 'Electro Minds Club',
          location: 'Electronics Faculty Top Floor, Univ-BBA',
          instagramUrl: 'https://www.instagram.com/electro_minds_club/',
          title: { fr: shortTitle, en: shortTitle, ar: shortTitle },
          summary: { fr: caption.slice(0, 280), en: caption.slice(0, 280), ar: caption.slice(0, 280) },
          cover: copiedUrls[0],
          photos: copiedUrls
        });
        importedPosts += 1;
      } else if (category === 'events' && !db.events.some((x) => x.cover === copiedUrls[0])) {
        db.events.unshift({
          id: recordId,
          year,
          date: dateStr,
          location: 'Universite BBA, Bordj Bou Arreridj',
          category: 'Instagram Event',
          participants: 100,
          instagramUrl: 'https://www.instagram.com/electro_minds_club/',
          title: { fr: shortTitle, en: shortTitle, ar: shortTitle },
          summary: { fr: caption.slice(0, 280), en: caption.slice(0, 280), ar: caption.slice(0, 280) },
          cover: copiedUrls[0],
          photos: copiedUrls,
          highlights: []
        });
        importedPosts += 1;
      } else if (category === 'outings' && !db.outings.some((x) => x.cover === copiedUrls[0])) {
        db.outings.unshift({
          id: recordId,
          year,
          date: dateStr,
          destination: 'Club Outing',
          city: 'Bordj Bou Arreridj',
          participants: 40,
          instagramUrl: 'https://www.instagram.com/electro_minds_club/',
          title: { fr: shortTitle, en: shortTitle, ar: shortTitle },
          summary: { fr: caption.slice(0, 280), en: caption.slice(0, 280), ar: caption.slice(0, 280) },
          cover: copiedUrls[0],
          photos: copiedUrls,
          highlights: []
        });
        importedPosts += 1;
      } else if (category === 'bootcamps' && !db.bootcamps.some((x) => x.cover === copiedUrls[0])) {
        db.bootcamps.unshift({
          id: recordId,
          year,
          date: dateStr,
          duration: 'Bootcamp',
          location: 'Labo Electro Minds, Univ-BBA',
          category: 'Bootcamp',
          level: 'All Levels',
          participants: 40,
          instagramUrl: 'https://www.instagram.com/electro_minds_club/',
          title: { fr: shortTitle, en: shortTitle, ar: shortTitle },
          summary: { fr: caption.slice(0, 280), en: caption.slice(0, 280), ar: caption.slice(0, 280) },
          cover: copiedUrls[0],
          photos: copiedUrls,
          highlights: []
        });
        importedPosts += 1;
      } else if (category === 'members-of-month' && !db.membersOfMonth.some((x) => x.photo === copiedUrls[0])) {
        db.membersOfMonth.unshift({
          id: recordId,
          name: shortTitle,
          month: dateStr,
          year,
          department: 'Electro Minds Club',
          role: 'Member of the Month',
          achievement: { fr: caption.slice(0, 240), en: caption.slice(0, 240), ar: caption.slice(0, 240) },
          photo: copiedUrls[0],
          instagramUrl: 'https://www.instagram.com/electro_minds_club/'
        });
        importedPosts += 1;
      }
    }
  }

  writeDB(db);
  console.log(`Imported ${importedPosts} posts and ${importedPhotos} photos from @electro_minds_club export.`);
  return { importedPosts, importedPhotos };
}

if (require.main === module) {
  runImport();
}

module.exports = { runImport };
