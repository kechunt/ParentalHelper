const { RecordatorioPadre, Usuario, UsuarioGrupo } = require('../models');
const { Op } = require('sequelize');

const crearRecordatorio = async (req, res, next) => {
  try {
    const { hijo_id, mensaje } = req.body;
    const usuario = req.user;

    if (usuario.tipo_usuario !== 'padre') {
      return res.status(403).json({
        success: false,
        message: 'Solo los padres pueden crear recordatorios'
      });
    }

    if (!hijo_id || !mensaje || mensaje.trim().length === 0) {
      return res.status(400).json({
        success: false,
        message: 'hijo_id y mensaje son requeridos'
      });
    }

    if (mensaje.length > 500) {
      return res.status(400).json({
        success: false,
        message: 'El mensaje no puede exceder 500 caracteres'
      });
    }

    const hijo = await Usuario.findByPk(hijo_id);
    if (!hijo || hijo.tipo_usuario !== 'hijo') {
      return res.status(400).json({
        success: false,
        message: 'El hijo especificado no existe o no es válido'
      });
    }

    const grupoPadre = await UsuarioGrupo.findOne({
      where: {
        usuario_id: usuario.id,
        rol_en_familia: 'padre'
      }
    });

    if (!grupoPadre) {
      return res.status(403).json({
        success: false,
        message: 'No perteneces a ningún grupo familiar'
      });
    }

    const grupoHijo = await UsuarioGrupo.findOne({
      where: {
        usuario_id: hijo_id,
        grupo_familiar_id: grupoPadre.grupo_familiar_id,
        rol_en_familia: 'hijo'
      }
    });

    if (!grupoHijo) {
      return res.status(403).json({
        success: false,
        message: 'El hijo no pertenece a tu grupo familiar'
      });
    }

    const [recordatorio, created] = await RecordatorioPadre.findOrCreate({
      where: {
        padre_id: usuario.id,
        hijo_id: hijo_id,
        grupo_familiar_id: grupoPadre.grupo_familiar_id,
        activo: true
      },
      defaults: {
        mensaje: mensaje.trim(),
        activo: true
      }
    });

    if (!created) {
      recordatorio.mensaje = mensaje.trim();
      recordatorio.activo = true;
      await recordatorio.save();
    }

    const recordatorioCompleto = await RecordatorioPadre.findByPk(recordatorio.id, {
      include: [
        { model: Usuario, as: 'padre', attributes: ['id', 'nombre', 'apellidos'] },
        { model: Usuario, as: 'hijo', attributes: ['id', 'nombre', 'apellidos'] }
      ]
    });

    res.json({
      success: true,
      message: created ? 'Recordatorio creado exitosamente' : 'Recordatorio actualizado exitosamente',
      data: { recordatorio: recordatorioCompleto }
    });
  } catch (error) {
    next(error);
  }
};

const obtenerRecordatoriosPorHijo = async (req, res, next) => {
  try {
    const { hijo_id } = req.query;
    const usuario = req.user;

    if (usuario.tipo_usuario === 'padre') {
      if (!hijo_id) {
        return res.status(400).json({
          success: false,
          message: 'hijo_id es requerido para padres'
        });
      }

      const grupoPadre = await UsuarioGrupo.findOne({
        where: {
          usuario_id: usuario.id,
          rol_en_familia: 'padre'
        }
      });

      if (!grupoPadre) {
        return res.status(403).json({
          success: false,
          message: 'No perteneces a ningún grupo familiar'
        });
      }

      const recordatorios = await RecordatorioPadre.findAll({
        where: {
          padre_id: usuario.id,
          hijo_id: hijo_id,
          grupo_familiar_id: grupoPadre.grupo_familiar_id,
          activo: true
        },
        include: [
          { model: Usuario, as: 'hijo', attributes: ['id', 'nombre', 'apellidos'] }
        ],
        order: [['updatedAt', 'DESC']]
      });

      res.json({
        success: true,
        data: { recordatorios }
      });
    } else if (usuario.tipo_usuario === 'hijo') {
      const grupoHijo = await UsuarioGrupo.findOne({
        where: {
          usuario_id: usuario.id,
          rol_en_familia: 'hijo'
        }
      });

      if (!grupoHijo) {
        return res.status(403).json({
          success: false,
          message: 'No perteneces a ningún grupo familiar'
        });
      }

      const recordatorios = await RecordatorioPadre.findAll({
        where: {
          hijo_id: usuario.id,
          grupo_familiar_id: grupoHijo.grupo_familiar_id,
          activo: true
        },
        include: [
          { model: Usuario, as: 'padre', attributes: ['id', 'nombre', 'apellidos'] },
          { model: Usuario, as: 'hijo', attributes: ['id', 'nombre', 'apellidos'] }
        ],
        order: [['updatedAt', 'DESC']]
      });

      res.json({
        success: true,
        data: { recordatorios }
      });
    } else {
      return res.status(403).json({
        success: false,
        message: 'Tipo de usuario no válido'
      });
    }
  } catch (error) {
    next(error);
  }
};

const eliminarRecordatorio = async (req, res, next) => {
  try {
    const { id } = req.params;
    const usuario = req.user;

    if (usuario.tipo_usuario !== 'padre') {
      return res.status(403).json({
        success: false,
        message: 'Solo los padres pueden eliminar recordatorios'
      });
    }

    const recordatorio = await RecordatorioPadre.findByPk(id);

    if (!recordatorio) {
      return res.status(404).json({
        success: false,
        message: 'Recordatorio no encontrado'
      });
    }

    if (recordatorio.padre_id !== usuario.id) {
      return res.status(403).json({
        success: false,
        message: 'No tienes permiso para eliminar este recordatorio'
      });
    }

    recordatorio.activo = false;
    await recordatorio.save();

    res.json({
      success: true,
      message: 'Recordatorio eliminado exitosamente'
    });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  crearRecordatorio,
  obtenerRecordatoriosPorHijo,
  eliminarRecordatorio
};
