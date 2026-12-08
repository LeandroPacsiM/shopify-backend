# Plataforma de tiendas (estilo Shopify) — proyecto académico

Plataforma multi-tienda: cada dueño crea su tienda, arma su catálogo, cobra con
Stripe (modo prueba) y paga su suscripción de plataforma. Un solo SPA de React
sirve las 3 superficies: panel de tienda (`/` + `/admin`), vitrina
(`.../tienda`) y checkout aislado (`/checkout`).

Proyecto universitario (sin cobros reales: el modo `vivo` está bloqueado en
código). **Ninguna credencial real vive en este repo** — todo secreto va por
variables de entorno.

## Stack

- **Backend:** Spring Boot 4.1.2 + Java 17 en `backend/` (`com.tienda.plataforma`;
  web/security/jpa/validation/flyway/postgres/googleauth).
- **Frontend:** SPA React + Vite en `frontend/` (ver `frontend/README.md`).
- **BD:** PostgreSQL. Fuente de verdad del esquema:
  `shopify_db/database/01_esquema_shopify.sql` + `shopify_db/database/migrations/V2–V41`.
- **Pagos:** Stripe **solo test** (adaptador por tienda + suscripciones de plataforma).
- **Correo:** Brevo por API HTTPS (Render free bloquea SMTP).
- **Tiempo real:** WebSocket nativo solo para notificaciones del panel de tienda.

## Roles (terminología del proyecto)

| Rol | Alcance |
|---|---|
| `STORE_OWNER` | Dueño absoluto de su tienda (1 por tienda). Crea la tienda y la opera. |
| `STAFF` | Invitado solo por el owner. Opera catálogo/pedidos. 2FA TOTP opcional. |
| `ADMIN` plataforma | Dueño del software, global. Solo `/api/ops`; **no entra a tiendas** ni las opera. |
| `CUSTOMER` | Comprador, cuenta por tienda (`aud=tienda-storefront`). Sin guest checkout. |

Tienda nueva: nace con suscripción `pendiente` (equivale al trial: sin checkout
hasta activar) y su creador queda `STORE_OWNER`. Staff por invitación email
(`POST /auth/registro-administrativo`).

## Estructura

```
backend/    API Spring Boot (Flyway dueño del esquema; JPA nunca lo toca)
frontend/   SPA React + Vite (una sola app, 3 route trees)
shopify_db/ SQL fuente (01 esquema + migrations) + docs/ (línea base 1.0)
diagramas/  Arquitectura y secuencias
postman/    coleccion.json + entorno-local.json (demo local)
render.yaml Blueprint todo-en-Render (app Docker + Postgres)
```

## Puesta en marcha local

Requisitos: Java 17, Node 22, PostgreSQL local + pgAdmin.

```powershell
# 1. BD demo local (una vez)
createdb shopify_db_demo
createdb shopify_db_test   # solo para ./mvnw test (nunca la suite contra demo)

# 2. Backend con perfil local (migra demo y expone :8080)
cd backend
./mvnw spring-boot:run '-Dspring-boot.run.profiles=local'

# 3. Frontend (proxy /auth y /api -> localhost:8080)
cd frontend
npm run dev   # http://localhost:5173
```

- Tests: `./mvnw test` desde `backend/` (perfil `test`, BD aislada).
- API docs: Swagger en `/swagger-ui.html`. Colección: `postman/`.
- Stripe en local: dos `stripe listen` (pagos y facturación) hacia
  `localhost:8080/...`; cada sesión imprime un `whsec_...` nuevo que va **solo
  a tu archivo local sin commitear**, nunca al repo.

## Crear cuentas locales (sin secretos en el repo)

El registro crea el hash (Argon2id/BCrypt) en el backend; aquí solo van
placeholders — cada uno pone su clave en su terminal/Postman:

```powershell
# Owner + tienda (la tienda nace pendiente y tú quedas STORE_OWNER)
# POST localhost:8080/auth/registro  { nombre, email, password: <TU-CLAVE-SOLO-LOCAL> }
# POST localhost:8080/api/tiendas    { nombre, slug }  (con tu JWT)
```

Cuentas de ejemplo de la colección Postman (`...@example.com`) solo viven en
`shopify_db_demo` y no funcionan en prod.

## Perfiles: local vs prod

| | local (dev) | prod |
|---|---|---|
| Activa | `-Dspring.profiles.active=local` | `SPRING_PROFILES_ACTIVE=prod` (Render) |
| BD | `jdbc:postgresql://localhost:5432/shopify_db_demo` | `DATABASE_URL` de Render/Supabase |
| Secretos | fijos solo-local en `application-local.properties` | solo Environment de Render (`JWT_SECRET`, `CRYPTO_MASTER_KEY`, `STRIPE_*`, …) |
| Frontend | `npm run dev` en `:5173` | el mismo contenedor sirve el SPA (`static`) + API |
| Stripe | `stripe listen` (whsec por sesión) | webhooks reales del Dashboard |

Mismo esquema (Flyway `V1` + `V2…`), **datos distintos**: lo local no aparece en
prod ni viceversa.

## API por superficie (no mezclar)

- `/api/storefront` — catálogo, carrito, cuenta CUSTOMER.
- `/api/checkout` — orden, envío, pagos, confirmar (CUSTOMER verificado).
- `/api/tienda` — CRUD catálogo, inventario, pedidos, equipo (owner/STAFF por `tienda_usuarios`).
- `/api/ops` — solo `ROLE_admin`.

El guard del front no es seguridad: el backend revalida rol + titularidad.
JWT CUSTOMER nunca abre `/api/tienda` y viceversa.

## Pagos Stripe (test)

- **Por tienda:** el owner conecta sus llaves en Configuración → Pagos; el
  pedido nace `PENDIENTE` y el webhook lo marca `pagado` (Payment Element +
  `confirmPayment`, tarjeta `4242…`).
- **Plan de plataforma:** suscripción por `tienda_id` (mensual 30 días / anual);
  impago = tienda congelada (`activa=FALSE`), nunca DELETE con historial.

## Deploy a prod

`render.yaml` (Blueprint: web Docker + Postgres). Variables en Dashboard →
servicio → Environment (nombres; los valores nunca salen del vault):

`SPRING_PROFILES_ACTIVE=prod`, `DATABASE_URL`, `JWT_SECRET`,
`CRYPTO_MASTER_KEY`, `CLIENTE_CODIGO_HMAC_SECRET`, `CORS_ORIGENES`,
`MAIL_PROVEEDOR=brevo`, `MAIL_BREVO_KEY`, `MAIL_REMITENTE`, `FRONTEND_URL`,
`STRIPE_PLATFORM_KEY`, `STRIPE_PRICE_MENSUAL`, `STRIPE_PRICE_ANUAL`,
`STRIPE_PLATFORM_WHSEC`, `STRIPE_PUBLISHABLE_KEY`.

Webhooks en Stripe Dashboard → Developers → Webhooks (pagos y facturación
apuntando a la URL pública). Cada push a `main` redespliega.

## Seguridad (reglas que no se negocian)

- Secretos, `whsec`, `sk_/pk_` reales y claves: **fuera del repo y del chat**.
  Cada `stripe listen` da un `whsec` nuevo que muere con la sesión.
- El admin de plataforma jamás opera tiendas (sin suplantación).
- Sin DELETE de pedidos/productos/ubicaciones con historial: cancelar, archivar
  o desactivar. Clientes: anonimizar, nunca DELETE (GDPR).
- Migraciones Flyway nunca se editan una vez aplicadas; solo nuevas versiones.

## Autor

Leandro Javier Pacsi Mamani — proyecto académico universitario.
