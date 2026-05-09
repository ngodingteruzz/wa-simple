const pino = require('pino');
const env = require('../config/env');

const logger = pino({
  level: env.logLevel,
  base: null,
  timestamp: pino.stdTimeFunctions.isoTime
});

logger.baileys = pino({
  level: env.baileysLogLevel,
  base: null,
  timestamp: pino.stdTimeFunctions.isoTime
});

module.exports = logger;
