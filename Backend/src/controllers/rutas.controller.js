import pool from '../config/db.js';

export async function listar(req, res, next) {
  const { zona_id, empresa_id, tipo } = req.query;
  let sql = `SELECT r.*,e.nombre as empresa,z.nombre as zona
             FROM rutas r JOIN empresas e ON e.id=r.empresa_id JOIN zonas z ON z.id=r.zona_id
             WHERE r.activo=1`;
  const params = [];
  if (zona_id)    { sql += ' AND r.zona_id=?';    params.push(zona_id); }
  if (empresa_id) { sql += ' AND r.empresa_id=?'; params.push(empresa_id); }
  if (tipo)       { sql += ' AND r.tipo=?';       params.push(tipo); }
  sql += ' ORDER BY r.nombre';
  try { res.json((await pool.query(sql, params))[0]); }
  catch(err) { next(err); }
}

export async function obtener(req, res, next) {
  try {
    const [rows] = await pool.query(
      `SELECT r.*,e.nombre as empresa,z.nombre as zona
       FROM rutas r JOIN empresas e ON e.id=r.empresa_id JOIN zonas z ON z.id=r.zona_id
       WHERE r.id=?`, [req.params.id]
    );
    if (!rows.length) return res.status(404).json({ error: 'Ruta no encontrada' });
    res.json(rows[0]);
  } catch(err) { next(err); }
}

export async function crear(req, res, next) {
  const { empresa_id, zona_id, nombre, clave, tipo, color_hex, accesible, precio } = req.body;
  if (!empresa_id || !zona_id || !nombre)
    return res.status(400).json({ error: 'empresa_id, zona_id y nombre son requeridos' });
  try {
    const [r] = await pool.query(
      `INSERT INTO rutas (empresa_id,zona_id,nombre,clave,tipo,color_hex,accesible,precio)
       VALUES (?,?,?,?,?,?,?,?)`,
      [empresa_id, zona_id, nombre, clave||null, tipo||'urbana', color_hex||'#2563EB', accesible?1:0, precio||0]
    );
    res.status(201).json({ id: r.insertId, nombre });
  } catch(err) { next(err); }
}

export async function actualizar(req, res, next) {
  const { nombre, clave, tipo, color_hex, accesible, precio } = req.body;
  try {
    await pool.query('UPDATE rutas SET nombre=?,clave=?,tipo=?,color_hex=?,accesible=?,precio=? WHERE id=?',
      [nombre, clave, tipo, color_hex, accesible?1:0, precio||0, req.params.id]);
    res.json({ message: 'Ruta actualizada' });
  } catch(err) { next(err); }
}

export async function desactivar(req, res, next) {
  try {
    await pool.query('UPDATE rutas SET activo=0 WHERE id=?', [req.params.id]);
    res.json({ message: 'Ruta desactivada' });
  } catch(err) { next(err); }
}

export async function obtenerPolyline(req, res, next) {
  try {
    const [rows] = await pool.query(
      'SELECT orden,latitud,longitud FROM ruta_polyline WHERE ruta_id=? ORDER BY orden',
      [req.params.id]
    );
    res.json(rows);
  } catch(err) { next(err); }
}

export async function guardarPolyline(req, res, next) {
  const { puntos } = req.body;
  if (!Array.isArray(puntos) || !puntos.length)
    return res.status(400).json({ error: 'puntos debe ser un arreglo no vacío' });
  const conn = await pool.getConnection();
  try {
    await conn.beginTransaction();
    await conn.query('DELETE FROM ruta_polyline WHERE ruta_id=?', [req.params.id]);
    const values = puntos.map(p => [req.params.id, p.orden, p.latitud, p.longitud]);
    await conn.query('INSERT INTO ruta_polyline (ruta_id,orden,latitud,longitud) VALUES ?', [values]);
    await conn.commit();
    res.json({ message: 'Polyline guardada', puntos: puntos.length });
  } catch(err) { await conn.rollback(); next(err); }
  finally { conn.release(); }
}
// PUT /api/rutas/:id/paradas  { paradas: [{ id?, nombre, latitud, longitud, es_terminal, accesible }] }
// Guarda todas las paradas de la ruta en el orden recibido: actualiza las que traen id,
// crea las nuevas y borra las que ya no vienen (si no tienen historial asociado).
export async function guardarParadas(req, res, next) {
  const { paradas } = req.body;
  if (!Array.isArray(paradas)) return res.status(400).json({ error: 'paradas debe ser un arreglo' });
  for (const [i, p] of paradas.entries()) {
    if (!p?.nombre?.trim()) return res.status(400).json({ error: `La parada ${i + 1} no tiene nombre` });
    if (!Number.isFinite(+p.latitud) || !Number.isFinite(+p.longitud))
      return res.status(400).json({ error: `La parada ${i + 1} no tiene coordenadas validas` });
  }
  const rutaId = req.params.id;
  const conn = await pool.getConnection();
  try {
    await conn.beginTransaction();
    const [actuales] = await conn.query('SELECT id, nombre FROM paradas WHERE ruta_id=?', [rutaId]);
    const idsActuales = new Set(actuales.map(p => p.id));
    // Mover temporalmente el orden para no chocar con la llave unica (ruta_id, orden)
    await conn.query('UPDATE paradas SET orden = orden + 10000 WHERE ruta_id=?', [rutaId]);

    const conservar = new Set();
    for (const [i, p] of paradas.entries()) {
      const valores = [p.nombre.trim().slice(0, 150), i + 1, p.latitud, p.longitud, p.es_terminal ? 1 : 0, p.accesible ? 1 : 0];
      if (p.id && idsActuales.has(Number(p.id))) {
        await conn.query(
          'UPDATE paradas SET nombre=?, orden=?, latitud=?, longitud=?, es_terminal=?, accesible=? WHERE id=? AND ruta_id=?',
          [...valores, p.id, rutaId]);
        conservar.add(Number(p.id));
      } else {
        await conn.query(
          'INSERT INTO paradas (nombre, orden, latitud, longitud, es_terminal, accesible, ruta_id) VALUES (?,?,?,?,?,?,?)',
          [...valores, rutaId]);
      }
    }
    for (const p of actuales) {
      if (conservar.has(p.id)) continue;
      try {
        await conn.query('DELETE FROM paradas WHERE id=?', [p.id]);
      } catch (err) {
        if (err.code === 'ER_ROW_IS_REFERENCED_2') {
          await conn.rollback();
          return res.status(409).json({ error: `La parada "${p.nombre}" ya tiene historial (ETA, demanda o favoritos) y no se puede borrar. Puedes moverla o renombrarla.` });
        }
        throw err;
      }
    }
    await conn.commit();
    const [rows] = await conn.query('SELECT * FROM paradas WHERE ruta_id=? ORDER BY orden', [rutaId]);
    res.json({ message: 'Paradas guardadas', paradas: rows });
  } catch (err) {
    await conn.rollback().catch(() => {});
    next(err);
  } finally { conn.release(); }
}
