-- ==========================================================
-- MIGRACIÓN V27: invitaciones a staff por email (Fase 4).
-- Solo el STORE_OWNER invita (rol `staff` fijo). Sin expiración por
-- ahora. Una pendiente por (tienda, email). El token viaja en la URL
-- del correo (Brevo); en BD solo su hash. Aceptar crea el vínculo en
-- `tienda_usuarios`.
-- No editar después de aplicarlo.
-- ==========================================================

CREATE TABLE tienda_invitaciones (
  id BIGSERIAL PRIMARY KEY,
  tienda_id BIGINT NOT NULL REFERENCES tiendas(id) ON DELETE RESTRICT,
  email VARCHAR(255) NOT NULL,
  rol VARCHAR(20) NOT NULL DEFAULT 'staff' CHECK (rol IN ('staff')),
  token_hash VARCHAR(255) NOT NULL UNIQUE,
  estado VARCHAR(20) NOT NULL DEFAULT 'pendiente'
    CHECK (estado IN ('pendiente', 'aceptada', 'rechazada', 'revocada')),
  creada_por BIGINT REFERENCES usuarios(id) ON DELETE SET NULL,
  creado_en TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  respondido_en TIMESTAMPTZ NULL
);

CREATE UNIQUE INDEX uq_invitacion_pendiente
  ON tienda_invitaciones(tienda_id, email) WHERE estado = 'pendiente';
CREATE INDEX idx_invitaciones_email
  ON tienda_invitaciones(email) WHERE estado = 'pendiente';
