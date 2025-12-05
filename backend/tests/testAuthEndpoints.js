const request = require('supertest');
const app = require('../src/server');
const { Usuario, sequelize } = require('../src/models');

async function testAuth() {
  try {
    await sequelize.authenticate();
    console.log('✅ Conexión establecida\n');

    // Test 1: Login con username
    console.log('🧪 Test 1: Login con username "admin"');
    const res1 = await request(app)
      .post('/api/auth/login')
      .send({
        username: 'admin',
        password: 'admin123'
      });
    
    console.log(`   Status: ${res1.status}`);
    console.log(`   Success: ${res1.body.success}`);
    console.log(`   Message: ${res1.body.message}`);
    if (res1.body.success) {
      console.log(`   ✅ Token recibido: ${res1.body.data.token ? 'SÍ' : 'NO'}`);
    } else {
      console.log(`   ❌ Error: ${JSON.stringify(res1.body)}`);
    }
    console.log('');

    // Test 2: Login con email
    console.log('🧪 Test 2: Login con email "admin@controlparental.com"');
    const res2 = await request(app)
      .post('/api/auth/login')
      .send({
        email: 'admin@controlparental.com',
        password: 'admin123'
      });
    
    console.log(`   Status: ${res2.status}`);
    console.log(`   Success: ${res2.body.success}`);
    if (res2.body.success) {
      console.log(`   ✅ Token recibido: ${res2.body.data.token ? 'SÍ' : 'NO'}`);
    } else {
      console.log(`   ❌ Error: ${res2.body.message}`);
    }
    console.log('');

    // Test 3: Registro de nuevo usuario
    console.log('🧪 Test 3: Registrar nuevo usuario');
    const testEmail = `test${Date.now()}@example.com`;
    const res3 = await request(app)
      .post('/api/auth/register')
      .send({
        email: testEmail,
        password: 'test123456',
        nombre: 'Test',
        apellidos: 'Usuario',
        tipo_usuario: 'padre'
      });
    
    console.log(`   Status: ${res3.status}`);
    console.log(`   Success: ${res3.body.success}`);
    console.log(`   Message: ${res3.body.message}`);
    if (res3.body.success) {
      console.log(`   ✅ Usuario creado: ${res3.body.data.usuario.email}`);
      console.log(`   ✅ Token recibido: ${res3.body.data.token ? 'SÍ' : 'NO'}`);
    } else {
      console.log(`   ❌ Error: ${res3.body.message}`);
      if (res3.body.errors) {
        console.log(`   Errores: ${JSON.stringify(res3.body.errors)}`);
      }
    }
    console.log('');

    // Test 4: Verificar usuario en BD
    console.log('🧪 Test 4: Verificar usuario en BD');
    const usuarioBD = await Usuario.findOne({ where: { email: testEmail } });
    if (usuarioBD) {
      console.log(`   ✅ Usuario encontrado en BD: ${usuarioBD.email}`);
      console.log(`   - ID: ${usuarioBD.id}`);
      console.log(`   - Nombre: ${usuarioBD.nombre}`);
    } else {
      console.log(`   ❌ Usuario NO encontrado en BD`);
    }

    await sequelize.close();
    process.exit(0);
  } catch (error) {
    console.error('❌ Error:', error);
    process.exit(1);
  }
}

testAuth();













