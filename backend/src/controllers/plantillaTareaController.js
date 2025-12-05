const { PlantillaTarea, AsignacionPlantillaTarea, Tarea, Usuario, GrupoFamiliar, UsuarioGrupo } = require('../models');
const { Op } = require('sequelize');
const { invalidateTareasCache, invalidateHijosCache } = require('../utils/cache');

/**
 * Crear una nueva plantilla de tarea repetitiva
 */
const crearPlantilla = async (req, res, next) => {
  try {
    const { titulo, descripcion, duracion_minutos } = req.body;

    if (req.user.tipo_usuario !== 'padre') {
      return res.status(403).json({
        success: false,
        message: 'Solo los padres pueden crear plantillas de tareas'
      });
    }

    // Obtener el grupo familiar del padre
    const grupoPadre = await UsuarioGrupo.findOne({
      where: { 
        usuario_id: req.user.id, 
        rol_en_familia: 'padre' 
      }
    });

    if (!grupoPadre) {
      return res.status(400).json({
        success: false,
        message: 'No tienes un grupo familiar. Debes crear uno primero.'
      });
    }

    const plantilla = await PlantillaTarea.create({
      grupo_familiar_id: grupoPadre.grupo_familiar_id,
      creado_por: req.user.id,
      titulo: titulo.trim(),
      descripcion: descripcion ? descripcion.trim() : null,
      duracion_minutos: duracion_minutos || null
    });

    const plantillaCompleta = await PlantillaTarea.findByPk(plantilla.id, {
      include: [
        { model: Usuario, as: 'creador', attributes: ['id', 'nombre', 'apellidos'] }
      ]
    });

    res.status(201).json({
      success: true,
      message: 'Plantilla creada exitosamente',
      data: { plantilla: plantillaCompleta }
    });
  } catch (error) {
    next(error);
  }
};

/**
 * Listar todas las plantillas del grupo familiar
 */
const listarPlantillas = async (req, res, next) => {
  try {
    if (req.user.tipo_usuario !== 'padre') {
      return res.status(403).json({
        success: false,
        message: 'Solo los padres pueden ver plantillas de tareas'
      });
    }

    // Obtener los grupos familiares del padre
    const gruposPadre = await UsuarioGrupo.findAll({
      where: { 
        usuario_id: req.user.id, 
        rol_en_familia: 'padre' 
      },
      attributes: ['grupo_familiar_id']
    });

    const gruposFamiliarIds = gruposPadre.map(g => g.grupo_familiar_id);

    if (gruposFamiliarIds.length === 0) {
      return res.json({
        success: true,
        data: { plantillas: [] }
      });
    }

    const plantillas = await PlantillaTarea.findAll({
      where: {
        grupo_familiar_id: { [Op.in]: gruposFamiliarIds },
        activo: true
      },
      include: [
        { model: Usuario, as: 'creador', attributes: ['id', 'nombre', 'apellidos'] },
        { 
          model: AsignacionPlantillaTarea, 
          as: 'asignaciones',
          where: { activo: true },
          required: false,
          include: [
            { model: Usuario, as: 'hijo', attributes: ['id', 'nombre', 'apellidos'] }
          ]
        }
      ],
      order: [['createdAt', 'DESC']]
    });

    res.json({
      success: true,
      data: { plantillas }
    });
  } catch (error) {
    next(error);
  }
};

/**
 * Asignar una plantilla a un hijo con días de la semana y hora
 */
const asignarPlantilla = async (req, res, next) => {
  try {
    const { 
      plantilla_id, 
      asignado_a, 
      hora,
      lunes, martes, miercoles, jueves, viernes, sabado, domingo 
    } = req.body;

    if (req.user.tipo_usuario !== 'padre') {
      return res.status(403).json({
        success: false,
        message: 'Solo los padres pueden asignar plantillas'
      });
    }

    // Validar que la plantilla pertenezca al grupo familiar del padre
    const plantilla = await PlantillaTarea.findByPk(plantilla_id);
    if (!plantilla || !plantilla.activo) {
      return res.status(404).json({
        success: false,
        message: 'Plantilla no encontrada'
      });
    }

    const perteneceAlGrupo = await UsuarioGrupo.findOne({
      where: {
        usuario_id: req.user.id,
        grupo_familiar_id: plantilla.grupo_familiar_id,
        rol_en_familia: 'padre'
      }
    });

    if (!perteneceAlGrupo) {
      return res.status(403).json({
        success: false,
        message: 'No tienes permiso para usar esta plantilla'
      });
    }

    // Validar que el hijo pertenezca al mismo grupo
    const hijoEnGrupo = await UsuarioGrupo.findOne({
      where: {
        usuario_id: asignado_a,
        grupo_familiar_id: plantilla.grupo_familiar_id,
        rol_en_familia: 'hijo'
      }
    });

    if (!hijoEnGrupo) {
      return res.status(400).json({
        success: false,
        message: 'El hijo no pertenece a este grupo familiar'
      });
    }

    // Validar que al menos un día esté seleccionado
    const diasSeleccionados = [lunes, martes, miercoles, jueves, viernes, sabado, domingo].filter(Boolean);
    if (diasSeleccionados.length === 0) {
      return res.status(400).json({
        success: false,
        message: 'Debes seleccionar al menos un día de la semana'
      });
    }

    // Validar formato de hora si se proporciona
    if (hora && !/^([0-1][0-9]|2[0-3]):[0-5][0-9]$/.test(hora)) {
      return res.status(400).json({
        success: false,
        message: 'El formato de hora debe ser HH:mm (24 horas)'
      });
    }

    // Crear o actualizar la asignación (una plantilla solo puede tener una asignación por hijo)
    const [asignacion, created] = await AsignacionPlantillaTarea.findOrCreate({
      where: {
        plantilla_tarea_id: plantilla_id,
        asignado_a: asignado_a
      },
      defaults: {
        hora: hora || null,
        lunes: lunes || false,
        martes: martes || false,
        miercoles: miercoles || false,
        jueves: jueves || false,
        viernes: viernes || false,
        sabado: sabado || false,
        domingo: domingo || false,
        activo: true
      }
    });

    if (!created) {
      // Actualizar asignación existente
      asignacion.hora = hora || null;
      asignacion.lunes = lunes || false;
      asignacion.martes = martes || false;
      asignacion.miercoles = miercoles || false;
      asignacion.jueves = jueves || false;
      asignacion.viernes = viernes || false;
      asignacion.sabado = sabado || false;
      asignacion.domingo = domingo || false;
      asignacion.activo = true;
      await asignacion.save();
    }

    // Generar tareas para los próximos 30 días según los días seleccionados
    await generarTareasDesdePlantilla(asignacion, plantilla, 30);

    const asignacionCompleta = await AsignacionPlantillaTarea.findByPk(asignacion.id, {
      include: [
        { model: PlantillaTarea, as: 'plantilla' },
        { model: Usuario, as: 'hijo', attributes: ['id', 'nombre', 'apellidos'] }
      ]
    });

    invalidateHijosCache(req.user.id);
    invalidateTareasCache(plantilla.grupo_familiar_id, asignado_a);

    res.status(created ? 201 : 200).json({
      success: true,
      message: created ? 'Plantilla asignada exitosamente' : 'Asignación actualizada exitosamente',
      data: { asignacion: asignacionCompleta }
    });
  } catch (error) {
    next(error);
  }
};

/**
 * Genera tareas desde una plantilla para los próximos N días
 * @returns {Promise<number>} Número de tareas generadas
 */
async function generarTareasDesdePlantilla(asignacion, plantilla, dias = 30) {
  const hoy = new Date();
  const tareasAGenerar = [];

  for (let i = 0; i < dias; i++) {
    const fecha = new Date(hoy);
    fecha.setDate(hoy.getDate() + i);
    const diaSemana = fecha.getDay(); // 0 = domingo, 1 = lunes, etc.

    let debeGenerar = false;

    // Verificar si este día está seleccionado en la asignación
    if (diaSemana === 0 && asignacion.domingo) debeGenerar = true;
    else if (diaSemana === 1 && asignacion.lunes) debeGenerar = true;
    else if (diaSemana === 2 && asignacion.martes) debeGenerar = true;
    else if (diaSemana === 3 && asignacion.miercoles) debeGenerar = true;
    else if (diaSemana === 4 && asignacion.jueves) debeGenerar = true;
    else if (diaSemana === 5 && asignacion.viernes) debeGenerar = true;
    else if (diaSemana === 6 && asignacion.sabado) debeGenerar = true;

    if (debeGenerar) {
      const fechaStr = fecha.toISOString().split('T')[0];

      // Verificar si ya existe una tarea para este día
      const existeTarea = await Tarea.findOne({
        where: {
          plantilla_tarea_id: plantilla.id,
          asignado_a: asignacion.asignado_a,
          fecha: fechaStr,
          es_repetitiva: true
        }
      });

      if (!existeTarea) {
        tareasAGenerar.push({
          grupo_familiar_id: plantilla.grupo_familiar_id,
          asignado_a: asignacion.asignado_a,
          creado_por: plantilla.creado_por,
          titulo: plantilla.titulo,
          descripcion: plantilla.descripcion,
          fecha: fechaStr,
          hora: asignacion.hora || null,
          duracion_minutos: plantilla.duracion_minutos || null,
          estado: 'pendiente',
          plantilla_tarea_id: plantilla.id,
          es_repetitiva: true
        });
      }
    }
  }

  // Crear todas las tareas en batch
  if (tareasAGenerar.length > 0) {
    await Tarea.bulkCreate(tareasAGenerar);
  }

  return tareasAGenerar.length;
}

/**
 * Eliminar una asignación de plantilla
 */
const eliminarAsignacion = async (req, res, next) => {
  try {
    const { id } = req.params;

    if (req.user.tipo_usuario !== 'padre') {
      return res.status(403).json({
        success: false,
        message: 'Solo los padres pueden eliminar asignaciones'
      });
    }

    const asignacion = await AsignacionPlantillaTarea.findByPk(id, {
      include: [{ model: PlantillaTarea, as: 'plantilla' }]
    });

    if (!asignacion) {
      return res.status(404).json({
        success: false,
        message: 'Asignación no encontrada'
      });
    }

    // Verificar permisos
    const perteneceAlGrupo = await UsuarioGrupo.findOne({
      where: {
        usuario_id: req.user.id,
        grupo_familiar_id: asignacion.plantilla.grupo_familiar_id,
        rol_en_familia: 'padre'
      }
    });

    if (!perteneceAlGrupo) {
      return res.status(403).json({
        success: false,
        message: 'No tienes permiso para eliminar esta asignación'
      });
    }

    await asignacion.update({ activo: false });

    invalidateTareasCache(asignacion.plantilla.grupo_familiar_id, asignacion.asignado_a);
    invalidateHijosCache(req.user.id);

    res.json({
      success: true,
      message: 'Asignación eliminada exitosamente'
    });
  } catch (error) {
    next(error);
  }
};

/**
 * Buscar plantillas por texto (autocompletado)
 */
const buscarPlantillas = async (req, res, next) => {
  try {
    const { busqueda } = req.query;

    if (req.user.tipo_usuario !== 'padre') {
      return res.status(403).json({
        success: false,
        message: 'Solo los padres pueden buscar plantillas'
      });
    }

    // Obtener los grupos familiares del padre
    const gruposPadre = await UsuarioGrupo.findAll({
      where: { 
        usuario_id: req.user.id, 
        rol_en_familia: 'padre' 
      },
      attributes: ['grupo_familiar_id']
    });

    const gruposFamiliarIds = gruposPadre.map(g => g.grupo_familiar_id);

    if (gruposFamiliarIds.length === 0) {
      return res.json({
        success: true,
        data: { plantillas: [] }
      });
    }

    const whereClause = {
      grupo_familiar_id: { [Op.in]: gruposFamiliarIds },
      activo: true
    };

    if (busqueda && busqueda.trim()) {
      whereClause[Op.or] = [
        { titulo: { [Op.like]: `%${busqueda.trim()}%` } },
        { descripcion: { [Op.like]: `%${busqueda.trim()}%` } }
      ];
    }

    const plantillas = await PlantillaTarea.findAll({
      where: whereClause,
      attributes: ['id', 'titulo', 'descripcion', 'duracion_minutos'],
      limit: 10,
      order: [['titulo', 'ASC']]
    });

    res.json({
      success: true,
      data: { plantillas }
    });
  } catch (error) {
    next(error);
  }
};

/**
 * Actualizar una plantilla
 */
const actualizarPlantilla = async (req, res, next) => {
  try {
    const { id } = req.params;
    const { titulo, descripcion, duracion_minutos } = req.body;

    if (req.user.tipo_usuario !== 'padre') {
      return res.status(403).json({
        success: false,
        message: 'Solo los padres pueden actualizar plantillas'
      });
    }

    const plantilla = await PlantillaTarea.findByPk(id);
    if (!plantilla || !plantilla.activo) {
      return res.status(404).json({
        success: false,
        message: 'Plantilla no encontrada'
      });
    }

    // Verificar permisos
    const perteneceAlGrupo = await UsuarioGrupo.findOne({
      where: {
        usuario_id: req.user.id,
        grupo_familiar_id: plantilla.grupo_familiar_id,
        rol_en_familia: 'padre'
      }
    });

    if (!perteneceAlGrupo) {
      return res.status(403).json({
        success: false,
        message: 'No tienes permiso para actualizar esta plantilla'
      });
    }

    if (titulo !== undefined) plantilla.titulo = titulo.trim();
    if (descripcion !== undefined) plantilla.descripcion = descripcion ? descripcion.trim() : null;
    if (duracion_minutos !== undefined) plantilla.duracion_minutos = duracion_minutos || null;

    await plantilla.save();

    const plantillaCompleta = await PlantillaTarea.findByPk(plantilla.id, {
      include: [
        { model: Usuario, as: 'creador', attributes: ['id', 'nombre', 'apellidos'] }
      ]
    });

    res.json({
      success: true,
      message: 'Plantilla actualizada exitosamente',
      data: { plantilla: plantillaCompleta }
    });
  } catch (error) {
    next(error);
  }
};

/**
 * Eliminar una plantilla (soft delete)
 */
const eliminarPlantilla = async (req, res, next) => {
  try {
    const { id } = req.params;

    if (req.user.tipo_usuario !== 'padre') {
      return res.status(403).json({
        success: false,
        message: 'Solo los padres pueden eliminar plantillas'
      });
    }

    const plantilla = await PlantillaTarea.findByPk(id);
    if (!plantilla || !plantilla.activo) {
      return res.status(404).json({
        success: false,
        message: 'Plantilla no encontrada'
      });
    }

    // Verificar permisos
    const perteneceAlGrupo = await UsuarioGrupo.findOne({
      where: {
        usuario_id: req.user.id,
        grupo_familiar_id: plantilla.grupo_familiar_id,
        rol_en_familia: 'padre'
      }
    });

    if (!perteneceAlGrupo) {
      return res.status(403).json({
        success: false,
        message: 'No tienes permiso para eliminar esta plantilla'
      });
    }

    // Soft delete: marcar como inactiva
    await plantilla.update({ activo: false });

    // También desactivar todas las asignaciones relacionadas
    await AsignacionPlantillaTarea.update(
      { activo: false },
      { where: { plantilla_tarea_id: id } }
    );

    res.json({
      success: true,
      message: 'Plantilla eliminada exitosamente'
    });
  } catch (error) {
    next(error);
  }
};

/**
 * Listar asignaciones de plantillas
 */
const listarAsignaciones = async (req, res, next) => {
  try {
    const { hijo_id } = req.query;

    if (req.user.tipo_usuario !== 'padre') {
      return res.status(403).json({
        success: false,
        message: 'Solo los padres pueden ver asignaciones'
      });
    }

    // Obtener los grupos familiares del padre
    const gruposPadre = await UsuarioGrupo.findAll({
      where: { 
        usuario_id: req.user.id, 
        rol_en_familia: 'padre' 
      },
      attributes: ['grupo_familiar_id']
    });

    const gruposFamiliarIds = gruposPadre.map(g => g.grupo_familiar_id);

    if (gruposFamiliarIds.length === 0) {
      return res.json({
        success: true,
        data: { asignaciones: [] }
      });
    }

    const whereClause = {
      activo: true
    };

    // Si se filtra por hijo, validar que pertenezca al grupo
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

    // Obtener asignaciones con sus plantillas
    const asignaciones = await AsignacionPlantillaTarea.findAll({
      where: whereClause,
      include: [
        {
          model: PlantillaTarea,
          as: 'plantilla',
          where: {
            grupo_familiar_id: { [Op.in]: gruposFamiliarIds },
            activo: true
          },
          required: true
        },
        {
          model: Usuario,
          as: 'hijo',
          attributes: ['id', 'nombre', 'apellidos']
        }
      ],
      order: [['createdAt', 'DESC']]
    });

    res.json({
      success: true,
      data: { asignaciones }
    });
  } catch (error) {
    next(error);
  }
};

/**
 * Actualizar una asignación de plantilla
 */
const actualizarAsignacion = async (req, res, next) => {
  try {
    const { id } = req.params;
    const { 
      hora,
      lunes, martes, miercoles, jueves, viernes, sabado, domingo 
    } = req.body;

    if (req.user.tipo_usuario !== 'padre') {
      return res.status(403).json({
        success: false,
        message: 'Solo los padres pueden actualizar asignaciones'
      });
    }

    const asignacion = await AsignacionPlantillaTarea.findByPk(id, {
      include: [{ model: PlantillaTarea, as: 'plantilla' }]
    });

    if (!asignacion || !asignacion.activo) {
      return res.status(404).json({
        success: false,
        message: 'Asignación no encontrada'
      });
    }

    // Verificar permisos
    const perteneceAlGrupo = await UsuarioGrupo.findOne({
      where: {
        usuario_id: req.user.id,
        grupo_familiar_id: asignacion.plantilla.grupo_familiar_id,
        rol_en_familia: 'padre'
      }
    });

    if (!perteneceAlGrupo) {
      return res.status(403).json({
        success: false,
        message: 'No tienes permiso para actualizar esta asignación'
      });
    }

    // Validar que al menos un día esté seleccionado
    const diasSeleccionados = [lunes, martes, miercoles, jueves, viernes, sabado, domingo].filter(d => d !== undefined);
    if (diasSeleccionados.length > 0 && diasSeleccionados.every(d => !d)) {
      return res.status(400).json({
        success: false,
        message: 'Debes seleccionar al menos un día de la semana'
      });
    }

    // Validar formato de hora si se proporciona
    if (hora !== undefined && hora && !/^([0-1][0-9]|2[0-3]):[0-5][0-9]$/.test(hora)) {
      return res.status(400).json({
        success: false,
        message: 'El formato de hora debe ser HH:mm (24 horas)'
      });
    }

    // Actualizar campos
    if (hora !== undefined) asignacion.hora = hora || null;
    if (lunes !== undefined) asignacion.lunes = lunes;
    if (martes !== undefined) asignacion.martes = martes;
    if (miercoles !== undefined) asignacion.miercoles = miercoles;
    if (jueves !== undefined) asignacion.jueves = jueves;
    if (viernes !== undefined) asignacion.viernes = viernes;
    if (sabado !== undefined) asignacion.sabado = sabado;
    if (domingo !== undefined) asignacion.domingo = domingo;

    await asignacion.save();

    // Regenerar tareas para los próximos 30 días
    await generarTareasDesdePlantilla(asignacion, asignacion.plantilla, 30);

    const asignacionCompleta = await AsignacionPlantillaTarea.findByPk(asignacion.id, {
      include: [
        { model: PlantillaTarea, as: 'plantilla' },
        { model: Usuario, as: 'hijo', attributes: ['id', 'nombre', 'apellidos'] }
      ]
    });

    invalidateTareasCache(asignacion.plantilla.grupo_familiar_id, asignacion.asignado_a);
    invalidateHijosCache(req.user.id);

    res.json({
      success: true,
      message: 'Asignación actualizada exitosamente',
      data: { asignacion: asignacionCompleta }
    });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  crearPlantilla,
  listarPlantillas,
  actualizarPlantilla,
  eliminarPlantilla,
  asignarPlantilla,
  listarAsignaciones,
  actualizarAsignacion,
  eliminarAsignacion,
  buscarPlantillas,
  generarTareasDesdePlantilla
};

