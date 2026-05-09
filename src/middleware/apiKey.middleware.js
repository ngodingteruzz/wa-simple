const env = require('../config/env');
const { AppError } = require('../utils/errors');

const getTokenFromHeader = (req) => {
  const apiKey = req.get('x-api-key');

  if (apiKey) {
    return apiKey;
  }

  const authorization = req.get('authorization');

  if (authorization && authorization.startsWith('Bearer ')) {
    return authorization.slice(7);
  }

  return null;
};

const requireApiKey = (req, res, next) => {
  const token = getTokenFromHeader(req);

  if (!token || token !== env.apiKey) {
    return next(new AppError('Invalid or missing API key', 401));
  }

  return next();
};

module.exports = {
  requireApiKey
};
