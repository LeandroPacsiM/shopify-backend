-- ==========================================================
-- MIGRACIÓN V34: imagen de producto como binario (subida de archivo).
-- Agrega `datos` (BYTEA) + `mime` a `producto_imagenes`, con CHECK de
-- pareja (ambos NULL = imagen por URL externa, ambos con valor =
-- archivo subido). `url` sigue NOT NULL: en filas subidas guarda la
-- ruta pública servida por el backend
-- (`/api/storefront/{slug}/imagenes/{id}`), así la vitrina no cambia.
-- Tope de 2 MB y tipos JPEG/PNG/WebP se validan en aplicación.
-- No editar después de aplicarlo.
-- ==========================================================

ALTER TABLE producto_imagenes
  ADD COLUMN datos BYTEA,
  ADD COLUMN mime VARCHAR(50);

ALTER TABLE producto_imagenes
  ADD CONSTRAINT ck_imagen_binario_pareja
  CHECK ((datos IS NULL) = (mime IS NULL));
