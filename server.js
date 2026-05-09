const express = require('express');
const cors = require('cors');

const env = require('./src/config/env');
const routes = require('./src/routes');
const { errorHandler, notFoundHandler } = require('./src/middleware/error.middleware');
const otpService = require('./src/services/otp.service');
const whatsappService = require('./src/services/whatsapp.service');
const sessionService = require('./src/services/session.service');
const logger = require('./src/utils/logger');

const app = express();

app.disable('x-powered-by');

app.use(cors({
  origin: env.corsOrigin === '*' ? '*' : env.corsOrigin.split(',').map((origin) => origin.trim()),
  credentials: false
}));

app.use(express.json({ limit: env.requestBodyLimit }));
app.use(express.urlencoded({ extended: false, limit: env.requestBodyLimit }));

app.use(routes);
app.use(notFoundHandler);
app.use(errorHandler);

const server = app.listen(env.port, () => {
  logger.info({ port: env.port, env: env.nodeEnv }, 'HTTP server started');

  otpService.startCleanup();
  sessionService.ensureDirs().catch((error) => {
    logger.error({ error }, 'Failed to ensure session directories');
  });
  sessionService.startAutoBackup();
  whatsappService.connect().catch((error) => {
    logger.error({ error }, 'Failed to start WhatsApp socket');
  });
});

const shutdown = (signal) => {
  logger.info({ signal }, 'Shutting down server');

  server.close(() => {
    whatsappService.stop();
    otpService.stopCleanup();
    sessionService.stopAutoBackup();
    process.exit(0);
  });

  setTimeout(() => {
    logger.error('Forced shutdown after timeout');
    process.exit(1);
  }, 10000).unref();
};

process.on('SIGINT', shutdown);
process.on('SIGTERM', shutdown);

process.on('unhandledRejection', (reason) => {
  logger.error({ reason }, 'Unhandled promise rejection');
});

process.on('uncaughtException', (error) => {
  logger.fatal({ error }, 'Uncaught exception');
  process.exit(1);
});
