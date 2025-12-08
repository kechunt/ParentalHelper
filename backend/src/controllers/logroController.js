const { Logro, Usuario } = require('../models');
const { Op } = require('sequelize');

/**
 * Obtener todos los logros activos
 */
const obtenerLogros = async (req, res, next) => {
  try {
    const { incluir_inactivos } = req.query;
    const whereClause = {};

    // Si no se solicita incluir inactivos, solo mostrar activos
    if (incluir_inactivos !== 'true') {
      whereClause.activo = true;
    }

    const logros = await Logro.findAll({
      where: whereClause,
      order: [['tipo', 'ASC'], ['requisito', 'ASC'], ['createdAt', 'DESC']],
      include: [{
        model: Usuario,
        as: 'creador',
        attributes: ['id', 'nombre', 'apellidos'],
        required: false
      }]
    });

    res.json({
      success: true,
      data: { logros }
    });
  } catch (error) {
    console.error('Error en obtenerLogros:', error);
    next(error);
  }
};

/**
 * Obtener un logro por ID
 */
const obtenerLogroPorId = async (req, res, next) => {
  try {
    const { id } = req.params;

    const logro = await Logro.findByPk(id, {
      include: [{
        model: Usuario,
        as: 'creador',
        attributes: ['id', 'nombre', 'apellidos'],
        required: false
      }]
    });

    if (!logro) {
      return res.status(404).json({
        success: false,
        message: 'Logro no encontrado'
      });
    }

    res.json({
      success: true,
      data: { logro }
    });
  } catch (error) {
    console.error('Error en obtenerLogroPorId:', error);
    next(error);
  }
};

/**
 * Crear un nuevo logro
 */
const crearLogro = async (req, res, next) => {
  try {
    const usuario = req.user;
    const { nombre, descripcion, icono, tipo, requisito, activo } = req.body;

    // Validaciones
    if (!nombre || !descripcion || !tipo) {
      return res.status(400).json({
        success: false,
        message: 'nombre, descripcion y tipo son requeridos'
      });
    }

    if (!['racha', 'puntos', 'cumplimiento', 'especial'].includes(tipo)) {
      return res.status(400).json({
        success: false,
        message: 'tipo debe ser uno de: racha, puntos, cumplimiento, especial'
      });
    }

    if (requisito !== undefined && (isNaN(requisito) || requisito < 1)) {
      return res.status(400).json({
        success: false,
        message: 'requisito debe ser un número mayor a 0'
      });
    }

    // Solo padres pueden crear logros personalizados
    if (usuario.tipo_usuario !== 'padre') {
      return res.status(403).json({
        success: false,
        message: 'Solo los padres pueden crear logros'
      });
    }

    const nuevoLogro = await Logro.create({
      nombre,
      descripcion,
      icono: icono || '🏆',
      tipo,
      requisito: requisito || 1,
      activo: activo !== undefined ? activo : true,
      creado_por: usuario.id
    });

    const logroCompleto = await Logro.findByPk(nuevoLogro.id, {
      include: [{
        model: Usuario,
        as: 'creador',
        attributes: ['id', 'nombre', 'apellidos'],
        required: false
      }]
    });

    res.status(201).json({
      success: true,
      message: 'Logro creado exitosamente',
      data: { logro: logroCompleto }
    });
  } catch (error) {
    console.error('Error en crearLogro:', error);
    next(error);
  }
};

/**
 * Actualizar un logro
 */
const actualizarLogro = async (req, res, next) => {
  try {
    const usuario = req.user;
    const { id } = req.params;
    const { nombre, descripcion, icono, tipo, requisito, activo } = req.body;

    const logro = await Logro.findByPk(id);

    if (!logro) {
      return res.status(404).json({
        success: false,
        message: 'Logro no encontrado'
      });
    }

    // Solo el creador o un admin puede editar
    if (logro.creado_por && logro.creado_por !== usuario.id && usuario.tipo_usuario !== 'admin') {
      return res.status(403).json({
        success: false,
        message: 'No tienes permiso para editar este logro'
      });
    }

    // Validaciones
    if (tipo && !['racha', 'puntos', 'cumplimiento', 'especial'].includes(tipo)) {
      return res.status(400).json({
        success: false,
        message: 'tipo debe ser uno de: racha, puntos, cumplimiento, especial'
      });
    }

    if (requisito !== undefined && (isNaN(requisito) || requisito < 1)) {
      return res.status(400).json({
        success: false,
        message: 'requisito debe ser un número mayor a 0'
      });
    }

    // Actualizar campos
    if (nombre !== undefined) logro.nombre = nombre;
    if (descripcion !== undefined) logro.descripcion = descripcion;
    if (icono !== undefined) logro.icono = icono;
    if (tipo !== undefined) logro.tipo = tipo;
    if (requisito !== undefined) logro.requisito = requisito;
    if (activo !== undefined) logro.activo = activo;

    await logro.save();

    const logroActualizado = await Logro.findByPk(logro.id, {
      include: [{
        model: Usuario,
        as: 'creador',
        attributes: ['id', 'nombre', 'apellidos'],
        required: false
      }]
    });

    res.json({
      success: true,
      message: 'Logro actualizado exitosamente',
      data: { logro: logroActualizado }
    });
  } catch (error) {
    console.error('Error en actualizarLogro:', error);
    next(error);
  }
};

/**
 * Eliminar un logro (soft delete marcándolo como inactivo o eliminación física)
 */
const eliminarLogro = async (req, res, next) => {
  try {
    const usuario = req.user;
    const { id } = req.params;
    const { eliminar_fisico } = req.query; // Si es 'true', elimina físicamente

    const logro = await Logro.findByPk(id);

    if (!logro) {
      return res.status(404).json({
        success: false,
        message: 'Logro no encontrado'
      });
    }

    // Solo el creador o un admin puede eliminar
    if (logro.creado_por && logro.creado_por !== usuario.id && usuario.tipo_usuario !== 'admin') {
      return res.status(403).json({
        success: false,
        message: 'No tienes permiso para eliminar este logro'
      });
    }

    if (eliminar_fisico === 'true') {
      // Eliminación física
      await logro.destroy();
      res.json({
        success: true,
        message: 'Logro eliminado permanentemente'
      });
    } else {
      // Soft delete (marcar como inactivo)
      logro.activo = false;
      await logro.save();
      res.json({
        success: true,
        message: 'Logro desactivado exitosamente',
        data: { logro }
      });
    }
  } catch (error) {
    console.error('Error en eliminarLogro:', error);
    next(error);
  }
};

module.exports = {
  obtenerLogros,
  obtenerLogroPorId,
  crearLogro,
  actualizarLogro,
  eliminarLogro
};
