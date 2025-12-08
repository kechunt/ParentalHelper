const { Meta, Tarea, Usuario, UsuarioGrupo } = require('../models');
const { Op } = require('sequelize');
const { Sequelize } = require('sequelize');
const sequelize = require('../config/database');

const crearMeta = async (req, res, next) => {
  try {
    const { grupo_familiar_id, hijo_id, titulo, premio, porcentaje_requerido, fecha_inicio, fecha_fin } = req.body;
    const usuario = req.user;

    if (usuario.tipo_usuario !== 'padre') {
      return res.status(403).json({
        success: false,
        message: 'Solo los padres pueden crear metas'
      });
    }

    // Verificar que el padre pertenezca al grupo familiar
    const perteneceAlGrupo = await UsuarioGrupo.findOne({
      where: {
        usuario_id: usuario.id,
        grupo_familiar_id,
        rol_en_familia: 'padre'
      }
    });

    if (!perteneceAlGrupo) {
      return res.status(403).json({
        success: false,
        message: 'No perteneces a este grupo familiar'
      });
    }

    const hijoEnGrupo = await UsuarioGrupo.findOne({
      where: {
        usuario_id: hijo_id,
        grupo_familiar_id,
        rol_en_familia: 'hijo'
      }
    });

    if (!hijoEnGrupo) {
      return res.status(400).json({
        success: false,
        message: 'El hijo no pertenece a este grupo familiar'
      });
    }

    const inicio = new Date(fecha_inicio);
    const fin = new Date(fecha_fin);
    if (fin < inicio) {
      return res.status(400).json({
        success: false,
        message: 'La fecha de fin debe ser posterior a la fecha de inicio'
      });
    }

    if (porcentaje_requerido < 0 || porcentaje_requerido > 100) {
      return res.status(400).json({
        success: false,
        message: 'El porcentaje requerido debe estar entre 0 y 100'
      });
    }

    const porcentajeFinal = porcentaje_requerido || 80;
    await sequelize.query(
      `INSERT INTO Metas (
        grupo_familiar_id, 
        hijo_id, 
        creado_por, 
        titulo, 
        premio, 
        porcentaje_requerido,
        porcentaje_cumplimiento_requerido, 
        fecha_limite,
        fecha_fin,
        fecha_inicio, 
        activa,
        cumplida,
        createdAt,
        updatedAt
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, NOW(), NOW())`,
      {
        replacements: [
          grupo_familiar_id,
          hijo_id,
          usuario.id,
          titulo,
          premio,
          porcentajeFinal,
          porcentajeFinal,
          fecha_fin,
          fecha_fin,
          fecha_inicio || fecha_fin,
          true,
          false
        ],
        type: Sequelize.QueryTypes.INSERT
      }
    );
    
    const [result] = await sequelize.query(
      `SELECT LAST_INSERT_ID() as id`,
      { type: Sequelize.QueryTypes.SELECT }
    );
    
    const metaId = result.id;

    const metaCompleta = await Meta.findByPk(metaId, {
      include: [
        { model: Usuario, as: 'hijo', attributes: ['id', 'nombre', 'apellidos'] }
      ]
    });

    const metaJson = metaCompleta.toJSON();
    const metaMapeada = {
      ...metaJson,
      porcentaje_requerido: metaJson.porcentaje_cumplimiento_requerido || metaJson.porcentaje_requerido,
      fecha_inicio: metaJson.fecha_inicio || metaJson.fecha_limite,
      fecha_fin: metaJson.fecha_fin || metaJson.fecha_limite
    };

    res.status(201).json({
      success: true,
      message: 'Meta creada exitosamente',
      data: { meta: metaMapeada }
    });
    } catch (error) {
    console.error('Error al crear meta:', error);
    if (error.name === 'SequelizeDatabaseError') {
      return res.status(500).json({
        success: false,
        message: `Error en la base de datos: ${error.message}`
      });
    }
    if (error.name === 'SequelizeValidationError') {
      return res.status(400).json({
        success: false,
        message: `Error de validación: ${error.errors.map(e => e.message).join(', ')}`
      });
    }
    next(error);
  }
};

const listarMetas = async (req, res, next) => {
  try {
    const { hijo_id } = req.query;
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
          data: { metas: [] }
        });
      }

      const gruposFamiliarIds = gruposPadre.map(g => g.grupo_familiar_id);
      whereClause.grupo_familiar_id = { [Op.in]: gruposFamiliarIds };

      if (hijo_id) {
        whereClause.hijo_id = hijo_id;
      }
    }

    const metas = await Meta.findAll({
      where: whereClause,
      include: [
        { model: Usuario, as: 'hijo', attributes: ['id', 'nombre', 'apellidos'] }
      ],
      order: [['fecha_limite', 'DESC'], ['fecha_fin', 'DESC'], ['fecha_inicio', 'DESC']]
    });

    const metasConProgreso = await Promise.all(metas.map(async (meta) => {
      const progreso = await calcularProgresoMeta(meta);
      const metaJson = meta.toJSON();
      return {
        ...metaJson,
        porcentaje_requerido: metaJson.porcentaje_cumplimiento_requerido || metaJson.porcentaje_requerido,
        fecha_inicio: metaJson.fecha_inicio || metaJson.fecha_limite,
        fecha_fin: metaJson.fecha_fin || metaJson.fecha_limite,
        porcentaje_actual: progreso
      };
    }));

    res.json({
      success: true,
      data: { metas: metasConProgreso }
    });
  } catch (error) {
    next(error);
  }
};

const obtenerMeta = async (req, res, next) => {
  try {
    const { id } = req.params;
    const usuario = req.user;

    const meta = await Meta.findByPk(id, {
      include: [
        { model: Usuario, as: 'hijo', attributes: ['id', 'nombre', 'apellidos'] }
      ]
    });

    if (!meta) {
      return res.status(404).json({
        success: false,
        message: 'Meta no encontrada'
      });
    }

    // Verificar permisos
    if (usuario.tipo_usuario === 'hijo') {
      if (meta.hijo_id !== usuario.id) {
        return res.status(403).json({
          success: false,
          message: 'No tienes permiso para ver esta meta'
        });
      }
    } else if (usuario.tipo_usuario === 'padre') {
      const perteneceAlGrupo = await UsuarioGrupo.findOne({
        where: {
          usuario_id: usuario.id,
          grupo_familiar_id: meta.grupo_familiar_id,
          rol_en_familia: 'padre'
        }
      });

      if (!perteneceAlGrupo) {
        return res.status(403).json({
          success: false,
          message: 'No tienes permiso para ver esta meta'
        });
      }
    }

    const progreso = await calcularProgresoMeta(meta);
    const metaJson = meta.toJSON();
    const metaConProgreso = {
      ...metaJson,
      porcentaje_requerido: metaJson.porcentaje_cumplimiento_requerido || metaJson.porcentaje_requerido,
      fecha_inicio: metaJson.fecha_inicio || metaJson.fecha_limite,
      fecha_fin: metaJson.fecha_fin || metaJson.fecha_limite,
      porcentaje_actual: progreso
    };

    res.json({
      success: true,
      data: { meta: metaConProgreso }
    });
  } catch (error) {
    next(error);
  }
};

const obtenerMetaActual = async (req, res, next) => {
  try {
    const { hijo_id } = req.params;
    const usuario = req.user;

    // Validar que hijo_id sea un número válido
    if (!hijo_id || isNaN(parseInt(hijo_id))) {
      return res.status(400).json({
        success: false,
        message: 'ID de hijo inválido'
      });
    }

    const hijoIdNum = parseInt(hijo_id);

    // Verificar permisos
    if (usuario.tipo_usuario === 'hijo' && hijoIdNum !== usuario.id) {
      return res.status(403).json({
        success: false,
        message: 'No tienes permiso para ver esta meta'
      });
    }

    const hoy = new Date();
    hoy.setHours(0, 0, 0, 0);
    const hoyStr = hoy.toISOString().split('T')[0];

    let meta = await Meta.findOne({
      where: {
        hijo_id: hijoIdNum,
        activa: true,
        fecha_inicio: { [Op.lte]: hoyStr },
        fecha_limite: { [Op.gte]: hoyStr }
      },
      include: [
        { model: Usuario, as: 'hijo', attributes: ['id', 'nombre', 'apellidos'] }
      ],
      order: [['fecha_inicio', 'DESC']]
    });

    if (!meta) {
      meta = await Meta.findOne({
        where: {
          hijo_id: hijoIdNum,
          activa: true,
          fecha_limite: { [Op.gte]: hoyStr }
        },
        include: [
          { model: Usuario, as: 'hijo', attributes: ['id', 'nombre', 'apellidos'] }
        ],
        order: [['fecha_limite', 'DESC']]
      });
    }

    if (!meta) {
      return res.json({
        success: true,
        data: { meta: null }
      });
    }

    // Calcular progreso con manejo de errores
    let progreso = 0;
    try {
      progreso = await calcularProgresoMeta(meta);
    } catch (error) {
      console.error('Error al calcular progreso de meta:', error);
      progreso = 0;
    }

    const metaJson = meta.toJSON();
    const metaConProgreso = {
      ...metaJson,
      porcentaje_requerido: metaJson.porcentaje_cumplimiento_requerido || metaJson.porcentaje_requerido,
      fecha_inicio: metaJson.fecha_inicio || metaJson.fecha_limite,
      fecha_fin: metaJson.fecha_fin || metaJson.fecha_limite,
      porcentaje_actual: progreso
    };

    res.json({
      success: true,
      data: { meta: metaConProgreso }
    });
  } catch (error) {
    console.error('Error en obtenerMetaActual:', error);
    next(error);
  }
};

const actualizarMeta = async (req, res, next) => {
  try {
    const { id } = req.params;
    const { titulo, premio, porcentaje_requerido, fecha_inicio, fecha_fin } = req.body;
    const usuario = req.user;

    if (usuario.tipo_usuario !== 'padre') {
      return res.status(403).json({
        success: false,
        message: 'Solo los padres pueden actualizar metas'
      });
    }

    const meta = await Meta.findByPk(id);

    if (!meta) {
      return res.status(404).json({
        success: false,
        message: 'Meta no encontrada'
      });
    }

    // Verificar que el padre pertenezca al grupo familiar
    const perteneceAlGrupo = await UsuarioGrupo.findOne({
      where: {
        usuario_id: usuario.id,
        grupo_familiar_id: meta.grupo_familiar_id,
        rol_en_familia: 'padre'
      }
    });

    if (!perteneceAlGrupo) {
      return res.status(403).json({
        success: false,
        message: 'No tienes permiso para actualizar esta meta'
      });
    }

    if (fecha_inicio && fecha_fin) {
      const inicio = new Date(fecha_inicio);
      const fin = new Date(fecha_fin);
      if (fin < inicio) {
        return res.status(400).json({
          success: false,
          message: 'La fecha de fin debe ser posterior a la fecha de inicio'
        });
      }
    }

    if (porcentaje_requerido !== undefined) {
      if (porcentaje_requerido < 0 || porcentaje_requerido > 100) {
        return res.status(400).json({
          success: false,
          message: 'El porcentaje requerido debe estar entre 0 y 100'
        });
      }
    }

    // Actualizar campos usando SQL directo para evitar problemas con campos virtuales
    const porcentajeFinal = porcentaje_requerido !== undefined ? porcentaje_requerido : meta.porcentaje_cumplimiento_requerido;
    const fechaFinFinal = fecha_fin !== undefined ? fecha_fin : meta.fecha_limite;
    const fechaInicioFinal = fecha_inicio !== undefined ? fecha_inicio : meta.fecha_inicio;
    
    const updates = [];
    const replacements = [];
    
    if (titulo !== undefined) {
      updates.push('titulo = ?');
      replacements.push(titulo);
    }
    if (premio !== undefined) {
      updates.push('premio = ?');
      replacements.push(premio);
    }
    if (porcentaje_requerido !== undefined) {
      updates.push('porcentaje_requerido = ?');
      updates.push('porcentaje_cumplimiento_requerido = ?');
      replacements.push(porcentajeFinal);
      replacements.push(porcentajeFinal);
    }
    if (fecha_inicio !== undefined) {
      updates.push('fecha_inicio = ?');
      replacements.push(fechaInicioFinal);
    }
    if (fecha_fin !== undefined) {
      updates.push('fecha_limite = ?');
      updates.push('fecha_fin = ?');
      replacements.push(fechaFinFinal);
      replacements.push(fechaFinFinal);
    }
    
    updates.push('activa = ?');
    replacements.push(true);
    
    updates.push('updatedAt = NOW()');
    
    replacements.push(id);
    
    if (updates.length > 0) {
      await sequelize.query(
        `UPDATE Metas SET ${updates.join(', ')} WHERE id = ?`,
        {
          replacements,
          type: Sequelize.QueryTypes.UPDATE
        }
      );
    }

    // Obtener la meta actualizada
    const metaActualizada = await Meta.findByPk(id, {
      include: [
        { model: Usuario, as: 'hijo', attributes: ['id', 'nombre', 'apellidos'] }
      ]
    });

    if (!metaActualizada) {
      return res.status(404).json({
        success: false,
        message: 'Meta no encontrada después de actualizar'
      });
    }

    // Calcular progreso con manejo de errores
    let progreso = 0;
    try {
      progreso = await calcularProgresoMeta(metaActualizada);
    } catch (error) {
      console.error('Error al calcular progreso de meta:', error);
      progreso = 0;
    }

    const metaJson = metaActualizada.toJSON();
    const metaConProgreso = {
      ...metaJson,
      porcentaje_requerido: metaJson.porcentaje_cumplimiento_requerido || metaJson.porcentaje_requerido,
      fecha_inicio: metaJson.fecha_inicio || metaJson.fecha_limite,
      fecha_fin: metaJson.fecha_fin || metaJson.fecha_limite,
      porcentaje_actual: progreso
    };

    res.json({
      success: true,
      message: 'Meta actualizada exitosamente',
      data: { meta: metaConProgreso }
    });
  } catch (error) {
    next(error);
  }
};

const eliminarMeta = async (req, res, next) => {
  try {
    const { id } = req.params;
    const usuario = req.user;

    if (usuario.tipo_usuario !== 'padre') {
      return res.status(403).json({
        success: false,
        message: 'Solo los padres pueden eliminar metas'
      });
    }

    const meta = await Meta.findByPk(id);

    if (!meta) {
      return res.status(404).json({
        success: false,
        message: 'Meta no encontrada'
      });
    }

    // Verificar que el padre pertenezca al grupo familiar
    const perteneceAlGrupo = await UsuarioGrupo.findOne({
      where: {
        usuario_id: usuario.id,
        grupo_familiar_id: meta.grupo_familiar_id,
        rol_en_familia: 'padre'
      }
    });

    if (!perteneceAlGrupo) {
      return res.status(403).json({
        success: false,
        message: 'No tienes permiso para eliminar esta meta'
      });
    }

    await meta.destroy();

    res.json({
      success: true,
      message: 'Meta eliminada exitosamente'
    });
  } catch (error) {
    next(error);
  }
};

// Función auxiliar para calcular el progreso de una meta
async function calcularProgresoMeta(meta) {
  try {
    if (!meta) {
      return 0;
    }

    const metaObj = meta.toJSON ? meta.toJSON() : meta;

    const fechaInicio = metaObj.fecha_inicio || metaObj.fecha_limite;
    const fechaFin = metaObj.fecha_fin || metaObj.fecha_limite;

    if (!metaObj.hijo_id || !metaObj.grupo_familiar_id || !fechaInicio || !fechaFin) {
      console.warn('Meta incompleta para calcular progreso:', metaObj);
      return 0;
    }

    const fechaInicioDate = new Date(fechaInicio);
    const fechaFinDate = new Date(fechaFin);
    
    if (isNaN(fechaInicioDate.getTime()) || isNaN(fechaFinDate.getTime())) {
      console.error('Fechas inválidas en meta:', metaObj);
      return 0;
    }

    const tareas = await Tarea.findAll({
      where: {
        asignado_a: parseInt(metaObj.hijo_id),
        grupo_familiar_id: parseInt(metaObj.grupo_familiar_id),
        fecha: {
          [Op.between]: [
            fechaInicioDate.toISOString().split('T')[0],
            fechaFinDate.toISOString().split('T')[0]
          ]
        }
      }
    });

    if (!tareas || tareas.length === 0) {
      return 0;
    }

    const realizadas = tareas.filter(t => t.estado === 'realizada').length;
    const porcentaje = (realizadas / tareas.length) * 100;

    return parseFloat(porcentaje.toFixed(2));
  } catch (error) {
    console.error('Error al calcular progreso de meta:', error);
    return 0;
  }
}

module.exports = {
  crearMeta,
  listarMetas,
  obtenerMeta,
  obtenerMetaActual,
  actualizarMeta,
  eliminarMeta
};
