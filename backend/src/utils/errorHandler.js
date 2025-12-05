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

  // Log del error usando logger estructurado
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

  // Error de Sequelize - Duplicado
  if (err.name === 'SequelizeUniqueConstraintError') {
    const message = 'El registro ya existe';
    error = new AppError(message, 400);
  }

  // Error de Sequelize - Foreign Key
  if (err.name === 'SequelizeForeignKeyConstraintError') {
    const message = 'Referencia inválida';
    error = new AppError(message, 400);
  }

  // Error de Sequelize - Base de datos
  if (err.name === 'SequelizeDatabaseError') {
    const message = 'Error en la base de datos';
    error = new AppError(message, 500);
  }

  // Error de JWT
  if (err.name === 'JsonWebTokenError') {
    const message = 'Token inválido';
    error = new AppError(message, 401);
  }

  if (err.name === 'TokenExpiredError') {
    const message = 'Token expirado';
    error = new AppError(message, 401);
  }

  // Error de Cast (IDs inválidos)
  if (err.name === 'CastError') {
    const message = 'ID o formato inválido';
    error = new AppError(message, 400);
  }

  // Si el error no tiene statusCode asignado y es una instancia de AppError, usar el suyo
  if (error instanceof AppError) {
    error.statusCode = error.statusCode || 500;
  }

  // Respuesta al cliente
  const response = {
    success: false,
    message: error.message || 'Error interno del servidor'
  };

  // Solo mostrar detalles adicionales en desarrollo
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


