const sequelize = require('./database');
const { DataTypes } = require('sequelize');

async function createMetaTable() {
  const queryInterface = sequelize.getQueryInterface();

  const [results] = await sequelize.query(`
    SELECT COUNT(*) as count
    FROM information_schema.tables
    WHERE table_schema = DATABASE()
    AND table_name = 'Metas'
  `, { logging: false });

  if (results[0].count > 0) {
    return;
  }

  await queryInterface.createTable('Metas', {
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
    titulo: {
      type: DataTypes.STRING(200),
      allowNull: false
    },
    premio: {
      type: DataTypes.STRING(200),
      allowNull: false
    },
    porcentaje_requerido: {
      type: DataTypes.DECIMAL(5, 2),
      allowNull: false
    },
    fecha_inicio: {
      type: DataTypes.DATEONLY,
      allowNull: false
    },
    fecha_fin: {
      type: DataTypes.DATEONLY,
      allowNull: false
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

module.exports = createMetaTable;
