// src/controllers/soporte.controller.js
// Tickets de soporte con conversacion entre el usuario y el staff (admin/operador).

import pool from '../config/db.js';
import { notificar, idsStaff, limpiarNotificacionesStaff } from '../utils/notificar.js';

const CATEGORIAS = ['cuenta', 'boletos', 'pagos', 'credencial', 'app', 'otro'];
const ESTADOS    = ['abierto', 'en_proceso', 'resuelto', 'cerrado'];
const ES_STAFF   = rol => rol === 1 || rol === 2;
const limpiar    = (v, max) => (typeof v === 'string' ? v.trim().slice(0, max) : '');

async function obtenerTicket(id) {
  const [[t]] = await pool.query(
    `SELECT t.*, u.nombre, u.apellidos, u.email
     FROM soporte_tickets t JOIN usuarios u ON u.id = t.usuario_id WHERE t.id = ?`, [id]
  );
  return t;
}

// GET /api/soporte/tickets?estado=abierto
export async function listar(req, res, next) {
  const staff  = ES_STAFF(req.user.rol_id);
  const estado = ESTADOS.includes(req.query.estado) ? req.query.estado : null;
  const where  = [];
  const params = [];
  if (!staff)  { where.push('t.usuario_id = ?'); params.push(req.user.id); }
  if (estado)  { where.push('t.estado = ?');     params.push(estado); }
  try {
    const [rows] = await pool.query(
      `SELECT t.id, t.categoria, t.asunto, t.estado, t.created_at, t.updated_at,
              u.nombre, u.apellidos, u.email,
              (SELECT m.mensaje  FROM soporte_mensajes m WHERE m.ticket_id=t.id ORDER BY m.id DESC LIMIT 1) AS ultimo_mensaje,
              (SELECT m.es_staff FROM soporte_mensajes m WHERE m.ticket_id=t.id ORDER BY m.id DESC LIMIT 1) AS ultimo_es_staff,
              (SELECT COUNT(*)   FROM soporte_mensajes m WHERE m.ticket_id=t.id) AS total_mensajes
       FROM soporte_tickets t JOIN usuarios u ON u.id = t.usuario_id
       ${where.length ? 'WHERE ' + where.join(' AND ') : ''}
       ORDER BY FIELD(t.estado,'abierto','en_proceso','resuelto','cerrado'), t.updated_at DESC
       LIMIT 200`,
      params
    );
    res.json(rows);
  } catch (err) { next(err); }
}

// POST /api/soporte/tickets  { categoria, asunto, mensaje }
export async function crear(req, res, next) {
  const categoria = CATEGORIAS.includes(req.body.categoria) ? req.body.categoria : 'otro';
  const asunto    = limpiar(req.body.asunto, 150);
  const mensaje   = limpiar(req.body.mensaje, 2000);
  if (asunto.length < 4)   return res.status(400).json({ error: 'Escribe un asunto (minimo 4 caracteres)' });
  if (mensaje.length < 10) return res.status(400).json({ error: 'Describe tu problema (minimo 10 caracteres)' });

  const conn = await pool.getConnection();
  try {
    // Limite simple contra abuso: maximo 5 tickets abiertos por usuario
    const [[{ abiertos }]] = await conn.query(
      `SELECT COUNT(*) AS abiertos FROM soporte_tickets
       WHERE usuario_id=? AND estado IN ('abierto','en_proceso')`, [req.user.id]
    );
    if (abiertos >= 5)
      return res.status(429).json({ error: 'Tienes demasiados tickets abiertos. Espera respuesta en los que ya enviaste.' });

    await conn.beginTransaction();
    const [r] = await conn.query(
      'INSERT INTO soporte_tickets (usuario_id, categoria, asunto) VALUES (?,?,?)',
      [req.user.id, categoria, asunto]
    );
    await conn.query(
      'INSERT INTO soporte_mensajes (ticket_id, autor_id, es_staff, mensaje) VALUES (?,?,?,?)',
      [r.insertId, req.user.id, ES_STAFF(req.user.rol_id) ? 1 : 0, mensaje]
    );
    await conn.commit();

    notificar(await idsStaff(), 'soporte', `Nuevo ticket #${r.insertId}`, asunto,
      { url: `/soporte/${r.insertId}`, ref: `ticket:${r.insertId}` });
    res.status(201).json({ id: r.insertId, message: 'Ticket creado' });
  } catch (err) {
    await conn.rollback().catch(() => {});
    next(err);
  } finally { conn.release(); }
}

// GET /api/soporte/tickets/:id
export async function detalle(req, res, next) {
  try {
    const ticket = await obtenerTicket(req.params.id);
    if (!ticket) return res.status(404).json({ error: 'Ticket no encontrado' });
    if (!ES_STAFF(req.user.rol_id) && ticket.usuario_id !== req.user.id)
      return res.status(403).json({ error: 'No tienes permiso' });

    const [mensajes] = await pool.query(
      `SELECT m.id, m.mensaje, m.es_staff, m.created_at, m.autor_id, u.nombre AS autor
       FROM soporte_mensajes m JOIN usuarios u ON u.id = m.autor_id
       WHERE m.ticket_id = ? ORDER BY m.created_at, m.id`, [ticket.id]
    );
    res.json({ ...ticket, mensajes });
  } catch (err) { next(err); }
}

// POST /api/soporte/tickets/:id/mensajes  { mensaje }
export async function responder(req, res, next) {
  const mensaje = limpiar(req.body.mensaje, 2000);
  if (!mensaje) return res.status(400).json({ error: 'Escribe un mensaje' });
  try {
    const ticket = await obtenerTicket(req.params.id);
    if (!ticket) return res.status(404).json({ error: 'Ticket no encontrado' });
    const staff = ES_STAFF(req.user.rol_id);
    if (!staff && ticket.usuario_id !== req.user.id)
      return res.status(403).json({ error: 'No tienes permiso' });
    if (ticket.estado === 'cerrado')
      return res.status(409).json({ error: 'Este ticket esta cerrado. Abre uno nuevo si necesitas ayuda.' });

    await pool.query(
      'INSERT INTO soporte_mensajes (ticket_id, autor_id, es_staff, mensaje) VALUES (?,?,?,?)',
      [ticket.id, req.user.id, staff ? 1 : 0, mensaje]
    );

    // El staff responde -> pasa a "en proceso". El usuario responde a uno resuelto -> se reabre.
    let nuevoEstado = ticket.estado;
    if (staff && ticket.estado === 'abierto')     nuevoEstado = 'en_proceso';
    if (!staff && ticket.estado === 'resuelto')   nuevoEstado = 'abierto';
    await pool.query('UPDATE soporte_tickets SET estado=?, updated_at=NOW() WHERE id=?',
      [nuevoEstado, ticket.id]);

    if (staff) {
      // Alguien del staff ya atendio: limpiar el aviso a los demas
      await limpiarNotificacionesStaff(`ticket:${ticket.id}`);
      notificar(ticket.usuario_id, 'soporte', `Respuesta en tu ticket #${ticket.id}`,
        mensaje.slice(0, 140), { url: `/soporte/${ticket.id}` });
    } else {
      notificar(await idsStaff(), 'soporte', `Nuevo mensaje en ticket #${ticket.id}`,
        mensaje.slice(0, 140), { url: `/soporte/${ticket.id}`, ref: `ticket:${ticket.id}` });
    }
    res.status(201).json({ message: 'Mensaje enviado', estado: nuevoEstado });
  } catch (err) { next(err); }
}

// PATCH /api/soporte/tickets/:id/estado  { estado }
// Staff: cualquier estado. Usuario: solo puede cerrar o marcar como resuelto su propio ticket.
export async function cambiarEstado(req, res, next) {
  const { estado } = req.body;
  if (!ESTADOS.includes(estado)) return res.status(400).json({ error: 'Estado no valido' });
  try {
    const ticket = await obtenerTicket(req.params.id);
    if (!ticket) return res.status(404).json({ error: 'Ticket no encontrado' });
    const staff = ES_STAFF(req.user.rol_id);
    if (!staff) {
      if (ticket.usuario_id !== req.user.id) return res.status(403).json({ error: 'No tienes permiso' });
      if (!['resuelto', 'cerrado'].includes(estado))
        return res.status(403).json({ error: 'Solo puedes marcar tu ticket como resuelto o cerrarlo' });
    }
    await pool.query('UPDATE soporte_tickets SET estado=? WHERE id=?', [estado, ticket.id]);
    if (['resuelto', 'cerrado'].includes(estado)) await limpiarNotificacionesStaff(`ticket:${ticket.id}`);
    if (staff && ticket.usuario_id !== req.user.id && ['resuelto', 'cerrado'].includes(estado)) {
      notificar(ticket.usuario_id, 'soporte', `Ticket #${ticket.id} ${estado}`,
        ticket.asunto, { url: `/soporte/${ticket.id}` });
    }
    res.json({ message: 'Estado actualizado', estado });
  } catch (err) { next(err); }
}
