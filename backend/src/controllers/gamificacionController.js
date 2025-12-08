const { Tarea, Usuario, Meta, Logro } = require('../models');
const { Op } = require('sequelize');
const { Sequelize } = require('sequelize');

/**
 * Obtener puntos y estrellas del hijo
 */
const obtenerPuntosEstrellas = async (req, res, next) => {
  try {
    const usuario = req.user;
    let hijoId;

    // Si el usuario es hijo, usar su propio ID
    if (usuario.tipo_usuario === 'hijo') {
      hijoId = usuario.id;
    } else {
      // Si es padre, requiere hijo_id como query parameter
      hijoId = req.query.hijo_id;
      if (!hijoId) {
        return res.status(400).json({
          success: false,
          message: 'Se requiere hijo_id para usuarios padre'
        });
      }
      // Convertir a número si viene como string
      hijoId = parseInt(hijoId);
      if (isNaN(hijoId)) {
        return res.status(400).json({
          success: false,
          message: 'hijo_id debe ser un número válido'
        });
      }
    }

    hijoId = parseInt(hijoId);
    if (isNaN(hijoId)) {
      return res.status(400).json({
        success: false,
        message: 'ID de hijo inválido'
      });
    }

    if (usuario.tipo_usuario === 'hijo' && hijoId !== usuario.id) {
      return res.status(403).json({
        success: false,
        message: 'No tienes permiso para ver estos datos'
      });
    }

    const hoy = new Date();
    const inicioSemana = new Date(hoy);
    inicioSemana.setDate(hoy.getDate() - hoy.getDay());
    inicioSemana.setHours(0, 0, 0, 0);

    const inicioMes = new Date(hoy);
    inicioMes.setDate(hoy.getDate() - 30);
    inicioMes.setHours(0, 0, 0, 0);

    // Obtener tareas
    const todasTareas = await Tarea.findAll({
      where: {
        asignado_a: hijoId,
        fecha: {
          [Op.gte]: inicioMes.toISOString().split('T')[0]
        }
      },
      order: [['fecha', 'DESC']]
    });

    const tareasSemana = todasTareas.filter(t => {
      const fechaTarea = new Date(t.fecha);
      return fechaTarea >= inicioSemana;
    });

    const calcularPuntos = (tareas) => {
      let puntos = 0;
      let estrellas = 0;

      tareas.forEach(tarea => {
        if (tarea.estado === 'realizada') {
          puntos += 10;
          
          if (tarea.fecha_realizacion && tarea.fecha && tarea.hora) {
            const fechaProgramada = new Date(tarea.fecha);
            const [horas, minutos] = tarea.hora.split(':');
            fechaProgramada.setHours(parseInt(horas) || 0, parseInt(minutos) || 0, 0, 0);
            const fechaRealizacion = new Date(tarea.fecha_realizacion);
            
            if (fechaRealizacion <= fechaProgramada) {
              puntos += 5;
              estrellas += 1;
            }
          } else if (tarea.fecha_realizacion && tarea.fecha) {
            const fechaProgramada = new Date(tarea.fecha);
            fechaProgramada.setHours(23, 59, 59, 999);
            const fechaRealizacion = new Date(tarea.fecha_realizacion);
            
            if (fechaRealizacion <= fechaProgramada) {
              puntos += 5;
              estrellas += 1;
            }
          }
        }
      });

      return { puntos, estrellas };
    };

    const totales = calcularPuntos(todasTareas);
    const semanales = calcularPuntos(tareasSemana);

    const tareasOrdenadas = todasTareas.sort((a, b) => {
      const fechaA = new Date(a.fecha);
      const fechaB = new Date(b.fecha);
      return fechaB - fechaA;
    });

    let rachaActual = 0;
    let mejorRacha = 0;
    let rachaTemporal = 0;

    for (const tarea of tareasOrdenadas) {
      if (tarea.estado === 'realizada') {
        rachaActual++;
        rachaTemporal++;
        mejorRacha = Math.max(mejorRacha, rachaTemporal);
      } else {
        if (rachaActual > 0) break;
        rachaTemporal = 0;
      }
    }

    // Obtener logros activos de la BD
    const logrosBD = await Logro.findAll({
      where: { activo: true },
      order: [['tipo', 'ASC'], ['requisito', 'ASC']]
    });

    // Calcular si cada logro está desbloqueado
    const logros = logrosBD.map(logro => {
      let desbloqueado = false;

      switch (logro.tipo) {
        case 'especial':
          // Para logros especiales (estrellas)
          desbloqueado = totales.estrellas >= logro.requisito;
          break;
        case 'racha':
          // Para logros de racha
          desbloqueado = rachaActual >= logro.requisito;
          break;
        case 'puntos':
          // Para logros de puntos
          desbloqueado = totales.puntos >= logro.requisito;
          break;
        case 'cumplimiento':
          // Para logros de cumplimiento (semana perfecta)
          desbloqueado = tareasSemana.length > 0 && tareasSemana.every(t => t.estado === 'realizada');
          break;
        default:
          desbloqueado = false;
      }

      return {
        id: logro.id,
        nombre: logro.nombre,
        descripcion: logro.descripcion,
        icono: logro.icono,
        tipo: logro.tipo,
        requisito: logro.requisito,
        desbloqueado
      };
    });

    res.json({
      success: true,
      data: {
        puntos_totales: totales.puntos || 0,
        estrellas_totales: totales.estrellas || 0,
        puntos_semana_actual: semanales.puntos || 0,
        estrellas_semana_actual: semanales.estrellas || 0,
        racha_actual: rachaActual || 0,
        mejor_racha: mejorRacha || 0,
        logros_desbloqueados: logros.filter(l => l.desbloqueado) || [],
        logros_disponibles: logros.filter(l => !l.desbloqueado) || []
      }
    });
  } catch (error) {
    console.error('Error en obtenerPuntosEstrellas:', error);
    next(error);
  }
};

/**
 * Obtener comparación semanal
 */
const obtenerComparacionSemanal = async (req, res, next) => {
  try {
    const usuario = req.user;
    let hijoId;

    // Si el usuario es hijo, usar su propio ID
    if (usuario.tipo_usuario === 'hijo') {
      hijoId = usuario.id;
    } else {
      // Si es padre, requiere hijo_id como query parameter
      hijoId = req.query.hijo_id;
      if (!hijoId) {
        return res.status(400).json({
          success: false,
          message: 'Se requiere hijo_id para usuarios padre'
        });
      }
      // Convertir a número si viene como string
      hijoId = parseInt(hijoId);
      if (isNaN(hijoId)) {
        return res.status(400).json({
          success: false,
          message: 'hijo_id debe ser un número válido'
        });
      }
    }

    hijoId = parseInt(hijoId);
    if (isNaN(hijoId)) {
      return res.status(400).json({
        success: false,
        message: 'ID de hijo inválido'
      });
    }

    if (usuario.tipo_usuario === 'hijo' && hijoId !== usuario.id) {
      return res.status(403).json({
        success: false,
        message: 'No tienes permiso para ver estos datos'
      });
    }

    const hoy = new Date();
    
    const inicioSemanaActual = new Date(hoy);
    inicioSemanaActual.setDate(hoy.getDate() - hoy.getDay());
    inicioSemanaActual.setHours(0, 0, 0, 0);
    
    const finSemanaActual = new Date(inicioSemanaActual);
    finSemanaActual.setDate(inicioSemanaActual.getDate() + 6);
    finSemanaActual.setHours(23, 59, 59, 999);

    const inicioSemanaAnterior = new Date(inicioSemanaActual);
    inicioSemanaAnterior.setDate(inicioSemanaActual.getDate() - 7);
    
    const finSemanaAnterior = new Date(inicioSemanaAnterior);
    finSemanaAnterior.setDate(inicioSemanaAnterior.getDate() + 6);
    finSemanaAnterior.setHours(23, 59, 59, 999);

    const tareasSemanaActual = await Tarea.findAll({
      where: {
        asignado_a: hijoId,
        fecha: {
          [Op.between]: [
            inicioSemanaActual.toISOString().split('T')[0],
            finSemanaActual.toISOString().split('T')[0]
          ]
        }
      }
    });

    const tareasSemanaAnterior = await Tarea.findAll({
      where: {
        asignado_a: hijoId,
        fecha: {
          [Op.between]: [
            inicioSemanaAnterior.toISOString().split('T')[0],
            finSemanaAnterior.toISOString().split('T')[0]
          ]
        }
      }
    });

    const calcularEstadisticas = (tareas) => {
      const realizadas = tareas.filter(t => t.estado === 'realizada').length;
      const aTiempo = tareas.filter(t => {
        if (t.estado !== 'realizada' || !t.fecha_realizacion) return false;
        const fechaProgramada = new Date(t.fecha);
        if (t.hora) {
          const [horas, minutos] = t.hora.split(':');
          fechaProgramada.setHours(parseInt(horas) || 0, parseInt(minutos) || 0, 0, 0);
        } else {
          fechaProgramada.setHours(23, 59, 59, 999);
        }
        const fechaRealizacion = new Date(t.fecha_realizacion);
        return fechaRealizacion <= fechaProgramada;
      }).length;
      const conRetraso = realizadas - aTiempo;
      const noRealizadas = tareas.filter(t => t.estado === 'no_realizada').length;
      const porcentaje = tareas.length > 0 ? (realizadas / tareas.length) * 100 : 0;

      return {
        realizadas,
        a_tiempo: aTiempo,
        con_retraso: conRetraso,
        no_realizadas: noRealizadas,
        porcentaje: parseFloat(porcentaje.toFixed(2))
      };
    };

    const statsActual = calcularEstadisticas(tareasSemanaActual);
    const statsAnterior = calcularEstadisticas(tareasSemanaAnterior);

    const mejora = {
      porcentaje: statsActual.porcentaje - statsAnterior.porcentaje,
      tendencia: statsActual.porcentaje > statsAnterior.porcentaje ? 'mejora' :
                 statsActual.porcentaje < statsAnterior.porcentaje ? 'empeora' : 'igual'
    };

    res.json({
      success: true,
      data: {
        semana_actual: statsActual,
        semana_anterior: statsAnterior,
        mejora
      }
    });
  } catch (error) {
    console.error('Error en obtenerComparacionSemanal:', error);
    next(error);
  }
};

module.exports = {
  obtenerPuntosEstrellas,
  obtenerComparacionSemanal
};

