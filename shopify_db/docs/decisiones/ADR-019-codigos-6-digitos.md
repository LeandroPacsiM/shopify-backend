# ADR-019: Códigos de 6 dígitos para confirmar por correo (RF-AUTH-07)

## Estado

Aceptado.

## Fecha

2026-12-01.

## Contexto

ADR-010 definió tokens opacos de 43 caracteres (Base64 de 32 bytes) para
verificación de email y reset. En la práctica son imposibles de dictar o
teclear a mano: el usuario debía copiar-pegar un hash visual. El dueño
pidió un código corto para confirmar el correo.

## Decisión

El `plano` emitido por `AuthService.emitirToken` pasa a ser un código
numérico de 6 dígitos (100000–999999, `SecureRandom`, sin ceros a la
izquierda). En BD sigue guardándose solo su SHA-256 (`tokenHash`
varchar(255) sin cambios → sin migración). Vale para verificación y
reset (mismo `emitirToken`).

Controles que compensan el espacio reducido (10⁶ combinaciones):

- TTL corto: verificación 30 min (antes 24h), reset 15 min (antes 60min).
- Un solo uso + re-solicitud invalida pendientes (ya existía).
- Tope por IP: 10 intentos por ventana de 15 min en
  `POST /auth/email/confirmar` y `POST /auth/password/confirmar`;
  al exceder, 429 (`TasaExcedidaException`) con mensaje genérico.
  Reusa la tabla `cliente_limite_ip` (V21), antes sin uso.
- Respuestas siempre genéricas (no revela si el código existe).
- Front: inputs numéricos de 6 dígitos (`inputMode=numeric`, `maxLength=6`).

## Alternativas consideradas

- Mantener 43 caracteres: rechazado; fricción de UX confirmada.
- 4 dígitos: rechazado; 10⁴ combinaciones, demasiado poco con TTL largo.
- Magic link: rechazado; requiere URL pública del front por entorno y no
  funciona dictado por teléfono/voz.

## Consecuencias

### Positivas

- Código dictable y tecleable; el flujo de `/email` y `/password` no cambia.
- Límite por IP reutiliza infraestructura existente.

### Negativas

- Ventana de validez más corta: el usuario debe pedir el código y usarlo
  en minutos (el reenvío sigue disponible).
- El tope por IP es compartido por NAT: redes con muchos usuarios tras
  una misma IP (oficinas, universidades) comparten el contador.
