-- Migración repetible: rol base del RBAC (referencia, no demo).
-- Idempotente: se puede re-ejecutar sin duplicar. Objetivo B (ADR-016,
-- Fase 2): solo `admin` global (dueño de la plataforma);
-- `admin`/`staff` viven en tienda_usuarios y CUSTOMER en clientes.
-- V23 borró las filas antiguas, V25 renombró `super_admin` -> `admin`.
INSERT INTO roles (nombre, descripcion) VALUES
  ('admin', 'Dueño plataforma')
ON CONFLICT (nombre) DO NOTHING;
