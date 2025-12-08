const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const compression = require('compression');
require('dotenv').config();

const logger = require('./utils/logger');
const { validateEnvironment } = require('./config/validateEnv');
try {
  validateEnvironment();
} catch (error) {
  logger.error(error.message);
  process.exit(1);
}

const { sequelize } = require('./models');
const authRoutes = require('./routes/authRoutes');
const tareaRoutes = require('./routes/tareaRoutes');
const familiaRoutes = require('./routes/familiaRoutes');
const codigoInvitacionRoutes = require('./routes/codigoInvitacionRoutes');
const plantillaTareaRoutes = require('./routes/plantillaTareaRoutes');
const solicitudProrrogaRoutes = require('./routes/solicitudProrrogaRoutes');
const solicitudRevisionRoutes = require('./routes/solicitudRevisionRoutes');
const metaRoutes = require('./routes/metaRoutes');
const gamificacionRoutes = require('./routes/gamificacionRoutes');
const recordatorioRoutes = require('./routes/recordatorioRoutes');
const adminRoutes = require('./routes/adminRoutes');
const notificacionVistaRoutes = require('./routes/notificacionVistaRoutes');
const { swaggerUi, specs } = require('./config/swagger');
const { apiLimiter } = require('./middleware/rateLimiter');
const { correlationIdMiddleware } = require('./middleware/correlationId');
const { errorHandler } = require('./utils/errorHandler');

const app = express();
const PORT = process.env.PORT || 3000;

app.use(helmet());
app.use(correlationIdMiddleware); // Correlation IDs para trazabilidad
app.use(compression()); // Comprimir respuestas HTTP
app.use(cors({
  origin: process.env.CORS_ORIGIN || 'http://localhost:4200',
  credentials: true
}));
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ limit: '10mb', extended: true }));

// Rate limiter deshabilitado para testing
// Para reactivarlo después, simplemente descomenta la siguiente línea:
// app.use('/api/', apiLimiter);

app.use('/api-docs', swaggerUi.serve, swaggerUi.setup(specs, {
  customCss: '.swagger-ui .topbar { display: none }',
  customSiteTitle: 'API Control Parental - Documentación'
}));

app.use('/api/auth', authRoutes);
app.use('/api/tareas', tareaRoutes);
app.use('/api/familia', familiaRoutes);
app.use('/api/codigos-invitacion', codigoInvitacionRoutes);
app.use('/api/plantillas-tareas', plantillaTareaRoutes);
app.use('/api/solicitudes-prorroga', solicitudProrrogaRoutes);
app.use('/api/solicitudes-revision', solicitudRevisionRoutes);
app.use('/api/metas', metaRoutes);
app.use('/api/gamificacion', gamificacionRoutes);
app.use('/api/recordatorios', recordatorioRoutes);
app.use('/api/admin', adminRoutes);
app.use('/api/notificaciones-vistas', notificacionVistaRoutes);
app.use('/api/logros', require('./routes/logroRoutes'));

app.get('/health', async (req, res) => {
  const health = {
    status: 'ok',
    timestamp: new Date().toISOString(),
    uptime: process.uptime(),
    environment: process.env.NODE_ENV || 'development',
    version: process.env.npm_package_version || '1.0.0'
  };

  try {
    await sequelize.authenticate();
    health.database = {
      status: 'connected',
      host: process.env.DB_HOST || 'unknown',
      name: process.env.DB_NAME || 'unknown'
    };
    
    health.memory = {
      used: Math.round((process.memoryUsage().heapUsed / 1024 / 1024) * 100) / 100,
      total: Math.round((process.memoryUsage().heapTotal / 1024 / 1024) * 100) / 100,
      unit: 'MB'
    };

    res.json(health);
  } catch (error) {
    health.status = 'degraded';
    health.database = {
      status: 'disconnected',
      error: error.message
    };
    res.status(503).json(health);
  }
});

app.use((req, res, next) => {
  const error = new Error(`Ruta no encontrada: ${req.originalUrl}`);
  error.statusCode = 404;
  next(error);
});

app.use(errorHandler);

const startServer = async () => {
  try {
    try {
      await sequelize.authenticate();
    } catch (authError) {
      if (authError.original && authError.original.code === 'ER_BAD_DB_ERROR') {
        const createDatabase = require('./config/createDatabase');
        const created = await createDatabase();
        if (!created) {
          throw new Error('No se pudo crear la base de datos. Verifica las credenciales en .env');
        }
        await sequelize.authenticate();
      } else {
        throw authError;
      }
    }

    if (process.env.NODE_ENV !== 'production') {
      // Sincronizar modelos sin mostrar logs innecesarios
      await sequelize.sync({ alter: false, logging: false });
      
      try {
        const initSolicitudesTables = require('./config/initSolicitudesTables');
        await initSolicitudesTables();
      } catch (error) {
        // Tablas pueden ya existir, error silenciado
      }

      try {
        const initNotificacionesVistasTable = require('./config/initNotificacionesVistasTable');
        await initNotificacionesVistasTable();
      } catch (error) {
        // Tabla puede ya existir, error silenciado
      }

      try {
        const initLogrosTable = require('./config/initLogrosTable');
        await initLogrosTable();
      } catch (error) {
        // Tabla puede ya existir, error silenciado
      }
    }

    app.listen(PORT, () => {
      logger.info(`Servidor corriendo en http://localhost:${PORT}`);
      logger.info(`Documentación Swagger en http://localhost:${PORT}/api-docs`);
    });
  } catch (error) {
    logger.logError(error, { context: 'startServer' });
    process.exit(1);
  }
};

if (process.env.NODE_ENV !== 'test') {
  startServer();
}

module.exports = app;

