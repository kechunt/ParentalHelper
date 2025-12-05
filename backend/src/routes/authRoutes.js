const express = require('express');
const router = express.Router();
const { body } = require('express-validator');
const { register, login, getProfile, refreshToken, forgotPassword, resetPassword } = require('../controllers/authController');
const { authenticateToken } = require('../middleware/auth');
const { loginLimiter, registerLimiter, authLimiter } = require('../middleware/rateLimiter');

/**
 * @swagger
 * /api/auth/register:
 *   post:
 *     summary: Registro de nuevo usuario
 *     tags: [Autenticación]
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - email
 *               - password
 *               - nombre
 *               - tipo_usuario
 *             properties:
 *               email:
 *                 type: string
 *                 format: email
 *                 example: padre@example.com
 *               password:
 *                 type: string
 *                 minLength: 6
 *                 example: password123
 *               username:
 *                 type: string
 *                 description: Nombre de usuario (opcional, único)
 *                 example: juanperez
 *               nombre:
 *                 type: string
 *                 example: Juan
 *               apellidos:
 *                 type: string
 *                 example: Pérez
 *               tipo_usuario:
 *                 type: string
 *                 enum: [padre, hijo]
 *                 example: padre
 *               fecha_nacimiento:
 *                 type: string
 *                 format: date
 *                 example: 1990-01-01
 *               padre_tutor_id:
 *                 type: integer
 *                 description: ID del padre tutor (opcional, usar código_invitacion es preferido)
 *                 example: 1
 *               codigo_invitacion:
 *                 type: string
 *                 description: Código de invitación del padre (requerido si tipo_usuario es 'hijo' y no se proporciona padre_tutor_id)
 *                 example: ABC12345
 *     responses:
 *       201:
 *         description: Usuario registrado exitosamente
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 success:
 *                   type: boolean
 *                 message:
 *                   type: string
 *                 data:
 *                   type: object
 *                   properties:
 *                     usuario:
 *                       type: object
 *                     token:
 *                       type: string
 *       400:
 *         description: Error de validación o usuario duplicado
 */
router.post('/register', 
  registerLimiter, // Rate limiting específico para registro
  [
    body('email').normalizeEmail().trim().isEmail().withMessage('Email inválido').isLength({ max: 100 }).withMessage('El email no puede exceder 100 caracteres'),
    body('password').trim().isLength({ min: 6, max: 100 }).withMessage('La contraseña debe tener entre 6 y 100 caracteres'),
    body('nombre').trim().escape().notEmpty().withMessage('El nombre es requerido').isLength({ max: 100 }).withMessage('El nombre no puede exceder 100 caracteres'),
    body('apellidos').optional().trim().escape().isLength({ max: 100 }).withMessage('Los apellidos no pueden exceder 100 caracteres'),
    body('username').optional().trim().escape().isLength({ min: 3, max: 50 }).withMessage('El nombre de usuario debe tener entre 3 y 50 caracteres'),
    body('tipo_usuario').trim().isIn(['padre', 'hijo']).withMessage('Tipo de usuario inválido'),
    body('padre_tutor_id').optional().isInt().withMessage('ID de padre tutor inválido'),
    body('codigo_invitacion').optional().trim().toUpperCase().isLength({ min: 6, max: 10 }).withMessage('Código de invitación inválido'),
    body('fecha_nacimiento').optional().isISO8601().withMessage('Fecha de nacimiento debe estar en formato ISO 8601')
  ],
  register
);

/**
 * @swagger
 * /api/auth/login:
 *   post:
 *     summary: Inicio de sesión (acepta email o username)
 *     tags: [Autenticación]
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - password
 *             properties:
 *               email:
 *                 type: string
 *                 format: email
 *                 description: Email del usuario (opcional si se usa username)
 *                 example: admin@controlparental.com
 *               username:
 *                 type: string
 *                 description: Nombre de usuario (opcional si se usa email)
 *                 example: admin
 *               password:
 *                 type: string
 *                 example: admin123
 *     responses:
 *       200:
 *         description: Login exitoso
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 success:
 *                   type: boolean
 *                   example: true
 *                 message:
 *                   type: string
 *                   example: Login exitoso
 *                 data:
 *                   type: object
 *                   properties:
 *                     usuario:
 *                       type: object
 *                       properties:
 *                         id:
 *                           type: integer
 *                         email:
 *                           type: string
 *                         nombre:
 *                           type: string
 *                         tipo_usuario:
 *                           type: string
 *                           enum: [padre, hijo]
 *                     token:
 *                       type: string
 *                       description: JWT token para autenticación
 *       401:
 *         description: Credenciales inválidas
 */
router.post('/login', 
  loginLimiter, // Rate limiting específico para login (5 intentos cada 15 min)
  [
    body('email').optional().normalizeEmail().trim().isEmail().withMessage('Email inválido').isLength({ max: 100 }).withMessage('El email no puede exceder 100 caracteres'),
    body('username').optional().trim().escape().notEmpty().withMessage('Nombre de usuario inválido').isLength({ max: 50 }).withMessage('El nombre de usuario no puede exceder 50 caracteres'),
    body('password').trim().notEmpty().withMessage('La contraseña es requerida').isLength({ max: 100 }).withMessage('La contraseña no puede exceder 100 caracteres')
  ],
  login
);

/**
 * @swagger
 * /api/auth/profile:
 *   get:
 *     summary: Obtener perfil del usuario autenticado
 *     tags: [Autenticación]
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200:
 *         description: Perfil del usuario
 *       401:
 *         description: No autenticado
 */
/**
 * @swagger
 * /api/auth/refresh-token:
 *   post:
 *     summary: Refrescar token de acceso
 *     tags: [Autenticación]
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - refreshToken
 *             properties:
 *               refreshToken:
 *                 type: string
 *     responses:
 *       200:
 *         description: Token refrescado exitosamente
 *       401:
 *         description: Refresh token inválido o expirado
 */
router.post('/refresh-token', 
  [body('refreshToken').trim().notEmpty().withMessage('Refresh token requerido')],
  refreshToken
);

/**
 * @swagger
 * /api/auth/forgot-password:
 *   post:
 *     summary: Solicitar restablecimiento de contraseña
 *     tags: [Autenticación]
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - email
 *             properties:
 *               email:
 *                 type: string
 *                 format: email
 *     responses:
 *       200:
 *         description: Si el email existe, se enviarán instrucciones
 */
router.post('/forgot-password', 
  authLimiter,
  [body('email').normalizeEmail().trim().isEmail().withMessage('Email inválido')],
  forgotPassword
);

/**
 * @swagger
 * /api/auth/reset-password:
 *   post:
 *     summary: Restablecer contraseña con token
 *     tags: [Autenticación]
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - token
 *               - newPassword
 *             properties:
 *               token:
 *                 type: string
 *               newPassword:
 *                 type: string
 *                 minLength: 6
 *     responses:
 *       200:
 *         description: Contraseña restablecida exitosamente
 *       400:
 *         description: Token inválido o expirado
 */
router.post('/reset-password',
  [
    body('token').trim().notEmpty().withMessage('Token requerido'),
    body('newPassword').trim().isLength({ min: 6 }).withMessage('La contraseña debe tener al menos 6 caracteres')
  ],
  resetPassword
);

router.get('/profile', authenticateToken, getProfile);

module.exports = router;


