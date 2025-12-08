const { NotificacionVista } = require('../models');
const sequelize = require('./database');

/**
 * Inicializa la tabla de notificaciones vistas si no existe
 */
async function initNotificacionesVistasTable() {
  try {
    // Verificar si la tabla ya existe
    const [results] = await sequelize.query(`
      SELECT COUNT(*) as count 
      FROM information_schema.tables 
      WHERE table_schema = DATABASE() 
      AND table_name = 'notificaciones_vistas'
    `);

    if (results[0].count > 0) {
      // La tabla ya existe, solo sincronizar el modelo sin alterar y sin logs
      await NotificacionVista.sync({ alter: false, logging: false });
      return;
    }

    // Crear la tabla usando sync sin logs
    await NotificacionVista.sync({ force: false, logging: false });
  } catch (error) {
    // Si hay un error, intentar crear la tabla manualmente
    try {
      await sequelize.query(`
        CREATE TABLE IF NOT EXISTS notificaciones_vistas (
          id INT AUTO_INCREMENT PRIMARY KEY,
          usuario_id INT NOT NULL,
          tipo_notificacion ENUM('solicitud_prorroga', 'solicitud_revision', 'tarea_proxima') NOT NULL,
          referencia_id INT NOT NULL,
          fecha_hora_referencia VARCHAR(50) NULL,
          fecha_vista DATE NOT NULL,
          createdAt DATETIME DEFAULT CURRENT_TIMESTAMP,
          updatedAt DATETIME DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
          FOREIGN KEY (usuario_id) REFERENCES usuarios(id) ON DELETE CASCADE,
          INDEX idx_usuario_tipo (usuario_id, tipo_notificacion),
          INDEX idx_fecha_vista (fecha_vista),
          INDEX idx_usuario_tipo_referencia (usuario_id, tipo_notificacion, referencia_id)
        ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
      `, { logging: false });
    } catch (createError) {
      // Si la tabla ya existe, ignorar el error silenciosamente
      if (!createError.message.includes('already exists') && !createError.message.includes('1050')) {
        // Solo lanzar errores que no sean de tabla ya existente
        throw createError;
      }
    }
  }
}

module.exports = initNotificacionesVistasTable;
