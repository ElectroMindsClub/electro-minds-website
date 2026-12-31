require('dotenv').config();
const express = require('express');
const cors = require('cors');
const path = require('path');
const { PUBLIC_DIR } = require('./src/config/paths');
const clubRoutes = require('./src/routes/club.routes');
const contentRoutes = require('./src/routes/content.routes');
const socialRoutes = require('./src/routes/social.routes');
const registrationRoutes = require('./src/routes/registrations.routes');
const { startSocialSyncScheduler } = require('./src/services/scheduler');
const { pullFromCloud, isCloudConfigured } = require('./src/services/cloudStore.service');
const { writeOrganizedCsv } = require('./src/services/registrations.service');

const app = express();
const PORT = process.env.PORT || 3000;

app.use(cors());
app.use(express.json({ limit: '15mb' }));
app.use(express.urlencoded({ extended: true }));
app.use(express.static(PUBLIC_DIR));

// Mount modular API routes
app.use('/api', clubRoutes);
app.use('/api', contentRoutes);
app.use('/api', socialRoutes);
app.use('/api/registrations', registrationRoutes);

// Error handler
app.use((err, _req, res, _next) => {
  res.status(400).json({ error: err.message || 'Server error.' });
});

// SPA fallback
app.get('*', (_req, res) => {
  res.sendFile(path.join(PUBLIC_DIR, 'index.html'));
});

async function bootstrap() {
  if (isCloudConfigured()) {
    const ok = await pullFromCloud(true, writeOrganizedCsv);
    console.log(`[CloudStore] Startup hydrate: ${ok ? 'LOADED FROM PRIVATE GIST' : 'FALLBACK TO LOCAL DATA'}`);
  } else {
    console.log('[CloudStore] Local disk mode (set SYNC_GIST_ID & SYNC_GIST_TOKEN on Render for 24/7 persistence across deploys)');
  }

  app.listen(PORT, () => {
    console.log(`Electro Minds Club Server running on http://localhost:${PORT}`);
    console.log(`API Health   : http://localhost:${PORT}/api/health`);
    startSocialSyncScheduler();
  });
}

bootstrap();
