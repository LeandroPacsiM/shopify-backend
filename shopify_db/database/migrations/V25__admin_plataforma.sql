-- ==========================================================
-- MIGRACIÓN V25: `super_admin` -> `admin` global.
-- Fase 2 del refactor de roles: el dueño de la plataforma pasa a
-- llamarse ADMIN. No interviene en tiendas (las superficies de tienda
-- ya lo rechazan; solo opera `/api/ops`, sin front por ahora).
-- No editar después de aplicarlo.
-- ==========================================================

UPDATE roles SET nombre = 'admin', descripcion = 'Dueño plataforma'
WHERE nombre = 'super_admin';
