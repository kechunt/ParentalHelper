const { Usuario, GrupoFamiliar, UsuarioGrupo } = require('../models');
const { Op } = require('sequelize');

const obtenerTodosUsuarios = async (req, res, next) => {
  try {
    const usuarios = await Usuario.findAll({
      attributes: ['id', 'username', 'email', 'nombre', 'apellidos', 'tipo_usuario', 'fecha_nacimiento', 'activo', 'createdAt'],
      include: [
        {
          model: GrupoFamiliar,
          as: 'grupos',
          through: {
            model: UsuarioGrupo,
            attributes: ['rol_en_familia']
          },
          attributes: ['id', 'nombre', 'descripcion']
        }
      ],
      order: [['createdAt', 'DESC']]
    });

    const grupoIds = [...new Set(usuarios.flatMap(u => (u.grupos || []).map(g => g.id)))];
    
    const gruposConTutores = await GrupoFamiliar.findAll({
      where: { id: { [Op.in]: grupoIds } },
      include: [
        {
          model: UsuarioGrupo,
          as: 'relacionesUsuarioGrupo',
          attributes: ['usuario_id', 'rol_en_familia'],
          include: [
            {
              model: Usuario,
              as: 'usuario',
              attributes: ['id', 'apellidos'],
              where: { tipo_usuario: 'padre' },
              required: false
            }
          ]
        }
      ]
    });

    const mapaApellidosTutor = {};
    gruposConTutores.forEach(grupo => {
      const tutor = grupo.relacionesUsuarioGrupo?.find(m => m.rol_en_familia === 'padre' && m.usuario);
      if (tutor && tutor.usuario) {
        mapaApellidosTutor[grupo.id] = tutor.usuario.apellidos;
      }
    });

    const usuariosConFamilias = usuarios.map(usuario => {
      const grupos = usuario.grupos || [];
      const familias = grupos.map(grupo => ({
        id: grupo.id,
        nombre: grupo.nombre,
        descripcion: grupo.descripcion,
        rol: grupo.UsuarioGrupo ? grupo.UsuarioGrupo.rol_en_familia : null,
        apellido_tutor: mapaApellidosTutor[grupo.id] || null
      }));

      return {
        id: usuario.id,
        username: usuario.username,
        email: usuario.email,
        nombre: usuario.nombre,
        apellidos: usuario.apellidos,
        tipo_usuario: usuario.tipo_usuario,
        fecha_nacimiento: usuario.fecha_nacimiento,
        activo: usuario.activo,
        createdAt: usuario.createdAt,
        familias: familias
      };
    });

    res.json({
      success: true,
      data: { usuarios: usuariosConFamilias }
    });
  } catch (error) {
    console.error('Error en obtenerTodosUsuarios:', error);
    next(error);
  }
};

const actualizarUsuario = async (req, res, next) => {
  try {
    const { id } = req.params;
    const { nombre, apellidos, email, tipo_usuario, fecha_nacimiento, activo } = req.body;

    const usuario = await Usuario.findByPk(id);
    if (!usuario) {
      return res.status(404).json({
        success: false,
        message: 'Usuario no encontrado'
      });
    }

    const camposActualizar = {};
    if (nombre !== undefined) camposActualizar.nombre = nombre;
    if (apellidos !== undefined) camposActualizar.apellidos = apellidos;
    if (email !== undefined) camposActualizar.email = email;
    if (tipo_usuario !== undefined) camposActualizar.tipo_usuario = tipo_usuario;
    if (fecha_nacimiento !== undefined) camposActualizar.fecha_nacimiento = fecha_nacimiento;
    if (activo !== undefined) camposActualizar.activo = activo;

    await usuario.update(camposActualizar);

    const usuarioActualizado = await Usuario.findByPk(id, {
      attributes: ['id', 'username', 'email', 'nombre', 'apellidos', 'tipo_usuario', 'fecha_nacimiento', 'activo', 'createdAt'],
      include: [
        {
          model: GrupoFamiliar,
          as: 'grupos',
          through: {
            model: UsuarioGrupo,
            attributes: ['rol_en_familia']
          },
          attributes: ['id', 'nombre', 'descripcion']
        }
      ]
    });

    const grupoIds = (usuarioActualizado.grupos || []).map(g => g.id);
    const gruposConTutores = await GrupoFamiliar.findAll({
      where: { id: { [Op.in]: grupoIds } },
      include: [
        {
          model: UsuarioGrupo,
          as: 'relacionesUsuarioGrupo',
          attributes: ['usuario_id', 'rol_en_familia'],
          include: [
            {
              model: Usuario,
              as: 'usuario',
              attributes: ['id', 'apellidos'],
              where: { tipo_usuario: 'padre' },
              required: false
            }
          ]
        }
      ]
    });

    const mapaApellidosTutor = {};
    gruposConTutores.forEach(grupo => {
      const tutor = grupo.relacionesUsuarioGrupo?.find(m => m.rol_en_familia === 'padre' && m.usuario);
      if (tutor && tutor.usuario) {
        mapaApellidosTutor[grupo.id] = tutor.usuario.apellidos;
      }
    });

    const grupos = usuarioActualizado.grupos || [];
    const familias = grupos.map(grupo => ({
      id: grupo.id,
      nombre: grupo.nombre,
      descripcion: grupo.descripcion,
      rol: grupo.UsuarioGrupo ? grupo.UsuarioGrupo.rol_en_familia : null,
      apellido_tutor: mapaApellidosTutor[grupo.id] || null
    }));

    res.json({
      success: true,
      message: 'Usuario actualizado exitosamente',
      data: {
        usuario: {
          id: usuarioActualizado.id,
          username: usuarioActualizado.username,
          email: usuarioActualizado.email,
          nombre: usuarioActualizado.nombre,
          apellidos: usuarioActualizado.apellidos,
          tipo_usuario: usuarioActualizado.tipo_usuario,
          fecha_nacimiento: usuarioActualizado.fecha_nacimiento,
          activo: usuarioActualizado.activo,
          createdAt: usuarioActualizado.createdAt,
          familias: familias
        }
      }
    });
  } catch (error) {
    console.error('Error en actualizarUsuario:', error);
    if (error.name === 'SequelizeUniqueConstraintError') {
      return res.status(400).json({
        success: false,
        message: 'El email ya está en uso'
      });
    }
    next(error);
  }
};

const eliminarUsuario = async (req, res, next) => {
  try {
    const { id } = req.params;

    const usuario = await Usuario.findByPk(id);
    if (!usuario) {
      return res.status(404).json({
        success: false,
        message: 'Usuario no encontrado'
      });
    }

    await UsuarioGrupo.destroy({ where: { usuario_id: id } });
    await usuario.destroy();

    res.json({
      success: true,
      message: 'Usuario eliminado exitosamente'
    });
  } catch (error) {
    console.error('Error en eliminarUsuario:', error);
    next(error);
  }
};

module.exports = {
  obtenerTodosUsuarios,
  actualizarUsuario,
  eliminarUsuario
};
