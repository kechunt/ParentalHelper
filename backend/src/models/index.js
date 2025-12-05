const sequelize = require('../config/database');
const Usuario = require('./Usuario');
const GrupoFamiliar = require('./GrupoFamiliar');
const UsuarioGrupo = require('./UsuarioGrupo');
const Tarea = require('./Tarea');
const RefreshToken = require('./RefreshToken');
const PasswordReset = require('./PasswordReset');
const Auditoria = require('./Auditoria');
const CodigoInvitacion = require('./CodigoInvitacion');
const PlantillaTarea = require('./PlantillaTarea');
const AsignacionPlantillaTarea = require('./AsignacionPlantillaTarea');

// Definir relaciones
Usuario.belongsToMany(GrupoFamiliar, {
  through: UsuarioGrupo,
  foreignKey: 'usuario_id',
  otherKey: 'grupo_familiar_id',
  as: 'grupos'
});

GrupoFamiliar.belongsToMany(Usuario, {
  through: UsuarioGrupo,
  foreignKey: 'grupo_familiar_id',
  otherKey: 'usuario_id',
  as: 'miembros'
});

// Relaciones para UsuarioGrupo
UsuarioGrupo.belongsTo(Usuario, {
  foreignKey: 'usuario_id',
  as: 'usuario'
});

UsuarioGrupo.belongsTo(GrupoFamiliar, {
  foreignKey: 'grupo_familiar_id',
  as: 'GrupoFamiliar'
});

Tarea.belongsTo(GrupoFamiliar, {
  foreignKey: 'grupo_familiar_id',
  as: 'grupo'
});

Tarea.belongsTo(Usuario, {
  foreignKey: 'asignado_a',
  as: 'hijo'
});

Tarea.belongsTo(Usuario, {
  foreignKey: 'creado_por',
  as: 'creador'
});

GrupoFamiliar.hasMany(Tarea, {
  foreignKey: 'grupo_familiar_id',
  as: 'tareas'
});

Usuario.hasMany(Tarea, {
  foreignKey: 'asignado_a',
  as: 'tareasAsignadas'
});

Usuario.hasMany(Tarea, {
  foreignKey: 'creado_por',
  as: 'tareasCreadas'
});

// Relaciones para RefreshToken
RefreshToken.belongsTo(Usuario, {
  foreignKey: 'usuario_id',
  as: 'usuario'
});

Usuario.hasMany(RefreshToken, {
  foreignKey: 'usuario_id',
  as: 'refreshTokens'
});

// Relaciones para PasswordReset
PasswordReset.belongsTo(Usuario, {
  foreignKey: 'usuario_id',
  as: 'usuario'
});

Usuario.hasMany(PasswordReset, {
  foreignKey: 'usuario_id',
  as: 'passwordResets'
});

// Relaciones para Auditoria
Auditoria.belongsTo(Usuario, {
  foreignKey: 'usuario_id',
  as: 'usuario'
});

Usuario.hasMany(Auditoria, {
  foreignKey: 'usuario_id',
  as: 'auditoria'
});

// Relaciones para CodigoInvitacion
CodigoInvitacion.belongsTo(Usuario, {
  foreignKey: 'padre_id',
  as: 'padre'
});

CodigoInvitacion.belongsTo(Usuario, {
  foreignKey: 'usado_por',
  as: 'usadoPor'
});

Usuario.hasMany(CodigoInvitacion, {
  foreignKey: 'padre_id',
  as: 'codigosGenerados'
});

Usuario.hasMany(CodigoInvitacion, {
  foreignKey: 'usado_por',
  as: 'codigosUsados'
});

// Relaciones para PlantillaTarea
PlantillaTarea.belongsTo(GrupoFamiliar, {
  foreignKey: 'grupo_familiar_id',
  as: 'grupo'
});

PlantillaTarea.belongsTo(Usuario, {
  foreignKey: 'creado_por',
  as: 'creador'
});

GrupoFamiliar.hasMany(PlantillaTarea, {
  foreignKey: 'grupo_familiar_id',
  as: 'plantillas'
});

Usuario.hasMany(PlantillaTarea, {
  foreignKey: 'creado_por',
  as: 'plantillasCreadas'
});

// Relaciones para AsignacionPlantillaTarea
AsignacionPlantillaTarea.belongsTo(PlantillaTarea, {
  foreignKey: 'plantilla_tarea_id',
  as: 'plantilla'
});

AsignacionPlantillaTarea.belongsTo(Usuario, {
  foreignKey: 'asignado_a',
  as: 'hijo'
});

PlantillaTarea.hasMany(AsignacionPlantillaTarea, {
  foreignKey: 'plantilla_tarea_id',
  as: 'asignaciones'
});

Usuario.hasMany(AsignacionPlantillaTarea, {
  foreignKey: 'asignado_a',
  as: 'asignacionesPlantillas'
});

// Relación entre Tarea y PlantillaTarea
Tarea.belongsTo(PlantillaTarea, {
  foreignKey: 'plantilla_tarea_id',
  as: 'plantilla'
});

PlantillaTarea.hasMany(Tarea, {
  foreignKey: 'plantilla_tarea_id',
  as: 'tareasGeneradas'
});

module.exports = {
  sequelize,
  Usuario,
  GrupoFamiliar,
  UsuarioGrupo,
  Tarea,
  RefreshToken,
  PasswordReset,
  Auditoria,
  CodigoInvitacion,
  PlantillaTarea,
  AsignacionPlantillaTarea
};
