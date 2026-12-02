// src/controllers/credenciales.controller.js
// Validacion de credenciales estudiantiles: el alumno envia foto + numero de
// control; un admin/operador la revisa y la aprueba o rechaza con motivo.

import pool from '../config/db.js';
import { encryptBuffer, decryptBuffer } from '../utils/crypto.js';
import { notificar, idsStaff, limpiarNotificacionesStaff } from '../utils/notificar.js';

const MAX_BYTES = 3 * 1024 * 1024; // 3 MB ya decodificado
const ES_STAFF  = rol => rol === 1 || rol === 2;

/** Detecta el tipo real de la imagen por sus primeros bytes (no confiamos en lo que diga el cliente). */
function detectarMime(buf) {
  if (buf.length < 12) return null;
  if (buf[0] === 0xff && buf[1] === 0xd8 && buf[2] === 0xff) return 'image/jpeg';
  if (buf.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]))) return 'image/png';
  if (buf.subarray(0, 4).toString('ascii') === 'RIFF' && buf.subarray(8, 12).toString('ascii') === 'WEBP') return 'image/webp';
  return null;
}

const limpiar = (v, max) => (typeof v === 'string' ? v.trim().slice(0, max) : '');

// POST /api/credenciales  — el alumno envia (o reemplaza) su solicitud
export async function enviar(req, res, next) {
  const numero_control = limpiar(req.body.numero_control, 30).toUpperCase();
  const institucion    = limpiar(req.body.institucion, 150);
  const carrera        = limpiar(req.body.carrera, 150) || null;
  const imagen         = req.body.imagen; // data URL o base64

  if (!/^[A-Z0-9-]{5,20}$/.test(numero_control))
    return res.status(400).json({ error: 'El numero de control debe tener entre 5 y 20 letras o numeros' });
  if (institucion.length < 3)
    return res.status(400).json({ error: 'Indica tu institucion' });
  if (typeof imagen !== 'string' || !imagen)
    return res.status(400).json({ error: 'Adjunta la foto de tu credencial' });

  const base64 = imagen.includes(',') ? imagen.split(',')[1] : imagen;
  const buf    = Buffer.from(base64, 'base64');
  if (buf.length > MAX_BYTES)
    return res.status(413).json({ error: 'La imagen no debe superar 3 MB' });
  const mime = detectarMime(buf);
  if (!mime)
    return res.status(400).json({ error: 'Formato no valido. Usa una foto JPG, PNG o WEBP' });

  try {
    const [[aprobada]] = await pool.query(
      `SELECT id FROM credenciales_estudiantiles WHERE usuario_id=? AND estado='aprobada' LIMIT 1`,
      [req.user.id]
    );
    if (aprobada)
      return res.status(409).json({ error: 'Tu credencial ya esta validada' });

    // Si ya hay una pendiente, se reemplaza para no llenar la cola del revisor
    const [[pendiente]] = await pool.query(
      `SELECT id FROM credenciales_estudiantiles WHERE usuario_id=? AND estado='pendiente' LIMIT 1`,
      [req.user.id]
    );
    const cifrada = encryptBuffer(buf);
    if (pendiente) {
      await pool.query(
        `UPDATE credenciales_estudiantiles
         SET numero_control=?, institucion=?, carrera=?, imagen=?, imagen_mime=?, created_at=NOW()
         WHERE id=?`,
        [numero_control, institucion, carrera, cifrada, mime, pendiente.id]
      );
    } else {
      const [r] = await pool.query(
        `INSERT INTO credenciales_estudiantiles
           (usuario_id, numero_control, institucion, carrera, imagen, imagen_mime)
         VALUES (?,?,?,?,?,?)`,
        [req.user.id, numero_control, institucion, carrera, cifrada, mime]
      );
      notificar(await idsStaff(), 'credencial', 'Nueva credencial por revisar',
        `${institucion} · ${numero_control}`, { url: '/dashboard/estudiantes', ref: `credencial:${r.insertId}` });
    }
    // Marcar al usuario como estudiante (aun sin validar)
    await pool.query('UPDATE usuarios SET es_estudiante=1, credencial_valida=0 WHERE id=?', [req.user.id]);
    res.status(201).json({ message: 'Credencial enviada. Te avisaremos cuando sea revisada.' });
  } catch (err) { next(err); }
}

// GET /api/credenciales/mia — estado de la ultima solicitud del usuario
export async function mia(req, res, next) {
  try {
    const [[row]] = await pool.query(
      `SELECT id, numero_control, institucion, carrera, estado, motivo_rechazo, revisado_at, created_at
       FROM credenciales_estudiantiles WHERE usuario_id=? ORDER BY created_at DESC, id DESC LIMIT 1`,
      [req.user.id]
    );
    res.json(row || null);
  } catch (err) { next(err); }
}

// GET /api/credenciales?estado=pendiente — lista para revisores (sin imagen)
export async function listar(req, res, next) {
  const estado = ['pendiente', 'aprobada', 'rechazada'].includes(req.query.estado) ? req.query.estado : null;
  try {
    const [rows] = await pool.query(
      `SELECT c.id, c.usuario_id, c.numero_control, c.institucion, c.carrera, c.estado,
              c.motivo_rechazo, c.revisado_at, c.created_at,
              u.nombre, u.apellidos, u.email, u.telefono,
              rv.nombre AS revisor_nombre
       FROM credenciales_estudiantiles c
       JOIN usuarios u       ON u.id = c.usuario_id
       LEFT JOIN usuarios rv ON rv.id = c.revisado_por
       ${estado ? 'WHERE c.estado = ?' : ''}
       ORDER BY (c.estado='pendiente') DESC, c.created_at DESC
       LIMIT 200`,
      estado ? [estado] : []
    );
    res.json(rows);
  } catch (err) { next(err); }
}

// GET /api/credenciales/:id/imagen — solo staff o el dueno
export async function imagen(req, res, next) {
  try {
    const [[row]] = await pool.query(
      'SELECT usuario_id, imagen, imagen_mime FROM credenciales_estudiantiles WHERE id=?',
      [req.params.id]
    );
    if (!row) return res.status(404).json({ error: 'No encontrada' });
    if (!ES_STAFF(req.user.rol_id) && row.usuario_id !== req.user.id)
      return res.status(403).json({ error: 'No tienes permiso' });
    res.set({
      'Content-Type':  row.imagen_mime,
      'Cache-Control': 'private, no-store',
      'Cross-Origin-Resource-Policy': 'cross-origin',
    });
    res.send(decryptBuffer(row.imagen));
  } catch (err) { next(err); }
}

// PATCH /api/credenciales/:id — { estado: 'aprobada'|'rechazada', motivo }
export async function revisar(req, res, next) {
  const { estado } = req.body;
  const motivo = limpiar(req.body.motivo, 500) || null;
  if (!['aprobada', 'rechazada'].includes(estado))
    return res.status(400).json({ error: 'estado debe ser aprobada o rechazada' });
  if (estado === 'rechazada' && !motivo)
    return res.status(400).json({ error: 'Indica el motivo del rechazo para que el alumno sepa que corregir' });

  try {
    const [[row]] = await pool.query(
      'SELECT id, usuario_id FROM credenciales_estudiantiles WHERE id=?', [req.params.id]
    );
    if (!row) return res.status(404).json({ error: 'No encontrada' });

    await pool.query(
      `UPDATE credenciales_estudiantiles
       SET estado=?, motivo_rechazo=?, revisado_por=?, revisado_at=NOW() WHERE id=?`,
      [estado, estado === 'rechazada' ? motivo : null, req.user.id, row.id]
    );
    await pool.query('UPDATE usuarios SET credencial_valida=? WHERE id=?',
      [estado === 'aprobada' ? 1 : 0, row.usuario_id]);
    // Ya se reviso: quitar el aviso a los demas admins/operadores
    await limpiarNotificacionesStaff(`credencial:${row.id}`);

    if (estado === 'aprobada') {
      notificar(row.usuario_id, 'credencial', 'Tu credencial fue aprobada',
        'Ya puedes comprar boletos estudiantiles.', { url: '/boletos' });
    } else {
      notificar(row.usuario_id, 'credencial', 'Tu credencial fue rechazada',
        `Motivo: ${motivo}. Puedes enviarla de nuevo desde tu perfil.`, { url: '/perfil' });
    }
    res.json({ message: `Credencial ${estado}` });
  } catch (err) { next(err); }
}
