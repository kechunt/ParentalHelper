const sequelize = require('./database');
const { DataTypes } = require('sequelize');

async function createSolicitudRevisionTable() {
  const queryInterface = sequelize.getQueryInterface();

  const [results] = await sequelize.query(`
    SELECT COUNT(*) as count
    FROM information_schema.tables
    WHERE table_schema = DATABASE()
    AND table_name = 'SolicitudesRevision'
  `, { logging: false });

  if (results[0].count > 0) {
    return;
  }

  await queryInterface.createTable('SolicitudesRevision', {
    id: {
      type: DataTypes.INTEGER,
      primaryKey: true,
      autoIncrement: true
    },
    tarea_id: {
      type: DataTypes.INTEGER,
      allowNull: false,
      references: {
        model: 'Tareas',
        key: 'id'
      },
      onUpdate: 'CASCADE',
      onDelete: 'CASCADE'
    },
    hijo_id: {
      type: DataTypes.INTEGER,
      allowNull: false,
      references: {
        model: 'Usuarios',
        key: 'id'
      },
      onUpdate: 'CASCADE',
      onDelete: 'CASCADE'
    },
    nuevo_estado: {
      type: DataTypes.ENUM('realizada', 'no_realizada'),
      allowNull: false
    },
    justificacion: {
      type: DataTypes.TEXT,
      allowNull: false
    },
    estado: {
      type: DataTypes.ENUM('pendiente', 'aceptada', 'denegada'),
      defaultValue: 'pendiente',
      allowNull: false
    },
    comentario_padre: {
      type: DataTypes.TEXT,
      allowNull: true
    },
    createdAt: {
      type: DataTypes.DATE,
      allowNull: false,
      defaultValue: DataTypes.NOW
    },
    updatedAt: {
      type: DataTypes.DATE,
      allowNull: false,
      defaultValue: DataTypes.NOW
    }
  });
}

module.exports = createSolicitudRevisionTable;
