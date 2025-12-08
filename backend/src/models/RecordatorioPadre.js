const { DataTypes } = require('sequelize');
const sequelize = require('../config/database');

const RecordatorioPadre = sequelize.define('RecordatorioPadre', {
  id: {
    type: DataTypes.INTEGER,
    primaryKey: true,
    autoIncrement: true
  },
  padre_id: {
    type: DataTypes.INTEGER,
    allowNull: false,
    references: {
      model: 'usuarios',
      key: 'id'
    }
  },
  hijo_id: {
    type: DataTypes.INTEGER,
    allowNull: false,
    references: {
      model: 'usuarios',
      key: 'id'
    }
  },
  grupo_familiar_id: {
    type: DataTypes.INTEGER,
    allowNull: false,
    references: {
      model: 'grupos_familiares',
      key: 'id'
    }
  },
  mensaje: {
    type: DataTypes.TEXT,
    allowNull: false,
    validate: {
      len: [1, 500]
    }
  },
  activo: {
    type: DataTypes.BOOLEAN,
    defaultValue: true
  }
}, {
  tableName: 'recordatorios_padre',
  timestamps: true,
  indexes: [
    {
      fields: ['padre_id']
    },
    {
      fields: ['hijo_id']
    },
    {
      fields: ['grupo_familiar_id']
    },
    {
      fields: ['hijo_id', 'activo']
    }
  ]
});

module.exports = RecordatorioPadre;
