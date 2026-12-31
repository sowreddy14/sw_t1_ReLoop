const multer = require('multer');
const AppError = require('../utils/AppError');
const env = require('../config/env');

function notFoundHandler(req, _res, next) {
  next(new AppError(404, `Route not found: ${req.method} ${req.originalUrl}`));
}

// eslint-disable-next-line no-unused-vars
function errorHandler(err, _req, res, _next) {
  let statusCode = err.statusCode || 500;
  let message = err.message || 'Internal server error';
  let details = err.details || null;

  if (err instanceof multer.MulterError) {
    statusCode = 400;
    if (err.code === 'LIMIT_FILE_SIZE') {
      const maxMb = Math.round(env.maxFileSizeBytes / (1024 * 1024));
      message = `Image is too large. Maximum allowed size is ${maxMb} MB.`;
    } else if (err.code === 'LIMIT_UNEXPECTED_FILE') {
      message = 'Unexpected file field. Upload the image under the "image" field.';
    } else {
      message = err.message;
    }
  } else if (err.type === 'entity.parse.failed') {
    statusCode = 400;
    message = 'Invalid JSON payload.';
  } else if (err.code === '23505') {
    // PostgreSQL unique violation
    statusCode = 409;
    if (err.constraint && err.constraint.includes('email')) {
      message = 'An account with this email already exists.';
    } else if (err.constraint && err.constraint.includes('unique_pending_request')) {
      message = 'You already have a pending request for this item.';
    } else if (err.constraint && err.constraint.includes('unique_accepted_request')) {
      message = 'Another request for this item has already been accepted.';
    } else {
      message = 'A record with these details already exists.';
    }
  } else if (err.code === '22P02') {
    statusCode = 400;
    message = 'Invalid identifier format.';
  } else if (err.code === '23514' || err.code === '23503') {
    statusCode = 400;
    message = 'Invalid data provided for this operation.';
  }

  if (statusCode >= 500 && !err.isOperational) {
    console.error('Unhandled error:', err.stack || err.message);
    if (env.isProduction) {
      message = 'An unexpected server error occurred.';
      details = null;
    }
  }

  const response = {
    success: false,
    message,
  };

  if (details) {
    response.errors = details;
  }

  res.status(statusCode).json(response);
}

module.exports = {
  notFoundHandler,
  errorHandler,
};
