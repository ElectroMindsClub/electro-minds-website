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

app.listen(PORT, () => {
  console.log(`Electro Minds Club Server running on http://localhost:${PORT}`);
  console.log(`API Health   : http://localhost:${PORT}/api/health`);
  console.log(`Social Sync  : http://localhost:${PORT}/api/social/posts`);
  console.log(`Admin PIN    : 2022 (data/club-data.json)`);
  startSocialSyncScheduler();
});
