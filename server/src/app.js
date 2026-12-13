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
const assistantRoutes = require('./routes/assistant.routes');
const reminderRoutes = require('./routes/reminder.routes');
const notificationRoutes = require('./routes/notification.routes');
const errorHandler = require('./middleware/errorHandler');

const app = express();

app.use(helmet());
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
app.use('/api/assistant', assistantRoutes);
app.use('/api/reminders', reminderRoutes);
app.use('/api/notifications', notificationRoutes);

// 404 handler
app.use((req, res, next) => {
  res.status(404);
  const error = new Error(`Not Found - ${req.originalUrl}`);
  next(error);
});

// Centralized error handler
app.use(errorHandler);

module.exports = app;
