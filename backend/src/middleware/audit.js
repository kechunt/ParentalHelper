const { Auditoria } = require('../models');
const logger = require('../utils/logger');

/**
 * Middleware para registrar acciones en la auditoría
 */
const auditLog = (accion, tablaAfectada = null) => {
  return async (req, res, next) => {
    const originalJson = res.json.bind(res);
    
    res.json = function(data) {
      setImmediate(async () => {
        try {
          await Auditoria.create({
            usuario_id: req.user ? req.user.id : null,
            accion: accion,
            tabla_afectada: tablaAfectada,
            registro_id: req.params.id || null,
            datos_nuevos: req.method !== 'GET' ? req.body : null,
            ip_address: req.ip || req.connection.remoteAddress,
            user_agent: req.get('user-agent')
          });
        } catch (error) {
          logger.logError(error, { context: 'auditLog', accion, tablaAfectada });
        }
      });
      
      return originalJson(data);
    };
    
    next();
  };
};

module.exports = { auditLog };


