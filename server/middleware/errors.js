const mongoose = require('mongoose');

function notFound(req, res, next) {
  const error = new Error(`Route not found: ${req.method} ${req.originalUrl}`);
  error.status = 404;
  next(error);
}

function errorHandler(error, req, res, next) {
  if (res.headersSent) return next(error);

  let status = error.status || 500;
  let message = status === 500 ? 'Internal server error' : error.message;
  if (error instanceof mongoose.Error.ValidationError) {
    status = 400;
    message = error.message;
  } else if (error instanceof mongoose.Error.CastError) {
    status = 400;
    message = 'Invalid resource identifier';
  } else if (error.code === 11000) {
    status = 409;
    message = 'A record with the supplied unique value already exists';
  }

  if (status >= 500) console.error(error);
  res.status(status).json({
    error: { message, ...(process.env.NODE_ENV === 'development' && status >= 500 ? { detail: error.message } : {}) }
  });
}

module.exports = { notFound, errorHandler };
