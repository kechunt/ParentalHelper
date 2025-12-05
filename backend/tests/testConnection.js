const { Usuario, sequelize } = require('../src/models');

async function testConnection() {
  try {
    console.log('🔍 Probando conexión a la base de datos...\n');
    
    await sequelize.authenticate();
    console.log('✅ Conexión a MySQL establecida correctamente.\n');

    // Buscar usuario admin
    console.log('🔍 Buscando usuario admin...');
    const admin = await Usuario.findOne({
      where: {
        [require('sequelize').Op.or]: [
          { username: 'admin' },
          { email: 'admin@controlparental.com' }
        ]
      }
    });

    if (admin) {
      console.log('✅ Usuario admin encontrado:');
      console.log(`   - ID: ${admin.id}`);
      console.log(`   - Username: ${admin.username}`);
      console.log(`   - Email: ${admin.email}`);
      console.log(`   - Nombre: ${admin.nombre}`);
      console.log(`   - Activo: ${admin.activo}`);
      
      // Probar contraseña
      console.log('\n🔐 Probando contraseña "admin123"...');
      const passwordMatch = await admin.comparePassword('admin123');
      console.log(`   - Contraseña válida: ${passwordMatch ? '✅ SÍ' : '❌ NO'}`);
      
      if (!passwordMatch) {
        console.log('\n⚠️  La contraseña no coincide. Actualizando contraseña...');
        admin.password = 'admin123';
        await admin.save();
        console.log('✅ Contraseña actualizada.');
        
        // Verificar de nuevo
        const newMatch = await admin.reload();
        const verifyMatch = await admin.comparePassword('admin123');
        console.log(`   - Verificación: ${verifyMatch ? '✅ SÍ' : '❌ NO'}`);
      }
    } else {
      console.log('❌ Usuario admin NO encontrado.');
      console.log('   Creando usuario admin...');
      
      const newAdmin = await Usuario.create({
        username: 'admin',
        email: 'admin@controlparental.com',
        password: 'admin123',
        nombre: 'Administrador',
        apellidos: 'Sistema',
        tipo_usuario: 'padre',
        fecha_nacimiento: '1990-01-01',
        activo: true
      });
      
      console.log('✅ Usuario admin creado exitosamente.');
      console.log(`   - ID: ${newAdmin.id}`);
    }

    // Probar login completo
    console.log('\n🔐 Probando login completo...');
    const testLogin = await Usuario.findOne({
      where: {
        [require('sequelize').Op.or]: [
          { username: 'admin' },
          { email: 'admin' }
        ]
      }
    });

    if (testLogin) {
      const testPassword = await testLogin.comparePassword('admin123');
      console.log(`   - Usuario encontrado: ✅`);
      console.log(`   - Contraseña válida: ${testPassword ? '✅' : '❌'}`);
    } else {
      console.log('   - Usuario NO encontrado con username "admin"');
    }

    // Probar búsqueda por email
    const testEmail = await Usuario.findOne({
      where: {
        [require('sequelize').Op.or]: [
          { email: 'admin@controlparental.com' },
          { username: 'admin@controlparental.com' }
        ]
      }
    });

    if (testEmail) {
      console.log(`   - Usuario encontrado por email: ✅`);
    }

    console.log('\n✅ Pruebas completadas.');
    await sequelize.close();
    process.exit(0);
  } catch (error) {
    console.error('❌ Error:', error);
    process.exit(1);
  }
}

testConnection();













