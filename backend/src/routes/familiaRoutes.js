const express = require('express');
const router = express.Router();
const { body } = require('express-validator');
const { obtenerMiFamilia, agregarHijo, agregarPareja, buscarUsuarios, obtenerHijosDePadre, obtenerTareasPorHijo, obtenerTareasDeTodosLosHijos } = require('../controllers/familiaController');
const { authenticateToken, requireRole } = require('../middleware/auth');

/**
 * @swagger
 * /api/familia:
 *   get:
 *     summary: Obtener información de mi familia
 *     tags: [Familia]
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200:
 *         description: Información de la familia
 */
router.get('/', authenticateToken, obtenerMiFamilia);

/**
 * @swagger
 * /api/familia/hijos:
 *   post:
 *     summary: Agregar hijo a la familia
 *     tags: [Familia]
 *     security:
 *       - bearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - hijo_id
 *               - grupo_familiar_id
 *             properties:
 *               hijo_id:
 *                 type: integer
 *               grupo_familiar_id:
 *                 type: integer
 *     responses:
 *       200:
 *         description: Hijo agregado exitosamente
 */
router.post('/hijos', authenticateToken, requireRole('padre'), 
  [
    body('hijo_id').isInt().withMessage('ID de hijo inválido'),
    body('grupo_familiar_id').isInt().withMessage('ID de grupo inválido')
  ],
  agregarHijo
);

/**
 * @swagger
 * /api/familia/pareja:
 *   post:
 *     summary: Agregar pareja a la familia
 *     tags: [Familia]
 *     security:
 *       - bearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - pareja_id
 *               - grupo_familiar_id
 *             properties:
 *               pareja_id:
 *                 type: integer
 *               grupo_familiar_id:
 *                 type: integer
 *     responses:
 *       200:
 *         description: Pareja agregada exitosamente
 */
router.post('/pareja', authenticateToken, requireRole('padre'),
  [
    body('pareja_id').isInt().withMessage('ID de pareja inválido'),
    body('grupo_familiar_id').isInt().withMessage('ID de grupo inválido')
  ],
  agregarPareja
);

/**
 * @swagger
 * /api/familia/buscar:
 *   get:
 *     summary: Buscar usuarios para agregar a la familia
 *     tags: [Familia]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: query
 *         name: tipo
 *         required: true
 *         schema:
 *           type: string
 *           enum: [padre, hijo]
 *       - in: query
 *         name: grupo_familiar_id
 *         schema:
 *           type: integer
 *       - in: query
 *         name: busqueda
 *         schema:
 *           type: string
 *     responses:
 *       200:
 *         description: Lista de usuarios encontrados
 */
router.get('/buscar', authenticateToken, buscarUsuarios);

/**
 * @swagger
 * /api/familia/hijos:
 *   get:
 *     summary: Obtener lista de hijos del padre
 *     tags: [Familia]
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200:
 *         description: Lista de hijos
 */
router.get('/hijos', authenticateToken, requireRole('padre'), obtenerHijosDePadre);

/**
 * @swagger
 * /api/familia/hijos/{hijo_id}/tareas:
 *   get:
 *     summary: Obtener tareas de un hijo específico
 *     tags: [Familia]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: hijo_id
 *         required: true
 *         schema:
 *           type: integer
 *     responses:
 *       200:
 *         description: Tareas del hijo
 */
router.get('/hijos/:hijo_id/tareas', authenticateToken, requireRole('padre'), obtenerTareasPorHijo);

/**
 * @swagger
 * /api/familia/hijos/tareas:
 *   get:
 *     summary: Obtener tareas de todos los hijos del padre (optimizado - una sola consulta)
 *     tags: [Familia]
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200:
 *         description: Tareas agrupadas por hijo
 *       403:
 *         description: Solo padres pueden ver tareas de hijos
 */
router.get('/hijos/tareas', authenticateToken, requireRole('padre'), obtenerTareasDeTodosLosHijos);

module.exports = router;

