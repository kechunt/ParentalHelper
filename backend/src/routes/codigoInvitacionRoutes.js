const express = require('express');
const router = express.Router();
const { body } = require('express-validator');
const { generarCodigo, listarCodigos, validarCodigo, revocarCodigo } = require('../controllers/codigoInvitacionController');
const { authenticateToken, requireRole } = require('../middleware/auth');
const { codigoInvitacionLimiter } = require('../middleware/rateLimiter');

/**
 * @swagger
 * /api/codigos-invitacion:
 *   post:
 *     summary: Generar código de invitación (solo padres)
 *     tags: [Códigos de Invitación]
 *     security:
 *       - bearerAuth: []
 *     requestBody:
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             properties:
 *               tipo:
 *                 type: string
 *                 enum: [hijo, pareja]
 *                 default: hijo
 *               dias_expiracion:
 *                 type: integer
 *                 default: 7
 *     responses:
 *       200:
 *         description: Código generado exitosamente
 *   get:
 *     summary: Listar códigos de invitación del padre
 *     tags: [Códigos de Invitación]
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200:
 *         description: Lista de códigos
 */
router.post('/', 
  authenticateToken, 
  requireRole('padre'),
  codigoInvitacionLimiter, // Rate limiting específico: 10 códigos por hora
  [
    body('tipo').optional().trim().isIn(['hijo', 'pareja']).withMessage('Tipo inválido'),
    body('dias_expiracion').optional().isInt({ min: 1, max: 30 }).withMessage('Días de expiración debe ser entre 1 y 30')
  ],
  generarCodigo
);

router.get('/', authenticateToken, requireRole('padre'), listarCodigos);

/**
 * @swagger
 * /api/codigos-invitacion/{codigo}/validar:
 *   get:
 *     summary: Validar código de invitación
 *     tags: [Códigos de Invitación]
 *     parameters:
 *       - in: path
 *         name: codigo
 *         required: true
 *         schema:
 *           type: string
 *     responses:
 *       200:
 *         description: Código válido
 *       400:
 *         description: Código inválido, usado o expirado
 */
router.get('/:codigo/validar', validarCodigo);

/**
 * @swagger
 * /api/codigos-invitacion/{id}/revocar:
 *   patch:
 *     summary: Revocar código de invitación
 *     tags: [Códigos de Invitación]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: integer
 *     responses:
 *       200:
 *         description: Código revocado exitosamente
 */
router.patch('/:id/revocar', authenticateToken, requireRole('padre'), revocarCodigo);

module.exports = router;










