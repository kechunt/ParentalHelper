const { DataTypes } = require('sequelize');
const sequelize = require('../config/database');

const Meta = sequelize.define('Meta', {
  id: {
    type: DataTypes.INTEGER,
    primaryKey: true,
    autoIncrement: true
  },
  grupo_familiar_id: {
    type: DataTypes.INTEGER,
    allowNull: false,
    references: {
      model: 'GruposFamiliares',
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
  creado_por: {
    type: DataTypes.INTEGER,
    allowNull: false,
    references: {
      model: 'Usuarios',
      key: 'id'
    }
  },
  titulo: {
    type: DataTypes.STRING(200),
    allowNull: false
  },
  premio: {
    type: DataTypes.TEXT,
    allowNull: false
  },
  porcentaje_cumplimiento_requerido: {
    type: DataTypes.DECIMAL(5, 2),
    allowNull: false,
    field: 'porcentaje_cumplimiento_requerido'
  },
  porcentaje_requerido: {
    type: DataTypes.VIRTUAL,
    get() {
      return this.porcentaje_cumplimiento_requerido;
    },
    set(value) {
      // Solo establecer si el valor existe y no estamos en modo creación directa
      if (value !== undefined && value !== null) {
        this.setDataValue('porcentaje_cumplimiento_requerido', value);
      }
    }
  },
  fecha_limite: {
    type: DataTypes.DATEONLY,
    allowNull: false,
    field: 'fecha_limite'
  },
  fecha_inicio: {
    type: DataTypes.DATEONLY,
    allowNull: true,
    field: 'fecha_inicio'
  },
  fecha_fin: {
    type: DataTypes.VIRTUAL,
    get() {
      return this.fecha_limite || this.getDataValue('fecha_fin');
    },
    set(value) {
      this.setDataValue('fecha_limite', value);
    }
  },
  cumplida: {
    type: DataTypes.BOOLEAN,
    defaultValue: false
  },
  fecha_cumplimiento: {
    type: DataTypes.DATE,
    allowNull: true
  },
  activa: {
    type: DataTypes.BOOLEAN,
    defaultValue: true
  }
}, {
  tableName: 'Metas',
  timestamps: true,
  underscored: false
});

module.exports = Meta;
