const mysql = require('mysql2/promise');
require('dotenv').config();

async function clearDatabaseData() {
  try {
    const dbName = process.env.DB_NAME || 'parentalhelper';
    const dbHost = process.env.DB_HOST || 'localhost';
    const dbPort = process.env.DB_PORT || 3306;
    const dbUser = process.env.DB_USER || 'root';
    const dbPassword = process.env.DB_PASSWORD || '';

    const connection = await mysql.createConnection({
      host: dbHost,
      port: dbPort,
      user: dbUser,
      password: dbPassword,
      database: dbName
    });

    console.log('🧹 Limpiando datos de la base de datos (manteniendo estructura)...');

    await connection.query('SET FOREIGN_KEY_CHECKS = 0');

    const [tables] = await connection.query(`
      SELECT TABLE_NAME 
      FROM information_schema.TABLES 
      WHERE TABLE_SCHEMA = ?
      AND TABLE_TYPE = 'BASE TABLE'
      ORDER BY TABLE_NAME
    `, [dbName]);

    for (const table of tables) {
      const tableName = table.TABLE_NAME;
      await connection.query(`TRUNCATE TABLE \`${tableName}\``);
      console.log(`  ✓ Limpiada tabla: ${tableName}`);
    }

    await connection.query('SET FOREIGN_KEY_CHECKS = 1');

    console.log('✅ Datos de la base de datos limpiados exitosamente (estructura preservada)');

    await connection.end();
    return true;
  } catch (error) {
    console.error('❌ Error al limpiar datos:', error.message);
    throw error;
  }
}

if (require.main === module) {
  clearDatabaseData()
    .then(() => process.exit(0))
    .catch(() => process.exit(1));
}

module.exports = clearDatabaseData;
