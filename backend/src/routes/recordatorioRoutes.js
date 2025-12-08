const express = require('express');
const router = express.Router();
const { authenticateToken } = require('../middleware/auth');
const { obtenerRecordatorioDiario, obtenerResumenSemanal } = require('../controllers/recordatorioController');
const { crearRecordatorio, obtenerRecordatoriosPorHijo, eliminarRecordatorio } = require('../controllers/recordatorioPadreController');

router.get('/diario', authenticateToken, obtenerRecordatorioDiario);
router.get('/semanal', authenticateToken, obtenerResumenSemanal);

router.post('/padre', authenticateToken, crearRecordatorio);
router.get('/padre', authenticateToken, obtenerRecordatoriosPorHijo);
router.delete('/padre/:id', authenticateToken, eliminarRecordatorio);

module.exports = router;

