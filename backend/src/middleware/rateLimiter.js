const rateLimit = require('express-rate-limit');

/**
 * Rate limiter específico para login
 * Protege contra ataques de fuerza bruta
 * 5 intentos cada 15 minutos por IP
 */
const loginLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutos
  max: 5, // 5 intentos por IP
  message: {
    success: false,
    message: 'Demasiados intentos de login. Por favor, intenta de nuevo en 15 minutos.'
  },
  standardHeaders: true, // Retorna info de rate limit en headers `RateLimit-*`
  legacyHeaders: false,
  skipSuccessfulRequests: true, // No contar requests exitosos
  skipFailedRequests: false
});

/**
 * Rate limiter específico para registro
 * Previene spam y creación masiva de cuentas
 * 3 registros por hora por IP
 */
const registerLimiter = rateLimit({
  windowMs: 60 * 60 * 1000, // 1 hora
  max: 3, // 3 registros por IP por hora
  message: {
    success: false,
    message: 'Demasiados registros desde esta IP. Por favor, intenta de nuevo en 1 hora.'
  },
  standardHeaders: true,
  legacyHeaders: false,
  skipSuccessfulRequests: false
});

/**
 * Rate limiter para endpoints de autenticación general
 * Fallback para otros endpoints de auth
 */
const authLimiter = rateLimit({
  windowMs: parseInt(process.env.RATE_LIMIT_WINDOW_MS) || 15 * 60 * 1000, // 15 minutos
  max: 10, // 10 intentos por ventana
  message: {
    success: false,
    message: 'Demasiados intentos. Intenta de nuevo más tarde.'
  },
  standardHeaders: true,
  legacyHeaders: false,
});

/**
 * Rate limiter general para API
 * Protege contra abuso general
 */
const apiLimiter = rateLimit({
  windowMs: parseInt(process.env.RATE_LIMIT_WINDOW_MS) || 15 * 60 * 1000,
  max: parseInt(process.env.RATE_LIMIT_MAX_REQUESTS) || 100,
  message: {
    success: false,
    message: 'Demasiadas peticiones. Intenta de nuevo más tarde.'
  },
  standardHeaders: true,
  legacyHeaders: false
});

/**
 * Rate limiter para generación de códigos de invitación
 * Previene generación masiva de códigos
 * 10 códigos por hora
 */
const codigoInvitacionLimiter = rateLimit({
  windowMs: 60 * 60 * 1000, // 1 hora
  max: 10, // 10 códigos por hora
  message: {
    success: false,
    message: 'Demasiados códigos generados. Por favor, espera antes de generar más.'
  },
  standardHeaders: true,
  legacyHeaders: false
});

module.exports = {
  loginLimiter,
  registerLimiter,
  authLimiter,
  apiLimiter,
  codigoInvitacionLimiter
};


