const { DataTypes } = require('sequelize');
const sequelize = require('../config/database');

const Logro = sequelize.define('Logro', {
  id: {
    type: DataTypes.INTEGER,
    primaryKey: true,
    autoIncrement: true
  },
  nombre: {
    type: DataTypes.STRING(200),
    allowNull: false,
    comment: 'Nombre del logro'
  },
  descripcion: {
    type: DataTypes.TEXT,
    allowNull: false,
    comment: 'Descripción del logro'
  },
  icono: {
    type: DataTypes.STRING(10),
    allowNull: false,
    defaultValue: '🏆',
    comment: 'Emoji o icono del logro'
  },
  tipo: {
    type: DataTypes.ENUM('racha', 'puntos', 'cumplimiento', 'especial'),
    allowNull: false,
    comment: 'Tipo de logro'
  },
  requisito: {
    type: DataTypes.INTEGER,
    allowNull: false,
    defaultValue: 1,
    comment: 'Valor requerido para desbloquear el logro'
  },
  activo: {
    type: DataTypes.BOOLEAN,
    allowNull: false,
    defaultValue: true,
    comment: 'Si el logro está activo y disponible'
  },
  creado_por: {
    type: DataTypes.INTEGER,
    allowNull: true,
    references: {
      model: 'usuarios',
      key: 'id'
    },
    comment: 'ID del usuario que creó el logro (opcional, para logros personalizados)'
  }
}, {
  tableName: 'logros',
  timestamps: true,
  indexes: [
    {
      fields: ['tipo']
    },
    {
      fields: ['activo']
    },
    {
      fields: ['creado_por']
    }
  ]
});

module.exports = Logro;
