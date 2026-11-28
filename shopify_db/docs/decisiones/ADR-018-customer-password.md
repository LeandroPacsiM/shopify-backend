# ADR-018 — CUSTOMER con contraseña (Fase 3)

## Contexto

ADR-016 (objetivo B) definió CUSTOMER passwordless por código de email.
El dueño del producto pide registro normal (nombre/correo/contraseña,
como cualquier storefront) y cuenta estrictamente por tienda.

## Decisión

- `POST /auth/cliente/registro` (nombre/email/password, BCrypt) y
  `POST /auth/cliente/login` (401 genérico, sin enumerar).
- `clientes.password_hash` nulable (V26); cuentas del flujo anterior
  no pueden loguearse hasta definir contraseña.
- Se retiran `/solicitar` y `/verificar` (vuelven 404).
- JWT/refresh sin cambios (`aud=tienda-storefront`, rotado 7 días).
- Verificación de email y lockout de login quedan pendientes (Fase 4).

## Consecuencias

- RF-AUTH-10 cambia de passwordless a password; ADR-016 queda
  histórico en ese punto (no se edita).
- Tablas `cliente_codigos` / `cliente_limite_ip` quedan sin uso
  (se conservan; las purga el job diario).
