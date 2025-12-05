/**
 * Validador centralizado de códigos de invitación
 * Elimina duplicación de código entre controladores
 */

const { CodigoInvitacion, Usuario } = require('../models');

/**
 * Valida un código de invitación
 * @param {string} codigo - Código de invitación a validar
 * @param {string} tipoEsperado - Tipo esperado del código ('hijo', 'pareja', null para cualquier tipo)
 * @param {boolean} incluirPadre - Si debe incluir la información del padre en la respuesta
 * @returns {Object} Objeto con { valido: boolean, codigoInvitacion: Object|null, error: string|null }
 */
async function validarCodigoInvitacion(codigo, tipoEsperado = null, incluirPadre = true) {
  if (!codigo) {
    return {
      valido: false,
      codigoInvitacion: null,
      error: 'Código de invitación no proporcionado'
    };
  }

  // Normalizar código: eliminar espacios y convertir a mayúsculas
  const codigoNormalizado = codigo.toString().trim().toUpperCase();

  // Buscar código de invitación
  const includeOptions = incluirPadre ? [{ model: Usuario, as: 'padre' }] : [];
  
  const codigoInvitacion = await CodigoInvitacion.findOne({
    where: { codigo: codigoNormalizado },
    include: includeOptions
  });

  // Verificar si existe
  if (!codigoInvitacion) {
    return {
      valido: false,
      codigoInvitacion: null,
      error: 'Código de invitación no encontrado'
    };
  }

  // Verificar si está activo
  if (!codigoInvitacion.activo) {
    return {
      valido: false,
      codigoInvitacion,
      error: 'Este código de invitación ha sido revocado'
    };
  }

  // Verificar si ya fue usado (solo si realmente tiene un usuario asignado)
  if (codigoInvitacion.usado && codigoInvitacion.usado_por) {
    return {
      valido: false,
      codigoInvitacion,
      error: 'Este código de invitación ya fue utilizado'
    };
  }
  
  // Si está marcado como usado pero no tiene usuario, corregirlo
  if (codigoInvitacion.usado && !codigoInvitacion.usado_por) {
    await codigoInvitacion.update({ usado: false, fecha_uso: null });
    codigoInvitacion.usado = false;
    codigoInvitacion.fecha_uso = null;
  }

  // Verificar si expiró
  if (new Date() > codigoInvitacion.expiracion) {
    return {
      valido: false,
      codigoInvitacion,
      error: 'Este código de invitación ha expirado'
    };
  }

  // Verificar tipo si se especifica
  if (tipoEsperado && codigoInvitacion.tipo !== tipoEsperado) {
    return {
      valido: false,
      codigoInvitacion,
      error: `Este código de invitación no es para ${tipoEsperado === 'hijo' ? 'hijos' : 'parejas'}`
    };
  }

  // Código válido
  return {
    valido: true,
    codigoInvitacion,
    error: null
  };
}

/**
 * Marca un código de invitación como usado
 * @param {number} codigoInvitacionId - ID del código de invitación
 * @param {number} usuarioId - ID del usuario que usó el código
 * @returns {Promise<void>}
 */
async function marcarCodigoComoUsado(codigoInvitacionId, usuarioId = null) {
  const updateData = { usado: true };
  if (usuarioId) {
    updateData.usado_por = usuarioId;
    updateData.fecha_uso = new Date();
  }
  
  await CodigoInvitacion.update(
    updateData,
    { where: { id: codigoInvitacionId } }
  );
}

module.exports = {
  validarCodigoInvitacion,
  marcarCodigoComoUsado
};

