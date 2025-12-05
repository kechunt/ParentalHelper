const { Usuario, sequelize } = require('../models');
require('dotenv').config();

async function changeAnaPassword() {
  try {
    console.log('🔐 Cambiando contraseña de ana...\n');

    await sequelize.authenticate();
    console.log('✅ Conexión a MySQL establecida correctamente.\n');

    const ana = await Usuario.findOne({
      where: {
        [require('sequelize').Op.or]: [
          { nombre: 'Ana' },
          { email: { [require('sequelize').Op.like]: '%ana%' } }
        ]
      }
    });

    if (!ana) {
      console.log('❌ Usuario "ana" no encontrado.');
      console.log('🔍 Buscando usuarios con "ana" en el nombre o email...\n');
      
      const usuariosAna = await Usuario.findAll({
        where: {
          [require('sequelize').Op.or]: [
            { nombre: { [require('sequelize').Op.like]: '%ana%' } },
            { email: { [require('sequelize').Op.like]: '%ana%' } }
          ]
        },
        attributes: ['id', 'nombre', 'apellidos', 'email', 'username']
      });

      if (usuariosAna.length === 0) {
        console.log('❌ No se encontraron usuarios con "ana" en el nombre o email.');
        return;
      }

      console.log('📋 Usuarios encontrados:');
      usuariosAna.forEach((u, i) => {
        console.log(`   ${i + 1}. ${u.nombre} ${u.apellidos || ''} (${u.email})`);
      });
      console.log('\n⚠️  Por favor, especifica cuál usuario quieres actualizar.');
      return;
    }

    console.log('✅ Usuario encontrado:');
    console.log(`   - ID: ${ana.id}`);
    console.log(`   - Nombre: ${ana.nombre} ${ana.apellidos || ''}`);
    console.log(`   - Email: ${ana.email}`);
    console.log(`   - Username: ${ana.username || 'N/A'}\n`);

    console.log('🔐 Cambiando contraseña a "admin123"...');
    ana.password = 'admin123';
    await ana.save();

    console.log('✅ Contraseña actualizada exitosamente.\n');

    console.log('🔍 Verificando nueva contraseña...');
    const passwordMatch = await ana.reload();
    const verifyMatch = await ana.comparePassword('admin123');
    console.log(`   - Contraseña válida: ${verifyMatch ? '✅ SÍ' : '❌ NO'}\n`);

    console.log('✅ Proceso completado!');
    console.log('🔑 Credenciales actualizadas:');
    console.log(`   - Email: ${ana.email}`);
    console.log(`   - Username: ${ana.username || ana.email}`);
    console.log(`   - Contraseña: admin123\n`);

  } catch (error) {
    console.error('❌ Error al cambiar contraseña:', error);
  } finally {
    await sequelize.close();
  }
}

if (require.main === module) {
  changeAnaPassword();
}

module.exports = changeAnaPassword;













