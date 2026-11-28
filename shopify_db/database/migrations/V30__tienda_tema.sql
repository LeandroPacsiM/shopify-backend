-- ==========================================================
-- MIGRACIÓN V30: tema de la vitrina por tienda (editor estilo Shopify).
-- `template_id`: plantilla instalada (solo 'gummi' por ahora).
-- `tema_config`: JSON con secciones y ajustes (ver editor /tienda/temas).
-- No editar después de aplicarlo.
-- ==========================================================

ALTER TABLE tiendas ADD COLUMN template_id VARCHAR(50) NOT NULL DEFAULT 'gummi';
ALTER TABLE tiendas ADD COLUMN tema_config TEXT NOT NULL DEFAULT '{}';

ALTER TABLE tiendas
  ADD CONSTRAINT chk_tienda_template CHECK (template_id IN ('gummi'));
