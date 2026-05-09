const crypto = require('node:crypto');

const env = require('../config/env');
const { AppError } = require('../utils/errors');

const otpStore = new Map();
const rateLimitStore = new Map();

let cleanupTimer = null;

const minutesToMs = (minutes) => minutes * 60 * 1000;

const generateOtp = () => {
  return String(crypto.randomInt(0, 1000000)).padStart(6, '0');
};

const assertRateLimit = (phone) => {
  const now = Date.now();
  const windowMs = minutesToMs(env.otpRateLimitWindowMinutes);
  const current = rateLimitStore.get(phone);

  if (!current || now > current.resetAt) {
    rateLimitStore.set(phone, {
      count: 1,
      resetAt: now + windowMs
    });
    return;
  }

  if (current.count >= env.otpRateLimitMax) {
    const retryAfterSeconds = Math.ceil((current.resetAt - now) / 1000);
    throw new AppError('OTP rate limit exceeded', 429, { retryAfterSeconds });
  }

  current.count += 1;
  rateLimitStore.set(phone, current);
};

const createOtp = (phone) => {
  assertRateLimit(phone);

  const otp = generateOtp();
  const expiresAt = Date.now() + minutesToMs(env.otpExpiresMinutes);

  otpStore.set(phone, {
    otp,
    expiresAt,
    attempts: 0
  });

  return otp;
};

const verifyOtp = (phone, otp) => {
  if (!/^\d{6}$/.test(String(otp || ''))) {
    throw new AppError('otp must be a 6 digit code', 400);
  }

  const record = otpStore.get(phone);

  if (!record) {
    throw new AppError('OTP not found or expired', 400);
  }

  if (Date.now() > record.expiresAt) {
    otpStore.delete(phone);
    throw new AppError('OTP expired', 410);
  }

  if (record.otp !== String(otp)) {
    record.attempts += 1;

    if (record.attempts >= env.otpVerifyMaxAttempts) {
      otpStore.delete(phone);
      throw new AppError('Too many invalid OTP attempts', 429);
    }

    otpStore.set(phone, record);
    throw new AppError('Invalid OTP', 400);
  }

  otpStore.delete(phone);
  return true;
};

const deleteOtp = (phone) => {
  otpStore.delete(phone);
};

const cleanupExpired = () => {
  const now = Date.now();

  for (const [phone, record] of otpStore.entries()) {
    if (now > record.expiresAt) {
      otpStore.delete(phone);
    }
  }

  for (const [phone, record] of rateLimitStore.entries()) {
    if (now > record.resetAt) {
      rateLimitStore.delete(phone);
    }
  }
};

const startCleanup = () => {
  if (cleanupTimer) {
    return;
  }

  cleanupTimer = setInterval(cleanupExpired, 60 * 1000);
  cleanupTimer.unref();
};

const stopCleanup = () => {
  if (!cleanupTimer) {
    return;
  }

  clearInterval(cleanupTimer);
  cleanupTimer = null;
};

module.exports = {
  createOtp,
  verifyOtp,
  deleteOtp,
  startCleanup,
  stopCleanup
};
