const { Usuario, GrupoFamiliar, UsuarioGrupo, Tarea, sequelize } = require('../models');

async function verifySeed() {
  try {
    await sequelize.authenticate();

    const usuarios = await Usuario.findAll({
      attributes: ['id', 'email', 'nombre', 'apellidos', 'tipo_usuario'],
      order: [['tipo_usuario', 'ASC'], ['id', 'ASC']]
    });

    const grupos = await GrupoFamiliar.findAll({
      attributes: ['id', 'nombre', 'descripcion']
    });

    const relaciones = await UsuarioGrupo.findAll({
      include: [
        { model: Usuario, as: 'usuario', attributes: ['nombre', 'email'] },
        { model: GrupoFamiliar, as: 'GrupoFamiliar', attributes: ['nombre'] }
      ]
    });

    const tareas = await Tarea.findAll({
      attributes: ['id', 'titulo', 'estado', 'fecha'],
      include: [
        { model: Usuario, as: 'hijo', attributes: ['nombre'] },
        { model: Usuario, as: 'creador', attributes: ['nombre'] }
      ],
      order: [['fecha', 'DESC']]
    });

    console.log('\n📊 VERIFICACIÓN DE DATOS EN LA BASE DE DATOS\n');
    console.log('='.repeat(60));
    
    console.log('\n👥 USUARIOS:');
    console.log('-'.repeat(60));
    usuarios.forEach(u => {
      console.log(`  ${u.tipo_usuario.toUpperCase()}: ${u.nombre} ${u.apellidos} (${u.email})`);
    });

    console.log('\n🏠 GRUPOS FAMILIARES:');
    console.log('-'.repeat(60));
    grupos.forEach(g => {
      console.log(`  ${g.nombre} (ID: ${g.id})`);
    });

    console.log('\n🔗 RELACIONES USUARIO-GRUPO:');
    console.log('-'.repeat(60));
    relaciones.forEach(r => {
      console.log(`  ${r.usuario.nombre} → ${r.GrupoFamiliar.nombre} (${r.rol_en_familia})`);
    });

    console.log('\n📝 TAREAS:');
    console.log('-'.repeat(60));
    tareas.forEach(t => {
      const estadoEmoji = t.estado === 'realizada' ? '✅' : t.estado === 'no_realizada' ? '❌' : '⏳';
      console.log(`  ${estadoEmoji} ${t.titulo} - Asignada a: ${t.hijo.nombre} (${t.estado}) - Fecha: ${t.fecha}`);
    });

    console.log('\n' + '='.repeat(60));
    console.log(`\n✅ Total usuarios: ${usuarios.length}`);
    console.log(`✅ Total grupos: ${grupos.length}`);
    console.log(`✅ Total relaciones: ${relaciones.length}`);
    console.log(`✅ Total tareas: ${tareas.length}\n`);

  } catch (error) {
    console.error('❌ Error al verificar seed:', error);
    throw error;
  }
}

if (require.main === module) {
  verifySeed()
    .then(() => process.exit(0))
    .catch(() => process.exit(1));
}

module.exports = verifySeed;


