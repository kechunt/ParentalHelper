/**
 * Logger estructurado usando winston
 * Proporciona logging estructurado con diferentes niveles y formatos
 */

const winston = require('winston');
const path = require('path');

// Definir niveles de log personalizados
const levels = {
  error: 0,
  warn: 1,
  info: 2,
  http: 3,
  debug: 4
};

// Definir colores para cada nivel
const colors = {
  error: 'red',
  warn: 'yellow',
  info: 'green',
  http: 'magenta',
  debug: 'blue'
};

// Aplicar colores a winston
winston.addColors(colors);

// Formato para desarrollo (con colores)
const developmentFormat = winston.format.combine(
  winston.format.timestamp({ format: 'YYYY-MM-DD HH:mm:ss' }),
  winston.format.colorize({ all: true }),
  winston.format.printf(
    (info) => `${info.timestamp} ${info.level}: ${info.message}${info.stack ? '\n' + info.stack : ''}`
  )
);

// Formato para producción (JSON estructurado)
const productionFormat = winston.format.combine(
  winston.format.timestamp(),
  winston.format.errors({ stack: true }),
  winston.format.json()
);

// Determinar formato según entorno
const format = process.env.NODE_ENV === 'production' ? productionFormat : developmentFormat;

// Crear transportes (dónde se guardan los logs)
const transports = [
  // Consola (siempre activa)
  new winston.transports.Console({
    format: format
  })
];

// En producción, agregar archivo de logs
if (process.env.NODE_ENV === 'production') {
  transports.push(
    // Archivo para errores
    new winston.transports.File({
      filename: path.join(__dirname, '../../logs/error.log'),
      level: 'error',
      format: productionFormat,
      maxsize: 5242880, // 5MB
      maxFiles: 5
    }),
    // Archivo para todos los logs
    new winston.transports.File({
      filename: path.join(__dirname, '../../logs/combined.log'),
      format: productionFormat,
      maxsize: 5242880, // 5MB
      maxFiles: 5
    })
  );
}

// Crear instancia del logger
const logger = winston.createLogger({
  level: process.env.LOG_LEVEL || (process.env.NODE_ENV === 'production' ? 'info' : 'debug'),
  levels,
  format,
  transports,
  // No salir del proceso en errores
  exitOnError: false
});

// Métodos auxiliares para logging estructurado
logger.logRequest = (req) => {
  logger.http(`${req.method} ${req.originalUrl}`, {
    correlationId: req.correlationId,
    method: req.method,
    url: req.originalUrl,
    ip: req.ip || req.connection.remoteAddress,
    userAgent: req.get('user-agent'),
    userId: req.user?.id
  });
};

logger.logError = (error, context = {}) => {
  logger.error(error.message, {
    correlationId: context.correlationId || context.req?.correlationId,
    ...context,
    stack: error.stack,
    name: error.name
  });
};

logger.logDatabaseError = (error, operation = 'database operation') => {
  logger.error(`Database error during ${operation}`, {
    operation,
    message: error.message,
    sql: error.sql,
    stack: error.stack
  });
};

logger.logAuth = (message, data = {}) => {
  logger.info(`[AUTH] ${message}`, data);
};

logger.logCache = (operation, key, hit = false) => {
  logger.debug(`[CACHE] ${operation}`, {
    key,
    hit
  });
};

module.exports = logger;

