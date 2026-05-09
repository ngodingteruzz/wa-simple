const dotenv = require('dotenv');

dotenv.config({ quiet: true });

const numberFromEnv = (key, fallback) => {
  const value = process.env[key];

  if (value === undefined || value === '') {
    return fallback;
  }

  const parsed = Number(value);

  if (!Number.isFinite(parsed)) {
    throw new Error(`${key} must be a valid number`);
  }

  return parsed;
};

const env = {
  nodeEnv: process.env.NODE_ENV || 'development',
  port: numberFromEnv('PORT', 3000),
  apiKey: process.env.API_KEY || '',
  adminPassword: process.env.ADMIN_PASSWORD || process.env.API_KEY || '',
  corsOrigin: process.env.CORS_ORIGIN || '*',
  sessionDir: process.env.SESSION_DIR || './sessions',
  sessionBackupDir: process.env.SESSION_BACKUP_DIR || './session-backups',
  sessionBackupEnabled: (process.env.SESSION_BACKUP_ENABLED || 'true') !== 'false',
  sessionBackupIntervalMinutes: numberFromEnv('SESSION_BACKUP_INTERVAL_MINUTES', 30),
  sessionBackupKeep: numberFromEnv('SESSION_BACKUP_KEEP', 10),
  sessionLockEnabled: (process.env.SESSION_LOCK_ENABLED || 'true') !== 'false',
  sessionLockStaleMinutes: numberFromEnv('SESSION_LOCK_STALE_MINUTES', 10),
  whatsappBrowserName: process.env.WHATSAPP_BROWSER_NAME || 'Simple WA OTP',
  otpExpiresMinutes: numberFromEnv('OTP_EXPIRES_MINUTES', 5),
  otpRateLimitWindowMinutes: numberFromEnv('OTP_RATE_LIMIT_WINDOW_MINUTES', 15),
  otpRateLimitMax: numberFromEnv('OTP_RATE_LIMIT_MAX', 3),
  otpVerifyMaxAttempts: numberFromEnv('OTP_VERIFY_MAX_ATTEMPTS', 5),
  requestBodyLimit: process.env.REQUEST_BODY_LIMIT || '1mb',
  logLevel: process.env.LOG_LEVEL || 'info',
  baileysLogLevel: process.env.BAILEYS_LOG_LEVEL || 'silent',
  reconnectBaseDelayMs: numberFromEnv('RECONNECT_BASE_DELAY_MS', 3000),
  reconnectMaxDelayMs: numberFromEnv('RECONNECT_MAX_DELAY_MS', 60000),
  reconnectStableAfterMs: numberFromEnv('RECONNECT_STABLE_AFTER_MS', 60000),
  reconnectUnstableThreshold: numberFromEnv('RECONNECT_UNSTABLE_THRESHOLD', 5),
  reconnectCooldownMs: numberFromEnv('RECONNECT_COOLDOWN_MS', 300000),
  reconnectOnConnectionReplaced: (process.env.RECONNECT_ON_CONNECTION_REPLACED || 'false') === 'true'
};

if (!env.apiKey) {
  throw new Error('API_KEY is required. Copy .env.example to .env and set a strong API key.');
}

module.exports = env;
