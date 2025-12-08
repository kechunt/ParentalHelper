const express = require('express');
const router = express.Router();
const { body } = require('express-validator');
const { crearMeta, listarMetas, obtenerMeta, obtenerMetaActual, actualizarMeta, eliminarMeta } = require('../controllers/metaController');
const { authenticateToken, requireRole } = require('../middleware/auth');

router.post('/',
  authenticateToken,
  requireRole('padre'),
  [
    body('grupo_familiar_id').isInt().withMessage('ID de grupo familiar inválido'),
    body('hijo_id').isInt().withMessage('ID de hijo inválido'),
    body('titulo').trim().notEmpty().withMessage('El título es requerido').isLength({ max: 200 }).withMessage('El título no puede exceder 200 caracteres'),
    body('premio').trim().notEmpty().withMessage('El premio es requerido').isLength({ max: 200 }).withMessage('El premio no puede exceder 200 caracteres'),
    body('porcentaje_requerido').isFloat({ min: 0, max: 100 }).withMessage('El porcentaje requerido debe estar entre 0 y 100'),
    body('fecha_inicio').isISO8601().withMessage('Fecha de inicio inválida'),
    body('fecha_fin').isISO8601().withMessage('Fecha de fin inválida')
  ],
  crearMeta
);

router.get('/',
  authenticateToken,
  listarMetas
);

router.get('/actual/:hijo_id',
  authenticateToken,
  obtenerMetaActual
);

router.get('/:id',
  authenticateToken,
  obtenerMeta
);

router.put('/:id',
  authenticateToken,
  requireRole('padre'),
  [
    body('titulo').optional().trim().isLength({ max: 200 }).withMessage('El título no puede exceder 200 caracteres'),
    body('premio').optional().trim().isLength({ max: 200 }).withMessage('El premio no puede exceder 200 caracteres'),
    body('porcentaje_requerido').optional().isFloat({ min: 0, max: 100 }).withMessage('El porcentaje requerido debe estar entre 0 y 100'),
    body('fecha_inicio').optional().isISO8601().withMessage('Fecha de inicio inválida'),
    body('fecha_fin').optional().isISO8601().withMessage('Fecha de fin inválida')
  ],
  actualizarMeta
);

router.delete('/:id',
  authenticateToken,
  requireRole('padre'),
  eliminarMeta
);

module.exports = router;
