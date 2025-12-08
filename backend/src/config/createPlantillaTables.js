/**
 * Script para crear las tablas de plantillas de tareas en la base de datos
 * Ejecutar con: node src/config/createPlantillaTables.js
 */

require('dotenv').config();
const { sequelize } = require('../models');
const { QueryTypes } = require('sequelize');

async function createPlantillaTables() {
  try {
    await sequelize.authenticate();

    await sequelize.query(`
      CREATE TABLE IF NOT EXISTS plantillas_tareas (
        id INT AUTO_INCREMENT PRIMARY KEY,
        grupo_familiar_id INT NOT NULL,
        creado_por INT NOT NULL,
        titulo VARCHAR(200) NOT NULL,
        descripcion TEXT,
        duracion_minutos INT,
        activo BOOLEAN DEFAULT TRUE,
        createdAt DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
        updatedAt DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
        INDEX idx_grupo_familiar (grupo_familiar_id),
        INDEX idx_creado_por (creado_por),
        INDEX idx_activo (activo),
        FOREIGN KEY (grupo_familiar_id) REFERENCES grupos_familiares(id) ON DELETE CASCADE,
        FOREIGN KEY (creado_por) REFERENCES usuarios(id) ON DELETE CASCADE
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
    `, { type: QueryTypes.RAW });

    await sequelize.query(`
      CREATE TABLE IF NOT EXISTS asignaciones_plantillas_tareas (
        id INT AUTO_INCREMENT PRIMARY KEY,
        plantilla_tarea_id INT NOT NULL,
        asignado_a INT NOT NULL,
        hora TIME,
        lunes BOOLEAN DEFAULT FALSE,
        martes BOOLEAN DEFAULT FALSE,
        miercoles BOOLEAN DEFAULT FALSE,
        jueves BOOLEAN DEFAULT FALSE,
        viernes BOOLEAN DEFAULT FALSE,
        sabado BOOLEAN DEFAULT FALSE,
        domingo BOOLEAN DEFAULT FALSE,
        activo BOOLEAN DEFAULT TRUE,
        createdAt DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
        updatedAt DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
        UNIQUE KEY unique_plantilla_asignado (plantilla_tarea_id, asignado_a),
        INDEX idx_plantilla_tarea (plantilla_tarea_id),
        INDEX idx_asignado_a (asignado_a),
        INDEX idx_activo (activo),
        FOREIGN KEY (plantilla_tarea_id) REFERENCES plantillas_tareas(id) ON DELETE CASCADE,
        FOREIGN KEY (asignado_a) REFERENCES usuarios(id) ON DELETE CASCADE
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
    `, { type: QueryTypes.RAW });

    try {
      const columns = await sequelize.query(`
        SELECT COLUMN_NAME 
        FROM INFORMATION_SCHEMA.COLUMNS 
        WHERE TABLE_SCHEMA = DATABASE() 
        AND TABLE_NAME = 'tareas' 
        AND COLUMN_NAME IN ('plantilla_tarea_id', 'es_repetitiva')
      `, { type: QueryTypes.SELECT });
      
      const existingColumns = (columns[0] || []).map(c => c.COLUMN_NAME);
      
      if (!existingColumns.includes('plantilla_tarea_id')) {
        await sequelize.query(`
          ALTER TABLE tareas
          ADD COLUMN plantilla_tarea_id INT NULL
        `, { type: QueryTypes.RAW });
        console.log('✅ Columna plantilla_tarea_id agregada a tareas');
      }
      
      if (!existingColumns.includes('es_repetitiva')) {
        await sequelize.query(`
          ALTER TABLE tareas
          ADD COLUMN es_repetitiva BOOLEAN DEFAULT FALSE
        `, { type: QueryTypes.RAW });
        console.log('✅ Columna es_repetitiva agregada a tareas');
      }

      try {
        await sequelize.query(`
          CREATE INDEX idx_plantilla_tarea_id ON tareas(plantilla_tarea_id);
        `, { type: QueryTypes.RAW });
        console.log('✅ Índice idx_plantilla_tarea_id creado');
      } catch (err) {
        if (err.message && err.message.includes('Duplicate key name')) {
          // Índice ya existe, continuar
        }
      }
      
      try {
        await sequelize.query(`
          CREATE INDEX idx_es_repetitiva ON tareas(es_repetitiva);
        `, { type: QueryTypes.RAW });
      } catch (err) {
        if (err.message && err.message.includes('Duplicate key name')) {
          // Índice ya existe, continuar
        }
      }
      
      try {
        await sequelize.query(`
          CREATE INDEX idx_fecha_estado ON tareas(fecha, estado);
        `, { type: QueryTypes.RAW });
        console.log('✅ Índice idx_fecha_estado creado');
      } catch (err) {
        if (err.message && err.message.includes('Duplicate key name')) {
          // Índice ya existe, continuar
        }
      }

      await sequelize.query(`
        ALTER TABLE tareas
        ADD CONSTRAINT fk_tarea_plantilla
        FOREIGN KEY (plantilla_tarea_id) REFERENCES plantillas_tareas(id) ON DELETE SET NULL;
      `, { type: QueryTypes.RAW }).catch(() => {});
      
    } catch (err) {
      // Error silenciado - tabla puede ya tener las columnas
    }

    process.exit(0);
  } catch (error) {
    console.error('❌ Error al crear tablas:', error);
    process.exit(1);
  }
}

if (require.main === module) {
  createPlantillaTables();
}

module.exports = createPlantillaTables;

