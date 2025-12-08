const sequelize = require('./database');

async function migrateMetaTable() {
  const queryInterface = sequelize.getQueryInterface();
  
  try {
    const [results] = await sequelize.query(`
      SELECT COLUMN_NAME 
      FROM INFORMATION_SCHEMA.COLUMNS 
      WHERE TABLE_SCHEMA = DATABASE() 
      AND TABLE_NAME = 'Metas' 
      AND COLUMN_NAME = 'porcentaje_requerido'
    `, { logging: false });

    if (results.length === 0) {
      await queryInterface.addColumn('Metas', 'porcentaje_requerido', {
        type: sequelize.Sequelize.DECIMAL(5, 2),
        allowNull: true,
        after: 'premio'
      });

      await sequelize.query(`
        UPDATE Metas 
        SET porcentaje_requerido = porcentaje_cumplimiento_requerido 
        WHERE porcentaje_requerido IS NULL
      `, { logging: false });

      await queryInterface.changeColumn('Metas', 'porcentaje_requerido', {
        type: sequelize.Sequelize.DECIMAL(5, 2),
        allowNull: false
      });

      const [fechaInicioExists] = await sequelize.query(`
        SELECT COLUMN_NAME 
        FROM INFORMATION_SCHEMA.COLUMNS 
        WHERE TABLE_SCHEMA = DATABASE() 
        AND TABLE_NAME = 'Metas' 
        AND COLUMN_NAME = 'fecha_inicio'
      `, { logging: false });

      if (fechaInicioExists.length === 0) {
        await queryInterface.addColumn('Metas', 'fecha_inicio', {
          type: sequelize.Sequelize.DATEONLY,
          allowNull: true,
          after: 'porcentaje_requerido'
        });

        await sequelize.query(`
          UPDATE Metas 
          SET fecha_inicio = DATE_SUB(fecha_limite, INTERVAL 7 DAY)
          WHERE fecha_inicio IS NULL
        `, { logging: false });

        await queryInterface.changeColumn('Metas', 'fecha_inicio', {
          type: sequelize.Sequelize.DATEONLY,
        allowNull: false
      });
    }

      const [fechaFinExists] = await sequelize.query(`
        SELECT COLUMN_NAME 
        FROM INFORMATION_SCHEMA.COLUMNS 
        WHERE TABLE_SCHEMA = DATABASE() 
        AND TABLE_NAME = 'Metas' 
        AND COLUMN_NAME = 'fecha_fin'
      `, { logging: false });

      if (fechaFinExists.length === 0) {
        await queryInterface.addColumn('Metas', 'fecha_fin', {
          type: sequelize.Sequelize.DATEONLY,
          allowNull: true,
        after: 'fecha_inicio'
      });

        await sequelize.query(`
          UPDATE Metas 
          SET fecha_fin = fecha_limite
          WHERE fecha_fin IS NULL
        `, { logging: false });

        await queryInterface.changeColumn('Metas', 'fecha_fin', {
          type: sequelize.Sequelize.DATEONLY,
          allowNull: false
        });
      }
    }
  } catch (error) {
    console.error('❌ Error en migración:', error);
    throw error;
  }
}

module.exports = migrateMetaTable;
