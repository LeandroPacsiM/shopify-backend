-- ==========================================================
-- MIGRACIÓN V32: costo de variante + snapshot en pedido (Nivel 2, Fase 2).
-- `producto_variantes.costo` lo edita el dueño (opcional, nunca negativo);
-- `pedido_items.costo_unitario` congela el costo al confirmar (como el
-- precio): el margen histórico no cambia aunque se editen costos mañana.
-- Sin costo = "por definir" (nunca se finge margen).
-- No editar después de aplicarlo.
-- ==========================================================

ALTER TABLE producto_variantes
  ADD COLUMN costo NUMERIC(12,2)
    CHECK (costo IS NULL OR costo >= 0);

ALTER TABLE pedido_items
  ADD COLUMN costo_unitario NUMERIC(12,2)
    CHECK (costo_unitario IS NULL OR costo_unitario >= 0);
