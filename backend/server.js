require('dotenv').config();
const express    = require('express');
const cors       = require('cors');
const cron       = require('node-cron');

const auditRoutes        = require('./routes/audit');
const authRoutes         = require('./routes/auth');
const notifRoutes        = require('./routes/notifications');
const consentRoutes      = require('./routes/consent');
const participantRoutes  = require('./routes/participants');
const { runVerification } = require('./services/verification');

const app = express();

app.use(cors());
app.use(express.json());

// ── Routes ────────────────────────────────────────────────────────────
app.use('/api/audit',         auditRoutes);
app.use('/api/auth',          authRoutes);
app.use('/api/notifications', notifRoutes);
app.use('/api/consent',       consentRoutes);
app.use('/api/participants',  participantRoutes);

// ── Health check ──────────────────────────────────────────────────────
app.get('/api', (req, res) => {
  res.json({ status: 'Audit Framework API is running' });
});

app.get('/', (req, res) => {
  res.json({ status: 'Audit Framework API is running' });
});

// ── Scheduled verification (runs in long-running processes) ───────────
if (!process.env.VERCEL) {
  cron.schedule('0 * * * *', async () => {
    console.log('[CRON] Running scheduled integrity verification...');
    await runVerification();
  });
}

const evaluationRoutes = require('./routes/evaluation')
app.use('/api/evaluation', evaluationRoutes)

const performanceRoutes = require('./routes/performance')
app.use('/api/performance', performanceRoutes)

// ── Serve static files (when running as full node process) ───────────
if (!process.env.VERCEL) {
  const path = require('path');
  app.use(express.static(path.join(__dirname, '../frontend/dist')));
  app.get('*all', (req, res, next) => {
    // If request is for an API route, do not serve index.html (let it 404 or match)
    if (req.path.startsWith('/api/')) {
      return next();
    }
    res.sendFile(path.join(__dirname, '../frontend/dist/index.html'));
  });

  // ── Start server ──────────────────────────────────────────────────────
  const PORT = process.env.PORT || 3000;
  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Server running on http://0.0.0.0:${PORT}`);
  });
}

module.exports = app;