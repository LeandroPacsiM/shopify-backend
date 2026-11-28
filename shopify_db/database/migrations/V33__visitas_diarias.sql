-- ==========================================================
-- MIGRACIÓN V33: visitas diarias del storefront (Fase 3, Nivel 3).
-- Tracking 100% propio, sin Google ni terceros: una fila por tienda y
-- día con su contador. Sin cookies, sin PII (RGPD no aplica).
-- La conversión sale de cruzarla con `pedidos` (ya existente).
-- No editar después de aplicarlo.
-- ==========================================================

CREATE TABLE visitas_diarias (
  id BIGSERIAL PRIMARY KEY,
  tienda_id BIGINT NOT NULL REFERENCES tiendas(id) ON DELETE CASCADE,
  fecha DATE NOT NULL,
  visitas INTEGER NOT NULL DEFAULT 1 CHECK (visitas >= 0),
  creado_en TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  CONSTRAINT uq_visita_tienda_fecha UNIQUE (tienda_id, fecha)
);
