const { Logro } = require('../models');
const sequelize = require('./database');

/**
 * Inicializa la tabla de logros y crea logros por defecto si no existen
 */
async function initLogrosTable() {
  try {
    // Verificar si la tabla ya existe
    const [results] = await sequelize.query(`
      SELECT COUNT(*) as count 
      FROM information_schema.tables 
      WHERE table_schema = DATABASE() 
      AND table_name = 'logros'
    `, { logging: false });

    if (results[0].count === 0) {
      // Crear la tabla usando sync
      await Logro.sync({ force: false, logging: false });

      // Crear logros por defecto
      const logrosPorDefecto = [
        {
          nombre: 'Primera Estrella',
          descripcion: 'Completa tu primera tarea a tiempo',
          icono: '⭐',
          tipo: 'especial',
          requisito: 1,
          activo: true,
          creado_por: null // Logro del sistema
        },
        {
          nombre: 'Racha de 3',
          descripcion: 'Completa 3 tareas consecutivas',
          icono: '🔥',
          tipo: 'racha',
          requisito: 3,
          activo: true,
          creado_por: null
        },
        {
          nombre: 'Racha de 7',
          descripcion: 'Completa 7 tareas consecutivas',
          icono: '💪',
          tipo: 'racha',
          requisito: 7,
          activo: true,
          creado_por: null
        },
        {
          nombre: '100 Puntos',
          descripcion: 'Acumula 100 puntos',
          icono: '🎯',
          tipo: 'puntos',
          requisito: 100,
          activo: true,
          creado_por: null
        },
        {
          nombre: 'Semana Perfecta',
          descripcion: 'Completa todas las tareas de la semana a tiempo',
          icono: '🌟',
          tipo: 'cumplimiento',
          requisito: 1,
          activo: true,
          creado_por: null
        }
      ];

      await Logro.bulkCreate(logrosPorDefecto, { logging: false });
    } else {
      // La tabla ya existe, solo sincronizar sin alterar
      await Logro.sync({ alter: false, logging: false });
    }
  } catch (error) {
    // Si hay un error, intentar crear la tabla manualmente
    try {
      await sequelize.query(`
        CREATE TABLE IF NOT EXISTS logros (
          id INT AUTO_INCREMENT PRIMARY KEY,
          nombre VARCHAR(200) NOT NULL,
          descripcion TEXT NOT NULL,
          icono VARCHAR(10) NOT NULL DEFAULT '🏆',
          tipo ENUM('racha', 'puntos', 'cumplimiento', 'especial') NOT NULL,
          requisito INT NOT NULL DEFAULT 1,
          activo BOOLEAN NOT NULL DEFAULT TRUE,
          creado_por INT NULL,
          createdAt DATETIME DEFAULT CURRENT_TIMESTAMP,
          updatedAt DATETIME DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
          FOREIGN KEY (creado_por) REFERENCES usuarios(id) ON DELETE SET NULL,
          INDEX idx_tipo (tipo),
          INDEX idx_activo (activo),
          INDEX idx_creado_por (creado_por)
        ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
      `, { logging: false });
    } catch (createError) {
      // Si la tabla ya existe, ignorar el error
      if (!createError.message.includes('already exists') && !createError.message.includes('1050')) {
        throw createError;
      }
    }
  }
}

module.exports = initLogrosTable;
