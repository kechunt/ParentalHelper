const express = require('express');
const router = express.Router();
const { authenticateToken } = require('../middleware/auth');
const {
  obtenerLogros,
  obtenerLogroPorId,
  crearLogro,
  actualizarLogro,
  eliminarLogro
} = require('../controllers/logroController');

/**
 * @route GET /api/logros
 * @desc Obtener todos los logros
 * @access Private
 */
router.get('/', authenticateToken, obtenerLogros);

/**
 * @route GET /api/logros/:id
 * @desc Obtener un logro por ID
 * @access Private
 */
router.get('/:id', authenticateToken, obtenerLogroPorId);

/**
 * @route POST /api/logros
 * @desc Crear un nuevo logro
 * @access Private (solo padres)
 */
router.post('/', authenticateToken, crearLogro);

/**
 * @route PUT /api/logros/:id
 * @desc Actualizar un logro
 * @access Private
 */
router.put('/:id', authenticateToken, actualizarLogro);

/**
 * @route DELETE /api/logros/:id
 * @desc Eliminar un logro (soft delete por defecto)
 * @access Private
 */
router.delete('/:id', authenticateToken, eliminarLogro);

module.exports = router;
