/**
 * Sistema de caché en memoria simple
 * Útil para almacenar consultas frecuentes y reducir carga en la base de datos
 */

class MemoryCache {
  constructor() {
    this.cache = new Map();
    this.defaultTTL = 5 * 60 * 1000; // 5 minutos por defecto
  }

  /**
   * Almacenar un valor en caché con tiempo de expiración
   * @param {string} key - Clave única para el valor
   * @param {any} value - Valor a almacenar
   * @param {number} ttl - Tiempo de vida en milisegundos (opcional)
   */
  set(key, value, ttl = this.defaultTTL) {
    const expiresAt = Date.now() + ttl;
    this.cache.set(key, {
      value,
      expiresAt
    });
  }

  /**
   * Obtener un valor del caché si existe y no ha expirado
   * @param {string} key - Clave del valor
   * @returns {any|null} - Valor almacenado o null si no existe/expirado
   */
  get(key) {
    const item = this.cache.get(key);
    
    if (!item) {
      return null;
    }

    // Verificar si expiró
    if (Date.now() > item.expiresAt) {
      this.cache.delete(key);
      return null;
    }

    return item.value;
  }

  /**
   * Eliminar un valor del caché
   * @param {string} key - Clave del valor a eliminar
   */
  delete(key) {
    this.cache.delete(key);
  }

  /**
   * Eliminar valores del caché que coincidan con un patrón
   * Útil para invalidar múltiples claves relacionadas
   * @param {string|RegExp} pattern - Patrón a buscar en las claves
   */
  deleteByPattern(pattern) {
    const regex = typeof pattern === 'string' ? new RegExp(pattern) : pattern;
    
    for (const key of this.cache.keys()) {
      if (regex.test(key)) {
        this.cache.delete(key);
      }
    }
  }

  /**
   * Limpiar todo el caché
   */
  clear() {
    this.cache.clear();
  }

  /**
   * Limpiar valores expirados del caché
   * Útil para mantener el caché limpio
   */
  cleanExpired() {
    const now = Date.now();
    for (const [key, item] of this.cache.entries()) {
      if (now > item.expiresAt) {
        this.cache.delete(key);
      }
    }
  }

  /**
   * Obtener estadísticas del caché
   * @returns {object} - Estadísticas del caché
   */
  getStats() {
    const now = Date.now();
    let expired = 0;
    let active = 0;

    for (const item of this.cache.values()) {
      if (now > item.expiresAt) {
        expired++;
      } else {
        active++;
      }
    }

    return {
      total: this.cache.size,
      active,
      expired
    };
  }
}

// Instancia singleton del caché
const cache = new MemoryCache();

// Limpiar valores expirados cada 10 minutos
if (typeof setInterval !== 'undefined') {
  setInterval(() => {
    cache.cleanExpired();
  }, 10 * 60 * 1000); // Cada 10 minutos
}

/**
 * Middleware para cachear respuestas de endpoints
 * @param {number} ttl - Tiempo de vida en milisegundos
 * @param {function} keyGenerator - Función para generar clave única (opcional)
 */
const cacheMiddleware = (ttl = 5 * 60 * 1000, keyGenerator = null) => {
  return (req, res, next) => {
    // Generar clave única para esta petición
    const cacheKey = keyGenerator 
      ? keyGenerator(req)
      : `cache:${req.method}:${req.originalUrl}:${JSON.stringify(req.query)}:${req.user?.id || 'anonymous'}`;

    // Intentar obtener del caché
    const cached = cache.get(cacheKey);
    
    if (cached) {
      return res.json(cached);
    }

    // Guardar función original de res.json
    const originalJson = res.json.bind(res);

    // Interceptar la respuesta para cachearla
    res.json = function(data) {
      // Solo cachear respuestas exitosas (success: true)
      if (data && data.success !== false) {
        cache.set(cacheKey, data, ttl);
      }
      
      // Enviar respuesta original
      return originalJson(data);
    };

    next();
  };
};

/**
 * Invalidar caché relacionado con un usuario
 * @param {number} userId - ID del usuario
 */
const invalidateUserCache = (userId) => {
  cache.deleteByPattern(new RegExp(`:${userId}(:|$)`));
};

/**
 * Invalidar caché relacionado con estadísticas
 * @param {number} userId - ID del usuario (opcional)
 */
const invalidateStatsCache = (userId = null) => {
  if (userId) {
    cache.deleteByPattern(`estadisticas.*${userId}`);
  } else {
    cache.deleteByPattern('estadisticas');
  }
};

/**
 * Invalidar caché relacionado con hijos de un padre
 * @param {number} padreId - ID del padre
 */
const invalidateHijosCache = (padreId) => {
  cache.deleteByPattern(`hijos.*${padreId}`);
  cache.deleteByPattern(`tareas.*${padreId}`);
  cache.deleteByPattern(`tareas:todos:hijos:padre:${padreId}`); // Invalidar endpoint optimizado
};

/**
 * Invalidar caché relacionado con tareas
 * @param {number} grupoFamiliarId - ID del grupo familiar (opcional)
 * @param {number} hijoId - ID del hijo (opcional)
 */
const invalidateTareasCache = (grupoFamiliarId = null, hijoId = null) => {
  if (grupoFamiliarId) {
    cache.deleteByPattern(`tareas.*grupo.*${grupoFamiliarId}`);
  }
  if (hijoId) {
    cache.deleteByPattern(`tareas.*hijo.*${hijoId}`);
  }
  // Invalidar todas las tareas si no se especifica
  if (!grupoFamiliarId && !hijoId) {
    cache.deleteByPattern('tareas');
  }
};

module.exports = {
  cache,
  cacheMiddleware,
  invalidateUserCache,
  invalidateStatsCache,
  invalidateHijosCache,
  invalidateTareasCache
};

