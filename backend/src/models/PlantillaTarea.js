const { DataTypes } = require('sequelize');
const sequelize = require('../config/database');

const PlantillaTarea = sequelize.define('PlantillaTarea', {
  id: {
    type: DataTypes.INTEGER,
    primaryKey: true,
    autoIncrement: true
  },
  grupo_familiar_id: {
    type: DataTypes.INTEGER,
    allowNull: false,
    references: {
      model: 'grupos_familiares',
      key: 'id'
    },
    comment: 'ID del grupo familiar al que pertenece la plantilla'
  },
  creado_por: {
    type: DataTypes.INTEGER,
    allowNull: false,
    references: {
      model: 'usuarios',
      key: 'id'
    },
    comment: 'ID del padre que crea la plantilla'
  },
  titulo: {
    type: DataTypes.STRING(200),
    allowNull: false,
    comment: 'Título de la tarea repetitiva (ej: "Hacer la tarea", "Bañarse", "Tender la cama")'
  },
  descripcion: {
    type: DataTypes.TEXT,
    allowNull: true,
    comment: 'Descripción opcional de la tarea'
  },
  duracion_minutos: {
    type: DataTypes.INTEGER,
    allowNull: true,
    comment: 'Duración estimada en minutos'
  },
  activo: {
    type: DataTypes.BOOLEAN,
    defaultValue: true,
    comment: 'Si la plantilla está activa'
  }
}, {
  tableName: 'plantillas_tareas',
  timestamps: true,
  indexes: [
    {
      fields: ['grupo_familiar_id']
    },
    {
      fields: ['creado_por']
    },
    {
      fields: ['activo']
    }
  ]
});

module.exports = PlantillaTarea;








