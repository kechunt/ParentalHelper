const { DataTypes } = require('sequelize');
const sequelize = require('../config/database');

const UsuarioGrupo = sequelize.define('UsuarioGrupo', {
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
  rol_en_familia: {
    type: DataTypes.ENUM('padre', 'hijo'),
    allowNull: false
  }
}, {
  tableName: 'usuario_grupo',
  timestamps: true,
  indexes: [
    {
      unique: true,
      fields: ['usuario_id', 'grupo_familiar_id']
    }
  ]
});

module.exports = UsuarioGrupo;


