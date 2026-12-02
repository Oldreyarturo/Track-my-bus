import pool from '../config/db.js';

export async function listar(req, res, next) {
  try {
    const [rows] = await pool.query(
      `SELECT z.*, (SELECT COUNT(*) FROM rutas r WHERE r.zona_id = z.id AND r.activo = 1) AS total_rutas
       FROM zonas z ORDER BY z.nombre`);
    res.json(rows);
  }
  catch(err) { next(err); }
}
export async function crear(req, res, next) {
  const nombre      = req.body.nombre?.trim();
  const descripcion = req.body.descripcion?.trim() || null;
  if (!nombre) return res.status(400).json({ error: 'nombre es requerido' });
  try {
    const [r] = await pool.query('INSERT INTO zonas (nombre,descripcion) VALUES (?,?)', [nombre.slice(0, 100), descripcion?.slice(0, 255) || null]);
    res.status(201).json({ id: r.insertId, nombre });
  } catch(err) { next(err); }
}
export async function actualizar(req, res, next) {
  const nombre      = req.body.nombre?.trim();
  const descripcion = req.body.descripcion?.trim() || null;
  if (!nombre) return res.status(400).json({ error: 'nombre es requerido' });
  try {
    await pool.query('UPDATE zonas SET nombre=?,descripcion=? WHERE id=?',
      [nombre.slice(0, 100), descripcion?.slice(0, 255) || null, req.params.id]);
    res.json({ message: 'Zona actualizada' });
  } catch(err) { next(err); }
}
export async function eliminar(req, res, next) {
  try {
    await pool.query('DELETE FROM zonas WHERE id=?', [req.params.id]);
    res.json({ message: 'Zona eliminada' });
  } catch(err) {
    // Hay rutas (aunque esten desactivadas) que pertenecen a esta zona
    if (err.code === 'ER_ROW_IS_REFERENCED_2')
      return res.status(409).json({ error: 'No se puede eliminar: hay rutas que pertenecen a esta zona. Muevelas a otra zona primero.' });
    next(err);
  }
}