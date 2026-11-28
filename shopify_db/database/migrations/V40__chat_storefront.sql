-- ==========================================================
-- MIGRACIÓN V40: chat entre cliente del storefront y admin de la tienda.
-- Una conversación por (tienda, cliente). Mensajes con texto y/o imagen.
-- ==========================================================

CREATE TABLE chat_conversaciones (
  id BIGSERIAL PRIMARY KEY,
  tienda_id BIGINT NOT NULL REFERENCES tiendas(id) ON DELETE CASCADE,
  cliente_id BIGINT NOT NULL REFERENCES clientes(id) ON DELETE CASCADE,
  creado_en TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  actualizado_en TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  CONSTRAINT uq_chat_conv_tienda_cliente UNIQUE (tienda_id, cliente_id)
);

CREATE INDEX idx_chat_conv_tienda ON chat_conversaciones(tienda_id);
CREATE INDEX idx_chat_conv_cliente ON chat_conversaciones(cliente_id);

CREATE TABLE chat_mensajes (
  id BIGSERIAL PRIMARY KEY,
  conversacion_id BIGINT NOT NULL REFERENCES chat_conversaciones(id) ON DELETE CASCADE,
  autor_tipo VARCHAR(20) NOT NULL CHECK (autor_tipo IN ('cliente','admin')),
  autor_id BIGINT NOT NULL,
  texto TEXT,
  imagen_datos BYTEA,
  imagen_mime VARCHAR(50),
  creado_en TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  leido_en TIMESTAMPTZ,
  CONSTRAINT ck_chat_msg_contenido CHECK (texto IS NOT NULL OR imagen_datos IS NOT NULL),
  CONSTRAINT ck_chat_msg_binario_pareja CHECK ((imagen_datos IS NULL) = (imagen_mime IS NULL))
);

CREATE INDEX idx_chat_msg_conv ON chat_mensajes(conversacion_id, creado_en);
