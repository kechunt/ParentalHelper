const { Usuario, GrupoFamiliar, UsuarioGrupo, Tarea, sequelize } = require('../models');

async function seedDatabase() {
  try {
    console.log('🌱 Iniciando seed de base de datos...\n');

    // Limpiar datos existentes (opcional, comentar si quieres mantener datos)
    console.log('🧹 Limpiando datos existentes...');
    await Tarea.destroy({ where: {}, force: true });
    await UsuarioGrupo.destroy({ where: {}, force: true });
    await GrupoFamiliar.destroy({ where: {}, force: true });
    await Usuario.destroy({ where: {}, force: true });

    // 0. Crear usuario admin
    console.log('👑 Creando usuario administrador...');
    const admin = await Usuario.create({
      username: 'admin',
      email: 'admin@controlparental.com',
      password: 'admin123',
      nombre: 'Administrador',
      apellidos: 'Sistema',
      tipo_usuario: 'padre',
      fecha_nacimiento: '1990-01-01',
      activo: true
    });

    // 1. Crear usuarios padres
    console.log('👨‍👩‍👧 Creando usuarios padres...');
    const padre1 = await Usuario.create({
      email: 'padre1@example.com',
      password: 'password123',
      nombre: 'Juan',
      apellidos: 'Pérez García',
      tipo_usuario: 'padre',
      fecha_nacimiento: '1980-05-15',
      activo: true
    });

    const padre2 = await Usuario.create({
      email: 'padre2@example.com',
      password: 'password123',
      nombre: 'María',
      apellidos: 'López Martínez',
      tipo_usuario: 'padre',
      fecha_nacimiento: '1982-08-20',
      activo: true
    });

    const padre3 = await Usuario.create({
      email: 'padre3@example.com',
      password: 'password123',
      nombre: 'Carlos',
      apellidos: 'Rodríguez Sánchez',
      tipo_usuario: 'padre',
      fecha_nacimiento: '1978-03-10',
      activo: true
    });

    // 2. Crear grupos familiares
    console.log('🏠 Creando grupos familiares...');
    const grupo1 = await GrupoFamiliar.create({
      nombre: 'Familia Pérez',
      descripcion: 'Familia de Juan y María'
    });

    const grupo2 = await GrupoFamiliar.create({
      nombre: 'Familia Rodríguez',
      descripcion: 'Familia de Carlos'
    });

    // 3. Asociar padres a grupos
    console.log('🔗 Asociando padres a grupos...');
    await UsuarioGrupo.create({
      usuario_id: padre1.id,
      grupo_familiar_id: grupo1.id,
      rol_en_familia: 'padre'
    });

    await UsuarioGrupo.create({
      usuario_id: padre2.id,
      grupo_familiar_id: grupo1.id,
      rol_en_familia: 'padre'
    });

    await UsuarioGrupo.create({
      usuario_id: padre3.id,
      grupo_familiar_id: grupo2.id,
      rol_en_familia: 'padre'
    });

    // 4. Crear usuarios hijos
    console.log('👶 Creando usuarios hijos...');
    const hijo1 = await Usuario.create({
      email: 'hijo1@example.com',
      password: 'password123',
      nombre: 'Pedro',
      apellidos: 'Pérez López',
      tipo_usuario: 'hijo',
      fecha_nacimiento: '2010-06-12',
      activo: true
    });

    const hijo2 = await Usuario.create({
      email: 'hijo2@example.com',
      password: 'password123',
      nombre: 'Ana',
      apellidos: 'Pérez López',
      tipo_usuario: 'hijo',
      fecha_nacimiento: '2012-09-25',
      activo: true
    });

    const hijo3 = await Usuario.create({
      email: 'hijo3@example.com',
      password: 'password123',
      nombre: 'Luis',
      apellidos: 'Rodríguez Sánchez',
      tipo_usuario: 'hijo',
      fecha_nacimiento: '2015-11-08',
      activo: true
    });

    // 5. Asociar hijos a grupos
    console.log('🔗 Asociando hijos a grupos...');
    await UsuarioGrupo.create({
      usuario_id: hijo1.id,
      grupo_familiar_id: grupo1.id,
      rol_en_familia: 'hijo'
    });

    await UsuarioGrupo.create({
      usuario_id: hijo2.id,
      grupo_familiar_id: grupo1.id,
      rol_en_familia: 'hijo'
    });

    await UsuarioGrupo.create({
      usuario_id: hijo3.id,
      grupo_familiar_id: grupo2.id,
      rol_en_familia: 'hijo'
    });

    // 6. Crear tareas de prueba
    console.log('📝 Creando tareas de prueba...');
    
    // Tareas para Pedro (hijo1)
    const hoy = new Date();
    const mañana = new Date(hoy);
    mañana.setDate(mañana.getDate() + 1);
    const pasadoMañana = new Date(hoy);
    pasadoMañana.setDate(pasadoMañana.getDate() + 2);

    // Tareas pendientes
    await Tarea.create({
      grupo_familiar_id: grupo1.id,
      asignado_a: hijo1.id,
      creado_por: padre1.id,
      titulo: 'Hacer la tarea de matemáticas',
      descripcion: 'Completar los ejercicios de la página 45 del libro de matemáticas',
      fecha: hoy.toISOString().split('T')[0],
      hora: '16:00:00',
      duracion_minutos: 30,
      estado: 'pendiente',
      alerta_minutos_antes: 30,
      tipo_meta: 'diaria'
    });

    await Tarea.create({
      grupo_familiar_id: grupo1.id,
      asignado_a: hijo1.id,
      creado_por: padre1.id,
      titulo: 'Ordenar la habitación',
      descripcion: 'Recoger la ropa, hacer la cama y organizar los juguetes',
      fecha: mañana.toISOString().split('T')[0],
      hora: '10:00:00',
      duracion_minutos: 20,
      estado: 'pendiente',
      alerta_minutos_antes: 60,
      tipo_meta: 'diaria'
    });

    // Tareas realizadas
    await Tarea.create({
      grupo_familiar_id: grupo1.id,
      asignado_a: hijo1.id,
      creado_por: padre1.id,
      titulo: 'Practicar piano',
      descripcion: 'Practicar la pieza nueva durante 30 minutos',
      fecha: hoy.toISOString().split('T')[0],
      hora: '17:00:00',
      duracion_minutos: 30,
      estado: 'realizada',
      fecha_realizacion: new Date(),
      alerta_minutos_antes: 30,
      tipo_meta: 'diaria'
    });

    // Tareas no realizadas
    const tareaNoRealizada = await Tarea.create({
      grupo_familiar_id: grupo1.id,
      asignado_a: hijo1.id,
      creado_por: padre1.id,
      titulo: 'Leer capítulo 3 del libro',
      descripcion: 'Leer y resumir el capítulo 3 de historia',
      fecha: hoy.toISOString().split('T')[0],
      hora: '18:00:00',
      duracion_minutos: 45,
      estado: 'no_realizada',
      comentario_hijo: 'No pude completar la tarea porque tuve que ayudar a mi hermana con sus deberes',
      alerta_minutos_antes: 30,
      tipo_meta: 'diaria'
    });

    // Tareas para Ana (hijo2)
    await Tarea.create({
      grupo_familiar_id: grupo1.id,
      asignado_a: hijo2.id,
      creado_por: padre2.id,
      titulo: 'Practicar escritura',
      descripcion: 'Escribir una página en el cuaderno de caligrafía',
      fecha: hoy.toISOString().split('T')[0],
      hora: '15:00:00',
      duracion_minutos: 20,
      estado: 'pendiente',
      alerta_minutos_antes: 30,
      tipo_meta: 'diaria'
    });

    await Tarea.create({
      grupo_familiar_id: grupo1.id,
      asignado_a: hijo2.id,
      creado_por: padre2.id,
      titulo: 'Ayudar a poner la mesa',
      descripcion: 'Colocar platos, vasos y cubiertos para la cena',
      fecha: hoy.toISOString().split('T')[0],
      hora: '19:00:00',
      duracion_minutos: 10,
      estado: 'realizada',
      fecha_realizacion: new Date(),
      alerta_minutos_antes: 30,
      tipo_meta: 'diaria'
    });

    // Tareas para Luis (hijo3)
    await Tarea.create({
      grupo_familiar_id: grupo2.id,
      asignado_a: hijo3.id,
      creado_por: padre3.id,
      titulo: 'Recoger los juguetes',
      descripcion: 'Guardar todos los juguetes en su lugar',
      fecha: hoy.toISOString().split('T')[0],
      hora: '18:30:00',
      duracion_minutos: 15,
      estado: 'pendiente',
      alerta_minutos_antes: 30,
      tipo_meta: 'diaria'
    });

    await Tarea.create({
      grupo_familiar_id: grupo2.id,
      asignado_a: hijo3.id,
      creado_por: padre3.id,
      titulo: 'Lavarse los dientes antes de dormir',
      descripcion: 'Cepillarse los dientes durante 2 minutos',
      fecha: hoy.toISOString().split('T')[0],
      hora: '20:00:00',
      duracion_minutos: 5,
      estado: 'pendiente',
      alerta_minutos_antes: 30,
      tipo_meta: 'diaria'
    });

    // Tareas futuras
    await Tarea.create({
      grupo_familiar_id: grupo1.id,
      asignado_a: hijo1.id,
      creado_por: padre1.id,
      titulo: 'Estudiar para el examen de ciencias',
      descripcion: 'Repasar los temas 1, 2 y 3 del libro de ciencias',
      fecha: pasadoMañana.toISOString().split('T')[0],
      hora: '16:00:00',
      duracion_minutos: 60,
      estado: 'pendiente',
      alerta_minutos_antes: 60,
      tipo_meta: 'semanal'
    });

    await Tarea.create({
      grupo_familiar_id: grupo1.id,
      asignado_a: hijo2.id,
      creado_por: padre2.id,
      titulo: 'Practicar dibujo',
      descripcion: 'Dibujar un paisaje usando acuarelas',
      fecha: mañana.toISOString().split('T')[0],
      hora: '14:00:00',
      duracion_minutos: 40,
      estado: 'pendiente',
      alerta_minutos_antes: 30,
      tipo_meta: 'diaria'
    });

    console.log('\n✅ Seed completado exitosamente!\n');
    console.log('📊 Resumen de datos creados:');
    console.log(`   - Usuario admin: 1`);
    console.log(`   - Usuarios padres: 3`);
    console.log(`   - Usuarios hijos: 3`);
    console.log(`   - Grupos familiares: 2`);
    console.log(`   - Tareas: 10\n`);
    console.log('🔑 Credenciales de prueba:');
    console.log('   Administrador:');
    console.log('   - admin / admin123 (o admin@controlparental.com / admin123)');
    console.log('   Padres:');
    console.log('   - padre1@example.com / password123');
    console.log('   - padre2@example.com / password123');
    console.log('   - padre3@example.com / password123');
    console.log('   Hijos:');
    console.log('   - hijo1@example.com / password123');
    console.log('   - hijo2@example.com / password123');
    console.log('   - hijo3@example.com / password123\n');

  } catch (error) {
    console.error('❌ Error al hacer seed:', error);
    throw error;
  }
}

// Ejecutar si se llama directamente
if (require.main === module) {
  seedDatabase()
    .then(() => {
      console.log('✅ Proceso de seed finalizado.');
      process.exit(0);
    })
    .catch((error) => {
      console.error('❌ Error en el proceso de seed:', error);
      process.exit(1);
    });
}

module.exports = seedDatabase;


