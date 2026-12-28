# Electro Minds Club — Modular Web Server & Organized Archive (2022-2026)

Official Node.js + Express web server for **Electro Minds Club** (University Mohamed El Bachir El Ibrahimi — Bordj Bou Arreridj, Algeria).

## Organized Architecture

```text
electro minds club server/
├── server.js                          # Express entrypoint
├── src/
│   ├── config/paths.js                # Directory & media category paths
│   ├── db/store.js                    # Persistent JSON database & live analytics
│   ├── middleware/auth.js             # Admin PIN verification
│   ├── middleware/upload.js           # Category-routed Multer multi-photo upload
│   └── routes/
│       ├── club.routes.js             # /api/health, /api/overview, /api/socials, /api/statistics
│       └── content.routes.js          # /api/events, /api/bootcamps, /api/weekly-workshops, /api/outings, /api/members-of-month, /api/projects, /api/photos
├── data/club-data.json                # 2022-2026 club archive (zero future placeholders)
└── public/
    ├── index.html
    ├── css/styles.css                 # Emoji-free UI/UX with crisp inline SVG icons
    ├── js/app.js
    ├── images/
    │   ├── events/
    │   ├── bootcamps/
    │   ├── workshops/
    │   ├── outings/
    │   ├── members/
    │   └── projects/
    │       ├── robotic-arm/           # All 8 real GitHub photos
    │       ├── smart-home/            # Real system diagram
    │       ├── tesla-coil/            # Real circuit schematic
    │       ├── pov-display/
    │       ├── production-line/
    │       ├── smart-farm/
    │       └── traffic-light/
    └── uploads/                       # Auto-routed user & Instagram post uploads
        ├── events/
        ├── bootcamps/
        ├── weekly-workshops/
        ├── outings/
        ├── members-of-month/
        └── projects/
```

## Run

```bash
npm install
npm start
```

Open `http://localhost:3000`. Default Admin PIN: `2022`.
