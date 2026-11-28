-- ==========================================================
-- MIGRACIÓN V35: portada explícita de producto.
-- Agrega `es_portada` a `producto_imagenes` con UNIQUE parcial: como
-- máximo una portada por producto. Sin portada marcada rige lo actual
-- (primera por posición). No editar después de aplicarlo.
-- ==========================================================

ALTER TABLE producto_imagenes
  ADD COLUMN es_portada BOOLEAN NOT NULL DEFAULT FALSE;

CREATE UNIQUE INDEX uq_portada_producto
  ON producto_imagenes (producto_id) WHERE es_portada;
