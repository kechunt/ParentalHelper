const { CodigoInvitacion, Usuario, UsuarioGrupo, GrupoFamiliar } = require('../models');
const crypto = require('crypto');
const { validarCodigoInvitacion } = require('../utils/codigoInvitacionValidator');

const generarCodigo = async (req, res, next) => {
  try {
    const padre = req.user;
    const { tipo = 'hijo', dias_expiracion = 7 } = req.body;

    if (padre.tipo_usuario !== 'padre') {
      return res.status(403).json({
        success: false,
        message: 'Solo los padres pueden generar códigos de invitación'
      });
    }

    let codigo;
    let existe;
    do {
      codigo = crypto.randomBytes(4).toString('hex').toUpperCase().substring(0, 8);
      existe = await CodigoInvitacion.findOne({ where: { codigo } });
    } while (existe);

    const expiracion = new Date();
    expiracion.setDate(expiracion.getDate() + dias_expiracion);

    const codigoInvitacion = await CodigoInvitacion.create({
      codigo,
      padre_id: padre.id,
      tipo,
      expiracion,
      activo: true
    });

    res.json({
      success: true,
      message: 'Código de invitación generado exitosamente',
      data: {
        codigo: codigoInvitacion.codigo,
        tipo: codigoInvitacion.tipo,
        expiracion: codigoInvitacion.expiracion,
        link_invitacion: `${process.env.FRONTEND_URL || 'http://localhost:4200'}/register?invite=${codigoInvitacion.codigo}`
      }
    });
  } catch (error) {
    next(error);
  }
};

const listarCodigos = async (req, res, next) => {
  try {
    const padre = req.user;

    if (padre.tipo_usuario !== 'padre') {
      return res.status(403).json({
        success: false,
        message: 'Solo los padres pueden ver códigos de invitación'
      });
    }

    const codigos = await CodigoInvitacion.findAll({
      where: { padre_id: padre.id },
      include: [
        {
          model: Usuario,
          as: 'usadoPor',
          attributes: ['id', 'nombre', 'apellidos', 'email'],
          required: false
        }
      ],
      order: [['createdAt', 'DESC']]
    });

    // Corregir códigos marcados como usados pero sin usuario asignado
    // (esto puede pasar si hubo un error durante el registro)
    for (const codigo of codigos) {
      if (codigo.usado && !codigo.usado_por) {
        // Si está marcado como usado pero no tiene usuario, corregirlo
        await codigo.update({ usado: false, fecha_uso: null });
        codigo.usado = false;
        codigo.fecha_uso = null;
      }
    }

    res.json({
      success: true,
      data: { codigos }
    });
  } catch (error) {
    next(error);
  }
};

const validarCodigo = async (req, res, next) => {
  try {
    const { codigo } = req.params;

    // Normalizar código: eliminar espacios y convertir a mayúsculas
    const codigoNormalizado = codigo ? codigo.toString().trim().toUpperCase() : '';

    // Usar validador centralizado de código de invitación
    // No especificamos tipo esperado para permitir validar cualquier tipo
    const validacion = await validarCodigoInvitacion(codigoNormalizado, null, true);

    if (!validacion.valido) {
      // Determinar código de estado apropiado
      const statusCode = validacion.error === 'Código de invitación no encontrado' ? 404 : 400;
      
      return res.status(statusCode).json({
        success: false,
        message: validacion.error
      });
    }

    const { codigoInvitacion } = validacion;

    res.json({
      success: true,
      message: 'Código válido',
      data: {
        codigo: codigoInvitacion.codigo,
        padre: codigoInvitacion.padre,
        tipo: codigoInvitacion.tipo,
        expiracion: codigoInvitacion.expiracion
      }
    });
  } catch (error) {
    next(error);
  }
};

const revocarCodigo = async (req, res, next) => {
  try {
    const { id } = req.params;
    const padre = req.user;

    const codigo = await CodigoInvitacion.findByPk(id);

    if (!codigo) {
      return res.status(404).json({
        success: false,
        message: 'Código no encontrado'
      });
    }

    if (codigo.padre_id !== padre.id) {
      return res.status(403).json({
        success: false,
        message: 'No tienes permiso para revocar este código'
      });
    }

    await codigo.update({ activo: false });

    res.json({
      success: true,
      message: 'Código revocado exitosamente'
    });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  generarCodigo,
  listarCodigos,
  validarCodigo,
  revocarCodigo
};

