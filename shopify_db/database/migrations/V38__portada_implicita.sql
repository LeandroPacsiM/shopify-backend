-- ==========================================================
-- MIGRACIÓN V38: portada implícita por posición (estilo Shopify).
-- La imagen principal ya no se marca: ES la primera de la galería.
-- El borrador ordena por `posicion` y la tienda por `posicion_pub`
-- (nueva): reordenar queda en borrador hasta Publicar cambios, y
-- ambas portadas se derivan de su respectiva primera posición.
-- Se eliminan la marca explícita `es_portada` (V35) y su publicado
-- `portada_pub` (V36). No editar después de aplicarlo.
-- ==========================================================

DROP INDEX IF EXISTS uq_portada_producto;

ALTER TABLE producto_imagenes
  ADD COLUMN posicion_pub INTEGER NOT NULL DEFAULT 0,
  DROP COLUMN es_portada,
  DROP COLUMN portada_pub;

UPDATE producto_imagenes SET posicion_pub = posicion;
