const sendSuccess = (res, { statusCode = 200, message = 'OK', data = {} } = {}) => {
  return res.status(statusCode).json({
    success: true,
    message,
    ...data
  });
};

const sendError = (res, { statusCode = 500, message = 'Internal server error', error = null } = {}) => {
  const body = {
    success: false,
    message
  };

  if (error) {
    body.error = error;
  }

  return res.status(statusCode).json(body);
};

module.exports = {
  sendSuccess,
  sendError
};
