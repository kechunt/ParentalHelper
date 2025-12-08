const { DataTypes } = require('sequelize');
const sequelize = require('../config/database');

const SolicitudRevision = sequelize.define('SolicitudRevision', {
  id: {
    type: DataTypes.INTEGER,
    primaryKey: true,
    autoIncrement: true
  },
  tarea_id: {
    type: DataTypes.INTEGER,
    allowNull: false,
    references: {
      model: 'Tareas',
      key: 'id'
    }
  },
  hijo_id: {
    type: DataTypes.INTEGER,
    allowNull: false,
    references: {
      model: 'Usuarios',
      key: 'id'
    }
  },
  nuevo_estado: {
    type: DataTypes.ENUM('realizada', 'no_realizada'),
    allowNull: false
  },
  justificacion: {
    type: DataTypes.TEXT,
    allowNull: false
  },
  estado: {
    type: DataTypes.ENUM('pendiente', 'aceptada', 'denegada'),
    defaultValue: 'pendiente',
    allowNull: false
  },
  comentario_padre: {
    type: DataTypes.TEXT,
    allowNull: true
  }
}, {
  tableName: 'SolicitudesRevision',
  timestamps: true,
  underscored: false
});

module.exports = SolicitudRevision;
