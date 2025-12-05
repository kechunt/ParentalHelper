const { sequelize } = require('../models');

async function initDatabase() {
  try {
    // Autenticar conexión
    await sequelize.authenticate();
    console.log('✅ Conexión a MySQL establecida correctamente.');

    // Sincronizar modelos (crear tablas si no existen)
    await sequelize.sync({ alter: false, force: false });
    console.log('✅ Tablas sincronizadas con la base de datos.');
    
    return true;
  } catch (error) {
    console.error('❌ Error al inicializar la base de datos:', error);
    return false;
  }
}

// Ejecutar si se llama directamente
if (require.main === module) {
  initDatabase()
    .then((success) => {
      if (success) {
        console.log('✅ Base de datos inicializada correctamente.');
        process.exit(0);
      } else {
        process.exit(1);
      }
    })
    .catch((error) => {
      console.error('❌ Error:', error);
      process.exit(1);
    });
}

module.exports = initDatabase;


