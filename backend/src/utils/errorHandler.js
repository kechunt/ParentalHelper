/**
 * Manejo centralizado de errores
 */

const logger = require('./logger');

class AppError extends Error {
  constructor(message, statusCode = 500, isOperational = true) {
    super(message);
    this.statusCode = statusCode;
    this.isOperational = isOperational;
    Error.captureStackTrace(this, this.constructor);
  }
}

const errorHandler = (err, req, res, next) => {
  let error = { ...err };
  error.message = err.message;
  error.statusCode = err.statusCode || err.status || 500;

  logger.logError(err, {
    correlationId: req?.correlationId,
    statusCode: error.statusCode,
    url: req?.originalUrl,
    method: req?.method,
    userId: req?.user?.id,
    req
  });

  // Error de Sequelize - Validación
  if (err.name === 'SequelizeValidationError') {
    const message = Object.values(err.errors).map(e => e.message).join(', ');
    error = new AppError(message, 400);
  }

  if (err.name === 'SequelizeUniqueConstraintError') {
    const message = 'El registro ya existe';
    error = new AppError(message, 400);
  }

  if (err.name === 'SequelizeForeignKeyConstraintError') {
    const message = 'Referencia inválida';
    error = new AppError(message, 400);
  }

  if (err.name === 'SequelizeDatabaseError') {
    const message = 'Error en la base de datos';
    error = new AppError(message, 500);
  }

  if (err.name === 'JsonWebTokenError') {
    const message = 'Token inválido';
    error = new AppError(message, 401);
  }

  if (err.name === 'TokenExpiredError') {
    const message = 'Token expirado';
    error = new AppError(message, 401);
  }

  if (err.name === 'CastError') {
    const message = 'ID o formato inválido';
    error = new AppError(message, 400);
  }

  if (error instanceof AppError) {
    error.statusCode = error.statusCode || 500;
  }

  const response = {
    success: false,
    message: error.message || 'Error interno del servidor'
  };

  if (process.env.NODE_ENV === 'development') {
    response.stack = err.stack;
    response.error = {
      name: err.name,
      message: err.message
    };
  }

  res.status(error.statusCode).json(response);
};

module.exports = { AppError, errorHandler };


