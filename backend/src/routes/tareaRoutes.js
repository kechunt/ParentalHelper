const express = require('express');
const router = express.Router();
const { body } = require('express-validator');
const { crearTarea, listarTareas, actualizarEstadoTarea, actualizarTarea, obtenerEstadisticas, obtenerEstadisticasDetalladas } = require('../controllers/tareaController');
const { authenticateToken, requireRole } = require('../middleware/auth');

/**
 * @swagger
 * /api/tareas:
 *   post:
 *     summary: Crear una nueva tarea (solo padres)
 *     tags: [Tareas]
 *     security:
 *       - bearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - grupo_familiar_id
 *               - asignado_a
 *               - titulo
 *               - fecha
 *             properties:
 *               grupo_familiar_id:
 *                 type: integer
 *                 example: 1
 *               asignado_a:
 *                 type: integer
 *                 description: ID del hijo al que se asigna la tarea
 *                 example: 31
 *               titulo:
 *                 type: string
 *                 example: Hacer la tarea de matemáticas
 *               descripcion:
 *                 type: string
 *                 example: Completar ejercicios del capítulo 5
 *               fecha:
 *                 type: string
 *                 format: date
 *                 example: 2025-01-15
 *               hora:
 *                 type: string
 *                 format: time
 *                 example: 16:00:00
 *               duracion_minutos:
 *                 type: integer
 *                 example: 30
 *               alerta_minutos_antes:
 *                 type: integer
 *                 enum: [30, 60]
 *                 example: 30
 *               tipo_meta:
 *                 type: string
 *                 enum: [diaria, semanal]
 *                 example: diaria
 *     responses:
 *       201:
 *         description: Tarea creada exitosamente
 *       400:
 *         description: Error de validación
 *       401:
 *         description: No autenticado
 *       403:
 *         description: Solo padres pueden crear tareas
 *   get:
 *     summary: Listar tareas del usuario autenticado
 *     tags: [Tareas]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: query
 *         name: estado
 *         schema:
 *           type: string
 *           enum: [pendiente, realizada, no_realizada]
 *         description: Filtrar por estado
 *       - in: query
 *         name: fecha
 *         schema:
 *           type: string
 *           format: date
 *         description: Filtrar por fecha (YYYY-MM-DD)
 *     responses:
 *       200:
 *         description: Lista de tareas
 *       401:
 *         description: No autenticado
 */
router.post('/', 
  authenticateToken, 
  requireRole('padre'),
  [
    body('grupo_familiar_id').isInt().withMessage('ID de grupo familiar inválido'),
    body('asignado_a').isInt().withMessage('ID de hijo inválido'),
    body('titulo').trim().escape().notEmpty().withMessage('El título es requerido').isLength({ max: 200 }).withMessage('El título no puede exceder 200 caracteres'),
    body('descripcion').optional().trim().escape().isLength({ max: 2000 }).withMessage('La descripción no puede exceder 2000 caracteres'),
    body('fecha').isISO8601().withMessage('Fecha inválida'),
    body('hora').optional().matches(/^([0-1]?[0-9]|2[0-3]):[0-5][0-9]:[0-5][0-9]$/).withMessage('Hora inválida (formato: HH:mm:ss)'),
    body('duracion_minutos').optional().isInt({ min: 1, max: 1440 }).withMessage('Duración inválida (máximo 1440 minutos = 24 horas)'),
    body('alerta_minutos_antes').optional().isIn([30, 60]).withMessage('Alerta debe ser 30 o 60 minutos'),
    body('tipo_meta').optional().trim().isIn(['diaria', 'semanal']).withMessage('Tipo de meta inválido')
  ],
  crearTarea
);
router.get('/', authenticateToken, listarTareas);

/**
 * @swagger
 * /api/tareas/{id}:
 *   patch:
 *     summary: Actualizar estado de una tarea
 *     tags: [Tareas]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: integer
 *         description: ID de la tarea
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             properties:
 *               estado:
 *                 type: string
 *                 enum: [pendiente, realizada, no_realizada]
 *                 example: realizada
 *               comentario_hijo:
 *                 type: string
 *                 description: Comentario del hijo (opcional)
 *                 example: Tarea completada exitosamente
 *     responses:
 *       200:
 *         description: Tarea actualizada exitosamente
 *       400:
 *         description: Error de validación
 *       401:
 *         description: No autenticado
 *       404:
 *         description: Tarea no encontrada
 */
router.patch('/:id', 
  authenticateToken,
  [
    body('estado').trim().isIn(['pendiente', 'realizada', 'no_realizada']).withMessage('Estado inválido'),
    body('comentario_hijo').optional().trim().escape().isLength({ max: 500 }).withMessage('El comentario no puede exceder 500 caracteres')
  ],
  actualizarEstadoTarea
);

/**
 * @swagger
 * /api/tareas/{id}:
 *   put:
 *     summary: Actualizar una tarea completamente (solo padres)
 *     tags: [Tareas]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: integer
 *         description: ID de la tarea
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             properties:
 *               titulo:
 *                 type: string
 *                 example: Hacer la tarea de matemáticas
 *               descripcion:
 *                 type: string
 *                 example: Completar ejercicios del capítulo 5
 *               fecha:
 *                 type: string
 *                 format: date
 *                 example: 2025-01-15
 *               hora:
 *                 type: string
 *                 format: time
 *                 example: 16:00:00
 *               duracion_minutos:
 *                 type: integer
 *                 example: 30
 *               alerta_minutos_antes:
 *                 type: integer
 *                 example: 30
 *               tipo_meta:
 *                 type: string
 *                 enum: [diaria, semanal]
 *               asignado_a:
 *                 type: integer
 *                 description: ID del hijo (solo para padres)
 *     responses:
 *       200:
 *         description: Tarea actualizada exitosamente
 *       400:
 *         description: Error de validación
 *       401:
 *         description: No autenticado
 *       403:
 *         description: No autorizado
 *       404:
 *         description: Tarea no encontrada
 */
router.put('/:id',
  authenticateToken,
  requireRole('padre'),
  [
    body('titulo').optional().trim().escape().notEmpty().withMessage('El título no puede estar vacío').isLength({ max: 200 }).withMessage('El título no puede exceder 200 caracteres'),
    body('descripcion').optional().trim().escape().isLength({ max: 2000 }).withMessage('La descripción no puede exceder 2000 caracteres'),
    body('fecha').optional().isISO8601().withMessage('Fecha inválida'),
    body('hora').optional().matches(/^([0-1]?[0-9]|2[0-3]):[0-5][0-9]:[0-5][0-9]$/).withMessage('Hora inválida (formato: HH:mm:ss)'),
    body('duracion_minutos').optional().isInt({ min: 1, max: 1440 }).withMessage('Duración inválida (máximo 1440 minutos = 24 horas)'),
    body('alerta_minutos_antes').optional().isIn([30, 60]).withMessage('Alerta debe ser 30 o 60 minutos'),
    body('tipo_meta').optional().trim().isIn(['diaria', 'semanal']).withMessage('Tipo de meta inválido'),
    body('asignado_a').optional().isInt().withMessage('ID de hijo inválido')
  ],
  actualizarTarea
);

/**
 * @swagger
 * /api/tareas/estadisticas:
 *   get:
 *     summary: Obtener estadísticas de tareas (solo padres)
 *     tags: [Tareas]
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200:
 *         description: Estadísticas de tareas
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 success:
 *                   type: boolean
 *                 data:
 *                   type: object
 *                   properties:
 *                     total:
 *                       type: integer
 *                     realizadas:
 *                       type: integer
 *                     no_realizadas:
 *                       type: integer
 *                     pendientes:
 *                       type: integer
 *                     porcentaje_completitud:
 *                       type: number
 *       401:
 *         description: No autenticado
 *       403:
 *         description: Solo padres pueden ver estadísticas
 */
router.get('/estadisticas', authenticateToken, obtenerEstadisticas);
router.get('/estadisticas/detalladas', authenticateToken, obtenerEstadisticasDetalladas);

module.exports = router;


