const { DataTypes } = require('sequelize');
const sequelize = require('../config/database');

const Tarea = sequelize.define('Tarea', {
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
    }
  },
  asignado_a: {
    type: DataTypes.INTEGER,
    allowNull: false,
    references: {
      model: 'usuarios',
      key: 'id'
    },
    comment: 'ID del hijo al que se asigna la tarea'
  },
  creado_por: {
    type: DataTypes.INTEGER,
    allowNull: false,
    references: {
      model: 'usuarios',
      key: 'id'
    },
    comment: 'ID del padre que crea la tarea'
  },
  titulo: {
    type: DataTypes.STRING(200),
    allowNull: false
  },
  descripcion: {
    type: DataTypes.TEXT,
    allowNull: true
  },
  fecha: {
    type: DataTypes.DATEONLY,
    allowNull: false
  },
  hora: {
    type: DataTypes.TIME,
    allowNull: true
  },
  duracion_minutos: {
    type: DataTypes.INTEGER,
    allowNull: true,
    comment: 'Duración estimada en minutos'
  },
  estado: {
    type: DataTypes.ENUM('pendiente', 'realizada', 'no_realizada'),
    defaultValue: 'pendiente'
  },
  comentario_hijo: {
    type: DataTypes.TEXT,
    allowNull: true,
    comment: 'Comentario del hijo cuando marca como no realizada'
  },
  comentario_padre: {
    type: DataTypes.TEXT,
    allowNull: true,
    comment: 'Comentario del padre al aceptar prórroga o revisión'
  },
  fecha_realizacion: {
    type: DataTypes.DATE,
    allowNull: true,
    comment: 'Fecha y hora en que el hijo marcó la tarea como realizada'
  },
  alerta_minutos_antes: {
    type: DataTypes.INTEGER,
    allowNull: true,
    defaultValue: 30,
    comment: 'Minutos antes de la hora programada para enviar alerta (30 o 60)'
  },
  tipo_meta: {
    type: DataTypes.ENUM('diaria', 'semanal'),
    allowNull: true
  },
  plantilla_tarea_id: {
    type: DataTypes.INTEGER,
    allowNull: true,
    references: {
      model: 'plantillas_tareas',
      key: 'id'
    },
    comment: 'ID de la plantilla de tarea si fue creada desde una plantilla repetitiva'
  },
  es_repetitiva: {
    type: DataTypes.BOOLEAN,
    defaultValue: false,
    comment: 'Si esta tarea fue generada automáticamente desde una plantilla repetitiva'
  }
}, {
  tableName: 'tareas',
  timestamps: true,
  indexes: [
    {
      fields: ['plantilla_tarea_id']
    },
    {
      fields: ['es_repetitiva']
    },
    {
      fields: ['fecha', 'estado']
    }
  ]
});

module.exports = Tarea;

