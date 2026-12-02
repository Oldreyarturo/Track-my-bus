// src/utils/notificar.js
// Crea notificaciones dentro de la app. Nunca lanza error: si falla,
// solo se registra en consola para no romper la accion principal.

import pool from '../config/db.js';

/**
 * @param {number|number[]} usuarioIds
 * @param {'credencial'|'soporte'|'sistema'|'boleto'|'incidencia'|'eta'|'mantenimiento'} tipo
 * @param {string} titulo
 * @param {string} [cuerpo]
 * @param {object} [datosExtra]  p. ej. { url: '/soporte/5', ref: 'ticket:5' }
 *                               `ref` agrupa avisos del mismo asunto para poder limpiarlos
 */
export async function notificar(usuarioIds, tipo, titulo, cuerpo = null, datosExtra = null) {
  const ids = [].concat(usuarioIds).filter(Boolean);
  if (!ids.length) return;
  try {
    const valores = ids.map(id => [id, tipo, titulo, cuerpo, datosExtra ? JSON.stringify(datosExtra) : null]);
    await pool.query(
      'INSERT INTO notificaciones (usuario_id, tipo, titulo, cuerpo, datos_extra) VALUES ?',
      [valores]
    );
  } catch (err) {
    console.error('No se pudo crear la notificacion:', err.message);
  }
}

/** IDs de administradores y operadores activos (el "staff"). */
export async function idsStaff() {
  const [rows] = await pool.query(
    'SELECT id FROM usuarios WHERE rol_id IN (1,2) AND activo = 1'
  );
  return rows.map(r => r.id);
}

/**
 * Borra, para todo el staff, las notificaciones de un mismo asunto (p. ej. 'ticket:5')
 * cuando alguien ya lo atendio, para que no se queden pendientes en los demas.
 */
export async function limpiarNotificacionesStaff(ref) {
  try {
    await pool.query(
      `DELETE n FROM notificaciones n JOIN usuarios u ON u.id = n.usuario_id
       WHERE u.rol_id IN (1,2)
         AND JSON_UNQUOTE(JSON_EXTRACT(n.datos_extra, '$.ref')) = ?`,
      [ref]
    );
  } catch (err) {
    console.error('No se pudieron limpiar notificaciones:', err.message);
  }
}
