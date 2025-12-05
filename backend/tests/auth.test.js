const request = require('supertest');
const { Usuario, GrupoFamiliar, UsuarioGrupo, sequelize } = require('../src/models');

// Importar app después de configurar el entorno
let app;
beforeAll(async () => {
  // Configurar entorno de prueba
  process.env.NODE_ENV = 'test';
  
  // Conectar a la base de datos
  try {
    await sequelize.authenticate();
    // Limpiar base de datos antes de las pruebas (orden correcto por foreign keys)
    await UsuarioGrupo.destroy({ where: {}, force: true });
    await GrupoFamiliar.destroy({ where: {}, force: true });
    await Usuario.destroy({ where: {}, force: true });
    
    // Importar app después de limpiar
    app = require('../src/server');
  } catch (error) {
    console.error('Error al conectar a la base de datos:', error);
    throw error;
  }
});

afterAll(async () => {
  // Cerrar conexión
  await sequelize.close();
});

describe('Autenticación API', () => {
  describe('POST /api/auth/register', () => {
    test('Debería registrar un nuevo usuario padre exitosamente', async () => {
      const nuevoUsuario = {
        email: 'padre1@test.com',
        password: 'password123',
        nombre: 'Juan',
        apellidos: 'Pérez',
        tipo_usuario: 'padre',
        fecha_nacimiento: '1980-01-01'
      };

      const response = await request(app)
        .post('/api/auth/register')
        .send(nuevoUsuario)
        .expect(201);

      expect(response.body.success).toBe(true);
      expect(response.body.message).toBe('Usuario registrado exitosamente');
      expect(response.body.data).toHaveProperty('usuario');
      expect(response.body.data).toHaveProperty('token');
      expect(response.body.data.usuario.email).toBe(nuevoUsuario.email);
      expect(response.body.data.usuario.tipo_usuario).toBe('padre');
      expect(response.body.data.usuario.grupo_familiar).not.toBeNull();
    });

    test('Debería registrar un nuevo usuario hijo exitosamente', async () => {
      const nuevoUsuario = {
        email: 'hijo1@test.com',
        password: 'password123',
        nombre: 'Pedro',
        apellidos: 'Pérez',
        tipo_usuario: 'hijo',
        fecha_nacimiento: '2010-01-01'
      };

      const response = await request(app)
        .post('/api/auth/register')
        .send(nuevoUsuario)
        .expect(201);

      expect(response.body.success).toBe(true);
      expect(response.body.data.usuario.tipo_usuario).toBe('hijo');
    });

    test('Debería fallar al registrar usuario con email duplicado', async () => {
      const usuarioDuplicado = {
        email: 'padre1@test.com',
        password: 'password123',
        nombre: 'Otro',
        tipo_usuario: 'padre'
      };

      const response = await request(app)
        .post('/api/auth/register')
        .send(usuarioDuplicado)
        .expect(400);

      expect(response.body.success).toBe(false);
      expect(response.body.message).toContain('ya está registrado');
    });

    test('Debería fallar con contraseña menor a 6 caracteres', async () => {
      const usuarioInvalido = {
        email: 'test@test.com',
        password: '12345',
        nombre: 'Test',
        tipo_usuario: 'padre'
      };

      const response = await request(app)
        .post('/api/auth/register')
        .send(usuarioInvalido)
        .expect(400);

      expect(response.body.success).toBe(false);
    });

    test('Debería fallar con email inválido', async () => {
      const usuarioInvalido = {
        email: 'email-invalido',
        password: 'password123',
        nombre: 'Test',
        tipo_usuario: 'padre'
      };

      const response = await request(app)
        .post('/api/auth/register')
        .send(usuarioInvalido)
        .expect(400);

      expect(response.body.success).toBe(false);
    });
  });

  describe('POST /api/auth/login', () => {
    test('Debería hacer login exitoso con credenciales válidas', async () => {
      const credenciales = {
        email: 'padre1@test.com',
        password: 'password123'
      };

      const response = await request(app)
        .post('/api/auth/login')
        .send(credenciales)
        .expect(200);

      expect(response.body.success).toBe(true);
      expect(response.body.message).toBe('Login exitoso');
      expect(response.body.data).toHaveProperty('usuario');
      expect(response.body.data).toHaveProperty('token');
      expect(response.body.data.usuario.email).toBe(credenciales.email);
    });

    test('Debería fallar con credenciales incorrectas (email)', async () => {
      const credenciales = {
        email: 'noexiste@test.com',
        password: 'password123'
      };

      const response = await request(app)
        .post('/api/auth/login')
        .send(credenciales)
        .expect(401);

      expect(response.body.success).toBe(false);
      expect(response.body.message).toBe('Credenciales inválidas');
    });

    test('Debería fallar con credenciales incorrectas (password)', async () => {
      const credenciales = {
        email: 'padre1@test.com',
        password: 'password-incorrecta'
      };

      const response = await request(app)
        .post('/api/auth/login')
        .send(credenciales)
        .expect(401);

      expect(response.body.success).toBe(false);
      expect(response.body.message).toBe('Credenciales inválidas');
    });

    test('Debería fallar sin email', async () => {
      const credenciales = {
        password: 'password123'
      };

      const response = await request(app)
        .post('/api/auth/login')
        .send(credenciales)
        .expect(400);

      expect(response.body.success).toBe(false);
    });

    test('Debería fallar sin password', async () => {
      const credenciales = {
        email: 'padre1@test.com'
      };

      const response = await request(app)
        .post('/api/auth/login')
        .send(credenciales)
        .expect(400);

      expect(response.body.success).toBe(false);
    });
  });
});
