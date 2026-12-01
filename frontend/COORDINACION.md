# Coordinación frontend (2 agentes)

## Quién hace qué
- **Agente front (este)**: landing `/`, auth (`/login`, `/registro`, `/email`, `/password`, `/totp`),
  shell admin, `/tiendas/nueva`, arquitectura `src/`.
- **Otro agente**: gestión usuarios/roles (`/api/tienda/usuarios`), `TiendasPage` + `misTiendas`.

## Estado (2026-11-11)
- Parte 1 ✅ commit `4f99ed7`: `app/`, `features/auth/`, `pages/auth|admin|marketing/`,
  `shared/components/`. Build OK (39 módulos).
- Parte 2 pendiente: estilos landing, ruta `/tiendas`, unificar `EnrolarTotp`
  (`shared/components/` canónico; `components/EnrolarTotp.tsx` duplicado por eliminar).

## Contratos
- `features/auth/api.ts`: añadir funciones con cuidado (la usa todo). No cambiar firmas sin avisar aquí.
- `features/auth/AuthContext.tsx`: sesión en memoria + `mfa` + `restaurando`. No guardar refresh (HttpOnly).
- Antes de crear un componente, mirar `shared/components/` (no duplicar).
- Rutas nuevas van en `app/router.tsx` (superficies: `/` marketing, `/login…` auth, `/tienda…` staff).
- Commits pequeños por parte verificada (build verde). Actualizar este archivo en cada parte.
