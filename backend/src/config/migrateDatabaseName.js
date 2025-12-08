const mysql = require('mysql2/promise');
const { exec } = require('child_process');
const util = require('util');
const fs = require('fs').promises;
const path = require('path');
require('dotenv').config();

const execPromise = util.promisify(exec);

async function migrateDatabaseName() {
  try {
    const oldDbName = 'Loktarogar';
    const newDbName = 'parentalhelper';
    const dbHost = process.env.DB_HOST || 'localhost';
    const dbPort = process.env.DB_PORT || 3306;
    const dbUser = process.env.DB_USER || 'root';
    const dbPassword = process.env.DB_PASSWORD || '';

    console.log('🔄 Migrando base de datos...');
    console.log(`   De: ${oldDbName}`);
    console.log(`   A: ${newDbName}`);
    console.log('');

    const connection = await mysql.createConnection({
      host: dbHost,
      port: dbPort,
      user: dbUser,
      password: dbPassword
    });

    const [oldDbExists] = await connection.query(`
      SELECT SCHEMA_NAME 
      FROM information_schema.SCHEMATA 
      WHERE SCHEMA_NAME = ?
    `, [oldDbName]);

    if (oldDbExists.length === 0) {
      console.log(`⚠️  La base de datos '${oldDbName}' no existe.`);
      
      const [newDbExists] = await connection.query(`
        SELECT SCHEMA_NAME 
        FROM information_schema.SCHEMATA 
        WHERE SCHEMA_NAME = ?
      `, [newDbName]);

      if (newDbExists.length > 0) {
        console.log(`✅ La base de datos '${newDbName}' ya existe.`);
        await connection.end();
        return true;
      } else {
        console.log(`📦 Creando nueva base de datos '${newDbName}'...`);
        await connection.query(`CREATE DATABASE IF NOT EXISTS \`${newDbName}\` CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci`);
        console.log(`✅ Base de datos '${newDbName}' creada exitosamente.`);
        await connection.end();
        return true;
      }
    }

    const [newDbExists] = await connection.query(`
      SELECT SCHEMA_NAME 
      FROM information_schema.SCHEMATA 
      WHERE SCHEMA_NAME = ?
    `, [newDbName]);

    if (newDbExists.length > 0) {
      console.log(`⚠️  La base de datos '${newDbName}' ya existe.`);
      console.log(`💡 Si deseas migrar, primero elimina '${newDbName}' o usa un nombre diferente.`);
      await connection.end();
      return false;
    }

    console.log(`📦 Creando nueva base de datos '${newDbName}'...`);
    await connection.query(`CREATE DATABASE IF NOT EXISTS \`${newDbName}\` CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci`);
    await connection.end();

    console.log(`📦 Creando respaldo de '${oldDbName}'...`);
    const backupFile = path.join(__dirname, '..', '..', `backup_${oldDbName}_${Date.now()}.sql`);
    
    const passwordArg = dbPassword ? `-p${dbPassword}` : '';
    const mysqldumpCmd = `mysqldump -h ${dbHost} -P ${dbPort} -u ${dbUser} ${passwordArg} ${oldDbName} > "${backupFile}"`;
    
    try {
      await execPromise(mysqldumpCmd);
      console.log(`✅ Respaldo creado: ${backupFile}`);
    } catch (error) {
      console.error('❌ Error al crear respaldo:', error.message);
      console.log('💡 Intenta crear el respaldo manualmente:');
      console.log(`   mysqldump -h ${dbHost} -P ${dbPort} -u ${dbUser} -p ${oldDbName} > backup.sql`);
      return false;
    }

    console.log(`📥 Importando datos a '${newDbName}'...`);
    const mysqlCmd = `mysql -h ${dbHost} -P ${dbPort} -u ${dbUser} ${passwordArg} ${newDbName} < "${backupFile}"`;
    
    try {
      await execPromise(mysqlCmd);
      console.log(`✅ Datos importados exitosamente a '${newDbName}'.`);
    } catch (error) {
      console.error('❌ Error al importar datos:', error.message);
      console.log('💡 Intenta importar manualmente:');
      console.log(`   mysql -h ${dbHost} -P ${dbPort} -u ${dbUser} -p ${newDbName} < "${backupFile}"`);
      return false;
    }

    console.log('');
    console.log('✅ Migración completada exitosamente!');
    console.log('');
    console.log('📝 El archivo .env ya fue actualizado con DB_NAME=parentalhelper');
    console.log('');
    console.log('💡 Opcional: Puedes eliminar la base de datos antigua:');
    console.log(`   mysql -h ${dbHost} -P ${dbPort} -u ${dbUser} -p -e "DROP DATABASE ${oldDbName}"`);
    
    return true;
  } catch (error) {
    console.error('❌ Error en la migración:', error.message);
    throw error;
  }
}

if (require.main === module) {
  migrateDatabaseName()
    .then((success) => {
      process.exit(success ? 0 : 1);
    })
    .catch(() => process.exit(1));
}

module.exports = migrateDatabaseName;
