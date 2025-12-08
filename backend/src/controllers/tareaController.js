const { Tarea, Usuario, GrupoFamiliar, UsuarioGrupo } = require('../models');
const { Op } = require('sequelize');
const { cache, invalidateTareasCache, invalidateStatsCache, invalidateHijosCache } = require('../utils/cache');

const obtenerFechaLocal = (fecha) => {
  const año = fecha.getFullYear();
  const mes = String(fecha.getMonth() + 1).padStart(2, '0');
  const dia = String(fecha.getDate()).padStart(2, '0');
  return `${año}-${mes}-${dia}`;
};

/**
 * Crear una nueva tarea
 * @param {Object} req - Request object
 * @param {Object} req.user - Usuario autenticado
 * @param {string} req.user.id - ID del usuario
 * @param {string} req.user.tipo_usuario - Tipo de usuario ('padre' o 'hijo')
 * @param {Object} req.body - Datos de la tarea
 * @param {number} req.body.grupo_familiar_id - ID del grupo familiar
 * @param {number} req.body.asignado_a - ID del hijo al que se asigna la tarea
 * @param {string} req.body.titulo - Título de la tarea
 * @param {string} [req.body.descripcion] - Descripción de la tarea (opcional)
 * @param {string} req.body.fecha - Fecha de la tarea (ISO 8601)
 * @param {string} [req.body.hora] - Hora de la tarea (HH:mm) (opcional)
 * @param {number} [req.body.duracion_minutos] - Duración en minutos (opcional)
 * @param {number} [req.body.alerta_minutos_antes] - Minutos antes para alerta (opcional)
 * @param {string} [req.body.tipo_meta] - Tipo de meta ('diaria' o 'semanal') (opcional)
 * @param {Object} res - Response object
 * @param {Function} next - Next middleware function
 * @returns {Promise<void>}
 */
const crearTarea = async (req, res, next) => {
  try {
    const { 
      grupo_familiar_id, 
      asignado_a, 
      titulo, 
      descripcion, 
      fecha, 
      hora, 
      duracion_minutos,
      alerta_minutos_antes,
      tipo_meta,
      es_repetitiva
    } = req.body;

    if (req.user.tipo_usuario !== 'padre') {
      return res.status(403).json({
        success: false,
        message: 'Solo los padres pueden crear tareas'
      });
    }

    if (fecha) {
      const fechaTarea = new Date(fecha);
      if (isNaN(fechaTarea.getTime())) {
        return res.status(400).json({
          success: false,
          message: 'La fecha de la tarea no es válida'
        });
      }

      const fechaLimite = new Date();
      fechaLimite.setFullYear(fechaLimite.getFullYear() - 1);
      if (fechaTarea < fechaLimite) {
        return res.status(400).json({
          success: false,
          message: 'La fecha de la tarea no puede ser más de un año en el pasado'
        });
      }
    }

    if (hora && !/^([0-1][0-9]|2[0-3]):[0-5][0-9]$/.test(hora)) {
      return res.status(400).json({
        success: false,
        message: 'El formato de hora debe ser HH:mm (24 horas)'
      });
    }

    const perteneceAlGrupo = await UsuarioGrupo.findOne({
      where: {
        usuario_id: req.user.id,
        grupo_familiar_id
      }
    });

    if (!perteneceAlGrupo) {
      return res.status(403).json({
        success: false,
        message: 'No perteneces a este grupo familiar'
      });
    }

    const hijo = await Usuario.findByPk(asignado_a);
    if (!hijo || hijo.tipo_usuario !== 'hijo') {
      return res.status(400).json({
        success: false,
        message: 'El usuario asignado debe ser un hijo'
      });
    }

    const hijoEnGrupo = await UsuarioGrupo.findOne({
      where: {
        usuario_id: asignado_a,
        grupo_familiar_id
      }
    });

    if (!hijoEnGrupo) {
      return res.status(400).json({
        success: false,
        message: 'El hijo no pertenece a este grupo familiar'
      });
    }

    const tarea = await Tarea.create({
      grupo_familiar_id,
      asignado_a,
      creado_por: req.user.id,
      titulo,
      descripcion,
      fecha,
      hora,
      duracion_minutos,
      alerta_minutos_antes: alerta_minutos_antes || 30,
      tipo_meta,
      es_repetitiva: es_repetitiva || false,
      estado: 'pendiente'
    });

    const tareaCompleta = await Tarea.findByPk(tarea.id, {
      include: [
        { model: Usuario, as: 'hijo', attributes: ['id', 'nombre', 'apellidos'] },
        { model: Usuario, as: 'creador', attributes: ['id', 'nombre', 'apellidos'] }
      ]
    });

    const response = {
      success: true,
      message: 'Tarea creada exitosamente',
      data: { tarea: tareaCompleta }
    };

    invalidateTareasCache(tareaCompleta.grupo_familiar_id, tareaCompleta.asignado_a);
    invalidateStatsCache(req.user.id);
    invalidateHijosCache(req.user.id);

    res.status(201).json(response);
  } catch (error) {
    next(error);
  }
};

/**
 * Listar tareas según el tipo de usuario
 * @param {Object} req - Request object
 * @param {Object} req.user - Usuario autenticado
 * @param {string} req.user.id - ID del usuario
 * @param {string} req.user.tipo_usuario - Tipo de usuario ('padre' o 'hijo')
 * @param {Object} req.query - Query parameters
 * @param {number} [req.query.hijo_id] - ID del hijo para filtrar (solo para padres)
 * @param {string} [req.query.estado] - Estado de la tarea ('pendiente', 'realizada', 'no_realizada')
 * @param {string} [req.query.fecha_desde] - Fecha desde (ISO 8601)
 * @param {string} [req.query.fecha_hasta] - Fecha hasta (ISO 8601)
 * @param {string} [req.query.busqueda] - Texto de búsqueda (busca en título y descripción)
 * @param {Object} res - Response object
 * @param {Function} next - Next middleware function
 * @returns {Promise<void>}
 */
const listarTareas = async (req, res, next) => {
  try {
    const { hijo_id, estado, fecha_desde, fecha_hasta, busqueda, limit, offset } = req.query;
    const usuario = req.user;

    const paginaLimit = parseInt(limit) || 20;
    const paginaOffset = parseInt(offset) || 0;
    
    // Validar y limitar parámetros de paginación
    const validLimit = Math.min(Math.max(1, paginaLimit), 100); // Entre 1 y 100
    const validOffset = Math.max(0, paginaOffset); // No negativo

    let whereClause = {};

    if (usuario.tipo_usuario === 'hijo') {
      const gruposHijo = await UsuarioGrupo.findAll({
        where: { 
          usuario_id: usuario.id, 
          rol_en_familia: 'hijo' 
        },
        attributes: ['grupo_familiar_id']
      });

      const gruposFamiliarIds = gruposHijo.map(g => g.grupo_familiar_id);

      if (gruposFamiliarIds.length > 0) {
        whereClause.asignado_a = usuario.id;
        whereClause.grupo_familiar_id = { [Op.in]: gruposFamiliarIds };
      } else {
        return res.json({
          success: true,
          data: { tareas: [] }
        });
      }
      } else if (usuario.tipo_usuario === 'padre') {
      const gruposPadre = await UsuarioGrupo.findAll({
        where: { 
          usuario_id: usuario.id, 
          rol_en_familia: 'padre' 
        },
        attributes: ['grupo_familiar_id']
      });

      const gruposFamiliarIds = gruposPadre.map(g => g.grupo_familiar_id);

      // Solo mostrar tareas de los grupos familiares del padre
      if (gruposFamiliarIds.length > 0) {
        whereClause.grupo_familiar_id = { [Op.in]: gruposFamiliarIds };

        // Si se filtra por hijo, validar que pertenezca a la familia del padre
        if (hijo_id) {
          const hijoEnGrupo = await UsuarioGrupo.findOne({
            where: { 
              usuario_id: hijo_id, 
              grupo_familiar_id: { [Op.in]: gruposFamiliarIds },
              rol_en_familia: 'hijo'
            }
          });

          if (!hijoEnGrupo) {
            return res.status(403).json({
              success: false,
              message: 'El hijo no pertenece a tu familia'
            });
          }

          whereClause.asignado_a = hijo_id;
        }
      } else {
        return res.json({
          success: true,
          data: { tareas: [] }
        });
      }
    }

    if (estado) {
      whereClause.estado = estado;
    }

    if (fecha_desde || fecha_hasta) {
      if (fecha_desde && fecha_hasta && fecha_desde === fecha_hasta) {
        whereClause.fecha = { [Op.eq]: fecha_desde };
      } else {
        whereClause.fecha = {};
        if (fecha_desde) whereClause.fecha[Op.gte] = fecha_desde;
        if (fecha_hasta) whereClause.fecha[Op.lte] = fecha_hasta;
      }
    }

    if (busqueda && busqueda.trim()) {
      const busquedaConditions = {
        [Op.or]: [
          { titulo: { [Op.like]: `%${busqueda.trim()}%` } },
          { descripcion: { [Op.like]: `%${busqueda.trim()}%` } }
        ]
      };
      
      const hasExistingConditions = Object.keys(whereClause).length > 0;
      
      if (hasExistingConditions) {
        whereClause = {
          [Op.and]: [
            whereClause,
            busquedaConditions
          ]
        };
      } else {
        Object.assign(whereClause, busquedaConditions);
      }
    }

    let orderBy = [];
    
    if (usuario.tipo_usuario === 'hijo') {
      if (!fecha_desde && !fecha_hasta && !whereClause.fecha) {
        const hoy = new Date();
        const año = hoy.getFullYear();
        const mes = String(hoy.getMonth() + 1).padStart(2, '0');
        const dia = String(hoy.getDate()).padStart(2, '0');
        const hoyStr = `${año}-${mes}-${dia}`;
        whereClause.fecha = { [Op.gte]: hoyStr };
      }
      orderBy = [['fecha', 'ASC'], ['hora', 'ASC']];
    } else {
      orderBy = [['fecha', 'DESC'], ['hora', 'ASC']];
    }

    const { count, rows: tareas } = await Tarea.findAndCountAll({
      where: whereClause,
      include: [
        { model: Usuario, as: 'hijo', attributes: ['id', 'nombre', 'apellidos'] },
        { model: Usuario, as: 'creador', attributes: ['id', 'nombre', 'apellidos'] },
        { model: GrupoFamiliar, as: 'grupo', attributes: ['id', 'nombre'] }
      ],
      order: orderBy,
      limit: validLimit,
      offset: validOffset,
      distinct: true
    });

    const totalPaginas = Math.ceil(count / validLimit);
    const paginaActual = Math.floor(validOffset / validLimit) + 1;

    res.json({
      success: true,
      data: { 
        tareas,
        paginacion: {
          total: count,
          pagina: paginaActual,
          porPagina: validLimit,
          totalPaginas: totalPaginas,
          tieneSiguiente: paginaActual < totalPaginas,
          tieneAnterior: paginaActual > 1
        }
      }
    });
  } catch (error) {
    next(error);
  }
};

/**
 * Actualizar el estado de una tarea
 * @param {Object} req - Request object
 * @param {Object} req.user - Usuario autenticado
 * @param {string} req.user.id - ID del usuario
 * @param {string} req.user.tipo_usuario - Tipo de usuario ('padre' o 'hijo')
 * @param {Object} req.params - Route parameters
 * @param {number} req.params.id - ID de la tarea
 * @param {Object} req.body - Datos a actualizar
 * @param {string} req.body.estado - Nuevo estado ('pendiente', 'realizada', 'no_realizada')
 * @param {string} [req.body.comentario_hijo] - Comentario del hijo (requerido si estado es 'no_realizada')
 * @param {Object} res - Response object
 * @param {Function} next - Next middleware function
 * @returns {Promise<void>}
 */
const actualizarEstadoTarea = async (req, res, next) => {
  try {
    const { id } = req.params;
    const { estado, comentario_hijo } = req.body;

    const tarea = await Tarea.findByPk(id);
    if (!tarea) {
      return res.status(404).json({
        success: false,
        message: 'Tarea no encontrada'
      });
    }

    if (req.user.tipo_usuario === 'hijo') {
      if (tarea.asignado_a !== req.user.id) {
        return res.status(403).json({
          success: false,
          message: 'No tienes permiso para modificar esta tarea'
        });
      }
    }

    // Validar estado
    if (!['pendiente', 'realizada', 'no_realizada'].includes(estado)) {
      return res.status(400).json({
        success: false,
        message: 'Estado inválido'
      });
    }

    if (estado === 'no_realizada' && !comentario_hijo) {
      return res.status(400).json({
        success: false,
        message: 'Debes proporcionar un comentario cuando la tarea no se realiza'
      });
    }

    tarea.estado = estado;
    if (comentario_hijo) {
      tarea.comentario_hijo = comentario_hijo;
    }
    if (estado === 'realizada') {
      tarea.fecha_realizacion = new Date();
    }

    await tarea.save();

    const tareaActualizada = await Tarea.findByPk(id, {
      include: [
        { model: Usuario, as: 'hijo', attributes: ['id', 'nombre', 'apellidos'] },
        { model: Usuario, as: 'creador', attributes: ['id', 'nombre', 'apellidos'] }
      ]
    });

    // Invalidar caché relacionado con esta tarea, estadísticas y lista de hijos
    invalidateTareasCache(tareaActualizada.grupo_familiar_id, tareaActualizada.asignado_a);
    invalidateStatsCache(req.user.id);
    invalidateHijosCache(req.user.id);

    res.json({
      success: true,
      message: 'Tarea actualizada exitosamente',
      data: { tarea: tareaActualizada }
    });
  } catch (error) {
    next(error);
  }
};

const calcularRetraso = (tarea) => {
  if (tarea.estado !== 'realizada' || !tarea.fecha_realizacion) {
    return false;
  }

  const fechaProgramada = new Date(tarea.fecha);
  if (tarea.hora) {
    const [horas, minutos] = tarea.hora.split(':');
    fechaProgramada.setHours(parseInt(horas) || 0, parseInt(minutos) || 0, 0, 0);
  } else {
    fechaProgramada.setHours(23, 59, 59, 999);
  }

  const fechaRealizacion = new Date(tarea.fecha_realizacion);
  return fechaRealizacion > fechaProgramada;
};

/**
 * Obtener estadísticas de tareas de un padre
 * @param {Object} req - Request object
 * @param {Object} req.user - Usuario autenticado (debe ser 'padre')
 * @param {string} req.user.id - ID del padre
 * @param {Object} req.query - Query parameters
 * @param {number} [req.query.hijo_id] - ID del hijo para filtrar estadísticas (opcional)
 * @param {string} [req.query.periodo] - Período de tiempo ('semanal' o 'mensual', por defecto 'semanal')
 * @param {Object} res - Response object
 * @param {Function} next - Next middleware function
 * @returns {Promise<void>}
 */
const obtenerEstadisticas = async (req, res, next) => {
  try {
    const { hijo_id, periodo } = req.query;
    
    // Generar clave de caché única para esta consulta
    const cacheKey = `estadisticas:${req.user.id}:${hijo_id || 'all'}:${periodo || 'semanal'}`;
    
    // Intentar obtener del caché
    const cached = cache.get(cacheKey);
    if (cached) {
      return res.json(cached);
    }

    let whereClause = {};
    let gruposFamiliarIds = [];

    if (req.user.tipo_usuario === 'padre') {
      const gruposPadre = await UsuarioGrupo.findAll({
        where: { 
          usuario_id: req.user.id, 
          rol_en_familia: 'padre' 
        },
        attributes: ['grupo_familiar_id']
      });

      if (gruposPadre.length === 0) {
        return res.json({
          success: true,
          data: {
            estadisticas: {
              total: 0,
              realizadas: 0,
              realizadas_a_tiempo: 0,
              realizadas_con_retraso: 0,
              no_realizadas: 0,
              pendientes: 0,
              porcentaje_cumplimiento: 0,
              tareas_no_realizadas: []
            }
          }
        });
      }

      gruposFamiliarIds = gruposPadre.map(g => g.grupo_familiar_id);
      
      // Solo filtrar por hijo si se proporciona un hijo_id válido
      // Verificar que hijo_id no sea null, undefined, o string vacío
      if (hijo_id && hijo_id !== 'null' && hijo_id !== 'undefined' && hijo_id !== '') {
        const hijoIdNumero = parseInt(hijo_id);
        if (!isNaN(hijoIdNumero)) {
          const hijoEnGrupo = await UsuarioGrupo.findOne({
            where: { 
              usuario_id: hijoIdNumero, 
              grupo_familiar_id: { [Op.in]: gruposFamiliarIds },
              rol_en_familia: 'hijo'
            }
          });

          if (!hijoEnGrupo) {
            return res.status(403).json({
              success: false,
              message: 'El hijo no pertenece a tu familia o no tienes permisos para ver sus estadísticas'
            });
          }
          whereClause.asignado_a = hijoIdNumero;
        }
      }
    } else if (req.user.tipo_usuario === 'hijo') {
      const gruposHijo = await UsuarioGrupo.findAll({
        where: { 
          usuario_id: req.user.id, 
          rol_en_familia: 'hijo' 
        },
        attributes: ['grupo_familiar_id']
      });

      if (gruposHijo.length === 0) {
        return res.json({
          success: true,
          data: {
            estadisticas: {
              total: 0,
              realizadas: 0,
              realizadas_a_tiempo: 0,
              realizadas_con_retraso: 0,
              no_realizadas: 0,
              pendientes: 0,
              porcentaje_cumplimiento: 0,
              tareas_no_realizadas: []
            }
          }
        });
      }

      gruposFamiliarIds = gruposHijo.map(g => g.grupo_familiar_id);
      whereClause.asignado_a = req.user.id;
    }

    const fechaInicio = new Date();
    const fechaFin = new Date();

    if (periodo === 'semanal') {
      fechaInicio.setDate(fechaInicio.getDate() - 7);
    } else if (periodo === 'mensual') {
      fechaInicio.setMonth(fechaInicio.getMonth() - 1);
    }

    whereClause.fecha = {
        [Op.between]: [obtenerFechaLocal(fechaInicio), obtenerFechaLocal(fechaFin)]
    };
    whereClause.grupo_familiar_id = { [Op.in]: gruposFamiliarIds };

    const tareas = await Tarea.findAll({
      where: whereClause,
      include: [
        { model: Usuario, as: 'hijo', attributes: ['id', 'nombre', 'apellidos'] }
      ]
    });

    const tareasRealizadas = tareas.filter(t => t.estado === 'realizada');
    const realizadasATiempo = tareasRealizadas.filter(t => !calcularRetraso(t));
    const realizadasConRetraso = tareasRealizadas.filter(t => calcularRetraso(t));

    const estadisticas = {
      total: tareas.length,
      realizadas: tareasRealizadas.length,
      realizadas_a_tiempo: realizadasATiempo.length,
      realizadas_con_retraso: realizadasConRetraso.length,
      no_realizadas: tareas.filter(t => t.estado === 'no_realizada').length,
      pendientes: tareas.filter(t => t.estado === 'pendiente').length,
      porcentaje_cumplimiento: tareas.length > 0 
        ? ((tareasRealizadas.length / tareas.length) * 100).toFixed(2)
        : 0,
      tareas_no_realizadas: tareas
        .filter(t => t.estado === 'no_realizada')
        .map(t => ({
          id: t.id,
          titulo: t.titulo,
          fecha: t.fecha,
          comentario_hijo: t.comentario_hijo,
          hijo: t.hijo
        }))
    };

    const response = {
      success: true,
      data: { estadisticas }
    };

    // Guardar en caché por 2 minutos (estadísticas cambian cuando se modifican tareas)
    cache.set(cacheKey, response, 2 * 60 * 1000);

    res.json(response);
  } catch (error) {
    next(error);
  }
};

/**
 * Actualizar una tarea completamente (edición completa)
 * @param {Object} req - Request object
 * @param {Object} req.user - Usuario autenticado
 * @param {string} req.user.id - ID del usuario
 * @param {string} req.user.tipo_usuario - Tipo de usuario ('padre' o 'hijo')
 * @param {Object} req.params - Route parameters
 * @param {number} req.params.id - ID de la tarea
 * @param {Object} req.body - Datos a actualizar
 * @param {string} [req.body.titulo] - Nuevo título
 * @param {string} [req.body.descripcion] - Nueva descripción
 * @param {string} [req.body.fecha] - Nueva fecha (ISO 8601)
 * @param {string} [req.body.hora] - Nueva hora (HH:mm)
 * @param {number} [req.body.duracion_minutos] - Nueva duración
 * @param {number} [req.body.alerta_minutos_antes] - Nueva alerta
 * @param {string} [req.body.tipo_meta] - Nuevo tipo de meta
 * @param {number} [req.body.asignado_a] - Nuevo asignado (solo para padres)
 * @param {Object} res - Response object
 * @param {Function} next - Next middleware function
 * @returns {Promise<void>}
 */
const actualizarTarea = async (req, res, next) => {
  try {
    const { id } = req.params;
    const { 
      titulo, 
      descripcion, 
      fecha, 
      hora, 
      duracion_minutos,
      alerta_minutos_antes,
      tipo_meta,
      asignado_a 
    } = req.body;

    const tarea = await Tarea.findByPk(id);
    if (!tarea) {
      return res.status(404).json({
        success: false,
        message: 'Tarea no encontrada'
      });
    }

    // Verificar permisos
    if (req.user.tipo_usuario === 'hijo') {
      // Los hijos solo pueden editar tareas asignadas a ellos
      if (tarea.asignado_a !== req.user.id) {
        return res.status(403).json({
          success: false,
          message: 'No tienes permiso para editar esta tarea'
        });
      }
      // Los hijos solo pueden editar ciertos campos (no pueden cambiar asignación)
      if (asignado_a !== undefined && asignado_a !== tarea.asignado_a) {
        return res.status(403).json({
          success: false,
          message: 'No puedes cambiar la asignación de la tarea'
        });
      }
    } else if (req.user.tipo_usuario === 'padre') {
      // Verificar que el padre pertenezca al grupo familiar de la tarea
      const perteneceAlGrupo = await UsuarioGrupo.findOne({
        where: {
          usuario_id: req.user.id,
          grupo_familiar_id: tarea.grupo_familiar_id,
          rol_en_familia: 'padre'
        }
      });

      if (!perteneceAlGrupo) {
        return res.status(403).json({
          success: false,
          message: 'No perteneces al grupo familiar de esta tarea'
        });
      }

      const creadorEnGrupo = await UsuarioGrupo.findOne({
        where: {
          usuario_id: tarea.creado_por,
          grupo_familiar_id: tarea.grupo_familiar_id,
          rol_en_familia: 'padre'
        }
      });

      if (!creadorEnGrupo) {
        return res.status(403).json({
          success: false,
          message: 'El creador de la tarea ya no pertenece a este grupo familiar'
        });
      }

      // Si cambia el asignado, validar que sea un hijo del grupo
      if (asignado_a !== undefined && asignado_a !== tarea.asignado_a) {
        const nuevoHijo = await Usuario.findByPk(asignado_a);
        if (!nuevoHijo || nuevoHijo.tipo_usuario !== 'hijo') {
          return res.status(400).json({
            success: false,
            message: 'El usuario asignado debe ser un hijo'
          });
        }

        const hijoEnGrupo = await UsuarioGrupo.findOne({
          where: {
            usuario_id: asignado_a,
            grupo_familiar_id: tarea.grupo_familiar_id
          }
        });

        if (!hijoEnGrupo) {
          return res.status(400).json({
            success: false,
            message: 'El hijo no pertenece a este grupo familiar'
          });
        }
      }
    }

    // Actualizar campos proporcionados
    if (titulo !== undefined) tarea.titulo = titulo;
    if (descripcion !== undefined) tarea.descripcion = descripcion;
    if (fecha !== undefined) tarea.fecha = fecha;
    if (hora !== undefined) tarea.hora = hora;
    if (duracion_minutos !== undefined) tarea.duracion_minutos = duracion_minutos;
    if (alerta_minutos_antes !== undefined) tarea.alerta_minutos_antes = alerta_minutos_antes;
    if (tipo_meta !== undefined) tarea.tipo_meta = tipo_meta;
    if (asignado_a !== undefined && req.user.tipo_usuario === 'padre') {
      tarea.asignado_a = asignado_a;
    }

    await tarea.save();

    const tareaActualizada = await Tarea.findByPk(id, {
      include: [
        { model: Usuario, as: 'hijo', attributes: ['id', 'nombre', 'apellidos'] },
        { model: Usuario, as: 'creador', attributes: ['id', 'nombre', 'apellidos'] }
      ]
    });

    // Invalidar caché relacionado con esta tarea, estadísticas y lista de hijos
    invalidateTareasCache(tareaActualizada.grupo_familiar_id, tareaActualizada.asignado_a);
    invalidateStatsCache(req.user.id);
    invalidateHijosCache(req.user.id);

    res.json({
      success: true,
      message: 'Tarea actualizada exitosamente',
      data: { tarea: tareaActualizada }
    });
  } catch (error) {
    next(error);
  }
};

const obtenerEstadisticasDetalladas = async (req, res, next) => {
  try {
    const { hijo_id, periodo } = req.query;
    const usuario = req.user;

    let whereClause = {};

    if (periodo && periodo !== 'todo') {
      const fechaInicio = new Date();
      const fechaFin = new Date();

      if (periodo === 'semanal') {
        fechaInicio.setDate(fechaInicio.getDate() - 7);
      } else if (periodo === 'mensual') {
        fechaInicio.setMonth(fechaInicio.getMonth() - 1);
      }

      whereClause.fecha = {
        [Op.between]: [obtenerFechaLocal(fechaInicio), obtenerFechaLocal(fechaFin)]
      };
    }

    if (usuario.tipo_usuario === 'hijo') {
      whereClause.asignado_a = usuario.id;
    } else if (usuario.tipo_usuario === 'padre') {
      const gruposPadre = await UsuarioGrupo.findAll({
        where: { 
          usuario_id: usuario.id, 
          rol_en_familia: 'padre' 
        },
        attributes: ['grupo_familiar_id']
      });

      if (gruposPadre.length === 0) {
        return res.json({
          success: true,
          data: {
            por_dia: {},
            tareas_repetitivas_fallidas: [],
            desempeno_por_hijo: [],
            dias_mas_cumplidos: [],
            dias_no_cumplidos: []
          }
        });
      }

      const gruposFamiliarIds = gruposPadre.map(g => g.grupo_familiar_id);
      whereClause.grupo_familiar_id = { [Op.in]: gruposFamiliarIds };

      // Solo filtrar por hijo si se proporciona un hijo_id válido
      if (hijo_id && hijo_id !== 'null' && hijo_id !== 'undefined' && hijo_id !== '') {
        const hijoIdNumero = parseInt(hijo_id);
        if (!isNaN(hijoIdNumero)) {
          // Validar que el hijo pertenezca a los grupos familiares del padre
          const hijoEnGrupo = await UsuarioGrupo.findOne({
            where: { 
              usuario_id: hijoIdNumero, 
              grupo_familiar_id: { [Op.in]: gruposFamiliarIds },
              rol_en_familia: 'hijo'
            }
          });

          if (!hijoEnGrupo) {
            return res.status(403).json({
              success: false,
              message: 'El hijo no pertenece a tu familia o no tienes permisos para ver sus estadísticas detalladas'
            });
          }
          whereClause.asignado_a = hijoIdNumero;
        }
      }
    }

    const tareas = await Tarea.findAll({
      where: whereClause,
      include: [
        { model: Usuario, as: 'hijo', attributes: ['id', 'nombre', 'apellidos'] }
      ],
      order: [['fecha', 'ASC']]
    });

    // Análisis por día
    const porDia = {};
    const diasMasCumplidos = [];
    const diasNoCumplidos = [];
    const retrasosPorDia = {};

    tareas.forEach(tarea => {
      const fecha = tarea.fecha;
      if (!porDia[fecha]) {
        porDia[fecha] = { 
          total: 0, 
          realizadas: 0, 
          realizadas_a_tiempo: 0,
          realizadas_con_retraso: 0,
          no_realizadas: 0, 
          pendientes: 0, 
          tareas: [] 
        };
      }
      porDia[fecha].total++;
      porDia[fecha].tareas.push({
        id: tarea.id,
        titulo: tarea.titulo,
        estado: tarea.estado,
        hijo: tarea.hijo
      });

      if (tarea.estado === 'realizada') {
        porDia[fecha].realizadas++;
        const tieneRetraso = calcularRetraso(tarea);
        if (tieneRetraso) {
          porDia[fecha].realizadas_con_retraso++;
          if (!retrasosPorDia[fecha]) {
            retrasosPorDia[fecha] = 0;
          }
          retrasosPorDia[fecha]++;
        } else {
          porDia[fecha].realizadas_a_tiempo++;
        }
      } else if (tarea.estado === 'no_realizada') {
        porDia[fecha].no_realizadas++;
      } else {
        porDia[fecha].pendientes++;
      }
    });

    // Calcular porcentajes y ordenar días
    Object.keys(porDia).forEach(fecha => {
      const dia = porDia[fecha];
      dia.porcentaje_cumplimiento = dia.total > 0 
        ? ((dia.realizadas / dia.total) * 100).toFixed(2)
        : 0;

      if (dia.realizadas > 0) {
        diasMasCumplidos.push({
          fecha,
          realizadas: dia.realizadas,
          realizadas_a_tiempo: dia.realizadas_a_tiempo,
          realizadas_con_retraso: dia.realizadas_con_retraso,
          total: dia.total,
          porcentaje: parseFloat(dia.porcentaje_cumplimiento)
        });
      }

      if (dia.no_realizadas > 0) {
        diasNoCumplidos.push({
          fecha,
          no_realizadas: dia.no_realizadas,
          total: dia.total,
          tareas: dia.tareas.filter(t => t.estado === 'no_realizada')
        });
      }
    });

    diasMasCumplidos.sort((a, b) => b.realizadas - a.realizadas);
    diasNoCumplidos.sort((a, b) => b.no_realizadas - a.no_realizadas);

    // Tareas repetitivas - Análisis completo
    const tareasRepetitivas = tareas.filter(t => 
      t.es_repetitiva === true || t.plantilla_tarea_id !== null
    );

    const tareasRepetitivasAnalisis = [];
    const repetitivasPorTitulo = {};

    tareasRepetitivas.forEach(tarea => {
      const titulo = tarea.titulo;
      if (!repetitivasPorTitulo[titulo]) {
        repetitivasPorTitulo[titulo] = { 
          total: 0, 
          realizadas: 0,
          realizadas_a_tiempo: 0,
          realizadas_con_retraso: 0,
          no_realizadas: 0,
          pendientes: 0,
          tareas: [] 
        };
      }
      repetitivasPorTitulo[titulo].total++;
      repetitivasPorTitulo[titulo].tareas.push(tarea);
      
      if (tarea.estado === 'realizada') {
        repetitivasPorTitulo[titulo].realizadas++;
        const tieneRetraso = calcularRetraso(tarea);
        if (tieneRetraso) {
          repetitivasPorTitulo[titulo].realizadas_con_retraso++;
        } else {
          repetitivasPorTitulo[titulo].realizadas_a_tiempo++;
        }
      } else if (tarea.estado === 'no_realizada') {
        repetitivasPorTitulo[titulo].no_realizadas++;
      } else {
        repetitivasPorTitulo[titulo].pendientes++;
      }
    });

    Object.keys(repetitivasPorTitulo).forEach(titulo => {
      const data = repetitivasPorTitulo[titulo];
      const porcentajeExito = data.total > 0 
        ? ((data.realizadas / data.total) * 100).toFixed(2)
        : '0.00';
      const porcentajeFallo = data.total > 0
        ? ((data.no_realizadas / data.total) * 100).toFixed(2)
        : '0.00';
      
      tareasRepetitivasAnalisis.push({
        titulo,
        total: data.total,
        realizadas: data.realizadas,
        realizadas_a_tiempo: data.realizadas_a_tiempo,
        realizadas_con_retraso: data.realizadas_con_retraso,
        no_realizadas: data.no_realizadas,
        pendientes: data.pendientes,
        porcentaje_exito: porcentajeExito,
        porcentaje_fallo: porcentajeFallo,
        tareas_fallidas: data.tareas.filter(t => t.estado === 'no_realizada')
      });
    });

    tareasRepetitivasAnalisis.sort((a, b) => parseFloat(b.porcentaje_fallo) - parseFloat(a.porcentaje_fallo));

    // Desempeño por hijo (solo para padres)
    const desempenoPorHijo = [];
    if (usuario.tipo_usuario === 'padre' && !hijo_id) {
      const hijosMap = {};
      tareas.forEach(tarea => {
        if (tarea.hijo) {
          const hijoId = tarea.hijo.id;
          if (!hijosMap[hijoId]) {
            hijosMap[hijoId] = {
              hijo: tarea.hijo,
              total: 0,
              realizadas: 0,
              no_realizadas: 0,
              pendientes: 0
            };
          }
          hijosMap[hijoId].total++;
          if (tarea.estado === 'realizada') {
            hijosMap[hijoId].realizadas++;
          } else if (tarea.estado === 'no_realizada') {
            hijosMap[hijoId].no_realizadas++;
          } else {
            hijosMap[hijoId].pendientes++;
          }
        }
      });

      Object.values(hijosMap).forEach(data => {
        const tareasHijo = tareas.filter(t => t.hijo && t.hijo.id === data.hijo.id);
        const realizadasHijo = tareasHijo.filter(t => t.estado === 'realizada');
        data.realizadas_a_tiempo = realizadasHijo.filter(t => !calcularRetraso(t)).length;
        data.realizadas_con_retraso = realizadasHijo.filter(t => calcularRetraso(t)).length;
        
        data.porcentaje_cumplimiento = data.total > 0
          ? ((data.realizadas / data.total) * 100).toFixed(2)
          : '0.00';
        desempenoPorHijo.push(data);
      });

      desempenoPorHijo.sort((a, b) => parseFloat(b.porcentaje_cumplimiento) - parseFloat(a.porcentaje_cumplimiento));
    }

    res.json({
      success: true,
      data: {
        por_dia: porDia,
        retrasos_por_dia: retrasosPorDia,
        tareas_repetitivas_analisis: tareasRepetitivasAnalisis,
        tareas_repetitivas_fallidas: tareasRepetitivasAnalisis.filter(t => t.no_realizadas > 0),
        desempeno_por_hijo: desempenoPorHijo,
        dias_mas_cumplidos: diasMasCumplidos.slice(0, 10),
        dias_no_cumplidos: diasNoCumplidos.slice(0, 10)
      }
    });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  crearTarea,
  listarTareas,
  actualizarEstadoTarea,
  actualizarTarea,
  obtenerEstadisticas,
  obtenerEstadisticasDetalladas
};


