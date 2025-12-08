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
const SolicitudProrroga = require('./SolicitudProrroga');
const SolicitudRevision = require('./SolicitudRevision');
const Meta = require('./Meta');
const RecordatorioPadre = require('./RecordatorioPadre');
const NotificacionVista = require('./NotificacionVista');
const Logro = require('./Logro');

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

GrupoFamiliar.hasMany(UsuarioGrupo, {
  foreignKey: 'grupo_familiar_id',
  as: 'relacionesUsuarioGrupo'
});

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

RefreshToken.belongsTo(Usuario, {
  foreignKey: 'usuario_id',
  as: 'usuario'
});

Usuario.hasMany(RefreshToken, {
  foreignKey: 'usuario_id',
  as: 'refreshTokens'
});

PasswordReset.belongsTo(Usuario, {
  foreignKey: 'usuario_id',
  as: 'usuario'
});

Usuario.hasMany(PasswordReset, {
  foreignKey: 'usuario_id',
  as: 'passwordResets'
});

Auditoria.belongsTo(Usuario, {
  foreignKey: 'usuario_id',
  as: 'usuario'
});

Usuario.hasMany(Auditoria, {
  foreignKey: 'usuario_id',
  as: 'auditoria'
});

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

Tarea.belongsTo(PlantillaTarea, {
  foreignKey: 'plantilla_tarea_id',
  as: 'plantilla'
});

PlantillaTarea.hasMany(Tarea, {
  foreignKey: 'plantilla_tarea_id',
  as: 'tareasGeneradas'
});

SolicitudProrroga.belongsTo(Tarea, {
  foreignKey: 'tarea_id',
  as: 'tarea'
});

SolicitudProrroga.belongsTo(Usuario, {
  foreignKey: 'hijo_id',
  as: 'hijo'
});

Tarea.hasMany(SolicitudProrroga, {
  foreignKey: 'tarea_id',
  as: 'solicitudesProrroga'
});

Usuario.hasMany(SolicitudProrroga, {
  foreignKey: 'hijo_id',
  as: 'solicitudesProrroga'
});

SolicitudRevision.belongsTo(Tarea, {
  foreignKey: 'tarea_id',
  as: 'tarea'
});

SolicitudRevision.belongsTo(Usuario, {
  foreignKey: 'hijo_id',
  as: 'hijo'
});

Tarea.hasMany(SolicitudRevision, {
  foreignKey: 'tarea_id',
  as: 'solicitudesRevision'
});

Usuario.hasMany(SolicitudRevision, {
  foreignKey: 'hijo_id',
  as: 'solicitudesRevision'
});

Meta.belongsTo(Usuario, {
  foreignKey: 'hijo_id',
  as: 'hijo'
});

Meta.belongsTo(GrupoFamiliar, {
  foreignKey: 'grupo_familiar_id',
  as: 'grupo'
});

Usuario.hasMany(Meta, {
  foreignKey: 'hijo_id',
  as: 'metas'
});

GrupoFamiliar.hasMany(Meta, {
  foreignKey: 'grupo_familiar_id',
  as: 'metas'
});

RecordatorioPadre.belongsTo(Usuario, {
  foreignKey: 'padre_id',
  as: 'padre'
});

RecordatorioPadre.belongsTo(Usuario, {
  foreignKey: 'hijo_id',
  as: 'hijo'
});

RecordatorioPadre.belongsTo(GrupoFamiliar, {
  foreignKey: 'grupo_familiar_id',
  as: 'grupo'
});

Usuario.hasMany(RecordatorioPadre, {
  foreignKey: 'padre_id',
  as: 'recordatoriosCreados'
});

Usuario.hasMany(RecordatorioPadre, {
  foreignKey: 'hijo_id',
  as: 'recordatoriosRecibidos'
});

GrupoFamiliar.hasMany(RecordatorioPadre, {
  foreignKey: 'grupo_familiar_id',
  as: 'recordatorios'
});

NotificacionVista.belongsTo(Usuario, {
  foreignKey: 'usuario_id',
  as: 'usuario'
});

Usuario.hasMany(NotificacionVista, {
  foreignKey: 'usuario_id',
  as: 'notificacionesVistas'
});

Logro.belongsTo(Usuario, {
  foreignKey: 'creado_por',
  as: 'creador'
});

Usuario.hasMany(Logro, {
  foreignKey: 'creado_por',
  as: 'logrosCreados'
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
  AsignacionPlantillaTarea,
  SolicitudProrroga,
  SolicitudRevision,
  Meta,
  RecordatorioPadre,
  NotificacionVista,
  Logro
};
