const { DataTypes } = require('sequelize');
const sequelize = require('../config/database');

const CodigoInvitacion = sequelize.define('CodigoInvitacion', {
  id: {
    type: DataTypes.INTEGER,
    primaryKey: true,
    autoIncrement: true
  },
  codigo: {
    type: DataTypes.STRING(10),
    allowNull: false,
    unique: true,
    comment: 'Código único de invitación'
  },
  padre_id: {
    type: DataTypes.INTEGER,
    allowNull: false,
    references: {
      model: 'usuarios',
      key: 'id'
    },
    comment: 'ID del padre que genera el código'
  },
  tipo: {
    type: DataTypes.ENUM('hijo', 'pareja'),
    allowNull: false,
    defaultValue: 'hijo',
    comment: 'Tipo de invitación'
  },
  usado: {
    type: DataTypes.BOOLEAN,
    defaultValue: false,
    comment: 'Si el código ya fue utilizado'
  },
  usado_por: {
    type: DataTypes.INTEGER,
    allowNull: true,
    references: {
      model: 'usuarios',
      key: 'id'
    },
    comment: 'ID del usuario que usó el código'
  },
  fecha_uso: {
    type: DataTypes.DATE,
    allowNull: true,
    comment: 'Fecha en que se usó el código'
  },
  expiracion: {
    type: DataTypes.DATE,
    allowNull: false,
    comment: 'Fecha de expiración del código'
  },
  activo: {
    type: DataTypes.BOOLEAN,
    defaultValue: true,
    comment: 'Si el código está activo (puede ser revocado)'
  }
}, {
  tableName: 'codigos_invitacion',
  timestamps: true,
  indexes: [
    {
      unique: true,
      fields: ['codigo']
    },
    {
      fields: ['padre_id']
    },
    {
      fields: ['codigo', 'usado', 'activo']
    }
  ]
});

module.exports = CodigoInvitacion;













