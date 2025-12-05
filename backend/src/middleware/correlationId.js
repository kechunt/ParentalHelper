/**
 * Middleware para agregar correlation IDs a las requests
 * Facilita la trazabilidad de errores y logs
 */

const { v4: uuidv4 } = require('uuid');

// Si uuid no está disponible, usar un método alternativo simple
const generateId = () => {
  if (typeof uuidv4 === 'function') {
    return uuidv4();
  }
  // Fallback simple si uuid no está disponible
  return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, function(c) {
    const r = Math.random() * 16 | 0;
    const v = c === 'x' ? r : (r & 0x3 | 0x8);
    return v.toString(16);
  });
};

/**
 * Middleware para generar y agregar correlation ID a cada request
 * @param {Object} req - Request object
 * @param {Object} res - Response object
 * @param {Function} next - Next middleware function
 */
const correlationIdMiddleware = (req, res, next) => {
  // Generar correlation ID o usar el que viene en el header
  const correlationId = req.headers['x-correlation-id'] || generateId();
  
  // Agregar al request para uso en controladores
  req.correlationId = correlationId;
  
  // Agregar al response header para que el cliente lo pueda usar
  res.setHeader('X-Correlation-ID', correlationId);
  
  next();
};

module.exports = { correlationIdMiddleware };

