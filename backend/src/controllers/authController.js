const jwt = require('jsonwebtoken');
const crypto = require('crypto');
const { Usuario, UsuarioGrupo, GrupoFamiliar, RefreshToken, PasswordReset, CodigoInvitacion, sequelize } = require('../models');
const { validationResult } = require('express-validator');
const { Op } = require('sequelize');
const { AppError } = require('../utils/errorHandler');
const { validarCodigoInvitacion, marcarCodigoComoUsado } = require('../utils/codigoInvitacionValidator');
const { invalidateHijosCache } = require('../utils/cache');

/**
 * Genera un token JWT para un usuario
 * @param {Object} usuario - Objeto de usuario
 * @param {number} usuario.id - ID del usuario
 * @param {string} usuario.email - Email del usuario
 * @param {string} usuario.tipo_usuario - Tipo de usuario ('padre' o 'hijo')
 * @returns {string} Token JWT
 */
const generateToken = (usuario) => {
  return jwt.sign(
    { 
      id: usuario.id, 
      email: usuario.email, 
      tipo_usuario: usuario.tipo_usuario 
    },
    process.env.JWT_SECRET,
    { expiresIn: process.env.JWT_EXPIRES_IN || '24h' }
  );
};

/**
 * Genera un token de refresco aleatorio
 * @returns {string} Token de refresco hexadecimal
 */
const generateRefreshToken = () => {
  return crypto.randomBytes(40).toString('hex');
};

/**
 * Registrar un nuevo usuario
 * @param {Object} req - Request object
 * @param {Object} req.body - Datos del usuario
 * @param {string} [req.body.username] - Nombre de usuario (opcional)
 * @param {string} req.body.email - Email del usuario
 * @param {string} req.body.password - Contraseña (mínimo 6 caracteres)
 * @param {string} req.body.nombre - Nombre del usuario
 * @param {string} [req.body.apellidos] - Apellidos (opcional)
 * @param {string} req.body.tipo_usuario - Tipo de usuario ('padre' o 'hijo')
 * @param {string} [req.body.fecha_nacimiento] - Fecha de nacimiento (ISO 8601) (opcional)
 * @param {number} [req.body.padre_tutor_id] - ID del padre/tutor (solo para hijos, opcional si hay código de invitación)
 * @param {string} [req.body.codigo_invitacion] - Código de invitación (solo para hijos, opcional si hay padre_tutor_id)
 * @param {Object} res - Response object
 * @param {Function} next - Next middleware function
 * @returns {Promise<void>}
 */
const register = async (req, res, next) => {
  // Crear transacción para asegurar consistencia de datos
  const transaction = await sequelize.transaction();
  
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      await transaction.rollback();
      return res.status(400).json({
        success: false,
        message: 'Errores de validación',
        errors: errors.array()
      });
    }

    const { username, email, password, nombre, apellidos, tipo_usuario, fecha_nacimiento, padre_tutor_id, codigo_invitacion } = req.body;

    // Normalizar email antes de validar (Corrección #4)
    const emailNormalizado = email.trim().toLowerCase();

    // Validar fecha de nacimiento (Corrección #3)
    if (fecha_nacimiento) {
      const fechaNac = new Date(fecha_nacimiento);
      const hoy = new Date();
      
      if (isNaN(fechaNac.getTime())) {
        await transaction.rollback();
        return res.status(400).json({
          success: false,
          message: 'La fecha de nacimiento no es válida'
        });
      }
      
      if (fechaNac > hoy) {
        await transaction.rollback();
        return res.status(400).json({
          success: false,
          message: 'La fecha de nacimiento no puede ser en el futuro'
        });
      }
      
      // Validar que no sea muy antigua (más de 150 años)
      const fechaLimite = new Date();
      fechaLimite.setFullYear(fechaLimite.getFullYear() - 150);
      if (fechaNac < fechaLimite) {
        await transaction.rollback();
        return res.status(400).json({
          success: false,
          message: 'La fecha de nacimiento no puede ser tan antigua'
        });
      }
    }

    // Validar existencia con email normalizado
    const usuarioExistenteEmail = await Usuario.findOne({ 
      where: { email: emailNormalizado },
      transaction 
    });
    if (usuarioExistenteEmail) {
      await transaction.rollback();
      return res.status(400).json({
        success: false,
        message: 'El email ya está registrado'
      });
    }

    if (username) {
      const usernameNormalizadoTemp = username.trim().toLowerCase();
      const usuarioExistenteUsername = await Usuario.findOne({ 
        where: { username: usernameNormalizadoTemp },
        transaction 
      });
      if (usuarioExistenteUsername) {
        await transaction.rollback();
        return res.status(400).json({
          success: false,
          message: 'El nombre de usuario ya está en uso'
        });
      }
    }

    if (password.length < 6) {
      await transaction.rollback();
      return res.status(400).json({
        success: false,
        message: 'La contraseña debe tener al menos 6 caracteres'
      });
    }

    // Validación: Los padres no necesitan ni deben usar códigos de invitación
    if (tipo_usuario === 'padre' && codigo_invitacion) {
      await transaction.rollback();
      return res.status(400).json({
        success: false,
        message: 'Los padres no requieren código de invitación. El código de invitación solo es para hijos.'
      });
    }

    // Validación: Los padres no deben tener padre_tutor_id
    if (tipo_usuario === 'padre' && padre_tutor_id) {
      await transaction.rollback();
      return res.status(400).json({
        success: false,
        message: 'Los padres no pueden tener un padre tutor asignado'
      });
    }

    // Validación: Los hijos requieren código de invitación o padre tutor
    if (tipo_usuario === 'hijo' && !padre_tutor_id && !codigo_invitacion) {
      await transaction.rollback();
      return res.status(400).json({
        success: false,
        message: 'Los hijos deben tener un padre tutor asignado o un código de invitación'
      });
    }

    let padreTutor = null;
    let grupoFamiliar = null;
    let codigoInvitacion = null;

    if (tipo_usuario === 'hijo') {
      if (codigo_invitacion) {
        // Normalizar código: eliminar espacios y convertir a mayúsculas
        const codigoNormalizado = codigo_invitacion.toString().trim().toUpperCase();
        
        // Validar código con bloqueo para prevenir concurrencia (Corrección #2)
        // Usar transacción para asegurar consistencia
        const { Transaction } = require('sequelize');
        codigoInvitacion = await CodigoInvitacion.findOne({
          where: { codigo: codigoNormalizado },
          include: [{ model: Usuario, as: 'padre' }],
          lock: Transaction.LOCK.UPDATE, // Bloqueo para prevenir uso concurrente
          transaction
        });

        if (!codigoInvitacion) {
          await transaction.rollback();
          return res.status(400).json({
            success: false,
            message: 'Código de invitación no encontrado'
          });
        }

        // Verificar validaciones del código
        if (!codigoInvitacion.activo) {
          await transaction.rollback();
          return res.status(400).json({
            success: false,
            message: 'Este código de invitación ha sido revocado'
          });
        }

        if (codigoInvitacion.usado) {
          await transaction.rollback();
          return res.status(400).json({
            success: false,
            message: 'Este código de invitación ya fue utilizado'
          });
        }

        if (new Date() > codigoInvitacion.expiracion) {
          await transaction.rollback();
          return res.status(400).json({
            success: false,
            message: 'Este código de invitación ha expirado'
          });
        }

        if (codigoInvitacion.tipo !== 'hijo') {
          await transaction.rollback();
          return res.status(400).json({
            success: false,
            message: 'Este código de invitación no es para hijos'
          });
        }

        padreTutor = codigoInvitacion.padre;
        
        if (!padreTutor) {
          await transaction.rollback();
          return res.status(400).json({
            success: false,
            message: 'El padre asociado al código no existe'
          });
        }
      } else if (padre_tutor_id) {
        padreTutor = await Usuario.findByPk(padre_tutor_id, { transaction });
        if (!padreTutor || padreTutor.tipo_usuario !== 'padre') {
          await transaction.rollback();
          return res.status(400).json({
            success: false,
            message: 'El padre tutor especificado no existe o no es un padre'
          });
        }
      }

      if (padreTutor) {
        const grupoPadre = await UsuarioGrupo.findOne({
          where: { usuario_id: padreTutor.id, rol_en_familia: 'padre' },
          include: [{ model: GrupoFamiliar, as: 'GrupoFamiliar' }],
          transaction
        });

        if (!grupoPadre) {
          await transaction.rollback();
          return res.status(400).json({
            success: false,
            message: 'El padre tutor no tiene un grupo familiar. Debe crear uno primero.'
          });
        }

        grupoFamiliar = grupoPadre.GrupoFamiliar;
      }
    }

    // Normalizar username: eliminar espacios y convertir a minúsculas si se proporciona
    const usernameNormalizado = username ? username.trim().toLowerCase() : null;

    // Crear usuario dentro de la transacción
    const nuevoUsuario = await Usuario.create({
      username: usernameNormalizado,
      email: emailNormalizado,
      password,
      nombre: nombre.trim(),
      apellidos: apellidos ? apellidos.trim() : null,
      tipo_usuario,
      fecha_nacimiento: fecha_nacimiento || null
    }, { transaction });

    if (tipo_usuario === 'padre') {
      grupoFamiliar = await GrupoFamiliar.create({
        nombre: `Familia de ${nombre.trim()}`,
        descripcion: 'Grupo familiar creado automáticamente'
      }, { transaction });

      await UsuarioGrupo.create({
        usuario_id: nuevoUsuario.id,
        grupo_familiar_id: grupoFamiliar.id,
        rol_en_familia: 'padre'
      }, { transaction });
    } else if (tipo_usuario === 'hijo' && grupoFamiliar) {
      await UsuarioGrupo.create({
        usuario_id: nuevoUsuario.id,
        grupo_familiar_id: grupoFamiliar.id,
        rol_en_familia: 'hijo'
      }, { transaction });

      if (codigoInvitacion) {
        // Marcar código como usado dentro de la transacción
        await codigoInvitacion.update({
          usado: true,
          usado_por: nuevoUsuario.id,
          fecha_uso: new Date()
        }, { transaction });
        
        // Invalidar caché de hijos del padre para que se actualice la lista
        if (padreTutor) {
          invalidateHijosCache(padreTutor.id);
        }
      }
    }

    const token = generateToken(nuevoUsuario);
    const refreshTokenValue = generateRefreshToken();
    const expiresAt = new Date();
    expiresAt.setDate(expiresAt.getDate() + 7);
    
    await RefreshToken.create({
      usuario_id: nuevoUsuario.id,
      token: refreshTokenValue,
      expires_at: expiresAt
    }, { transaction });

    const usuarioResponse = {
      id: nuevoUsuario.id,
      username: nuevoUsuario.username || null,
      email: nuevoUsuario.email,
      nombre: nuevoUsuario.nombre,
      apellidos: nuevoUsuario.apellidos || null,
      tipo_usuario: nuevoUsuario.tipo_usuario,
      grupo_familiar: grupoFamiliar ? {
        id: grupoFamiliar.id,
        nombre: grupoFamiliar.nombre
      } : null
    };

    // Confirmar transacción - todos los cambios se aplican juntos
    await transaction.commit();

    res.status(201).json({
      success: true,
      message: 'Usuario registrado exitosamente',
      data: {
        usuario: usuarioResponse,
        token,
        refreshToken: refreshTokenValue
      }
    });
  } catch (error) {
    // Si hay error, hacer rollback de toda la transacción
    await transaction.rollback();
    next(error);
  }
};

/**
 * Iniciar sesión con email/username y contraseña
 * @param {Object} req - Request object
 * @param {Object} req.body - Credenciales de login
 * @param {string} [req.body.email] - Email del usuario (opcional si hay username)
 * @param {string} [req.body.username] - Nombre de usuario (opcional si hay email)
 * @param {string} req.body.password - Contraseña
 * @param {Object} res - Response object
 * @param {Function} next - Next middleware function
 * @returns {Promise<void>}
 */
const login = async (req, res, next) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({
        success: false,
        message: 'Errores de validación',
        errors: errors.array()
      });
    }

    const { email, username, password } = req.body;
    const loginIdentifier = username || email;

    if (!loginIdentifier || !password) {
      return res.status(400).json({
        success: false,
        message: 'Email o nombre de usuario y contraseña requeridos'
      });
    }

    const usuario = await Usuario.findOne({
      where: {
        [Op.or]: [
          { email: loginIdentifier },
          { username: loginIdentifier }
        ]
      }
    });
    
    if (!usuario) {
      return res.status(401).json({
        success: false,
        message: 'Credenciales inválidas'
      });
    }

    const passwordValido = await usuario.comparePassword(password);
    if (!passwordValido) {
      return res.status(401).json({
        success: false,
        message: 'Credenciales inválidas'
      });
    }

    if (!usuario.activo) {
      return res.status(401).json({
        success: false,
        message: 'Usuario inactivo'
      });
    }

    const grupos = await UsuarioGrupo.findAll({
      where: { usuario_id: usuario.id },
      include: [{
        model: GrupoFamiliar,
        as: 'GrupoFamiliar',
        attributes: ['id', 'nombre', 'descripcion']
      }]
    });

    const token = generateToken(usuario);
    const refreshTokenValue = generateRefreshToken();
    const expiresAt = new Date();
    expiresAt.setDate(expiresAt.getDate() + 7);
    
    await RefreshToken.create({
      usuario_id: usuario.id,
      token: refreshTokenValue,
      expires_at: expiresAt
    });

    const usuarioResponse = {
      id: usuario.id,
      username: usuario.username || null,
      email: usuario.email,
      nombre: usuario.nombre,
      apellidos: usuario.apellidos || null,
      tipo_usuario: usuario.tipo_usuario,
      grupos: grupos.map(ug => ({
        id: ug.GrupoFamiliar ? ug.GrupoFamiliar.id : null,
        nombre: ug.GrupoFamiliar ? ug.GrupoFamiliar.nombre : null,
        rol: ug.rol_en_familia
      })).filter(g => g.id !== null)
    };

    res.json({
      success: true,
      message: 'Login exitoso',
      data: {
        usuario: usuarioResponse,
        token,
        refreshToken: refreshTokenValue
      }
    });
  } catch (error) {
    next(error);
  }
};

/**
 * Obtener el perfil del usuario autenticado
 * @param {Object} req - Request object
 * @param {Object} req.user - Usuario autenticado (agregado por middleware de autenticación)
 * @param {number} req.user.id - ID del usuario
 * @param {Object} res - Response object
 * @param {Function} next - Next middleware function
 * @returns {Promise<void>}
 */
const getProfile = async (req, res, next) => {
  try {
    const usuario = await Usuario.findByPk(req.user.id, {
      attributes: { exclude: ['password'] },
      include: [{
        model: GrupoFamiliar,
        as: 'grupos',
        through: { attributes: ['rol_en_familia'] }
      }]
    });

    res.json({
      success: true,
      data: { usuario }
    });
  } catch (error) {
    next(error);
  }
};

/**
 * Renovar el token de acceso usando un refresh token
 * @param {Object} req - Request object
 * @param {Object} req.body - Datos del refresh token
 * @param {string} req.body.refreshToken - Token de refresco
 * @param {Object} res - Response object
 * @param {Function} next - Next middleware function
 * @returns {Promise<void>}
 */
const refreshToken = async (req, res, next) => {
  try {
    const { refreshToken: token } = req.body;

    if (!token) {
      return res.status(400).json({
        success: false,
        message: 'Refresh token requerido'
      });
    }

    const refreshTokenRecord = await RefreshToken.findOne({
      where: { token, revoked: false },
      include: [{ model: Usuario, as: 'usuario' }]
    });

    if (!refreshTokenRecord) {
      return res.status(401).json({
        success: false,
        message: 'Refresh token inválido'
      });
    }

    if (new Date() > refreshTokenRecord.expires_at) {
      await refreshTokenRecord.update({ revoked: true });
      return res.status(401).json({
        success: false,
        message: 'Refresh token expirado'
      });
    }

    const usuario = refreshTokenRecord.usuario;
    const newToken = generateToken(usuario);

    res.json({
      success: true,
      message: 'Token refrescado exitosamente',
      data: {
        token: newToken
      }
    });
  } catch (error) {
    next(error);
  }
};

/**
 * Solicitar recuperación de contraseña (envía email con token)
 * @param {Object} req - Request object
 * @param {Object} req.body - Datos de recuperación
 * @param {string} req.body.email - Email del usuario
 * @param {Object} res - Response object
 * @param {Function} next - Next middleware function
 * @returns {Promise<void>}
 */
const forgotPassword = async (req, res, next) => {
  try {
    const { email } = req.body;

    if (!email) {
      return res.status(400).json({
        success: false,
        message: 'Email requerido'
      });
    }

    const usuario = await Usuario.findOne({ where: { email } });
    
    if (!usuario) {
      return res.json({
        success: true,
        message: 'Si el email existe, recibirás instrucciones para restablecer tu contraseña'
      });
    }

    const resetToken = crypto.randomBytes(32).toString('hex');
    const expiresAt = new Date();
    expiresAt.setHours(expiresAt.getHours() + 1);

    await PasswordReset.destroy({ where: { usuario_id: usuario.id, used: false } });

    await PasswordReset.create({
      usuario_id: usuario.id,
      token: resetToken,
      expires_at: expiresAt
    });

    if (process.env.NODE_ENV === 'development') {
      return res.json({
        success: true,
        message: 'Token de reset generado (solo en desarrollo)',
        data: {
          resetToken,
          resetUrl: `${process.env.FRONTEND_URL || 'http://localhost:4200'}/reset-password?token=${resetToken}`
        }
      });
    }

    res.json({
      success: true,
      message: 'Si el email existe, recibirás instrucciones para restablecer tu contraseña'
    });
  } catch (error) {
    next(error);
  }
};

/**
 * Restablecer contraseña usando token de recuperación
 * @param {Object} req - Request object
 * @param {Object} req.body - Datos de restablecimiento
 * @param {string} req.body.token - Token de recuperación
 * @param {string} req.body.newPassword - Nueva contraseña (mínimo 6 caracteres)
 * @param {Object} res - Response object
 * @param {Function} next - Next middleware function
 * @returns {Promise<void>}
 */
const resetPassword = async (req, res, next) => {
  try {
    const { token, newPassword } = req.body;

    if (!token || !newPassword) {
      return res.status(400).json({
        success: false,
        message: 'Token y nueva contraseña requeridos'
      });
    }

    if (newPassword.length < 6) {
      return res.status(400).json({
        success: false,
        message: 'La contraseña debe tener al menos 6 caracteres'
      });
    }

    // Buscar token de reset
    const resetRecord = await PasswordReset.findOne({
      where: { token, used: false },
      include: [{ model: Usuario, as: 'usuario' }]
    });

    if (!resetRecord) {
      return res.status(400).json({
        success: false,
        message: 'Token inválido o ya utilizado'
      });
    }

    if (new Date() > resetRecord.expires_at) {
      return res.status(400).json({
        success: false,
        message: 'Token expirado'
      });
    }

    // Actualizar contraseña
    const usuario = resetRecord.usuario;
    usuario.password = newPassword;
    await usuario.save();

    // Marcar token como usado
    await resetRecord.update({ used: true });

    res.json({
      success: true,
      message: 'Contraseña restablecida exitosamente'
    });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  register,
  login,
  getProfile,
  refreshToken,
  forgotPassword,
  resetPassword
};

