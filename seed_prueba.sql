-- ============================================================
--  TRACK MY BUS — Datos de prueba
--  Correr DESPUÉS de DB.sql. Se puede correr más de una vez
--  (no duplica usuarios, empresa, ruta ni unidad).
--
--  Contraseña de TODOS los usuarios: Prueba123!
--  (hash bcrypt, costo 10)
-- ============================================================

USE track_my_bus;

SET @pwd = '$2b$10$kk6kIfHAYJZVWrLkXdeYkehXXQogVNZ.pvAeeCrLtUh6ktoImIWhi';

-- ------------------------------------------------------------
-- 1. Usuarios (uno por rol + un estudiante)
-- ------------------------------------------------------------
INSERT IGNORE INTO usuarios
  (rol_id, nombre, apellidos, email, telefono, password_hash, es_estudiante, credencial_valida)
VALUES
  ((SELECT id FROM roles WHERE nombre='admin'),     'Admin',    'Prueba',  'admin@trackmybus.test',      '3120000001', @pwd, FALSE, FALSE),
  ((SELECT id FROM roles WHERE nombre='operador'),  'Olga',     'Operadora','operador@trackmybus.test',  '3120000002', @pwd, FALSE, FALSE),
  ((SELECT id FROM roles WHERE nombre='conductor'), 'Carlos',   'Conductor','conductor@trackmybus.test', '3120000003', @pwd, FALSE, FALSE),
  ((SELECT id FROM roles WHERE nombre='usuario'),   'Pedro',    'Pasajero', 'usuario@trackmybus.test',   '3120000004', @pwd, FALSE, FALSE),
  ((SELECT id FROM roles WHERE nombre='usuario'),   'Elena',    'Estudiante','estudiante@trackmybus.test','3120000005', @pwd, TRUE,  TRUE);

SET @u_admin     = (SELECT id FROM usuarios WHERE email='admin@trackmybus.test');
SET @u_operador  = (SELECT id FROM usuarios WHERE email='operador@trackmybus.test');
SET @u_conductor = (SELECT id FROM usuarios WHERE email='conductor@trackmybus.test');
SET @u_usuario   = (SELECT id FROM usuarios WHERE email='usuario@trackmybus.test');

-- ------------------------------------------------------------
-- 2. Empresa y operador
-- ------------------------------------------------------------
INSERT INTO empresas (nombre, rfc, telefono, email)
SELECT 'Transportes Colima Prueba', 'TCP010101AAA', '3123000000', 'contacto@trackmybus.test'
WHERE NOT EXISTS (SELECT 1 FROM empresas WHERE nombre='Transportes Colima Prueba');

SET @empresa = (SELECT id FROM empresas WHERE nombre='Transportes Colima Prueba');

INSERT IGNORE INTO operadores_empresas (usuario_id, empresa_id, cargo)
VALUES (@u_operador, @empresa, 'Gerente de operaciones');

-- ------------------------------------------------------------
-- 3. Ruta: Centro Colima -> Centro Villa de Álvarez
-- ------------------------------------------------------------
SET @zona = (SELECT id FROM zonas ORDER BY id LIMIT 1);

INSERT INTO rutas (empresa_id, zona_id, nombre, clave, tipo, color_hex, accesible, precio)
SELECT @empresa, @zona, 'Centro Colima – Villa de Álvarez', 'R-01', 'urbana', '#2563EB', TRUE, 12.00
WHERE NOT EXISTS (SELECT 1 FROM rutas WHERE clave='R-01');

SET @ruta = (SELECT id FROM rutas WHERE clave='R-01');

INSERT IGNORE INTO paradas (ruta_id, nombre, orden, latitud, longitud, es_terminal, accesible) VALUES
  (@ruta, 'Jardín Libertad (Centro Colima)', 1, 19.2433000, -103.7250000, TRUE,  TRUE),
  (@ruta, 'Av. Rey de Colimán',             2, 19.2480000, -103.7275000, FALSE, TRUE),
  (@ruta, 'Av. San Fernando',               3, 19.2535000, -103.7300000, FALSE, FALSE),
  (@ruta, 'Av. Benito Juárez',              4, 19.2600000, -103.7330000, FALSE, TRUE),
  (@ruta, 'Jardín Independencia (Villa de Álvarez)', 5, 19.2670000, -103.7370000, TRUE, TRUE);

INSERT IGNORE INTO ruta_polyline (ruta_id, orden, latitud, longitud) VALUES
  (@ruta, 1, 19.2433000, -103.7250000),
  (@ruta, 2, 19.2455000, -103.7262000),
  (@ruta, 3, 19.2480000, -103.7275000),
  (@ruta, 4, 19.2508000, -103.7288000),
  (@ruta, 5, 19.2535000, -103.7300000),
  (@ruta, 6, 19.2568000, -103.7315000),
  (@ruta, 7, 19.2600000, -103.7330000),
  (@ruta, 8, 19.2635000, -103.7350000),
  (@ruta, 9, 19.2670000, -103.7370000);

-- Horarios lunes(1) a viernes(5), cada hora de 6:00 a 9:00
INSERT INTO horarios (ruta_id, dia_semana, hora_salida, hora_llegada, es_hora_pico)
SELECT @ruta, d.dia, h.salida, ADDTIME(h.salida, '00:25:00'), h.pico
FROM (SELECT 1 dia UNION SELECT 2 UNION SELECT 3 UNION SELECT 4 UNION SELECT 5) d
CROSS JOIN (SELECT '06:00:00' salida, TRUE pico UNION SELECT '07:00:00', TRUE
            UNION SELECT '08:00:00', TRUE UNION SELECT '09:00:00', FALSE) h
WHERE NOT EXISTS (SELECT 1 FROM horarios WHERE ruta_id=@ruta);

-- ------------------------------------------------------------
-- 4. Unidad, asignación al conductor y posición actual
-- ------------------------------------------------------------
INSERT IGNORE INTO unidades (empresa_id, numero_economico, placa, marca, modelo, anio, capacidad, accesible)
VALUES (@empresa, 'U-001', 'COL-001-A', 'Mercedes-Benz', 'Boxer OF', 2022, 40, TRUE);

SET @unidad = (SELECT id FROM unidades WHERE placa='COL-001-A');

INSERT INTO asignaciones (unidad_id, conductor_id, ruta_id, inicio, activo)
SELECT @unidad, @u_conductor, @ruta, NOW(), TRUE
WHERE NOT EXISTS (SELECT 1 FROM asignaciones WHERE unidad_id=@unidad AND activo=TRUE);

INSERT INTO posicion_actual (unidad_id, latitud, longitud, velocidad_kmh, rumbo, conductor_activo)
VALUES (@unidad, 19.2480000, -103.7275000, 28.50, 340.00, TRUE)
ON DUPLICATE KEY UPDATE latitud=VALUES(latitud), longitud=VALUES(longitud),
  velocidad_kmh=VALUES(velocidad_kmh), rumbo=VALUES(rumbo), conductor_activo=TRUE;

-- ------------------------------------------------------------
-- 5. Favorito del pasajero
-- ------------------------------------------------------------
INSERT IGNORE INTO favoritos_rutas (usuario_id, ruta_id, parada_id, alerta_eta)
VALUES (@u_usuario, @ruta, (SELECT id FROM paradas WHERE ruta_id=@ruta AND orden=1), TRUE);

-- Resumen
SELECT u.email, r.nombre AS rol FROM usuarios u JOIN roles r ON r.id=u.rol_id ORDER BY u.id;
