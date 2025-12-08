const createSolicitudProrrogaTable = require('./createSolicitudProrrogaTable');
const createSolicitudRevisionTable = require('./createSolicitudRevisionTable');
const createMetaTable = require('./createMetaTable');
const migrateMetaTable = require('./migrateMetaTable');

async function initSolicitudesTables() {
  try {
    await createSolicitudProrrogaTable();
    await createSolicitudRevisionTable();
    await createMetaTable();
    await migrateMetaTable();
  } catch (error) {
    console.error('❌ Error al inicializar tablas de solicitudes y metas:', error);
    throw error;
  }
}

module.exports = initSolicitudesTables;
