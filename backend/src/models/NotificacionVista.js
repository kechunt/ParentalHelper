const { DataTypes } = require('sequelize');
const sequelize = require('../config/database');

const NotificacionVista = sequelize.define('NotificacionVista', {
  id: {
    type: DataTypes.INTEGER,
    primaryKey: true,
    autoIncrement: true
  },
  usuario_id: {
    type: DataTypes.INTEGER,
    allowNull: false,
    references: {
      model: 'usuarios',
      key: 'id'
    },
    comment: 'ID del usuario que vio la notificación'
  },
  tipo_notificacion: {
    type: DataTypes.ENUM('solicitud_prorroga', 'solicitud_revision', 'tarea_proxima'),
    allowNull: false,
    comment: 'Tipo de notificación'
  },
  referencia_id: {
    type: DataTypes.INTEGER,
    allowNull: false,
    comment: 'ID de la solicitud o tarea relacionada'
  },
  fecha_hora_referencia: {
    type: DataTypes.STRING(50),
    allowNull: true,
    comment: 'Fecha/hora de referencia para tareas próximas (formato: YYYY-MM-DD_HH:mm)'
  },
  fecha_vista: {
    type: DataTypes.DATEONLY,
    allowNull: false,
    defaultValue: DataTypes.NOW,
    comment: 'Fecha en que se vio la notificación'
  }
}, {
  tableName: 'notificaciones_vistas',
  timestamps: true,
  indexes: [
    {
      fields: ['usuario_id', 'tipo_notificacion']
    },
    {
      fields: ['fecha_vista']
    },
    {
      fields: ['usuario_id', 'tipo_notificacion', 'referencia_id']
    }
  ]
});

module.exports = NotificacionVista;
