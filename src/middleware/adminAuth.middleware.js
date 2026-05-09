const crypto = require('node:crypto');

const env = require('../config/env');
const { AppError } = require('../utils/errors');

const timingSafeEqualText = (left, right) => {
  const leftBuffer = Buffer.from(String(left || ''));
  const rightBuffer = Buffer.from(String(right || ''));

  if (leftBuffer.length !== rightBuffer.length) {
    return false;
  }

  return crypto.timingSafeEqual(leftBuffer, rightBuffer);
};

const getAdminPassword = (req) => {
  return req.get('x-admin-password') || req.body?.password || null;
};

const requireAdminPassword = (req, res, next) => {
  const password = getAdminPassword(req);

  if (!password || !timingSafeEqualText(password, env.adminPassword)) {
    return next(new AppError('Invalid admin password', 401));
  }

  return next();
};

module.exports = {
  requireAdminPassword,
  timingSafeEqualText
};
