const { Usuario, GrupoFamiliar, UsuarioGrupo, Tarea, sequelize } = require('../models');

async function seedKechunt() {
  try {
    console.log('🌱 Creando datos de prueba para kechunt...\n');

    await sequelize.authenticate();

    // Buscar usuario kechunt
    let kechunt = await Usuario.findOne({
      where: {
        [require('sequelize').Op.or]: [
          { username: 'kechunt' },
          { email: { [require('sequelize').Op.like]: '%kechunt%' } }
        ],
        tipo_usuario: 'padre'
      }
    });

    if (!kechunt) {
      console.log('👤 Usuario kechunt no encontrado. Creando...');
      kechunt = await Usuario.create({
        username: 'kechunt',
        email: 'kechunt@example.com',
        password: 'kechunt123',
        nombre: 'Kechunt',
        apellidos: 'Usuario',
        tipo_usuario: 'padre',
        activo: true
      });
      console.log('✅ Usuario kechunt creado.');
    } else {
      console.log(`✅ Usuario kechunt encontrado (ID: ${kechunt.id})`);
    }

    // Obtener o crear grupo familiar de kechunt
    let grupoKechunt = await UsuarioGrupo.findOne({
      where: { usuario_id: kechunt.id, rol_en_familia: 'padre' },
      include: [{ model: GrupoFamiliar, as: 'GrupoFamiliar' }]
    });

    if (!grupoKechunt) {
      console.log('🏠 Creando grupo familiar para kechunt...');
      const nuevoGrupo = await GrupoFamiliar.create({
        nombre: 'Familia de Kechunt',
        descripcion: 'Grupo familiar de prueba'
      });

      await UsuarioGrupo.create({
        usuario_id: kechunt.id,
        grupo_familiar_id: nuevoGrupo.id,
        rol_en_familia: 'padre'
      });

      grupoKechunt = await UsuarioGrupo.findOne({
        where: { usuario_id: kechunt.id, rol_en_familia: 'padre' },
        include: [{ model: GrupoFamiliar, as: 'GrupoFamiliar' }]
      });
    }

    const grupoId = grupoKechunt.GrupoFamiliar.id;
    console.log(`✅ Grupo familiar ID: ${grupoId}\n`);

    // Crear hijos de prueba
    const hijosNombres = [
      { nombre: 'María', apellidos: 'García', email: 'maria.kechunt@example.com', fecha: '2010-05-15' },
      { nombre: 'Carlos', apellidos: 'García', email: 'carlos.kechunt@example.com', fecha: '2012-08-20' },
      { nombre: 'Ana', apellidos: 'García', email: 'ana.kechunt@example.com', fecha: '2015-03-10' }
    ];

    console.log('👶 Creando hijos de prueba...');
    const hijosCreados = [];

    for (const hijoData of hijosNombres) {
      // Verificar si el hijo ya existe
      let hijo = await Usuario.findOne({
        where: { email: hijoData.email }
      });

      if (!hijo) {
        hijo = await Usuario.create({
          email: hijoData.email,
          password: 'hijo123',
          nombre: hijoData.nombre,
          apellidos: hijoData.apellidos,
          tipo_usuario: 'hijo',
          fecha_nacimiento: hijoData.fecha,
          activo: true
        });
        console.log(`   ✅ Creado: ${hijo.nombre} ${hijo.apellidos}`);
      } else {
        console.log(`   ℹ️  Ya existe: ${hijo.nombre} ${hijo.apellidos}`);
      }

      // Verificar si ya está en el grupo
      const yaEnGrupo = await UsuarioGrupo.findOne({
        where: {
          usuario_id: hijo.id,
          grupo_familiar_id: grupoId
        }
      });

      if (!yaEnGrupo) {
        await UsuarioGrupo.create({
          usuario_id: hijo.id,
          grupo_familiar_id: grupoId,
          rol_en_familia: 'hijo'
        });
        console.log(`   ✅ Agregado al grupo familiar`);
      }

      hijosCreados.push(hijo);
    }

    console.log(`\n📝 Creando tareas random para los hijos...\n`);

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
      { titulo: 'Lavar los platos', descripcion: 'Lavar y secar los platos sucios', duracion: 15 }
    ];

    const estados = ['pendiente', 'realizada', 'no_realizada'];
    const hoy = new Date();
    const hace7Dias = new Date(hoy);
    hace7Dias.setDate(hace7Dias.getDate() - 7);
    const en7Dias = new Date(hoy);
    en7Dias.setDate(en7Dias.getDate() + 7);

    let tareasCreadas = 0;

    for (const hijo of hijosCreados) {
      // Crear entre 8 y 12 tareas por hijo
      const numTareas = Math.floor(Math.random() * 5) + 8;

      for (let i = 0; i < numTareas; i++) {
        const tareaTemplate = tareasTemplates[Math.floor(Math.random() * tareasTemplates.length)];
        const fecha = new Date(hace7Dias.getTime() + Math.random() * (en7Dias.getTime() - hace7Dias.getTime()));
        const estado = estados[Math.floor(Math.random() * estados.length)];
        const hora = Math.floor(Math.random() * 12) + 8; // Entre 8 y 19
        const minutos = [0, 15, 30, 45][Math.floor(Math.random() * 4)];
        const horaFormato = `${hora.toString().padStart(2, '0')}:${minutos.toString().padStart(2, '0')}:00`;

        const tareaData = {
          grupo_familiar_id: grupoId,
          asignado_a: hijo.id,
          creado_por: kechunt.id,
          titulo: tareaTemplate.titulo,
          descripcion: tareaTemplate.descripcion,
          fecha: fecha.toISOString().split('T')[0],
          hora: horaFormato,
          duracion_minutos: tareaTemplate.duracion,
          estado: estado,
          alerta_minutos_antes: [30, 60][Math.floor(Math.random() * 2)],
          tipo_meta: ['diaria', 'semanal'][Math.floor(Math.random() * 2)]
        };

        if (estado === 'realizada') {
          const fechaRealizacion = new Date(fecha);
          fechaRealizacion.setHours(hora, minutos);
          tareaData.fecha_realizacion = fechaRealizacion;
        }

        if (estado === 'no_realizada') {
          tareaData.comentario_hijo = 'No pude completarla a tiempo';
        }

        await Tarea.create(tareaData);
        tareasCreadas++;
      }

      console.log(`   ✅ ${numTareas} tareas creadas para ${hijo.nombre}`);
    }

    console.log(`\n✅ Proceso completado!`);
    console.log(`📊 Resumen:`);
    console.log(`   - Usuario padre: ${kechunt.nombre} (${kechunt.email})`);
    console.log(`   - Hijos creados: ${hijosCreados.length}`);
    console.log(`   - Tareas creadas: ${tareasCreadas}\n`);

    console.log(`🔑 Credenciales:`);
    console.log(`   Padre: kechunt / kechunt123 (o kechunt@example.com / kechunt123)`);
    console.log(`   Hijos:`);
    hijosCreados.forEach(hijo => {
      console.log(`   - ${hijo.email} / hijo123`);
    });

    await sequelize.close();
    process.exit(0);
  } catch (error) {
    console.error('❌ Error:', error);
    process.exit(1);
  }
}

if (require.main === module) {
  seedKechunt();
}

module.exports = seedKechunt;













