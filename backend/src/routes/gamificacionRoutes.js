const express = require('express');
const router = express.Router();
const { authenticateToken } = require('../middleware/auth');
const { obtenerPuntosEstrellas, obtenerComparacionSemanal } = require('../controllers/gamificacionController');

router.get('/puntos-estrellas', authenticateToken, obtenerPuntosEstrellas);
router.get('/comparacion-semanal', authenticateToken, obtenerComparacionSemanal);

module.exports = router;

