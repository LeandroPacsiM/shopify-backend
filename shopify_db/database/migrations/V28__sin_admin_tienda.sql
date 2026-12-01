-- ==========================================================
-- MIGRACIÓN V28: se elimina `admin` de tienda (Fase 2b).
-- La tienda queda con `store_owner` (dueño absoluto) + `staff`.
-- Los `admin` existentes pasan a `staff`.
-- No editar después de aplicarlo.
-- ==========================================================

ALTER TABLE tienda_usuarios DROP CONSTRAINT chk_tienda_rol;

UPDATE tienda_usuarios SET rol_tienda = 'staff' WHERE rol_tienda = 'admin';

-- El trigger diferido V22 deja eventos pendientes tras el UPDATE;
-- se validan aquí para que el ADD CONSTRAINT no sea bloqueado.
SET CONSTRAINTS ALL IMMEDIATE;

ALTER TABLE tienda_usuarios
  ADD CONSTRAINT chk_tienda_rol CHECK (rol_tienda IN ('store_owner', 'staff'));
