const express = require('express');
const router = express.Router();
const { body } = require('express-validator');
const { authenticateToken } = require('../middleware/auth');
const { obtenerTodosUsuarios, actualizarUsuario, eliminarUsuario } = require('../controllers/adminController');

router.get('/usuarios', authenticateToken, obtenerTodosUsuarios);

router.put('/usuarios/:id', authenticateToken,
  [
    body('nombre').optional().isString().trim().isLength({ min: 1 }),
    body('apellidos').optional().isString().trim(),
    body('email').optional().isEmail(),
    body('tipo_usuario').optional().isIn(['padre', 'hijo']),
    body('activo').optional().isBoolean()
  ],
  actualizarUsuario
);

router.delete('/usuarios/:id', authenticateToken, eliminarUsuario);

module.exports = router;
