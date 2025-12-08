const { NotificacionVista } = require('../models');
const { Op } = require('sequelize');

/**
 * Marcar una notificación como vista
 * @param {Object} req - Request object
 * @param {Object} req.user - Usuario autenticado
 * @param {Object} req.body - Datos de la notificación
 * @param {string} req.body.tipo_notificacion - Tipo de notificación ('solicitud_prorroga', 'solicitud_revision', 'tarea_proxima')
 * @param {number} req.body.referencia_id - ID de la solicitud o tarea
 * @param {string} [req.body.fecha_hora_referencia] - Fecha/hora de referencia para tareas próximas (opcional)
 * @param {Object} res - Response object
 * @param {Function} next - Next middleware function
 */
const marcarComoVista = async (req, res, next) => {
  try {
    const { tipo_notificacion, referencia_id, fecha_hora_referencia } = req.body;
    const usuario = req.user;

    if (!tipo_notificacion || !referencia_id) {
      return res.status(400).json({
        success: false,
        message: 'tipo_notificacion y referencia_id son requeridos'
      });
    }

    // Obtener fecha actual en formato YYYY-MM-DD
    const hoy = new Date();
    const año = hoy.getFullYear();
    const mes = String(hoy.getMonth() + 1).padStart(2, '0');
    const dia = String(hoy.getDate()).padStart(2, '0');
    const fechaVista = `${año}-${mes}-${dia}`;

    // Buscar si ya existe una notificación vista para hoy
    const whereClause = {
      usuario_id: usuario.id,
      tipo_notificacion,
      referencia_id,
      fecha_vista: fechaVista
    };

    // Si hay fecha_hora_referencia, incluirla en la búsqueda
    if (fecha_hora_referencia) {
      whereClause.fecha_hora_referencia = fecha_hora_referencia;
    } else {
      // Si no hay fecha_hora_referencia, buscar donde sea null
      whereClause.fecha_hora_referencia = null;
    }

    const [notificacionVista, created] = await NotificacionVista.findOrCreate({
      where: whereClause,
      defaults: {
        usuario_id: usuario.id,
        tipo_notificacion,
        referencia_id,
        fecha_hora_referencia: fecha_hora_referencia || null,
        fecha_vista: fechaVista
      }
    });

    res.json({
      success: true,
      message: created ? 'Notificación marcada como vista' : 'Notificación ya estaba marcada como vista',
      data: { notificacionVista }
    });
  } catch (error) {
    next(error);
  }
};

/**
 * Verificar si una notificación ya fue vista
 * @param {Object} req - Request object
 * @param {Object} req.user - Usuario autenticado
 * @param {Object} req.query - Query parameters
 * @param {string} req.query.tipo_notificacion - Tipo de notificación
 * @param {number} req.query.referencia_id - ID de la solicitud o tarea
 * @param {string} [req.query.fecha_hora_referencia] - Fecha/hora de referencia (opcional)
 * @param {Object} res - Response object
 * @param {Function} next - Next middleware function
 */
const verificarSiVista = async (req, res, next) => {
  try {
    const { tipo_notificacion, referencia_id, fecha_hora_referencia } = req.query;
    const usuario = req.user;

    if (!tipo_notificacion || !referencia_id) {
      return res.status(400).json({
        success: false,
        message: 'tipo_notificacion y referencia_id son requeridos'
      });
    }

    // Obtener fecha actual en formato YYYY-MM-DD
    const hoy = new Date();
    const año = hoy.getFullYear();
    const mes = String(hoy.getMonth() + 1).padStart(2, '0');
    const dia = String(hoy.getDate()).padStart(2, '0');
    const fechaVista = `${año}-${mes}-${dia}`;

    const whereClause = {
      usuario_id: usuario.id,
      tipo_notificacion,
      referencia_id,
      fecha_vista: fechaVista
    };

    // Si hay fecha_hora_referencia, incluirla en la búsqueda
    if (fecha_hora_referencia) {
      whereClause.fecha_hora_referencia = fecha_hora_referencia;
    } else {
      // Si no hay fecha_hora_referencia, buscar donde sea null
      whereClause.fecha_hora_referencia = null;
    }

    const notificacionVista = await NotificacionVista.findOne({
      where: whereClause
    });

    res.json({
      success: true,
      data: {
        vista: !!notificacionVista
      }
    });
  } catch (error) {
    next(error);
  }
};

/**
 * Verificar múltiples notificaciones a la vez
 * @param {Object} req - Request object
 * @param {Object} req.user - Usuario autenticado
 * @param {Object} req.body - Array de notificaciones a verificar
 * @param {Object} res - Response object
 * @param {Function} next - Next middleware function
 */
const verificarMultiples = async (req, res, next) => {
  try {
    const { notificaciones } = req.body;
    const usuario = req.user;

    if (!Array.isArray(notificaciones) || notificaciones.length === 0) {
      return res.status(400).json({
        success: false,
        message: 'notificaciones debe ser un array no vacío'
      });
    }

    // Obtener fecha actual en formato YYYY-MM-DD
    const hoy = new Date();
    const año = hoy.getFullYear();
    const mes = String(hoy.getMonth() + 1).padStart(2, '0');
    const dia = String(hoy.getDate()).padStart(2, '0');
    const fechaVista = `${año}-${mes}-${dia}`;

    // Construir condiciones para buscar todas las notificaciones
    const condiciones = notificaciones.map(notif => {
      const condicion = {
        usuario_id: usuario.id,
        tipo_notificacion: notif.tipo_notificacion,
        referencia_id: notif.referencia_id,
        fecha_vista: fechaVista
      };
      if (notif.fecha_hora_referencia) {
        condicion.fecha_hora_referencia = notif.fecha_hora_referencia;
      } else {
        condicion.fecha_hora_referencia = null;
      }
      return condicion;
    });

    const notificacionesVistas = await NotificacionVista.findAll({
      where: {
        [Op.or]: condiciones
      }
    });

    // Crear un Set de claves para búsqueda rápida
    const vistasSet = new Set();
    notificacionesVistas.forEach(nv => {
      const clave = `${nv.tipo_notificacion}_${nv.referencia_id}_${nv.fecha_hora_referencia || 'null'}_${nv.fecha_vista}`;
      vistasSet.add(clave);
    });

    // Crear respuesta con el estado de cada notificación
    const resultado = notificaciones.map(notif => {
      const clave = `${notif.tipo_notificacion}_${notif.referencia_id}_${notif.fecha_hora_referencia || 'null'}_${fechaVista}`;
      return {
        tipo_notificacion: notif.tipo_notificacion,
        referencia_id: notif.referencia_id,
        fecha_hora_referencia: notif.fecha_hora_referencia || null,
        vista: vistasSet.has(clave)
      };
    });

    res.json({
      success: true,
      data: { notificaciones: resultado }
    });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  marcarComoVista,
  verificarSiVista,
  verificarMultiples
};
