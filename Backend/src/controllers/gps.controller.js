import pool from '../config/db.js';

const MAX_VELOCIDAD_KMH = 140;
const MAX_VELOCIDAD_SALTO_KMH = 150;

function haversineKm(lat1, lon1, lat2, lon2) {
  const R = 6371;
  const toRad = d => (d * Math.PI) / 180;
  const dLat = toRad(lat2 - lat1);
  const dLon = toRad(lon2 - lon1);
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLon / 2) ** 2;
  return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

export async function ping(req, res, next) {
  const { unidad_id, latitud, longitud, velocidad_kmh, rumbo, conductor_activo } = req.body;
  const lat = Number(latitud);
  const lng = Number(longitud);
  const vel = Number(velocidad_kmh || 0);

  if (!unidad_id || !Number.isFinite(lat) || !Number.isFinite(lng))
    return res.status(400).json({ error: 'unidad_id, latitud y longitud validos son requeridos' });
  if (lat < -90 || lat > 90 || lng < -180 || lng > 180)
    return res.status(400).json({ error: 'Coordenadas fuera de rango valido' });
  if (vel < 0 || vel > MAX_VELOCIDAD_KMH)
    return res.status(422).json({ error: 'Velocidad reportada fuera de rango operativo' });

  try {
    // Evitar mezcla de telemetria si otro conductor ya tomo esta unidad
    const [asig] = await pool.query(
      'SELECT id, ruta_id, conductor_id FROM asignaciones WHERE unidad_id=? AND activo=1 LIMIT 1',
      [unidad_id]
    );
    if (req.user?.rol === 'conductor' && asig[0] && asig[0].conductor_id !== req.user.id) {
      return res.status(409).json({
        error: 'Esta unidad está en turno activo con otro conductor. Selecciona otra unidad.',
      });
    }

    // Validacion anti-Fake GPS: detectar saltos imposibles respecto al ultimo ping activo
    const [[prev]] = await pool.query(
      `SELECT latitud, longitud, conductor_activo,
              TIMESTAMPDIFF(SECOND, updated_at, NOW()) AS delta_seg
       FROM posicion_actual WHERE unidad_id = ?`,
      [unidad_id]
    );

    if (prev && prev.conductor_activo && prev.delta_seg > 0 && prev.delta_seg < 3600) {
      const distKm = haversineKm(Number(prev.latitud), Number(prev.longitud), lat, lng);
      const velImplicita = distKm / (prev.delta_seg / 3600);
      if (distKm > 0.3 && velImplicita > MAX_VELOCIDAD_SALTO_KMH) {
        return res.status(422).json({
          error: 'Coordenada rechazada: salto de ubicacion inconsistente (posible Fake GPS)',
          distancia_km: Number(distKm.toFixed(3)),
          velocidad_implicita_kmh: Number(velImplicita.toFixed(1)),
        });
      }
    }

    await pool.query(
      `INSERT INTO posicion_actual (unidad_id,latitud,longitud,velocidad_kmh,rumbo,conductor_activo)
       VALUES (?,?,?,?,?,?)
       ON DUPLICATE KEY UPDATE latitud=VALUES(latitud),longitud=VALUES(longitud),
         velocidad_kmh=VALUES(velocidad_kmh),rumbo=VALUES(rumbo),
         conductor_activo=VALUES(conductor_activo),updated_at=NOW()`,
      [unidad_id, lat, lng, vel, rumbo || null, conductor_activo ? 1 : 0]
    );
    await pool.query(
      `INSERT INTO historial_posiciones (unidad_id,asignacion_id,latitud,longitud,velocidad_kmh,rumbo)
       VALUES (?,?,?,?,?,?)`,
      [unidad_id, asig[0]?.id || null, lat, lng, vel, rumbo || null]
    );
    // Alimentar velocidades historicas por ruta/hora para el calculo hibrido de ETA
    if (asig[0]?.ruta_id && vel > 2) {
      const ahora = new Date();
      const franjaHora = ahora.getHours();
      const diaSemana  = ahora.getDay() || 7;
      await pool.query(
        `INSERT INTO velocidades_tramo (ruta_id, punto_origen, punto_destino, franja_hora, dia_semana, velocidad_prom, muestras)
         VALUES (?, 0, 0, ?, ?, ?, 1)
         ON DUPLICATE KEY UPDATE
           velocidad_prom = ((velocidad_prom * muestras) + VALUES(velocidad_prom)) / (muestras + 1),
           muestras = muestras + 1`,
        [asig[0].ruta_id, franjaHora, diaSemana, vel]
      ).catch(() => {});
    }
    res.json({ ok: true });
  } catch (err) { next(err); }
}

export async function live(req, res, next) {
  const { ruta_id } = req.query;
  let sql = `SELECT pa.*, u.numero_economico, u.placa, u.marca, u.modelo, u.capacidad, u.accesible,
                    a.ruta_id, r.nombre as ruta, r.color_hex,
                    CONCAT(c.nombre, ' ', COALESCE(c.apellidos, '')) AS conductor_nombre,
                    (SELECT MAX(om.fecha_fin) FROM ordenes_mantenimiento om
                     WHERE om.unidad_id = u.id AND om.estado = 'completado') AS ultimo_mantenimiento,
                    (SELECT MIN(om.fecha_programada) FROM ordenes_mantenimiento om
                     WHERE om.unidad_id = u.id AND om.estado IN ('pendiente','en_proceso')
                       AND om.fecha_programada >= CURDATE()) AS proximo_mantenimiento,
                    (SELECT ROUND(AVG(ad.pasajeros_estimados)) FROM analytics_diarios ad
                     WHERE ad.unidad_id = u.id AND ad.pasajeros_estimados IS NOT NULL) AS ocupacion_estimada
             FROM posicion_actual pa
             JOIN unidades u    ON u.id=pa.unidad_id
             LEFT JOIN asignaciones a ON a.unidad_id=pa.unidad_id AND a.activo=1
             LEFT JOIN usuarios c     ON c.id=a.conductor_id
             LEFT JOIN rutas r  ON r.id=a.ruta_id
             WHERE pa.conductor_activo=1 AND pa.updated_at >= NOW() - INTERVAL 5 MINUTE`;
  const params = [];
  if (ruta_id) { sql += ' AND a.ruta_id=?'; params.push(ruta_id); }
  try { res.json((await pool.query(sql, params))[0]); }
  catch (err) { next(err); }
}

export async function historial(req, res, next) {
  try {
    const [rows] = await pool.query(
      `SELECT latitud,longitud,velocidad_kmh,rumbo,registrado_at
       FROM historial_posiciones
       WHERE unidad_id=? AND registrado_at >= NOW() - INTERVAL 2 HOUR
       ORDER BY registrado_at DESC`,
      [req.params.unidad_id]
    );
    res.json(rows);
  } catch (err) { next(err); }
}
