const { DataTypes } = require('sequelize');
const sequelize = require('../config/database');

const Auditoria = sequelize.define('Auditoria', {
  id: {
    type: DataTypes.INTEGER,
    primaryKey: true,
    autoIncrement: true
  },
  usuario_id: {
    type: DataTypes.INTEGER,
    allowNull: true,
    references: {
      model: 'usuarios',
      key: 'id'
    }
  },
  accion: {
    type: DataTypes.STRING(100),
    allowNull: false
  },
  tabla_afectada: {
    type: DataTypes.STRING(50),
    allowNull: true
  },
  registro_id: {
    type: DataTypes.INTEGER,
    allowNull: true
  },
  datos_anteriores: {
    type: DataTypes.JSON,
    allowNull: true
  },
  datos_nuevos: {
    type: DataTypes.JSON,
    allowNull: true
  },
  ip_address: {
    type: DataTypes.STRING(45),
    allowNull: true
  },
  user_agent: {
    type: DataTypes.TEXT,
    allowNull: true
  }
}, {
  tableName: 'auditoria',
  timestamps: true,
  indexes: [
    {
      fields: ['usuario_id']
    },
    {
      fields: ['tabla_afectada', 'registro_id']
    }
  ]
});

module.exports = Auditoria;

