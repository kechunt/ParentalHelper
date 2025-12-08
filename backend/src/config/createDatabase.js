const mysql = require('mysql2/promise');
require('dotenv').config();

async function createDatabase() {
  try {
    const connection = await mysql.createConnection({
      host: process.env.DB_HOST || 'localhost',
      port: process.env.DB_PORT || 3306,
      user: process.env.DB_USER || 'root',
      password: process.env.DB_PASSWORD || ''
    });

    const dbName = process.env.DB_NAME || 'parentalhelper';
    
    await connection.query(`CREATE DATABASE IF NOT EXISTS \`${dbName}\` CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci`);
    
    await connection.end();
    return true;
  } catch (error) {
    console.error('❌ Error al crear la base de datos:', error.message);
    return false;
  }
}

if (require.main === module) {
  createDatabase().then(() => process.exit(0)).catch(() => process.exit(1));
}

module.exports = createDatabase;


