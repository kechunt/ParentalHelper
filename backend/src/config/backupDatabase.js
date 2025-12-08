const mysql = require('mysql2/promise');
const fs = require('fs').promises;
const path = require('path');
require('dotenv').config();

async function backupDatabase(filename) {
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
      password: dbPassword
    });

    console.log(`📦 Creando respaldo: ${filename}...`);

    const [tables] = await connection.query(`
      SELECT TABLE_NAME 
      FROM information_schema.TABLES 
      WHERE TABLE_SCHEMA = ?
      ORDER BY TABLE_NAME
    `, [dbName]);

    let backupContent = `-- Respaldo de base de datos: ${dbName}\n`;
    backupContent += `-- Fecha: ${new Date().toISOString()}\n\n`;
    backupContent += `USE \`${dbName}\`;\n\n`;
    backupContent += `SET FOREIGN_KEY_CHECKS=0;\n\n`;

    for (const table of tables) {
      const tableName = table.TABLE_NAME;
      
      const [createTable] = await connection.query(`
        SHOW CREATE TABLE \`${dbName}\`.\`${tableName}\`
      `);
      
      backupContent += `-- Estructura de tabla: ${tableName}\n`;
      backupContent += `DROP TABLE IF EXISTS \`${tableName}\`;\n`;
      backupContent += `${createTable[0]['Create Table']};\n\n`;

      const [rows] = await connection.query(`SELECT * FROM \`${dbName}\`.\`${tableName}\``);
      
      if (rows.length > 0) {
        backupContent += `-- Datos de tabla: ${tableName}\n`;
        backupContent += `LOCK TABLES \`${tableName}\` WRITE;\n`;
        
        for (const row of rows) {
          const columns = Object.keys(row).map(col => `\`${col}\``).join(', ');
          const values = Object.values(row).map(val => {
            if (val === null) return 'NULL';
            if (typeof val === 'string') return `'${val.replace(/'/g, "''")}'`;
            if (val instanceof Date) return `'${val.toISOString().slice(0, 19).replace('T', ' ')}'`;
            return val;
          }).join(', ');
          
          backupContent += `INSERT INTO \`${tableName}\` (${columns}) VALUES (${values});\n`;
        }
        
        backupContent += `UNLOCK TABLES;\n\n`;
      }
    }

    backupContent += `SET FOREIGN_KEY_CHECKS=1;\n`;

    const backupPath = path.join(__dirname, '..', '..', filename);
    await fs.writeFile(backupPath, backupContent, 'utf8');

    console.log(`✅ Respaldo creado exitosamente: ${backupPath}`);

    await connection.end();
    return backupPath;
  } catch (error) {
    console.error('❌ Error al crear respaldo:', error.message);
    throw error;
  }
}

if (require.main === module) {
  const filename = process.argv[2] || 'backup.sql';
  backupDatabase(filename)
    .then(() => process.exit(0))
    .catch(() => process.exit(1));
}

module.exports = backupDatabase;
