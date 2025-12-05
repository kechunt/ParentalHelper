const express = require('express');
const router = express.Router();
const { authenticateToken, requireRole } = require('../middleware/auth');
const {
  crearPlantilla,
  listarPlantillas,
  actualizarPlantilla,
  eliminarPlantilla,
  asignarPlantilla,
  listarAsignaciones,
  actualizarAsignacion,
  eliminarAsignacion,
  buscarPlantillas
} = require('../controllers/plantillaTareaController');
const { body, query, param, validationResult } = require('express-validator');

/**
 * @route POST /api/plantillas-tareas
 * @desc Crear una nueva plantilla de tarea
 * @access Private (Padres)
 */
router.post(
  '/',
  authenticateToken,
  requireRole('padre'),
  [
    body('titulo')
      .trim()
      .isLength({ min: 1, max: 200 })
      .withMessage('El título debe tener entre 1 y 200 caracteres'),
    body('descripcion')
      .optional()
      .trim()
      .isLength({ max: 2000 })
      .withMessage('La descripción no puede exceder 2000 caracteres'),
    body('duracion_minutos')
      .optional()
      .isInt({ min: 1, max: 1440 })
      .withMessage('La duración debe estar entre 1 y 1440 minutos')
  ],
  (req, res, next) => {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({
        success: false,
        message: 'Errores de validación',
        errors: errors.array()
      });
    }
    next();
  },
  crearPlantilla
);

/**
 * @route GET /api/plantillas-tareas
 * @desc Listar todas las plantillas del grupo familiar
 * @access Private (Padres)
 */
router.get(
  '/',
  authenticateToken,
  requireRole('padre'),
  listarPlantillas
);

/**
 * @route GET /api/plantillas-tareas/buscar
 * @desc Buscar plantillas por texto (autocompletado)
 * @access Private (Padres)
 */
router.get(
  '/buscar',
  authenticateToken,
  requireRole('padre'),
  [
    query('busqueda')
      .optional()
      .trim()
      .isLength({ max: 200 })
      .withMessage('La búsqueda no puede exceder 200 caracteres')
  ],
  (req, res, next) => {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({
        success: false,
        message: 'Errores de validación',
        errors: errors.array()
      });
    }
    next();
  },
  buscarPlantillas
);

/**
 * @route POST /api/plantillas-tareas/asignar
 * @desc Asignar una plantilla a un hijo con días y horario
 * @access Private (Padres)
 */
router.post(
  '/asignar',
  authenticateToken,
  requireRole('padre'),
  [
    body('plantilla_id')
      .isInt({ min: 1 })
      .withMessage('El ID de plantilla es requerido'),
    body('asignado_a')
      .isInt({ min: 1 })
      .withMessage('El ID del hijo asignado es requerido'),
    body('hora')
      .optional()
      .matches(/^([0-1][0-9]|2[0-3]):[0-5][0-9]$/)
      .withMessage('El formato de hora debe ser HH:mm (24 horas)'),
    body('lunes').optional().isBoolean(),
    body('martes').optional().isBoolean(),
    body('miercoles').optional().isBoolean(),
    body('jueves').optional().isBoolean(),
    body('viernes').optional().isBoolean(),
    body('sabado').optional().isBoolean(),
    body('domingo').optional().isBoolean()
  ],
  (req, res, next) => {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({
        success: false,
        message: 'Errores de validación',
        errors: errors.array()
      });
    }
    next();
  },
  asignarPlantilla
);

/**
 * @route PUT /api/plantillas-tareas/:id
 * @desc Actualizar una plantilla
 * @access Private (Padres)
 */
router.put(
  '/:id',
  authenticateToken,
  requireRole('padre'),
  [
    body('titulo')
      .optional()
      .trim()
      .isLength({ min: 1, max: 200 })
      .withMessage('El título debe tener entre 1 y 200 caracteres'),
    body('descripcion')
      .optional()
      .trim()
      .isLength({ max: 2000 })
      .withMessage('La descripción no puede exceder 2000 caracteres'),
    body('duracion_minutos')
      .optional()
      .isInt({ min: 1, max: 1440 })
      .withMessage('La duración debe estar entre 1 y 1440 minutos')
  ],
  (req, res, next) => {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({
        success: false,
        message: 'Errores de validación',
        errors: errors.array()
      });
    }
    next();
  },
  actualizarPlantilla
);

/**
 * @route DELETE /api/plantillas-tareas/:id
 * @desc Eliminar una plantilla
 * @access Private (Padres)
 */
router.delete(
  '/:id',
  authenticateToken,
  requireRole('padre'),
  eliminarPlantilla
);

/**
 * @route GET /api/plantillas-tareas/asignaciones
 * @desc Listar asignaciones de plantillas
 * @access Private (Padres)
 */
router.get(
  '/asignaciones',
  authenticateToken,
  requireRole('padre'),
  [
    query('hijo_id')
      .optional()
      .isInt({ min: 1 })
      .withMessage('El ID del hijo debe ser un número válido')
  ],
  (req, res, next) => {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({
        success: false,
        message: 'Errores de validación',
        errors: errors.array()
      });
    }
    next();
  },
  listarAsignaciones
);

/**
 * @route PUT /api/plantillas-tareas/asignaciones/:id
 * @desc Actualizar una asignación de plantilla
 * @access Private (Padres)
 */
router.put(
  '/asignaciones/:id',
  authenticateToken,
  requireRole('padre'),
  [
    body('hora')
      .optional()
      .matches(/^([0-1][0-9]|2[0-3]):[0-5][0-9]$/)
      .withMessage('El formato de hora debe ser HH:mm (24 horas)'),
    body('lunes').optional().isBoolean(),
    body('martes').optional().isBoolean(),
    body('miercoles').optional().isBoolean(),
    body('jueves').optional().isBoolean(),
    body('viernes').optional().isBoolean(),
    body('sabado').optional().isBoolean(),
    body('domingo').optional().isBoolean()
  ],
  (req, res, next) => {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({
        success: false,
        message: 'Errores de validación',
        errors: errors.array()
      });
    }
    next();
  },
  actualizarAsignacion
);

/**
 * @route DELETE /api/plantillas-tareas/asignaciones/:id
 * @desc Eliminar una asignación de plantilla
 * @access Private (Padres)
 */
router.delete(
  '/asignaciones/:id',
  authenticateToken,
  requireRole('padre'),
  eliminarAsignacion
);

module.exports = router;

