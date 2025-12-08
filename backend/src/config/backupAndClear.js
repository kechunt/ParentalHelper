const backupDatabase = require('./backupDatabase');
const clearDatabaseData = require('./clearDatabaseData');

async function backupAndClear() {
  try {
    console.log('='.repeat(60));
    console.log('🔄 Iniciando proceso de respaldo y limpieza');
    console.log('='.repeat(60));
    console.log('');

    console.log('📦 Paso 1: Creando respaldo inicial (respaldo1.sql)...');
    await backupDatabase('respaldo1.sql');
    console.log('');

    console.log('🧹 Paso 2: Limpiando datos de la base de datos...');
    await clearDatabaseData();
    console.log('');

    console.log('📦 Paso 3: Creando respaldo final (respaldofinal.sql)...');
    await backupDatabase('respaldofinal.sql');
    console.log('');

    console.log('='.repeat(60));
    console.log('✅ Proceso completado exitosamente');
    console.log('='.repeat(60));
    console.log('');
    console.log('📁 Archivos creados:');
    console.log('   - respaldo1.sql (respaldo antes de limpiar)');
    console.log('   - respaldofinal.sql (respaldo después de limpiar)');
    console.log('');
  } catch (error) {
    console.error('❌ Error en el proceso:', error.message);
    throw error;
  }
}

if (require.main === module) {
  backupAndClear()
    .then(() => process.exit(0))
    .catch(() => process.exit(1));
}

module.exports = backupAndClear;
