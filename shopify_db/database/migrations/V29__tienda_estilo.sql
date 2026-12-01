-- ==========================================================
-- MIGRACIÓN V29: estilo básico de la tienda (Fase Gummi 1).
-- `logo_url` / `banner_url`: URLs absolutas (https).
-- `color_principal`: hex `#rrggbb`, por defecto terracota Gummi.
-- No editar después de aplicarlo.
-- ==========================================================

ALTER TABLE tiendas ADD COLUMN logo_url VARCHAR(500);
ALTER TABLE tiendas ADD COLUMN banner_url VARCHAR(500);
ALTER TABLE tiendas ADD COLUMN color_principal VARCHAR(7) DEFAULT '#ae3115';

ALTER TABLE tiendas
  ADD CONSTRAINT chk_tienda_color CHECK (color_principal IS NULL OR color_principal ~ '^#[0-9a-fA-F]{6}$');
