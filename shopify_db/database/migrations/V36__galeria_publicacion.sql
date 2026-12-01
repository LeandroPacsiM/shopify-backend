-- ==========================================================
-- MIGRACIÓN V36: galería con publicación (staging).
-- `estado` distingue lo recién subido (BORRADOR, invisible en tienda)
-- de lo publicado. `variante_pub_id` / `portada_pub` guardan los valores
-- vigentes en el storefront; `variante_id` / `es_portada` son el borrador
-- del dueño. `eliminada` es la tumba: quitar una foto PUBLICADO la oculta
-- del admin pero sigue en tienda hasta publicar (quitar un BORRADOR lo
-- borra de inmediato). Backfill: lo existente nace PUBLICADO idéntico
-- al borrador. No editar después de aplicarlo.
-- ==========================================================

ALTER TABLE producto_imagenes
  ADD COLUMN estado VARCHAR(20) NOT NULL DEFAULT 'PUBLICADO',
  ADD COLUMN variante_pub_id BIGINT REFERENCES producto_variantes(id) ON DELETE SET NULL,
  ADD COLUMN portada_pub BOOLEAN NOT NULL DEFAULT FALSE,
  ADD COLUMN eliminada BOOLEAN NOT NULL DEFAULT FALSE;

ALTER TABLE producto_imagenes
  ADD CONSTRAINT ck_imagen_estado CHECK (estado IN ('BORRADOR', 'PUBLICADO'));

UPDATE producto_imagenes
  SET variante_pub_id = variante_id, portada_pub = es_portada;
