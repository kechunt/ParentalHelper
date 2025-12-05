const { DataTypes } = require('sequelize');
const sequelize = require('../config/database');

const GrupoFamiliar = sequelize.define('GrupoFamiliar', {
  id: {
    type: DataTypes.INTEGER,
    primaryKey: true,
    autoIncrement: true
  },
  nombre: {
    type: DataTypes.STRING(100),
    allowNull: false
  },
  descripcion: {
    type: DataTypes.TEXT,
    allowNull: true
  }
}, {
  tableName: 'grupos_familiares',
  timestamps: true
});

module.exports = GrupoFamiliar;


