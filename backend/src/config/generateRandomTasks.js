const { Tarea, Usuario, GrupoFamiliar, UsuarioGrupo, sequelize } = require('../models');
const { Op } = require('sequelize');

// Lista de tareas aleatorias
const tareasTemplates = [
  { titulo: 'Hacer la cama', descripcion: 'Ordenar las sábanas y almohadas', duracion: 10 },
  { titulo: 'Lavarse los dientes', descripcion: 'Cepillarse los dientes durante 2 minutos', duracion: 5 },
  { titulo: 'Recoger los juguetes', descripcion: 'Guardar todos los juguetes en su lugar', duracion: 15 },
  { titulo: 'Hacer la tarea de matemáticas', descripcion: 'Completar los ejercicios asignados', duracion: 30 },
  { titulo: 'Leer un capítulo del libro', descripcion: 'Leer y resumir el capítulo', duracion: 20 },
  { titulo: 'Practicar piano', descripcion: 'Practicar la pieza nueva', duracion: 30 },
  { titulo: 'Ayudar a poner la mesa', descripcion: 'Colocar platos, vasos y cubiertos', duracion: 10 },
  { titulo: 'Ordenar la habitación', descripcion: 'Recoger la ropa y organizar', duracion: 20 },
  { titulo: 'Practicar escritura', descripcion: 'Escribir una página en el cuaderno', duracion: 15 },
  { titulo: 'Estudiar para el examen', descripcion: 'Repasar los temas del libro', duracion: 60 },
  { titulo: 'Hacer ejercicio', descripcion: 'Realizar actividad física', duracion: 30 },
  { titulo: 'Bañarse', descripcion: 'Tomar una ducha completa', duracion: 15 },
  { titulo: 'Alimentar a la mascota', descripcion: 'Dar comida y agua a la mascota', duracion: 5 },
  { titulo: 'Regar las plantas', descripcion: 'Regar todas las plantas del jardín', duracion: 10 },
  { titulo: 'Lavar los platos', descripcion: 'Lavar y secar los platos sucios', duracion: 15 },
  { titulo: 'Sacar la basura', descripcion: 'Llevar la basura al contenedor', duracion: 5 },
  { titulo: 'Practicar deporte', descripcion: 'Jugar fútbol, básquet u otro deporte', duracion: 60 },
  { titulo: 'Hacer manualidades', descripcion: 'Crear algo con las manos', duracion: 45 },
  { titulo: 'Escribir en el diario', descripcion: 'Anotar las actividades del día', duracion: 15 },
  { titulo: 'Preparar la mochila', descripcion: 'Organizar los útiles para mañana', duracion: 10 }
];

const estados = ['pendiente', 'realizada', 'no_realizada'];
const comentariosNoRealizada = [
  'No pude porque tuve que ayudar a mi hermana',
  'Me olvidé de hacerlo',
  'No tuve tiempo suficiente',
  'Estaba muy cansado',
  'Tuve una emergencia familiar',
  'Se me pasó la hora',
  'No entendí bien qué hacer'
];

function getRandomElement(array) {
  return array[Math.floor(Math.random() * array.length)];
}

function getRandomDate(start, end) {
  return new Date(start.getTime() + Math.random() * (end.getTime() - start.getTime()));
}

async function generateRandomTasks() {
  try {
    console.log('🎲 Generando tareas aleatorias...\n');

    await sequelize.authenticate();

    // Obtener todos los hijos con sus grupos
    const hijos = await Usuario.findAll({
      where: { tipo_usuario: 'hijo' }
    });

    // Obtener grupos para cada hijo
    const hijosConGrupos = [];
    for (const hijo of hijos) {
      const grupos = await UsuarioGrupo.findAll({
        where: { usuario_id: hijo.id },
        include: [{
          model: GrupoFamiliar,
          as: 'GrupoFamiliar'
        }]
      });
      if (grupos.length > 0) {
        hijosConGrupos.push({ ...hijo.toJSON(), grupos });
      }
    }

    if (hijosConGrupos.length === 0) {
      console.log('❌ No hay hijos con grupos en la base de datos. Ejecuta npm run seed primero.');
      return;
    }

    console.log(`📋 Encontrados ${hijosConGrupos.length} hijos con grupos\n`);

    // Obtener padres para asignar como creadores
    const padres = await Usuario.findAll({
      where: { tipo_usuario: 'padre' }
    });

    if (padres.length === 0) {
      console.log('❌ No hay padres en la base de datos.');
      return;
    }

    let tareasCreadas = 0;
    const hoy = new Date();
    const hace30Dias = new Date(hoy);
    hace30Dias.setDate(hace30Dias.getDate() - 30);
    const en30Dias = new Date(hoy);
    en30Dias.setDate(en30Dias.getDate() + 30);

    // Generar tareas para cada hijo
    for (const hijo of hijosConGrupos) {
      const grupos = hijo.grupos || [];
      if (grupos.length === 0) continue;

      const grupo = grupos[0].GrupoFamiliar;
      const padreAleatorio = padres[Math.floor(Math.random() * padres.length)];

      // Generar entre 15 y 25 tareas por hijo
      const numTareas = Math.floor(Math.random() * 11) + 15;

      console.log(`👶 Generando ${numTareas} tareas para ${hijo.nombre}...`);

      for (let i = 0; i < numTareas; i++) {
        const tareaTemplate = getRandomElement(tareasTemplates);
        const fecha = getRandomDate(hace30Dias, en30Dias);
        const estado = getRandomElement(estados);
        const hora = Math.floor(Math.random() * 12) + 8; // Entre 8 y 19
        const minutos = [0, 15, 30, 45][Math.floor(Math.random() * 4)];
        const horaFormato = `${hora.toString().padStart(2, '0')}:${minutos.toString().padStart(2, '0')}:00`;

        const tareaData = {
          grupo_familiar_id: grupo.id,
          asignado_a: hijo.id,
          creado_por: padreAleatorio.id,
          titulo: tareaTemplate.titulo,
          descripcion: tareaTemplate.descripcion,
          fecha: fecha.toISOString().split('T')[0],
          hora: horaFormato,
          duracion_minutos: tareaTemplate.duracion,
          estado: estado,
          alerta_minutos_antes: [30, 60][Math.floor(Math.random() * 2)],
          tipo_meta: getRandomElement(['diaria', 'semanal'])
        };

        // Si está realizada, agregar fecha de realización
        if (estado === 'realizada') {
          const fechaRealizacion = new Date(fecha);
          fechaRealizacion.setHours(hora, minutos);
          tareaData.fecha_realizacion = fechaRealizacion;
        }

        // Si no está realizada, agregar comentario
        if (estado === 'no_realizada') {
          tareaData.comentario_hijo = getRandomElement(comentariosNoRealizada);
        }

        await Tarea.create(tareaData);
        tareasCreadas++;
      }
    }

    console.log(`\n✅ Tareas generadas exitosamente!`);
    console.log(`📊 Total de tareas creadas: ${tareasCreadas}\n`);

    // Mostrar estadísticas
    const estadisticas = await Tarea.findAll({
      attributes: [
        [sequelize.fn('COUNT', sequelize.col('id')), 'total'],
        [sequelize.fn('SUM', sequelize.literal("CASE WHEN estado = 'realizada' THEN 1 ELSE 0 END")), 'realizadas'],
        [sequelize.fn('SUM', sequelize.literal("CASE WHEN estado = 'no_realizada' THEN 1 ELSE 0 END")), 'no_realizadas'],
        [sequelize.fn('SUM', sequelize.literal("CASE WHEN estado = 'pendiente' THEN 1 ELSE 0 END")), 'pendientes']
      ],
      raw: true
    });

    if (estadisticas[0]) {
      console.log('📈 Estadísticas:');
      console.log(`   - Total: ${estadisticas[0].total || 0}`);
      console.log(`   - Realizadas: ${estadisticas[0].realizadas || 0}`);
      console.log(`   - No realizadas: ${estadisticas[0].no_realizadas || 0}`);
      console.log(`   - Pendientes: ${estadisticas[0].pendientes || 0}\n`);
    }

    await sequelize.close();
    process.exit(0);
  } catch (error) {
    console.error('❌ Error al generar tareas:', error);
    process.exit(1);
  }
}

if (require.main === module) {
  generateRandomTasks();
}

module.exports = generateRandomTasks;

