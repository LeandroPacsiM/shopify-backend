-- ==========================================================
-- MIGRACIÓN V24: `operador` -> `staff` en tienda_usuarios.
-- Fase 1 del refactor de roles: el rol invitado pasa a llamarse
-- `staff` (decisión: solo el STORE_OWNER invita, y solo como staff).
-- Solo renombre de valor + CHECK; no toca owners, admins ni el
-- rol global `super_admin` (Fase 2).
-- No editar después de aplicarlo.
-- ==========================================================

ALTER TABLE tienda_usuarios DROP CONSTRAINT chk_tienda_rol;

UPDATE tienda_usuarios SET rol_tienda = 'staff' WHERE rol_tienda = 'operador';

-- El trigger diferido V22 deja eventos pendientes tras el UPDATE;
-- se validan aquí para que el ADD CONSTRAINT no sea bloqueado.
SET CONSTRAINTS ALL IMMEDIATE;

ALTER TABLE tienda_usuarios
  ADD CONSTRAINT chk_tienda_rol CHECK (rol_tienda IN ('admin', 'staff', 'store_owner'));
