// Configuración global para las pruebas
process.env.NODE_ENV = 'test';
process.env.JWT_SECRET = 'test_secret_key_for_jest';
process.env.JWT_EXPIRES_IN = '24h';

// Configurar variables de entorno de prueba si no existen
if (!process.env.DB_NAME) {
  process.env.DB_NAME = 'Loktarogar';
}
if (!process.env.DB_USER) {
  process.env.DB_USER = 'root';
}
if (!process.env.DB_PASSWORD) {
  process.env.DB_PASSWORD = 'Loktarogar';
}
if (!process.env.DB_HOST) {
  process.env.DB_HOST = 'localhost';
}
if (!process.env.DB_PORT) {
  process.env.DB_PORT = '3306';
}


