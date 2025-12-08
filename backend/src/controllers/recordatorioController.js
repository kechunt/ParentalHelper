const { Tarea, Usuario } = require('../models');
const { Op } = require('sequelize');

/**
 * Obtener recordatorio diario
 */
const obtenerRecordatorioDiario = async (req, res, next) => {
  try {
    const usuario = req.user;
    const hijoId = usuario.tipo_usuario === 'hijo' ? usuario.id : req.query.hijo_id;

    if (!hijoId) {
      return res.status(400).json({
        success: false,
        message: 'Se requiere hijo_id'
      });
    }

    if (usuario.tipo_usuario === 'hijo' && parseInt(hijoId) !== usuario.id) {
      return res.status(403).json({
        success: false,
        message: 'No tienes permiso para ver estos datos'
      });
    }

    const hoy = new Date().toISOString().split('T')[0];

    const tareasPendientes = await Tarea.findAll({
      where: {
        asignado_a: hijoId,
        fecha: hoy,
        estado: 'pendiente'
      },
      order: [['hora', 'ASC']]
    });

    let mensaje = '';
    if (tareasPendientes.length === 0) {
      mensaje = '🎉 ¡Excelente! No tienes tareas pendientes para hoy';
    } else if (tareasPendientes.length === 1) {
      mensaje = `📋 Tienes 1 tarea pendiente para hoy: "${tareasPendientes[0].titulo}"`;
    } else {
      mensaje = `📋 Tienes ${tareasPendientes.length} tareas pendientes para hoy. ¡Vamos a completarlas!`;
    }

    res.json({
      success: true,
      data: {
        tareas_pendientes: tareasPendientes.length,
        mensaje
      }
    });
  } catch (error) {
    next(error);
  }
};

/**
 * Obtener resumen semanal
 */
const obtenerResumenSemanal = async (req, res, next) => {
  try {
    const usuario = req.user;
    const hijoId = usuario.tipo_usuario === 'hijo' ? usuario.id : req.query.hijo_id;

    if (!hijoId) {
      return res.status(400).json({
        success: false,
        message: 'Se requiere hijo_id'
      });
    }

    if (usuario.tipo_usuario === 'hijo' && parseInt(hijoId) !== usuario.id) {
      return res.status(403).json({
        success: false,
        message: 'No tienes permiso para ver estos datos'
      });
    }

    const hoy = new Date();
    const inicioSemana = new Date(hoy);
    inicioSemana.setDate(hoy.getDate() - hoy.getDay());
    inicioSemana.setHours(0, 0, 0, 0);
    
    const finSemana = new Date(inicioSemana);
    finSemana.setDate(inicioSemana.getDate() + 6);
    finSemana.setHours(23, 59, 59, 999);

    const tareas = await Tarea.findAll({
      where: {
        asignado_a: hijoId,
        fecha: {
          [Op.between]: [
            inicioSemana.toISOString().split('T')[0],
            finSemana.toISOString().split('T')[0]
          ]
        }
      }
    });

    const realizadas = tareas.filter(t => t.estado === 'realizada').length;
    const pendientes = tareas.filter(t => t.estado === 'pendiente').length;
    const noRealizadas = tareas.filter(t => t.estado === 'no_realizada').length;
    const porcentaje = tareas.length > 0 ? (realizadas / tareas.length) * 100 : 0;

    const resumen = {
      total: tareas.length,
      realizadas,
      pendientes,
      no_realizadas: noRealizadas,
      porcentaje_cumplimiento: parseFloat(porcentaje.toFixed(2)),
      dias_completados: new Set(tareas.filter(t => t.estado === 'realizada').map(t => t.fecha)).size,
      mejor_dia: calcularMejorDia(tareas),
      mensaje: generarMensajeResumen(realizadas, tareas.length, porcentaje)
    };

    res.json({
      success: true,
      data: { resumen }
    });
  } catch (error) {
    next(error);
  }
};

/**
 * Calcular el mejor día de la semana
 */
const calcularMejorDia = (tareas) => {
  const dias = ['Domingo', 'Lunes', 'Martes', 'Miércoles', 'Jueves', 'Viernes', 'Sábado'];
  const tareasPorDia = {};

  tareas.forEach(tarea => {
    if (tarea.estado === 'realizada') {
      const fecha = new Date(tarea.fecha);
      const diaSemana = dias[fecha.getDay()];
      tareasPorDia[diaSemana] = (tareasPorDia[diaSemana] || 0) + 1;
    }
  });

  let mejorDia = 'N/A';
  let maxTareas = 0;

  Object.keys(tareasPorDia).forEach(dia => {
    if (tareasPorDia[dia] > maxTareas) {
      maxTareas = tareasPorDia[dia];
      mejorDia = dia;
    }
  });

  return mejorDia;
};

/**
 * Generar mensaje de resumen
 */
const generarMensajeResumen = (realizadas, total, porcentaje) => {
  if (total === 0) {
    return 'No hubo tareas esta semana';
  }

  if (porcentaje === 100) {
    return '🎊 ¡Semana perfecta! Completaste todas las tareas';
  } else if (porcentaje >= 80) {
    return `🌟 ¡Excelente semana! Completaste ${realizadas} de ${total} tareas`;
  } else if (porcentaje >= 60) {
    return `👍 Buena semana. Completaste ${realizadas} de ${total} tareas`;
  } else if (porcentaje >= 40) {
    return `💪 Puedes mejorar. Completaste ${realizadas} de ${total} tareas`;
  } else {
    return `📈 Hay espacio para mejorar. Completaste ${realizadas} de ${total} tareas`;
  }
};

module.exports = {
  obtenerRecordatorioDiario,
  obtenerResumenSemanal
};

