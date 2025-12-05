const { DataTypes } = require('sequelize');
const sequelize = require('../config/database');

const AsignacionPlantillaTarea = sequelize.define('AsignacionPlantillaTarea', {
  id: {
    type: DataTypes.INTEGER,
    primaryKey: true,
    autoIncrement: true
  },
  plantilla_tarea_id: {
    type: DataTypes.INTEGER,
    allowNull: false,
    references: {
      model: 'plantillas_tareas',
      key: 'id'
    },
    comment: 'ID de la plantilla de tarea'
  },
  asignado_a: {
    type: DataTypes.INTEGER,
    allowNull: false,
    references: {
      model: 'usuarios',
      key: 'id'
    },
    comment: 'ID del hijo al que se asigna esta plantilla'
  },
  hora: {
    type: DataTypes.TIME,
    allowNull: true,
    comment: 'Hora a la que se debe realizar la tarea (HH:mm)'
  },
  lunes: {
    type: DataTypes.BOOLEAN,
    defaultValue: false,
    comment: 'Si la tarea se asigna los lunes'
  },
  martes: {
    type: DataTypes.BOOLEAN,
    defaultValue: false,
    comment: 'Si la tarea se asigna los martes'
  },
  miercoles: {
    type: DataTypes.BOOLEAN,
    defaultValue: false,
    comment: 'Si la tarea se asigna los miércoles'
  },
  jueves: {
    type: DataTypes.BOOLEAN,
    defaultValue: false,
    comment: 'Si la tarea se asigna los jueves'
  },
  viernes: {
    type: DataTypes.BOOLEAN,
    defaultValue: false,
    comment: 'Si la tarea se asigna los viernes'
  },
  sabado: {
    type: DataTypes.BOOLEAN,
    defaultValue: false,
    comment: 'Si la tarea se asigna los sábados'
  },
  domingo: {
    type: DataTypes.BOOLEAN,
    defaultValue: false,
    comment: 'Si la tarea se asigna los domingos'
  },
  activo: {
    type: DataTypes.BOOLEAN,
    defaultValue: true,
    comment: 'Si la asignación está activa'
  }
}, {
  tableName: 'asignaciones_plantillas_tareas',
  timestamps: true,
  indexes: [
    {
      fields: ['plantilla_tarea_id']
    },
    {
      fields: ['asignado_a']
    },
    {
      fields: ['activo']
    },
    {
      unique: true,
      fields: ['plantilla_tarea_id', 'asignado_a'],
      name: 'unique_plantilla_asignado'
    }
  ]
});

module.exports = AsignacionPlantillaTarea;








