const logger = require('../utils/logger');
const { sendError } = require('../utils/response');

const notFoundHandler = (req, res) => {
  return sendError(res, {
    statusCode: 404,
    message: `Route ${req.method} ${req.originalUrl} not found`
  });
};

const errorHandler = (error, req, res, next) => {
  if (res.headersSent) {
    return next(error);
  }

  const statusCode = error.statusCode || 500;
  const message = statusCode >= 500 ? 'Internal server error' : error.message;

  if (statusCode >= 500) {
    logger.error({ error, path: req.originalUrl }, 'Request failed');
  } else {
    logger.warn({ message: error.message, path: req.originalUrl }, 'Request rejected');
  }

  return sendError(res, {
    statusCode,
    message,
    error: statusCode >= 500 ? null : error.details
  });
};

module.exports = {
  errorHandler,
  notFoundHandler
};
