const express = require('express');
const router = express.Router();
const { body } = require('express-validator');
const { crearSolicitud, listarSolicitudes, responderSolicitud } = require('../controllers/solicitudRevisionController');
const { authenticateToken, requireRole } = require('../middleware/auth');

router.post('/',
  authenticateToken,
  requireRole('hijo'),
  [
    body('tarea_id').isInt().withMessage('ID de tarea inválido'),
    body('nuevo_estado').isIn(['realizada', 'no_realizada']).withMessage('Nuevo estado inválido'),
    body('justificacion').trim().notEmpty().withMessage('La justificación es requerida').isLength({ max: 1000 }).withMessage('La justificación no puede exceder 1000 caracteres')
  ],
  crearSolicitud
);

router.get('/',
  authenticateToken,
  listarSolicitudes
);

router.patch('/:id/responder',
  authenticateToken,
  requireRole('padre'),
  [
    body('estado').isIn(['aceptada', 'denegada']).withMessage('Estado inválido'),
    body('accion').optional().isIn(['cambiar_estado', 'dar_tiempo']).withMessage('Acción inválida'),
    body('nueva_fecha').optional().isISO8601().withMessage('Fecha inválida'),
    body('nueva_hora').optional().matches(/^([0-1]?[0-9]|2[0-3]):[0-5][0-9]:[0-5][0-9]$/).withMessage('Hora inválida (formato: HH:mm:ss)'),
    body('comentario_padre').optional().trim().isLength({ max: 500 }).withMessage('El comentario no puede exceder 500 caracteres')
  ],
  responderSolicitud
);

module.exports = router;
