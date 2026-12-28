# Instagram Posts Log (@electro_minds_club)

Profile: https://www.instagram.com/electro_minds_club/
Target media cache folder: `public/uploads/social/instagram/`
Target sync database: `data/social_events.json`

Use this note to track Instagram post links, titles, dates, and target categories when adding posts manually or syncing via `npm run sync:export` / `npm run sync:graph`.

---

## Logged Posts

### Post 1 — DgdjqWkEU6B
- **Original URL:** https://www.instagram.com/p/DgdjqWkEU6B/
- **Shortcode:** `DgdjqWkEU6B`
- **Status:** Link saved (caption and original photo/reel pending official Meta export ZIP or Meta Graph API token in `.env`)
- **Target Category:** `official_events` | `workshops` | `outings` | `club_life`
- **Local Media Path:** `public/uploads/social/instagram/DgdjqWkEU6B/`

---

## Template for Adding More Posts
```markdown
### Post N — <SHORTCODE>
- **Original URL:** https://www.instagram.com/p/<SHORTCODE>/
- **Title:** <Post Title>
- **Date:** YYYY-MM-DD
- **Category:** official_events | workshops | outings | club_life
- **Media Type:** photo | carousel | reel
- **Caption:** <Full caption>
```
