const { DataTypes } = require('sequelize');
const sequelize = require('../config/database');

const SolicitudProrroga = sequelize.define('SolicitudProrroga', {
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
  nueva_fecha: {
    type: DataTypes.DATEONLY,
    allowNull: true
  },
  nueva_hora: {
    type: DataTypes.TIME,
    allowNull: true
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
  tableName: 'SolicitudesProrroga',
  timestamps: true,
  underscored: false
});

module.exports = SolicitudProrroga;
