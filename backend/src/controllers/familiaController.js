const { Usuario, GrupoFamiliar, UsuarioGrupo, Tarea } = require('../models');
const { Op } = require('sequelize');
const { cache, invalidateHijosCache, invalidateTareasCache } = require('../utils/cache');

const obtenerMiFamilia = async (req, res, next) => {
  try {
    const usuario = req.user;
    const { limit_miembros } = req.query;

    // Límite opcional de miembros (por defecto sin límite, máximo 500)
    const limiteMiembros = limit_miembros 
      ? Math.min(Math.max(1, parseInt(limit_miembros)), 500) 
      : null;

    // Obtener todos los grupos familiares a los que pertenece el usuario
    const gruposUsuario = await UsuarioGrupo.findAll({
      where: { usuario_id: usuario.id },
      include: [{ 
        model: GrupoFamiliar, 
        as: 'GrupoFamiliar',
        attributes: ['id', 'nombre', 'descripcion', 'createdAt', 'updatedAt']
      }]
    });

    // Si el usuario no tiene grupos familiares, verificar si es padre y debería tener uno
    if (gruposUsuario.length === 0) {
      // Si es padre, podría haber un problema - debería tener al menos un grupo familiar
      if (usuario.tipo_usuario === 'padre') {
        // Intentar encontrar o crear grupo familiar (solo si no existe ninguno)
        const grupoExistente = await GrupoFamiliar.findOne({
          include: [{
            model: UsuarioGrupo,
            as: 'miembros',
            where: { usuario_id: usuario.id },
            required: false
          }]
        });

        if (!grupoExistente) {
          // Crear grupo familiar para el padre si no existe
          const nuevoGrupo = await GrupoFamiliar.create({
            nombre: `Familia de ${usuario.nombre}`,
            descripcion: 'Grupo familiar creado automáticamente'
          });

          await UsuarioGrupo.create({
            usuario_id: usuario.id,
            grupo_familiar_id: nuevoGrupo.id,
            rol_en_familia: 'padre'
          });

          return res.json({
            success: true,
            message: 'Grupo familiar creado automáticamente',
            data: {
              grupos: [{
                id: nuevoGrupo.id,
                nombre: nuevoGrupo.nombre,
                descripcion: nuevoGrupo.descripcion
              }],
              miembros: [{
                id: usuario.id,
                username: usuario.username || null,
                nombre: usuario.nombre,
                apellidos: usuario.apellidos || null,
                email: usuario.email,
                tipo_usuario: usuario.tipo_usuario,
                fecha_nacimiento: usuario.fecha_nacimiento,
                rol_en_familia: 'padre',
                grupo_familiar_id: nuevoGrupo.id,
                grupo_nombre: nuevoGrupo.nombre
              }],
              hijos: [],
              padres: [{
                id: usuario.id,
                username: usuario.username || null,
                nombre: usuario.nombre,
                apellidos: usuario.apellidos || null,
                email: usuario.email,
                tipo_usuario: usuario.tipo_usuario,
                fecha_nacimiento: usuario.fecha_nacimiento,
                rol_en_familia: 'padre',
                grupo_familiar_id: nuevoGrupo.id,
                grupo_nombre: nuevoGrupo.nombre
              }]
            }
          });
        }
      }

      // Si no tiene grupos y no es padre (o no se pudo crear), devolver vacío
      return res.json({
        success: true,
        data: {
          grupos: [],
          miembros: [],
          hijos: [],
          padres: []
        }
      });
    }

    // Obtener todos los grupos a los que pertenece el usuario
    const grupoIds = gruposUsuario.map(ug => ug.grupo_familiar_id);

    // Obtener todos los miembros de esos grupos
    const miembrosGrupos = await UsuarioGrupo.findAll({
      where: { grupo_familiar_id: { [Op.in]: grupoIds } },
      include: [
        { 
          model: Usuario, 
          as: 'usuario', 
          attributes: ['id', 'username', 'nombre', 'apellidos', 'email', 'tipo_usuario', 'fecha_nacimiento', 'activo'],
          required: true  // Solo incluir miembros activos
        },
        { 
          model: GrupoFamiliar, 
          as: 'GrupoFamiliar',
          attributes: ['id', 'nombre', 'descripcion'],
          required: true
        }
      ],
      order: [
        [{ model: Usuario, as: 'usuario' }, 'tipo_usuario', 'ASC'],
        [{ model: Usuario, as: 'usuario' }, 'nombre', 'ASC']
      ]
    });

    const hijosMap = new Map();
    const padresMap = new Map();
    const gruposMap = new Map();

    // Procesar miembros y agrupar por tipo
    miembrosGrupos.forEach(miembro => {
      // Verificar que el usuario y grupo existen (seguridad)
      if (!miembro.usuario || !miembro.GrupoFamiliar) {
        return; // Saltar miembros inválidos
      }

      const usuarioData = {
        id: miembro.usuario.id,
        username: miembro.usuario.username || null,
        nombre: miembro.usuario.nombre,
        apellidos: miembro.usuario.apellidos || null,
        email: miembro.usuario.email,
        tipo_usuario: miembro.usuario.tipo_usuario,
        fecha_nacimiento: miembro.usuario.fecha_nacimiento,
        rol_en_familia: miembro.rol_en_familia,
        grupo_familiar_id: miembro.grupo_familiar_id,
        grupo_nombre: miembro.GrupoFamiliar.nombre
      };

      // Agrupar por tipo de usuario
      if (miembro.usuario.tipo_usuario === 'hijo') {
        // Usar Map para evitar duplicados
        if (!hijosMap.has(miembro.usuario.id)) {
          hijosMap.set(miembro.usuario.id, usuarioData);
        }
      } else if (miembro.usuario.tipo_usuario === 'padre') {
        if (!padresMap.has(miembro.usuario.id)) {
          padresMap.set(miembro.usuario.id, usuarioData);
        }
      }

      // Agregar grupos únicos
      if (!gruposMap.has(miembro.grupo_familiar_id)) {
        gruposMap.set(miembro.grupo_familiar_id, {
          id: miembro.grupo_familiar_id,
          nombre: miembro.GrupoFamiliar.nombre,
          descripcion: miembro.GrupoFamiliar.descripcion || null
        });
      }
    });

    let hijos = Array.from(hijosMap.values());
    let padres = Array.from(padresMap.values());
    const grupos = Array.from(gruposMap.values());

    // Aplicar límite a miembros si se especifica
    if (limiteMiembros !== null) {
      const miembrosTotales = [...padres, ...hijos];
      if (miembrosTotales.length > limiteMiembros) {
        // Limitar manteniendo proporción entre padres e hijos
        const proporcionPadres = padres.length / miembrosTotales.length;
        const limitePadres = Math.ceil(limiteMiembros * proporcionPadres);
        const limiteHijos = limiteMiembros - limitePadres;
        
        padres = padres.slice(0, limitePadres);
        hijos = hijos.slice(0, limiteHijos);
      }
    }

    const miembros = [...padres, ...hijos];

    res.json({
      success: true,
      data: {
        grupos,
        miembros,
        hijos,
        padres,
        totalMiembros: hijosMap.size + padresMap.size,
        ...(limiteMiembros !== null && miembros.length >= limiteMiembros && {
          advertencia: `Se muestran ${miembros.length} de ${hijosMap.size + padresMap.size} miembros. Use el parámetro limit_miembros para ajustar.`
        })
      }
    });
  } catch (error) {
    next(error);
  }
};

const agregarHijo = async (req, res, next) => {
  try {
    const { hijo_id, grupo_familiar_id } = req.body;
    const padre = req.user;

    if (padre.tipo_usuario !== 'padre') {
      return res.status(403).json({
        success: false,
        message: 'Solo los padres pueden agregar hijos'
      });
    }

    // Verificar que el padre pertenece al grupo
    const padreEnGrupo = await UsuarioGrupo.findOne({
      where: {
        usuario_id: padre.id,
        grupo_familiar_id,
        rol_en_familia: 'padre'
      }
    });

    if (!padreEnGrupo) {
      return res.status(403).json({
        success: false,
        message: 'No perteneces a este grupo familiar o no eres padre'
      });
    }

    const hijo = await Usuario.findByPk(hijo_id);
    if (!hijo || hijo.tipo_usuario !== 'hijo') {
      return res.status(400).json({
        success: false,
        message: 'El usuario debe ser un hijo'
      });
    }

    // Verificar que no esté ya en el grupo
    const yaEnGrupo = await UsuarioGrupo.findOne({
      where: {
        usuario_id: hijo_id,
        grupo_familiar_id
      }
    });

    if (yaEnGrupo) {
      return res.status(400).json({
        success: false,
        message: 'El hijo ya está en este grupo familiar'
      });
    }

    await UsuarioGrupo.create({
      usuario_id: hijo_id,
      grupo_familiar_id,
      rol_en_familia: 'hijo'
    });

    const hijoCompleto = await Usuario.findByPk(hijo_id, {
      attributes: ['id', 'nombre', 'apellidos', 'email', 'tipo_usuario', 'fecha_nacimiento']
    });

    // Invalidar caché relacionado con hijos del padre
    invalidateHijosCache(padre.id);

    res.json({
      success: true,
      message: 'Hijo agregado exitosamente a la familia',
      data: { hijo: hijoCompleto }
    });
  } catch (error) {
    next(error);
  }
};

const agregarPareja = async (req, res, next) => {
  try {
    const { pareja_id, grupo_familiar_id } = req.body;
    const padre = req.user;

    if (padre.tipo_usuario !== 'padre') {
      return res.status(403).json({
        success: false,
        message: 'Solo los padres pueden agregar parejas'
      });
    }

    // Verificar que el padre pertenece al grupo
    const padreEnGrupo = await UsuarioGrupo.findOne({
      where: {
        usuario_id: padre.id,
        grupo_familiar_id,
        rol_en_familia: 'padre'
      }
    });

    if (!padreEnGrupo) {
      return res.status(403).json({
        success: false,
        message: 'No perteneces a este grupo familiar'
      });
    }

    const pareja = await Usuario.findByPk(pareja_id);
    if (!pareja || pareja.tipo_usuario !== 'padre') {
      return res.status(400).json({
        success: false,
        message: 'El usuario debe ser un padre'
      });
    }

    // Verificar que no esté ya en el grupo
    const yaEnGrupo = await UsuarioGrupo.findOne({
      where: {
        usuario_id: pareja_id,
        grupo_familiar_id
      }
    });

    if (yaEnGrupo) {
      return res.status(400).json({
        success: false,
        message: 'La pareja ya está en este grupo familiar'
      });
    }

    await UsuarioGrupo.create({
      usuario_id: pareja_id,
      grupo_familiar_id,
      rol_en_familia: 'padre'
    });

    const parejaCompleta = await Usuario.findByPk(pareja_id, {
      attributes: ['id', 'nombre', 'apellidos', 'email', 'tipo_usuario']
    });

    // Invalidar caché relacionado con la familia
    invalidateHijosCache(padre.id);

    res.json({
      success: true,
      message: 'Pareja agregada exitosamente a la familia',
      data: { pareja: parejaCompleta }
    });
  } catch (error) {
    next(error);
  }
};

const buscarUsuarios = async (req, res, next) => {
  try {
    const { tipo, grupo_familiar_id, busqueda } = req.query;
    const usuario = req.user;

    if (!tipo || !['padre', 'hijo'].includes(tipo)) {
      return res.status(400).json({
        success: false,
        message: 'Tipo de usuario requerido (padre o hijo)'
      });
    }

    let whereClause = {
      tipo_usuario: tipo,
      activo: true
    };

    if (busqueda) {
      whereClause[Op.or] = [
        { nombre: { [Op.like]: `%${busqueda}%` } },
        { email: { [Op.like]: `%${busqueda}%` } }
      ];
    }

    let usuariosEnGrupo = [];
    if (grupo_familiar_id) {
      const miembros = await UsuarioGrupo.findAll({
        where: { grupo_familiar_id },
        attributes: ['usuario_id']
      });
      usuariosEnGrupo = miembros.map(m => m.usuario_id);
    }

    const idsExcluir = [usuario.id, ...usuariosEnGrupo];
    whereClause.id = { [Op.notIn]: idsExcluir };

    const usuarios = await Usuario.findAll({
      where: whereClause,
      attributes: ['id', 'nombre', 'apellidos', 'email', 'tipo_usuario', 'fecha_nacimiento'],
      limit: 20
    });

    res.json({
      success: true,
      data: { usuarios }
    });
  } catch (error) {
    next(error);
  }
};

const obtenerHijosDePadre = async (req, res, next) => {
  try {
    const padre = req.user;

    if (padre.tipo_usuario !== 'padre') {
      return res.status(403).json({
        success: false,
        message: 'Solo los padres pueden ver sus hijos'
      });
    }

    // Generar clave de caché única para este padre
    const cacheKey = `hijos:padre:${padre.id}`;
    
    // Intentar obtener del caché
    const cached = cache.get(cacheKey);
    if (cached) {
      return res.json(cached);
    }

    const gruposPadre = await UsuarioGrupo.findAll({
      where: { usuario_id: padre.id, rol_en_familia: 'padre' },
      attributes: ['grupo_familiar_id']
    });

    if (gruposPadre.length === 0) {
      return res.json({
        success: true,
        data: { hijos: [] }
      });
    }

    const grupoIds = gruposPadre.map(g => g.grupo_familiar_id);

    const hijosGrupos = await UsuarioGrupo.findAll({
      where: {
        grupo_familiar_id: { [Op.in]: grupoIds },
        rol_en_familia: 'hijo'
      },
      include: [
        { model: Usuario, as: 'usuario', attributes: ['id', 'username', 'nombre', 'apellidos', 'email', 'tipo_usuario', 'fecha_nacimiento'] }
      ]
    });

    const hijosUnicos = [];
    const idsVistos = new Set();

    hijosGrupos.forEach(hijoGrupo => {
      const hijoId = hijoGrupo.usuario.id;
      if (!idsVistos.has(hijoId)) {
        idsVistos.add(hijoId);
        hijosUnicos.push({
          id: hijoGrupo.usuario.id,
          username: hijoGrupo.usuario.username || null,
          nombre: hijoGrupo.usuario.nombre,
          apellidos: hijoGrupo.usuario.apellidos || null,
          email: hijoGrupo.usuario.email,
          tipo_usuario: hijoGrupo.usuario.tipo_usuario,
          fecha_nacimiento: hijoGrupo.usuario.fecha_nacimiento
        });
      }
    });

    const response = {
      success: true,
      data: { hijos: hijosUnicos }
    };

    // Guardar en caché por 5 minutos (la lista de hijos cambia poco frecuentemente)
    cache.set(cacheKey, response, 5 * 60 * 1000);

    res.json(response);
  } catch (error) {
    next(error);
  }
};

const obtenerTareasPorHijo = async (req, res, next) => {
  try {
    const { hijo_id } = req.params;
    const padre = req.user;

    if (padre.tipo_usuario !== 'padre') {
      return res.status(403).json({
        success: false,
        message: 'Solo los padres pueden ver tareas de hijos'
      });
    }

    const gruposPadre = await UsuarioGrupo.findAll({
      where: { usuario_id: padre.id, rol_en_familia: 'padre' },
      attributes: ['grupo_familiar_id']
    });

    const grupoIds = gruposPadre.map(g => g.grupo_familiar_id);

    const hijoEnGrupo = await UsuarioGrupo.findOne({
      where: {
        usuario_id: hijo_id,
        grupo_familiar_id: { [Op.in]: grupoIds },
        rol_en_familia: 'hijo'
      }
    });

    if (!hijoEnGrupo) {
      return res.status(403).json({
        success: false,
        message: 'El hijo no pertenece a tu familia'
      });
    }

    const tareas = await Tarea.findAll({
      where: { asignado_a: hijo_id },
      include: [
        { model: Usuario, as: 'hijo', attributes: ['id', 'nombre', 'apellidos'] },
        { model: Usuario, as: 'creador', attributes: ['id', 'nombre', 'apellidos'] },
        { model: GrupoFamiliar, as: 'grupo', attributes: ['id', 'nombre'] }
      ],
      order: [['fecha', 'ASC'], ['hora', 'ASC']]
    });

    const hijo = await Usuario.findByPk(hijo_id, {
      attributes: ['id', 'username', 'nombre', 'apellidos', 'email']
    });

    res.json({
      success: true,
      data: {
        hijo,
        tareas
      }
    });
  } catch (error) {
    next(error);
  }
};

/**
 * Obtener todas las tareas de todos los hijos del padre en una sola consulta optimizada
 * Resuelve el problema N+1 haciendo una sola query en lugar de N queries (una por hijo)
 */
const obtenerTareasDeTodosLosHijos = async (req, res, next) => {
  try {
    const padre = req.user;

    if (padre.tipo_usuario !== 'padre') {
      return res.status(403).json({
        success: false,
        message: 'Solo los padres pueden ver tareas de hijos'
      });
    }

    // Generar clave de caché única para este padre
    const cacheKey = `tareas:todos:hijos:padre:${padre.id}`;
    
    // Intentar obtener del caché
    const cached = cache.get(cacheKey);
    if (cached) {
      return res.json(cached);
    }

    // Obtener grupos familiares del padre
    const gruposPadre = await UsuarioGrupo.findAll({
      where: { usuario_id: padre.id, rol_en_familia: 'padre' },
      attributes: ['grupo_familiar_id']
    });

    if (gruposPadre.length === 0) {
      return res.json({
        success: true,
        data: { tareasPorHijo: {} }
      });
    }

    const grupoIds = gruposPadre.map(g => g.grupo_familiar_id);

    // Obtener todos los hijos del padre
    const hijosGrupos = await UsuarioGrupo.findAll({
      where: {
        grupo_familiar_id: { [Op.in]: grupoIds },
        rol_en_familia: 'hijo'
      },
      include: [
        { model: Usuario, as: 'usuario', attributes: ['id', 'nombre', 'apellidos', 'email'] }
      ]
    });

    const hijosIds = [...new Set(hijosGrupos.map(hg => hg.usuario.id))];

    if (hijosIds.length === 0) {
      return res.json({
        success: true,
        data: { tareasPorHijo: {} }
      });
    }

    // Obtener todas las tareas de todos los hijos en UNA SOLA consulta
    const todasLasTareas = await Tarea.findAll({
      where: {
        asignado_a: { [Op.in]: hijosIds },
        grupo_familiar_id: { [Op.in]: grupoIds }
      },
      include: [
        { model: Usuario, as: 'hijo', attributes: ['id', 'nombre', 'apellidos'] },
        { model: Usuario, as: 'creador', attributes: ['id', 'nombre', 'apellidos'] },
        { model: GrupoFamiliar, as: 'grupo', attributes: ['id', 'nombre'] }
      ],
      order: [['asignado_a', 'ASC'], ['fecha', 'ASC'], ['hora', 'ASC']]
    });

    // Agrupar tareas por hijo
    const tareasPorHijo = {};
    
    hijosIds.forEach(hijoId => {
      const hijo = hijosGrupos.find(hg => hg.usuario.id === hijoId)?.usuario;
      if (hijo) {
        tareasPorHijo[hijoId] = {
          hijo: {
            id: hijo.id,
            nombre: hijo.nombre,
            apellidos: hijo.apellidos,
            email: hijo.email
          },
          tareas: todasLasTareas.filter(t => t.asignado_a === hijoId)
        };
      }
    });

    const response = {
      success: true,
      data: { tareasPorHijo }
    };

    // Guardar en caché por 2 minutos (las tareas cambian cuando se crean/modifican)
    cache.set(cacheKey, response, 2 * 60 * 1000);

    res.json(response);
  } catch (error) {
    next(error);
  }
};

module.exports = {
  obtenerMiFamilia,
  agregarHijo,
  agregarPareja,
  buscarUsuarios,
  obtenerHijosDePadre,
  obtenerTareasPorHijo,
  obtenerTareasDeTodosLosHijos
};

