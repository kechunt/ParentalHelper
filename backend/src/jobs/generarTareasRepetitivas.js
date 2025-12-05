/**
 * Job para generar tareas repetitivas automáticamente
 * Este script debe ejecutarse diariamente (recomendado: cada día a las 00:00)
 * 
 * Ejecutar con: node src/jobs/generarTareasRepetitivas.js
 * O configurar en cron: 0 0 * * * cd /path/to/backend && node src/jobs/generarTareasRepetitivas.js
 */

require('dotenv').config();
const { PlantillaTarea, AsignacionPlantillaTarea, Tarea } = require('../models');
const { Op } = require('sequelize');

/**
 * Genera tareas desde una plantilla para los próximos N días
 */
async function generarTareasDesdePlantilla(asignacion, plantilla, dias = 7) {
  const hoy = new Date();
  const tareasAGenerar = [];

  for (let i = 0; i < dias; i++) {
    const fecha = new Date(hoy);
    fecha.setDate(hoy.getDate() + i);
    const diaSemana = fecha.getDay(); // 0 = domingo, 1 = lunes, etc.

    let debeGenerar = false;

    // Verificar si este día está seleccionado en la asignación
    if (diaSemana === 0 && asignacion.domingo) debeGenerar = true;
    else if (diaSemana === 1 && asignacion.lunes) debeGenerar = true;
    else if (diaSemana === 2 && asignacion.martes) debeGenerar = true;
    else if (diaSemana === 3 && asignacion.miercoles) debeGenerar = true;
    else if (diaSemana === 4 && asignacion.jueves) debeGenerar = true;
    else if (diaSemana === 5 && asignacion.viernes) debeGenerar = true;
    else if (diaSemana === 6 && asignacion.sabado) debeGenerar = true;

    if (debeGenerar) {
      const año = fecha.getFullYear();
      const mes = String(fecha.getMonth() + 1).padStart(2, '0');
      const dia = String(fecha.getDate()).padStart(2, '0');
      const fechaStr = `${año}-${mes}-${dia}`;

      // Verificar si ya existe una tarea para este día
      const existeTarea = await Tarea.findOne({
        where: {
          plantilla_tarea_id: plantilla.id,
          asignado_a: asignacion.asignado_a,
          fecha: fechaStr,
          es_repetitiva: true
        }
      });

      if (!existeTarea) {
        tareasAGenerar.push({
          grupo_familiar_id: plantilla.grupo_familiar_id,
          asignado_a: asignacion.asignado_a,
          creado_por: plantilla.creado_por,
          titulo: plantilla.titulo,
          descripcion: plantilla.descripcion,
          fecha: fechaStr,
          hora: asignacion.hora || null,
          duracion_minutos: plantilla.duracion_minutos || null,
          estado: 'pendiente',
          plantilla_tarea_id: plantilla.id,
          es_repetitiva: true
        });
      }
    }
  }

  // Crear todas las tareas en batch
  if (tareasAGenerar.length > 0) {
    await Tarea.bulkCreate(tareasAGenerar);
  }

  return tareasAGenerar.length;
}

async function generarTareasParaTodos() {
  try {
    console.log('🔄 Iniciando generación de tareas repetitivas...');
    console.log(`📅 Fecha: ${new Date().toISOString()}`);

    // Obtener todas las asignaciones activas
    const asignaciones = await AsignacionPlantillaTarea.findAll({
      where: { activo: true },
      include: [
        {
          model: PlantillaTarea,
          as: 'plantilla',
          where: { activo: true },
          required: true
        }
      ]
    });

    console.log(`📋 Encontradas ${asignaciones.length} asignaciones activas`);

    let totalTareasGeneradas = 0;
    let totalAsignacionesProcesadas = 0;

    for (const asignacion of asignaciones) {
      try {
        console.log(`\n📝 Procesando asignación ID ${asignacion.id} - Plantilla: "${asignacion.plantilla.titulo}"`);
        
        // Generar tareas para los próximos 7 días
        const tareasGeneradas = await generarTareasDesdePlantilla(
          asignacion,
          asignacion.plantilla,
          7 // Generar para los próximos 7 días
        );

        totalTareasGeneradas += tareasGeneradas;
        totalAsignacionesProcesadas++;
        
        console.log(`✅ Generadas ${tareasGeneradas} tareas para esta asignación`);
      } catch (error) {
        console.error(`❌ Error al procesar asignación ID ${asignacion.id}:`, error.message);
        // Continuar con la siguiente asignación
      }
    }

    console.log('\n' + '='.repeat(50));
    console.log(`✅ Proceso completado:`);
    console.log(`   - Asignaciones procesadas: ${totalAsignacionesProcesadas}/${asignaciones.length}`);
    console.log(`   - Total de tareas generadas: ${totalTareasGeneradas}`);
    console.log('='.repeat(50));

    process.exit(0);
  } catch (error) {
    console.error('❌ Error fatal en el job:', error);
    process.exit(1);
  }
}

// Ejecutar si se llama directamente
if (require.main === module) {
  generarTareasParaTodos();
}

module.exports = { generarTareasParaTodos };

