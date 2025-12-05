const mysql = require('mysql2/promise');
require('dotenv').config();

async function createDatabase() {
  try {
    // Conectar sin especificar base de datos
    const connection = await mysql.createConnection({
      host: process.env.DB_HOST || 'localhost',
      port: process.env.DB_PORT || 3306,
      user: process.env.DB_USER || 'root',
      password: process.env.DB_PASSWORD || ''
    });

    const dbName = process.env.DB_NAME || 'control_parental';
    
    // Crear base de datos si no existe
    await connection.query(`CREATE DATABASE IF NOT EXISTS \`${dbName}\` CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci`);
    console.log(`✅ Base de datos '${dbName}' creada o ya existe.`);
    
    await connection.end();
    return true;
  } catch (error) {
    console.error('❌ Error al crear la base de datos:', error.message);
    return false;
  }
}

// Ejecutar si se llama directamente
if (require.main === module) {
  createDatabase().then(() => process.exit(0)).catch(() => process.exit(1));
}

module.exports = createDatabase;


