-- ==========================================================
-- MIGRACIÓN V31: segunda plantilla de vitrina (`indice`).
-- Amplía el CHECK de V30: ('gummi') → ('gummi','indice').
-- No editar después de aplicarlo.
-- ==========================================================

ALTER TABLE tiendas DROP CONSTRAINT IF EXISTS chk_tienda_template;

ALTER TABLE tiendas
  ADD CONSTRAINT chk_tienda_template CHECK (template_id IN ('gummi', 'indice'));
