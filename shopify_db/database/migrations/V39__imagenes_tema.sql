-- ==========================================================
-- MIGRACIÓN V39: imágenes de la plantilla (editor de temas).
-- El dueño reemplaza las fotos fijas del landing (hero secundario,
-- secciones editoriales, reseña, noticias, galería, testimonio).
-- Una fila por (tienda, clave): subir sobreescribe; borrar la fila
-- vuelve a la imagen de la plantilla. El nombre de la clave lo valida
-- la aplicación contra la lista de espacios del editor.
-- ==========================================================

CREATE TABLE tienda_imagenes (
  id BIGSERIAL PRIMARY KEY,
  tienda_id BIGINT NOT NULL REFERENCES tiendas(id) ON DELETE CASCADE,
  clave VARCHAR(50) NOT NULL,
  url VARCHAR(500) NOT NULL,
  datos BYTEA NOT NULL,
  mime VARCHAR(50) NOT NULL,
  creado_en TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  actualizado_en TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  CONSTRAINT uq_tienda_imagen UNIQUE (tienda_id, clave)
);

CREATE INDEX idx_tienda_imagenes_tienda ON tienda_imagenes(tienda_id);
