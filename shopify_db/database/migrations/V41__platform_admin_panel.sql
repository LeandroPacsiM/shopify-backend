-- ==========================================================
-- MIGRACIÓN V41: panel de plataforma (admin global).
-- - Catálogo de planes de suscripción (tiers) editable por el admin.
-- - Columna plan_tier en suscripciones (default 'plus').
-- - Chat entre admin de plataforma y storeowners.
-- ==========================================================

CREATE TABLE planes (
  id BIGSERIAL PRIMARY KEY,
  codigo VARCHAR(30) NOT NULL UNIQUE,
  nombre VARCHAR(60) NOT NULL,
  precio_mensual NUMERIC(12,2) NOT NULL DEFAULT 0,
  precio_anual NUMERIC(12,2) NOT NULL DEFAULT 0,
  limite_productos INTEGER,
  limite_staff INTEGER,
  almacenamiento_gb INTEGER,
  features TEXT,
  activo BOOLEAN NOT NULL DEFAULT TRUE,
  orden INTEGER NOT NULL DEFAULT 0,
  creado_en TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  actualizado_en TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

INSERT INTO planes (codigo, nombre, precio_mensual, precio_anual, limite_productos, limite_staff, almacenamiento_gb, features, activo, orden) VALUES
  ('basic', 'Basic', 39.00, 390.00, 500, 2, 5, 'Reportes básicos, SSL dedicado', TRUE, 1),
  ('plus', 'Plus', 105.00, 1050.00, 5000, 5, 25, 'API Webhooks estándar, Monedas globales', TRUE, 2),
  ('advanced', 'Advanced', 399.00, 3990.00, 25000, 15, 100, 'Reportes analíticos personalizados, Cálculo de aranceles', TRUE, 3),
  ('enterprise', 'Shopify Enterprise', 2000.00, 20000.00, NULL, NULL, NULL, 'Productos ilimitados, Staff ilimitado, SLA 99.99%, Soporte VIP', TRUE, 4);

ALTER TABLE suscripciones ADD COLUMN IF NOT EXISTS plan_tier VARCHAR(30) NOT NULL DEFAULT 'plus';

CREATE TABLE platform_chat_conversaciones (
  id BIGSERIAL PRIMARY KEY,
  tienda_id BIGINT NOT NULL REFERENCES tiendas(id) ON DELETE CASCADE,
  storeowner_usuario_id BIGINT NOT NULL REFERENCES usuarios(id) ON DELETE CASCADE,
  creado_en TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  actualizado_en TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  CONSTRAINT uq_platform_chat_conv_tienda_owner UNIQUE (tienda_id, storeowner_usuario_id)
);

CREATE INDEX idx_platform_chat_conv_tienda ON platform_chat_conversaciones(tienda_id);

CREATE TABLE platform_chat_mensajes (
  id BIGSERIAL PRIMARY KEY,
  conversacion_id BIGINT NOT NULL REFERENCES platform_chat_conversaciones(id) ON DELETE CASCADE,
  autor_tipo VARCHAR(20) NOT NULL CHECK (autor_tipo IN ('storeowner','platform_admin')),
  autor_id BIGINT NOT NULL,
  texto TEXT,
  imagen_datos BYTEA,
  imagen_mime VARCHAR(50),
  creado_en TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  leido_en TIMESTAMPTZ,
  CONSTRAINT ck_platform_chat_msg_contenido CHECK (texto IS NOT NULL OR imagen_datos IS NOT NULL),
  CONSTRAINT ck_platform_chat_msg_binario_pareja CHECK ((imagen_datos IS NULL) = (imagen_mime IS NULL))
);

CREATE INDEX idx_platform_chat_msg_conv ON platform_chat_mensajes(conversacion_id, creado_en);