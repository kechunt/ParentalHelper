const { Usuario, GrupoFamiliar, UsuarioGrupo, Tarea, sequelize } = require('../models');
const { Op } = require('sequelize');

const tareasTemplates = [
  { titulo: 'Hacer la cama', descripcion: 'Ordenar las sábanas y almohadas', duracion: 10 },
  { titulo: 'Lavarse los dientes', descripcion: 'Cepillarse los dientes durante 2 minutos', duracion: 5 },
  { titulo: 'Recoger los juguetes', descripcion: 'Guardar todos los juguetes en su lugar', duracion: 15 },
  { titulo: 'Hacer la tarea de matemáticas', descripcion: 'Completar los ejercicios asignados', duracion: 30 },
  { titulo: 'Leer un capítulo del libro', descripcion: 'Leer y resumir el capítulo', duracion: 20 },
  { titulo: 'Ayudar a poner la mesa', descripcion: 'Colocar platos, vasos y cubiertos', duracion: 10 },
  { titulo: 'Sacar la basura', descripcion: 'Llevar la basura al contenedor', duracion: 5 },
  { titulo: 'Limpiar la habitación', descripcion: 'Organizar y limpiar el cuarto', duracion: 25 },
  { titulo: 'Practicar piano', descripcion: 'Practicar la lección asignada', duracion: 30 },
  { titulo: 'Regar las plantas', descripcion: 'Asegurarse de que las plantas tengan agua', duracion: 5 },
  { titulo: 'Pasear al perro', descripcion: 'Llevar al perro a caminar', duracion: 20 },
  { titulo: 'Hacer ejercicio', descripcion: 'Realizar la rutina de ejercicios', duracion: 20 },
  { titulo: 'Escribir en el diario', descripcion: 'Escribir sobre el día', duracion: 15 },
  { titulo: 'Ayudar a cocinar', descripcion: 'Asistir en la preparación de la comida', duracion: 20 },
  { titulo: 'Ordenar la ropa', descripcion: 'Guardar la ropa limpia en su lugar', duracion: 10 }
];

function getRandomDate(start, end) {
  const date = new Date(start.getTime() + Math.random() * (end.getTime() - start.getTime()));
  return date.toISOString().split('T')[0];
}

function getRandomTime() {
  const hours = String(Math.floor(Math.random() * 24)).padStart(2, '0');
  const minutes = String(Math.floor(Math.random() * 60)).padStart(2, '0');
  return `${hours}:${minutes}:00`;
}

async function seedKevin() {
  try {
    console.log('🌱 Creando hijo Kevin para kechunt...\n');

    await sequelize.authenticate();

    // 1. Buscar al usuario 'kechunt'
    let kechunt = await Usuario.findOne({ where: { username: 'kechunt' } });

    if (!kechunt) {
      console.log('❌ Usuario "kechunt" no encontrado. Creándolo...');
      kechunt = await Usuario.create({
        username: 'kechunt',
        email: 'kechunt@culonames.com',
        password: 'kechunt123',
        nombre: 'jesus',
        apellidos: 'kechunt',
        tipo_usuario: 'padre',
        fecha_nacimiento: '1985-05-10',
        activo: true
      });
      // Crear grupo familiar para kechunt
      const grupoKechunt = await GrupoFamiliar.create({
        nombre: `Familia de ${kechunt.nombre}`,
        descripcion: 'Grupo familiar de kechunt'
      });
      await UsuarioGrupo.create({
        usuario_id: kechunt.id,
        grupo_familiar_id: grupoKechunt.id,
        rol_en_familia: 'padre'
      });
      console.log(`✅ Usuario kechunt creado (ID: ${kechunt.id})`);
    } else {
      console.log(`✅ Usuario kechunt encontrado (ID: ${kechunt.id})`);
    }

    // Obtener el grupo familiar de kechunt
    const kechuntGrupo = await UsuarioGrupo.findOne({
      where: { usuario_id: kechunt.id, rol_en_familia: 'padre' },
      include: [{ model: GrupoFamiliar, as: 'GrupoFamiliar' }]
    });

    if (!kechuntGrupo) {
      console.log('❌ El usuario kechunt no tiene un grupo familiar asociado como padre. Creando uno...');
      const nuevoGrupo = await GrupoFamiliar.create({
        nombre: `Familia de ${kechunt.nombre}`,
        descripcion: 'Grupo familiar de kechunt'
      });
      await UsuarioGrupo.create({
        usuario_id: kechunt.id,
        grupo_familiar_id: nuevoGrupo.id,
        rol_en_familia: 'padre'
      });
      console.log(`✅ Grupo familiar ID: ${nuevoGrupo.id}`);
    } else {
      console.log(`✅ Grupo familiar ID: ${kechuntGrupo.grupo_familiar_id}`);
    }

    const grupoFamiliarId = kechuntGrupo ? kechuntGrupo.grupo_familiar_id : (await GrupoFamiliar.findOne({ where: { nombre: `Familia de ${kechunt.nombre}` } })).id;

    // 2. Crear o buscar hijo Kevin
    console.log('\n👶 Creando/buscando hijo Kevin...');
    let kevin = await Usuario.findOne({ where: { email: 'kevin@example.com' } });
    
    if (!kevin) {
      kevin = await Usuario.create({
        email: 'kevin@example.com',
        password: 'kevin123',
        nombre: 'Kevin',
        apellidos: 'García',
        tipo_usuario: 'hijo',
        fecha_nacimiento: '2010-08-15',
        activo: true
      });
      console.log(`   ✅ Creado: ${kevin.nombre} ${kevin.apellidos} (ID: ${kevin.id})`);
    } else {
      console.log(`   ⚠️  Kevin ya existe (ID: ${kevin.id})`);
    }

    // Asociar Kevin al grupo familiar de kechunt
    const existeAsociacion = await UsuarioGrupo.findOne({
      where: { usuario_id: kevin.id, grupo_familiar_id: grupoFamiliarId }
    });
    
    if (!existeAsociacion) {
      await UsuarioGrupo.create({
        usuario_id: kevin.id,
        grupo_familiar_id: grupoFamiliarId,
        rol_en_familia: 'hijo'
      });
      console.log(`   ✅ Kevin agregado al grupo familiar`);
    } else {
      console.log(`   ⚠️  Kevin ya está en el grupo.`);
    }

    // 3. Asignar tareas random a Kevin
    console.log('\n📝 Creando tareas random para Kevin...\n');
    let tareasCreadasCount = 0;
    const hoy = new Date();
    const hace7Dias = new Date(hoy);
    hace7Dias.setDate(hoy.getDate() - 7);
    const en7Dias = new Date(hoy);
    en7Dias.setDate(hoy.getDate() + 7);

    // Crear entre 8 y 12 tareas para Kevin
    const numTareas = Math.floor(Math.random() * 5) + 8;
    
    for (let i = 0; i < numTareas; i++) {
      const template = tareasTemplates[Math.floor(Math.random() * tareasTemplates.length)];
      const fechaTarea = getRandomDate(hace7Dias, en7Dias);
      const horaTarea = getRandomTime();
      const estadoTarea = ['pendiente', 'realizada', 'no_realizada'][Math.floor(Math.random() * 3)];
      const comentarioHijo = estadoTarea === 'no_realizada' ? `No pude hacerla por ${['olvido', 'enfermedad', 'otra actividad'][Math.floor(Math.random() * 3)]}` : null;

      await Tarea.create({
        grupo_familiar_id: grupoFamiliarId,
        asignado_a: kevin.id,
        creado_por: kechunt.id,
        titulo: template.titulo,
        descripcion: template.descripcion,
        fecha: fechaTarea,
        hora: horaTarea,
        duracion_minutos: template.duracion,
        alerta_minutos_antes: [30, 60][Math.floor(Math.random() * 2)],
        tipo_meta: ['diaria', 'semanal'][Math.floor(Math.random() * 2)],
        estado: estadoTarea,
        comentario_hijo: comentarioHijo,
        fecha_realizacion: estadoTarea === 'realizada' ? new Date() : null
      });
      tareasCreadasCount++;
    }

    console.log(`   ✅ ${tareasCreadasCount} tareas creadas para Kevin`);

    console.log('\n✅ Proceso completado!');
    console.log('📊 Resumen:');
    console.log(`   - Usuario padre: ${kechunt.nombre} (${kechunt.email})`);
    console.log(`   - Hijo: ${kevin.nombre} ${kevin.apellidos} (${kevin.email})`);
    console.log(`   - Tareas creadas: ${tareasCreadasCount}\n`);
    console.log('🔑 Credenciales:');
    console.log(`   Padre: ${kechunt.username} / ${kechunt.password} (o ${kechunt.email} / ${kechunt.password})`);
    console.log(`   Hijo: ${kevin.email} / kevin123`);

  } catch (error) {
    console.error('❌ Error en el proceso de seed para Kevin:', error);
  } finally {
    await sequelize.close();
  }
}

if (require.main === module) {
  seedKevin();
}

module.exports = seedKevin;













