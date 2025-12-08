const { sequelize } = require('../models');
const { QueryTypes } = require('sequelize');

async function createRecordatorioPadreTable() {
  try {
    await sequelize.authenticate();

    await sequelize.query(`
      CREATE TABLE IF NOT EXISTS recordatorios_padre (
        id INT AUTO_INCREMENT PRIMARY KEY,
        padre_id INT NOT NULL,
        hijo_id INT NOT NULL,
        grupo_familiar_id INT NOT NULL,
        mensaje TEXT NOT NULL,
        activo BOOLEAN DEFAULT TRUE,
        createdAt DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
        updatedAt DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
        INDEX idx_padre (padre_id),
        INDEX idx_hijo (hijo_id),
        INDEX idx_grupo (grupo_familiar_id),
        INDEX idx_hijo_activo (hijo_id, activo),
        FOREIGN KEY (padre_id) REFERENCES usuarios(id) ON DELETE CASCADE,
        FOREIGN KEY (hijo_id) REFERENCES usuarios(id) ON DELETE CASCADE,
        FOREIGN KEY (grupo_familiar_id) REFERENCES grupos_familiares(id) ON DELETE CASCADE
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
    `, { type: QueryTypes.RAW });
  } catch (error) {
    console.error('❌ Error al crear tabla recordatorios_padre:', error);
    throw error;
  }
}

if (require.main === module) {
  createRecordatorioPadreTable()
    .then(() => {
      process.exit(0);
    })
    .catch((error) => {
      console.error('❌ Error:', error);
      process.exit(1);
    });
}

module.exports = createRecordatorioPadreTable;
