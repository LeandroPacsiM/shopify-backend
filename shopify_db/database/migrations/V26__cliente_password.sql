-- ==========================================================
-- MIGRACIÓN V26: CUSTOMER con contraseña (Fase 3 del refactor).
-- El registro/login del comprador pasa a nombre/correo/contraseña
-- (decisión: como cualquier formulario de storefront); el flujo por
-- código queda retirado. Columna nulable: las cuentas creadas por el
-- flujo anterior no tienen hash y deben definir contraseña.
-- No editar después de aplicarlo.
-- ==========================================================

ALTER TABLE clientes ADD COLUMN password_hash VARCHAR(255);
