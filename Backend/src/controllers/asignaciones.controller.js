import pool from '../config/db.js';

export async function listar(req, res, next) {
  const { activo } = req.query;
  let sql = `SELECT a.*,u.nombre as conductor,un.placa,un.numero_economico,r.nombre as ruta,
                    (a.inicio >= NOW() - INTERVAL 5 MINUTE
                     OR (pa.conductor_activo = 1 AND pa.updated_at >= NOW() - INTERVAL 5 MINUTE)) AS en_linea
             FROM asignaciones a
             JOIN usuarios u  ON u.id=a.conductor_id
             JOIN unidades un ON un.id=a.unidad_id
             JOIN rutas r     ON r.id=a.ruta_id
             LEFT JOIN posicion_actual pa ON pa.unidad_id=a.unidad_id
             WHERE 1=1`;
  const params = [];
  if (activo !== undefined) { sql += ' AND a.activo=?'; params.push(activo==='true'?1:0); }
  sql += ' ORDER BY a.inicio DESC';
  try { res.json((await pool.query(sql, params))[0]); }
  catch(err) { next(err); }
}

export async function crear(req, res, next) {
  const { unidad_id, conductor_id, ruta_id } = req.body;
  if (!unidad_id || !conductor_id || !ruta_id)
    return res.status(400).json({ error: 'unidad_id, conductor_id y ruta_id son requeridos' });
  const conn = await pool.getConnection();
  try {
    await conn.beginTransaction();
    // Evitar solapamiento: bloquear si otro conductor tiene la misma unidad activa recientemente
    const [[enUso]] = await conn.query(
      `SELECT a.id, a.conductor_id, u.nombre AS conductor_nombre, r.nombre AS ruta_nombre
       FROM asignaciones a
       JOIN usuarios u ON u.id = a.conductor_id
       JOIN rutas r    ON r.id = a.ruta_id
       LEFT JOIN posicion_actual pa ON pa.unidad_id = a.unidad_id
       WHERE a.unidad_id = ? AND a.activo = 1 AND a.conductor_id <> ?
         AND (a.inicio >= NOW() - INTERVAL 5 MINUTE
              OR (pa.conductor_activo = 1 AND pa.updated_at >= NOW() - INTERVAL 5 MINUTE))
       LIMIT 1`,
      [unidad_id, conductor_id]
    );
    if (enUso) {
      await conn.rollback();
      return res.status(409).json({
        error: `Esta unidad ya está en turno activo con ${enUso.conductor_nombre} (ruta ${enUso.ruta_nombre}). Selecciona otra unidad o pide cerrar el turno anterior.`,
      });
    }
    await conn.query('UPDATE asignaciones SET activo=0, fin=NOW() WHERE unidad_id=? AND activo=1', [unidad_id]);
    const [r] = await conn.query(
      'INSERT INTO asignaciones (unidad_id,conductor_id,ruta_id,inicio,activo) VALUES (?,?,?,NOW(),1)',
      [unidad_id, conductor_id, ruta_id]
    );
    await conn.commit();
    res.status(201).json({ id: r.insertId, message: 'Asignación creada' });
  } catch(err) { await conn.rollback(); next(err); }
  finally { conn.release(); }
}

export async function cerrar(req, res, next) {
  try {
    const [[asig]] = await pool.query('SELECT unidad_id FROM asignaciones WHERE id=?', [req.params.id]);
    await pool.query('UPDATE asignaciones SET activo=0, fin=NOW() WHERE id=?', [req.params.id]);
    if (asig?.unidad_id) {
      await pool.query('UPDATE posicion_actual SET conductor_activo=0 WHERE unidad_id=?', [asig.unidad_id]);
    }
    res.json({ message: 'Asignación cerrada' });
  } catch(err) { next(err); }
}