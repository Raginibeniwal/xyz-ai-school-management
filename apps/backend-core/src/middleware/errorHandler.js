// errorHandler.js
// Centralized error handling — ensures no stack trace ever leaks to clients.

export class AppError extends Error {
  constructor(message, statusCode = 500, code = 'INTERNAL_ERROR') {
    super(message);
    this.statusCode = statusCode;
    this.code = code;
    this.isOperational = true;
    Error.captureStackTrace(this, this.constructor);
  }
}

export function notFoundHandler(req, res, next) {
  next(new AppError(`Route not found: ${req.originalUrl}`, 404, 'NOT_FOUND'));
}

// eslint-disable-next-line no-unused-vars
export function errorHandler(err, req, res, next) {
  const statusCode = err.statusCode || 500;
  const code = err.code || 'INTERNAL_ERROR';

  if (!err.isOperational) {
    // Unexpected/programmer error — log full detail server-side only
    console.error('[UNEXPECTED ERROR]', err);
  } else {
    console.warn(`[HANDLED ERROR] ${code}: ${err.message}`);
  }

  res.status(statusCode).json({
    error: {
      code,
      message: err.isOperational ? err.message : 'An unexpected error occurred.',
    },
  });
}
