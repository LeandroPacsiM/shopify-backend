-- ==========================================================
-- MIGRACIÓN V37: publicar-cambios de toda la página de producto.
-- Datos generales: `titulo_pub` / `descripcion_pub` (la tienda lee lo
-- publicado; el admin edita el borrador). Variantes: `estado`
-- (BORRADOR = nueva, invisible hasta publicar), más copias publicadas
-- de los 4 campos editables (`sku`/`precio`/`costo`/`activo`).
-- Publicar el producto arrastra todo lo pendiente, así los flujos
-- existentes (crear → publicar → vender) no cambian. Backfill: lo
-- existente nace PUBLICADO idéntico al borrador. No editar después
-- de aplicarlo.
-- ==========================================================

ALTER TABLE productos
  ADD COLUMN titulo_pub VARCHAR(255),
  ADD COLUMN descripcion_pub TEXT;

UPDATE productos SET titulo_pub = titulo, descripcion_pub = descripcion;

ALTER TABLE productos
  ALTER COLUMN titulo_pub SET NOT NULL;

ALTER TABLE producto_variantes
  ADD COLUMN estado VARCHAR(20) NOT NULL DEFAULT 'PUBLICADO',
  ADD COLUMN sku_pub VARCHAR(100),
  ADD COLUMN precio_pub NUMERIC(12,2),
  ADD COLUMN costo_pub NUMERIC(12,2),
  ADD COLUMN activo_pub BOOLEAN,
  ADD CONSTRAINT ck_variante_estado CHECK (estado IN ('BORRADOR','PUBLICADO'));

UPDATE producto_variantes
  SET sku_pub = sku, precio_pub = precio, costo_pub = costo, activo_pub = activo;
