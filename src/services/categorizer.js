/**
 * Multilingual Automatic Event Categorizer (English, French, Arabic)
 * Shared by Express routes and mirrored in scripts/sync_social.py.
 */

const VALID_CATEGORIES = ['official_events', 'workshops', 'outings', 'club_life'];

const CATEGORY_RULES = [
  {
    category: 'outings',
    patterns: [
      /\bouting(s)?\b/i,
      /\bsortie(s)?\b/i,
      /\bexcursion(s)?\b/i,
      /\b(field\s*)?trip(s)?\b/i,
      /\b(industrial|scientific|technical|field)\s*visit(e|s)?\b/i,
      /\bvisite\s*(industrielle|scientifique|technique)?\b/i,
      /\bdelegation(s)?\b/i,
      /\bd[eé]l[eé]gation(s)?\b/i,
      /\bb[eé]ja[iï]a\b/i,
      /\balgiers\b/i,
      /\balger\b/i,
      /\bs[eé]tif\b/i,
      /\bvoyage\b/i,
      /خرجة/,
      /زيارة/,
      /رحلة/,
      /وفد/
    ]
  },
  {
    category: 'workshops',
    patterns: [
      /\bweekly\s*workshop\b/i,
      /\bworkshop(s)?\b/i,
      /\bboot\s*camp(s)?\b/i,
      /\btraining(s)?\b/i,
      /\bformation(s)?\b/i,
      /\batelier(s)?\b/i,
      /\barduino\b/i,
      /\besp32\b/i,
      /\bstm32\b/i,
      /\bc\s*programming\b/i,
      /\blangage\s*c\b/i,
      /\bpcb\b/i,
      /\bkicad\b/i,
      /\bsoldering\b/i,
      /\bsoudure\b/i,
      /\biot\b/i,
      /\b(ai|artificial\s*intelligence|machine\s*learning)\b/i,
      /\bdatacamp\b/i,
      /\bpython\b/i,
      /\bproteus\b/i,
      /\bsolidworks\b/i,
      /ورشة/,
      /ورشات/,
      /معسكر/,
      /تكوين/,
      /تدريب/,
      /دورة/
    ]
  },
  {
    category: 'official_events',
    patterns: [
      /\bopening\b/i,
      /\bouverture\b/i,
      /\bfestival\b/i,
      /\bhackathon\b/i,
      /\bcomp[eé]tition(s)?\b/i,
      /\bchallenge\b/i,
      /\bclub\s*launch\b/i,
      /\blancement\b/i,
      /\bconf[eé]rence(s)?\b/i,
      /\bexpo(sition)?\b/i,
      /\bopen\s*day\b/i,
      /\bportes\s*ouvertes\b/i,
      /\brecruit(ment|ing)\b/i,
      /\brecrutement\b/i,
      /\bannouncement\b/i,
      /\bannonce\s*officielle\b/i,
      /\bc[eé]r[eé]mon(y|ie)\b/i,
      /\bmember\s*of\s*the\s*month\b/i,
      /\bmembre\s*du\s*mois\b/i,
      /\bevent\b/i,
      /\b[eé]v[eé]nement\b/i,
      /\bsalon\b/i,
      /مسابقة/,
      /هاكاثون/,
      /افتتاح/,
      /تظاهرة/,
      /مؤتمر/,
      /إعلان/,
      /الأبواب\s*المفتوحة/,
      /عضو\s*الشهر/
    ]
  },
  {
    category: 'club_life',
    patterns: [
      /\breel(s)?\b/i,
      /\brecap\b/i,
      /\baftermovie\b/i,
      /\bbehind\s*the\s*scenes\b/i,
      /\bbts\b/i,
      /\bcoulisses\b/i,
      /\bhighlight(s)?\b/i,
      /\bvibes\b/i,
      /\bthrowback\b/i,
      /\bmemories\b/i,
      /كواليس/,
      /ملخص/,
      /ذكريات/
    ]
  }
];

function classifyPost(caption = '', mediaType = 'photo') {
  const text = String(caption || '');
  const scores = { outings: 0, workshops: 0, official_events: 0, club_life: 0 };

  for (const rule of CATEGORY_RULES) {
    for (const rx of rule.patterns) {
      if (rx.test(text)) {
        scores[rule.category] += 1;
      }
    }
  }

  let best = null;
  let maxScore = 0;
  for (const cat of ['outings', 'workshops', 'official_events', 'club_life']) {
    if (scores[cat] > maxScore) {
      maxScore = scores[cat];
      best = cat;
    }
  }

  if (best) return best;
  return mediaType === 'reel' ? 'club_life' : 'club_life';
}

module.exports = {
  VALID_CATEGORIES,
  classifyPost
};
