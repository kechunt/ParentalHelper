/**
 * Script para agregar la columna username a la tabla usuarios si no existe
 * Ejecutar: node src/config/addUsernameColumn.js
 */

const { sequelize } = require('../models');

async function addUsernameColumn() {
  try {
    console.log('🔧 Verificando columna username en tabla usuarios...\n');

    await sequelize.authenticate();
    console.log('✅ Conexión a la base de datos establecida.\n');

    // Verificar si la columna existe
    const [results] = await sequelize.query(`
      SELECT COLUMN_NAME 
      FROM INFORMATION_SCHEMA.COLUMNS 
      WHERE TABLE_SCHEMA = DATABASE() 
      AND TABLE_NAME = 'usuarios' 
      AND COLUMN_NAME = 'username'
    `);

    if (results.length > 0) {
      console.log('✅ La columna username ya existe en la tabla usuarios.');
      console.log('ℹ️  No se requiere ninguna acción.\n');
    } else {
      console.log('📝 Agregando columna username a la tabla usuarios...');
      
      await sequelize.query(`
        ALTER TABLE usuarios 
        ADD COLUMN username VARCHAR(50) NULL UNIQUE 
        AFTER id,
        ADD INDEX idx_username (username)
      `);

      console.log('✅ Columna username agregada exitosamente.\n');
    }

    // Verificar estructura final
    const [columns] = await sequelize.query(`
      SELECT COLUMN_NAME, DATA_TYPE, IS_NULLABLE, COLUMN_KEY
      FROM INFORMATION_SCHEMA.COLUMNS 
      WHERE TABLE_SCHEMA = DATABASE() 
      AND TABLE_NAME = 'usuarios' 
      AND COLUMN_NAME IN ('id', 'username', 'email')
      ORDER BY ORDINAL_POSITION
    `);

    console.log('📊 Estructura de la tabla usuarios:');
    columns.forEach(col => {
      console.log(`   - ${col.COLUMN_NAME}: ${col.DATA_TYPE} (${col.IS_NULLABLE === 'YES' ? 'NULL' : 'NOT NULL'}) ${col.COLUMN_KEY ? `[${col.COLUMN_KEY}]` : ''}`);
    });
    console.log('');

    process.exit(0);
  } catch (error) {
    console.error('❌ Error al agregar columna username:', error.message);
    process.exit(1);
  }
}

// Ejecutar si se llama directamente
if (require.main === module) {
  addUsernameColumn();
}

module.exports = addUsernameColumn;

