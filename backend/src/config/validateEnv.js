/**
 * Validación de variables de entorno críticas
 * Este módulo valida que todas las variables de entorno requeridas existan
 * antes de iniciar el servidor
 */

require('dotenv').config();

const requiredEnvVars = {
  // Variables críticas para producción
  production: [
    'JWT_SECRET',
    'DB_HOST',
    'DB_NAME',
    'DB_USER',
    'DB_PASSWORD'
  ],
  // Variables opcionales pero recomendadas
  development: [
    'JWT_SECRET',
    'DB_HOST',
    'DB_NAME'
  ]
};

/**
 * Valida que todas las variables de entorno requeridas estén definidas
 * @throws {Error} Si falta alguna variable crítica
 */
function validateEnvironment() {
  const env = process.env.NODE_ENV || 'development';
  const varsToCheck = env === 'production' 
    ? requiredEnvVars.production 
    : requiredEnvVars.development;

  const missingVars = [];
  const emptyVars = [];

  varsToCheck.forEach(varName => {
    if (!(varName in process.env)) {
      missingVars.push(varName);
    } else if (process.env[varName] === '' || process.env[varName] === null || process.env[varName] === undefined) {
      emptyVars.push(varName);
    }
  });

  if (missingVars.length > 0 || emptyVars.length > 0) {
    let errorMessage = '❌ Variables de entorno faltantes o vacías:\n\n';
    
    if (missingVars.length > 0) {
      errorMessage += `Variables faltantes (${missingVars.length}):\n`;
      missingVars.forEach(v => {
        errorMessage += `  - ${v}\n`;
      });
      errorMessage += '\n';
    }

    if (emptyVars.length > 0) {
      errorMessage += `Variables vacías (${emptyVars.length}):\n`;
      emptyVars.forEach(v => {
        errorMessage += `  - ${v}\n`;
      });
      errorMessage += '\n';
    }

    errorMessage += 'Por favor, configura estas variables en tu archivo .env\n';
    errorMessage += 'Ejemplo:\n';
    errorMessage += '  JWT_SECRET=tu_secreto_super_seguro\n';
    errorMessage += '  DB_HOST=localhost\n';
    errorMessage += '  DB_NAME=tu_base_datos\n';
    errorMessage += '  DB_USER=tu_usuario\n';
    errorMessage += '  DB_PASSWORD=tu_contraseña\n';

    throw new Error(errorMessage);
  }

  // Validaciones adicionales de formato
  const warnings = [];

  // Validar que JWT_SECRET tenga una longitud mínima razonable
  if (process.env.JWT_SECRET && process.env.JWT_SECRET.length < 32) {
    warnings.push('⚠️  ADVERTENCIA: JWT_SECRET debería tener al menos 32 caracteres para mayor seguridad');
  }

  // Validar formato de puerto
  if (process.env.PORT && isNaN(parseInt(process.env.PORT))) {
    warnings.push(`⚠️  ADVERTENCIA: PORT debe ser un número válido. Valor actual: ${process.env.PORT}`);
  }

  // Validar formato de puerto de base de datos
  if (process.env.DB_PORT && isNaN(parseInt(process.env.DB_PORT))) {
    warnings.push(`⚠️  ADVERTENCIA: DB_PORT debe ser un número válido. Valor actual: ${process.env.DB_PORT}`);
  }

  // Mostrar advertencias si las hay
  if (warnings.length > 0) {
    console.warn('\n⚠️  Advertencias de configuración:\n');
    warnings.forEach(warning => console.warn(`  ${warning}`));
    console.warn('');
  }

  // Mostrar confirmación de variables validadas
  if (env === 'development') {
    console.log('✅ Variables de entorno validadas correctamente');
    console.log(`   - Entorno: ${env}`);
    console.log(`   - Variables verificadas: ${varsToCheck.length}\n`);
  }
}

module.exports = { validateEnvironment };

