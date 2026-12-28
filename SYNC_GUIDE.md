# Electro Minds Club — Social Media Sync Guide

This guide explains how to synchronize all real posts, multi-photo carousels, and Reels/videos from **Instagram (`@electro_minds_club`)** and **Facebook** into your Electro Minds Club web server without altering any photos or relying on expiring Meta CDN URLs.

---

## Architecture Overview

| Component | Path | Role |
| --- | --- | --- |
| Sync Engine (Python) | `scripts/sync_social.py` | Fetches media via Meta Graph API, Meta Export ZIP/JSON, `instaloader`, or `yt-dlp`; caches media locally byte-for-byte; deduplicates & classifies posts |
| Social Data Store | `data/social_events.json` | Stores posts (`ig_<id>` / `fb_<id>`), merged cross-platform links, manual category overrides, and sync logs |
| Local Media Cache | `public/uploads/social/` | Stores original photos, carousel slides, and `.mp4` reels locally so CDN links never expire |
| Express Social API | `src/routes/social.routes.js` | Exposes `GET /api/social/posts`, `GET /api/social/status`, `POST /api/social/sync`, `POST /api/social/upload-export`, `PATCH /api/social/posts/:id/category` |
| Auto-Sync Scheduler | `src/services/scheduler.js` | Built-in `node-cron` recurring sync inside `server.js` |
| GitHub Actions Cron | `.github/workflows/social-sync.yml` | Runs sync every 6 hours and commits newly cached media automatically |

---

## Method 1: Automated Sync via Official Meta Graph API (Recommended)

1. Copy `.env.example` to `.env`:
   ```powershell
   Copy-Item .env.example .env
   ```
2. Ensure `@electro_minds_club` is set to an **Instagram Professional (Business or Creator)** account and linked to your **Facebook Page**.
3. In the [Meta Developers Portal](https://developers.facebook.com/):
   - Create an App with **Instagram Graph API** & **Pages API** permissions (`instagram_basic`, `pages_read_engagement`, `pages_show_list`).
   - Generate a **Long-Lived Page Access Token** (`FB_ACCESS_TOKEN`) and retrieve your `FB_PAGE_ID` and linked `IG_USER_ID` (you can use the same Page token for `IG_ACCESS_TOKEN`).
4. Paste the values into `.env`:
   ```env
   IG_USER_ID=17841400000000000
   IG_ACCESS_TOKEN=EAAG...
   FB_PAGE_ID=100000000000000
   FB_ACCESS_TOKEN=EAAG...
   AUTO_SYNC_ENABLED=true
   SOCIAL_SYNC_CRON=0 */6 * * *
   ```
5. Run the first full synchronization:
   ```powershell
   npm run sync:graph
   ```
   Or open **`http://localhost:3000`** -> **Admin** (PIN `2022`) -> **Social Sync** -> **Sync Social Media Now**.

---

## Method 2: Immediate Full Historical Import (Zero API Tokens Required)

### Option A — Official Meta JSON / ZIP Export (100% Reliable, Full HD Originals)
1. On **Instagram** (`@electro_minds_club`) and/or **Facebook**:
   - Go to **Settings -> Accounts Center -> Your information and permissions -> Download your information**.
   - Select **Posts** and **Reels**, choose format **JSON**, and select **High** media quality.
2. Either:
   - **Via Web Admin UI:** Open **Admin -> Social Sync -> Upload Official Meta Export (.ZIP)** and select the downloaded ZIP file.
   - **Via Folder + CLI:** Place the `.zip` file(s) (or extracted folders) inside `data/social-export/` and run:
     ```powershell
     npm run sync:export
     ```
Every original photo, carousel slide, and `.mp4` reel is copied **byte-for-byte** (never resized or modified) into `public/uploads/social/` and indexed into `data/social_events.json`.

### Option B — Local CLI Fallback (`instaloader` / `yt-dlp`)
1. Install the optional Python CLI tools:
   ```powershell
   pip install -r scripts/requirements.txt
   ```
2. For Instagram profile sync (use your own login session if Instagram requires authentication):
   ```powershell
   instaloader --login YOUR_IG_USERNAME
   # Set INSTALOADER_LOGIN=YOUR_IG_USERNAME in .env, then run:
   npm run sync:instaloader
   ```
3. To download a specific public Reel or Facebook video + thumbnail directly:
   ```powershell
   python scripts/sync_social.py --mode yt_dlp --url "https://www.instagram.com/reel/EXAMPLE/"
   ```

---

## Automatic Categorization & Manual Overrides

Captions are automatically classified in **English, French, and Arabic** into 4 club categories:

1. **`outings`** — excursions, trips, visits, outings, sorties, Bejaia, Algiers, Setif, delegations.
2. **`workshops`** — workshops, weekly workshops, bootcamps, trainings, Arduino, ESP32, C programming, PCB, KiCad, soldering, AI/IoT, Python, DataCamp.
3. **`official_events`** — openings, festivals, hackathons, competitions, launches, conferences, open days, official announcements, Member of the Month.
4. **`club_life`** — behind-the-scenes, recaps, reels, aftermovies, highlights.

### Cross-Platform Deduplication
- Exact `source_id` matching (`ig_<id>` / `fb_<id>`) prevents duplicates across repeated sync runs.
- If the same event is posted on both Instagram and Facebook within 2 days with similar caption text, both posts are automatically merged into a single card (`platform: "both"`) preserving links to both original posts.

### Manual Category Override
1. Unlock **Admin** (PIN `2022`) on `http://localhost:3000`.
2. Click any synchronized post in the **Social Feed** to open the detail modal.
3. Choose the desired category in the **Admin Category Override** bar and click **Save**.
Overrides are saved in `data/social_events.json` under `categoryOverrides` and are preserved on all future sync runs.

---

## Keeping Sync Automatic

- **On a VPS / Always-On Server:** Set `AUTO_SYNC_ENABLED=true` and `SOCIAL_SYNC_CRON=0 */6 * * *` in `.env` and start with `npm start`.
- **On GitHub:** Add `IG_USER_ID`, `IG_ACCESS_TOKEN`, `FB_PAGE_ID`, and `FB_ACCESS_TOKEN` as GitHub Repository Secrets — `.github/workflows/social-sync.yml` will sync every 6 hours automatically.
