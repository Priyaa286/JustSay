const fs = require('fs');
const path = require('path');
const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const morgan = require('morgan');
const env = require('./config/env');
const healthRoutes = require('./routes/health.routes');
const customerRoutes = require('./routes/customer.routes');
const ledgerRoutes = require('./routes/ledger.routes');
const transcriptionRoutes = require('./routes/transcription.routes');
const extractionRoutes = require('./routes/extraction.routes');
const voiceRoutes = require('./routes/voice.routes');
const reminderRoutes = require('./routes/reminder.routes');
const restockRoutes = require('./routes/restock.routes');
const errorHandler = require('./middleware/errorHandler');

const app = express();

// "upgrade-insecure-requests" is off so the page also loads over plain http
// (a local Docker run opened by IP address).
app.use(helmet({ contentSecurityPolicy: { directives: { upgradeInsecureRequests: null } } }));
app.use(cors({ origin: env.CLIENT_URL }));
app.use(express.json());
app.use(morgan('dev'));

// Mount routes
app.use('/api/health', healthRoutes);
app.use('/api/customers', customerRoutes);
app.use('/api/ledger', ledgerRoutes);
app.use('/api/transcribe', transcriptionRoutes);
app.use('/api/extract', extractionRoutes);
app.use('/api/voice', voiceRoutes);
app.use('/api/reminders', reminderRoutes);
app.use('/api/restock', restockRoutes);

// Serve the built React app (present in the Docker image or after `npm run build`)
const clientDist = path.resolve(__dirname, '../../client/dist');
if (fs.existsSync(clientDist)) {
  app.use(express.static(clientDist));
}

// 404 handler
app.use((req, res, next) => {
  res.status(404);
  const error = new Error(`Not Found - ${req.originalUrl}`);
  next(error);
});

// Centralized error handler
app.use(errorHandler);

module.exports = app;
