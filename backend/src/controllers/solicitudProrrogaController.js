const { SolicitudProrroga, Tarea, Usuario, UsuarioGrupo } = require('../models');
const { Op } = require('sequelize');
const { invalidateTareasCache, invalidateStatsCache, invalidateHijosCache, cache } = require('../utils/cache');

const crearSolicitud = async (req, res, next) => {
  try {
    const { tarea_id, nueva_fecha, nueva_hora, justificacion } = req.body;
    const usuario = req.user;

    if (usuario.tipo_usuario !== 'hijo') {
      return res.status(403).json({
        success: false,
        message: 'Solo los hijos pueden crear solicitudes de prórroga'
      });
    }

    const tarea = await Tarea.findByPk(tarea_id, {
      include: [{ model: Usuario, as: 'hijo', attributes: ['id', 'nombre', 'apellidos'] }]
    });

    if (!tarea) {
      return res.status(404).json({
        success: false,
        message: 'Tarea no encontrada'
      });
    }

    if (tarea.asignado_a !== usuario.id) {
      return res.status(403).json({
        success: false,
        message: 'No puedes crear solicitudes para tareas que no te fueron asignadas'
      });
    }

    if (tarea.estado === 'realizada') {
      return res.status(400).json({
        success: false,
        message: 'No puedes solicitar prórroga para una tarea ya realizada'
      });
    }

    const solicitudExistente = await SolicitudProrroga.findOne({
      where: {
        tarea_id,
        hijo_id: usuario.id,
        estado: 'pendiente'
      }
    });

    if (solicitudExistente) {
      return res.status(400).json({
        success: false,
        message: 'Ya existe una solicitud de prórroga pendiente para esta tarea'
      });
    }

    const solicitud = await SolicitudProrroga.create({
      tarea_id,
      hijo_id: usuario.id,
      nueva_fecha: nueva_fecha || null,
      nueva_hora: nueva_hora || null,
      justificacion,
      estado: 'pendiente'
    });

    const solicitudCompleta = await SolicitudProrroga.findByPk(solicitud.id, {
      include: [
        { model: Tarea, as: 'tarea', attributes: ['id', 'titulo', 'fecha', 'hora'] },
        { model: Usuario, as: 'hijo', attributes: ['id', 'nombre', 'apellidos'] }
      ]
    });

    res.status(201).json({
      success: true,
      message: 'Solicitud de prórroga creada exitosamente',
      data: { solicitud: solicitudCompleta }
    });
  } catch (error) {
    next(error);
  }
};

const listarSolicitudes = async (req, res, next) => {
  try {
    const { hijo_id, estado } = req.query;
    const usuario = req.user;

    let whereClause = {};

    if (usuario.tipo_usuario === 'hijo') {
      whereClause.hijo_id = usuario.id;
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
          data: { solicitudes: [] }
        });
      }

      const gruposFamiliarIds = gruposPadre.map(g => g.grupo_familiar_id);

      const hijosDelPadre = await UsuarioGrupo.findAll({
        where: {
          grupo_familiar_id: { [Op.in]: gruposFamiliarIds },
          rol_en_familia: 'hijo'
        },
        attributes: ['usuario_id']
      });

      const hijosIds = hijosDelPadre.map(h => h.usuario_id);

      if (hijo_id) {
        if (!hijosIds.includes(parseInt(hijo_id))) {
          return res.status(403).json({
            success: false,
            message: 'No tienes permisos para ver solicitudes de este hijo'
          });
        }
        whereClause.hijo_id = hijo_id;
      } else {
        whereClause.hijo_id = { [Op.in]: hijosIds };
      }
    }

    if (estado) {
      whereClause.estado = estado;
    }

    const solicitudes = await SolicitudProrroga.findAll({
      where: whereClause,
      include: [
        { model: Tarea, as: 'tarea', attributes: ['id', 'titulo', 'fecha', 'hora', 'estado'] },
        { model: Usuario, as: 'hijo', attributes: ['id', 'nombre', 'apellidos'] }
      ],
      order: [['createdAt', 'DESC']]
    });

    res.json({
      success: true,
      data: { solicitudes }
    });
  } catch (error) {
    next(error);
  }
};

const responderSolicitud = async (req, res, next) => {
  try {
    const { id } = req.params;
    const { estado, nueva_fecha, nueva_hora, comentario_padre } = req.body;
    const usuario = req.user;

    if (usuario.tipo_usuario !== 'padre') {
      return res.status(403).json({
        success: false,
        message: 'Solo los padres pueden responder solicitudes'
      });
    }

    if (estado !== 'aceptada' && estado !== 'denegada') {
      return res.status(400).json({
        success: false,
        message: 'Estado inválido. Debe ser "aceptada" o "denegada"'
      });
    }

    const solicitud = await SolicitudProrroga.findByPk(id, {
      include: [
        { model: Tarea, as: 'tarea' },
        { model: Usuario, as: 'hijo' }
      ]
    });

    if (!solicitud) {
      return res.status(404).json({
        success: false,
        message: 'Solicitud no encontrada'
      });
    }

    if (solicitud.estado !== 'pendiente') {
      return res.status(400).json({
        success: false,
        message: 'Esta solicitud ya fue procesada'
      });
    }

    const perteneceAlGrupo = await UsuarioGrupo.findOne({
      where: {
        usuario_id: usuario.id,
        grupo_familiar_id: solicitud.tarea.grupo_familiar_id,
        rol_en_familia: 'padre'
      }
    });

    if (!perteneceAlGrupo) {
      return res.status(403).json({
        success: false,
        message: 'No tienes permisos para responder esta solicitud'
      });
    }

    if (estado === 'aceptada') {
      const fechaFinal = nueva_fecha || solicitud.nueva_fecha;
      const horaFinal = nueva_hora || solicitud.nueva_hora;

      if (!fechaFinal || !horaFinal) {
        return res.status(400).json({
          success: false,
          message: 'Debes proporcionar una nueva fecha y hora para aceptar la prórroga'
        });
      }
    }

    // Actualizar solicitud
    solicitud.estado = estado;
    if (comentario_padre) {
      solicitud.comentario_padre = comentario_padre;
    }
    await solicitud.save();

    if (estado === 'aceptada') {
      const tarea = await Tarea.findByPk(solicitud.tarea_id);
      
      const fechaFinal = nueva_fecha || solicitud.nueva_fecha;
      const horaFinal = nueva_hora || solicitud.nueva_hora;

      if (fechaFinal) {
        tarea.fecha = fechaFinal;
      }
      if (horaFinal) {
        tarea.hora = horaFinal;
      }
      
      tarea.estado = 'pendiente';
      
      if (comentario_padre) {
        tarea.comentario_padre = comentario_padre;
      }
      
      await tarea.save();

      invalidateTareasCache(tarea.grupo_familiar_id, tarea.asignado_a);
      invalidateStatsCache(usuario.id);
      invalidateStatsCache(tarea.asignado_a);
      invalidateHijosCache(usuario.id);
      
      cache.deleteByPattern('tareas');
    }

    const solicitudActualizada = await SolicitudProrroga.findByPk(id, {
      include: [
        { 
          model: Tarea, 
          as: 'tarea', 
          attributes: ['id', 'titulo', 'fecha', 'hora', 'estado', 'comentario_padre', 'asignado_a', 'grupo_familiar_id'],
          include: [
            { model: Usuario, as: 'hijo', attributes: ['id', 'nombre', 'apellidos'] }
          ]
        },
        { model: Usuario, as: 'hijo', attributes: ['id', 'nombre', 'apellidos'] }
      ]
    });

    res.json({
      success: true,
      message: `Solicitud ${estado === 'aceptada' ? 'aceptada' : 'denegada'} exitosamente`,
      data: { solicitud: solicitudActualizada }
    });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  crearSolicitud,
  listarSolicitudes,
  responderSolicitud
};
