-- ============================================================
--  TRACK MY BUS — Migracion 001
--  Validacion de credenciales estudiantiles + soporte con tickets
--  Correr UNA vez sobre una base que ya tiene DB.sql aplicado.
-- ============================================================

USE track_my_bus;

-- ------------------------------------------------------------
-- 1. Solicitudes de validacion de credencial estudiantil
--    La imagen se guarda cifrada (AES-256-GCM) dentro de MySQL,
--    nunca en un servicio publico, porque es un documento personal.
-- ------------------------------------------------------------
CREATE TABLE IF NOT EXISTS credenciales_estudiantiles (
  id              BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  usuario_id      BIGINT UNSIGNED NOT NULL,
  numero_control  VARCHAR(30)  NOT NULL,
  institucion     VARCHAR(150) NOT NULL,
  carrera         VARCHAR(150),
  imagen          MEDIUMBLOB   NOT NULL,          -- iv(12) + tag(16) + datos cifrados
  imagen_mime     VARCHAR(30)  NOT NULL,
  estado          ENUM('pendiente','aprobada','rechazada') NOT NULL DEFAULT 'pendiente',
  motivo_rechazo  VARCHAR(500),
  revisado_por    BIGINT UNSIGNED,
  revisado_at     DATETIME,
  created_at      DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  INDEX idx_cred_usuario (usuario_id, created_at),
  INDEX idx_cred_estado  (estado, created_at),
  CONSTRAINT fk_cred_usuario  FOREIGN KEY (usuario_id)   REFERENCES usuarios(id) ON DELETE CASCADE,
  CONSTRAINT fk_cred_revisor  FOREIGN KEY (revisado_por) REFERENCES usuarios(id) ON DELETE SET NULL
);

-- ------------------------------------------------------------
-- 2. Soporte: tickets y mensajes
-- ------------------------------------------------------------
CREATE TABLE IF NOT EXISTS soporte_tickets (
  id          BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  usuario_id  BIGINT UNSIGNED NOT NULL,
  categoria   ENUM('cuenta','boletos','pagos','credencial','app','otro') NOT NULL DEFAULT 'otro',
  asunto      VARCHAR(150) NOT NULL,
  estado      ENUM('abierto','en_proceso','resuelto','cerrado') NOT NULL DEFAULT 'abierto',
  created_at  DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at  DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  INDEX idx_ticket_usuario (usuario_id, updated_at),
  INDEX idx_ticket_estado  (estado, updated_at),
  CONSTRAINT fk_ticket_usuario FOREIGN KEY (usuario_id) REFERENCES usuarios(id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS soporte_mensajes (
  id          BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  ticket_id   BIGINT UNSIGNED NOT NULL,
  autor_id    BIGINT UNSIGNED NOT NULL,
  es_staff    BOOLEAN NOT NULL DEFAULT FALSE,
  mensaje     TEXT NOT NULL,
  created_at  DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  INDEX idx_msg_ticket (ticket_id, created_at),
  CONSTRAINT fk_msg_ticket FOREIGN KEY (ticket_id) REFERENCES soporte_tickets(id) ON DELETE CASCADE,
  CONSTRAINT fk_msg_autor  FOREIGN KEY (autor_id)  REFERENCES usuarios(id)        ON DELETE CASCADE
);

-- ------------------------------------------------------------
-- 3. Nuevos tipos de notificacion
-- ------------------------------------------------------------
ALTER TABLE notificaciones
  MODIFY tipo ENUM('eta','incidencia','boleto','mantenimiento','sistema','credencial','soporte') NOT NULL;
