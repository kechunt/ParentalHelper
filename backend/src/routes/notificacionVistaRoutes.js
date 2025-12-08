const express = require('express');
const router = express.Router();
const { authenticateToken } = require('../middleware/auth');
const { marcarComoVista, verificarSiVista, verificarMultiples } = require('../controllers/notificacionVistaController');

/**
 * @route POST /api/notificaciones-vistas
 * @desc Marcar una notificación como vista
 * @access Private
 */
router.post('/', authenticateToken, marcarComoVista);

/**
 * @route GET /api/notificaciones-vistas/verificar
 * @desc Verificar si una notificación ya fue vista
 * @access Private
 */
router.get('/verificar', authenticateToken, verificarSiVista);

/**
 * @route POST /api/notificaciones-vistas/verificar-multiples
 * @desc Verificar múltiples notificaciones a la vez
 * @access Private
 */
router.post('/verificar-multiples', authenticateToken, verificarMultiples);

module.exports = router;
